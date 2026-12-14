const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SESSION_FILE = path.join(__dirname, '.dropi_session.json');

function saveSession(tokenData) {
  try {
    fs.writeFileSync(
      SESSION_FILE,
      JSON.stringify({
        mode: 'live',
        token: tokenData.access_token,
        expires_in: tokenData.expires_in || 3600,
        savedAt: Date.now()
      }),
      'utf8'
    );
  } catch {
    // Ignore write errors
  }
}

function loadSession() {
  try {
    if (!fs.existsSync(SESSION_FILE)) return null;
    const raw = fs.readFileSync(SESSION_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed?.mode === 'live' && parsed?.token) return parsed;
  } catch {
    // Ignore read errors
  }
  return null;
}

const app = express();
app.use(cors());
app.use(express.json());

const MCP_URL = 'https://mcp.dropi.co/mcp';
const OAUTH_REGISTER_URL = 'https://mcp.dropi.co/oauth/register';
const OAUTH_AUTHORIZE_URL = 'https://mcp.dropi.co/login/authorize';
const OAUTH_TOKEN_URL = 'https://mcp.dropi.co/oauth/token';
const PORT = process.env.PORT || 3001;

// In-memory store for PKCE sessions & registered client per redirect URI
const registeredClients = new Map();
const pendingStates = new Map();

function getRedirectUri(req) {
  if (process.env.PUBLIC_URL) {
    return `${process.env.PUBLIC_URL.replace(/\/$/, '')}/api/oauth/callback`;
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}/api/oauth/callback`;
}

function base64UrlEncode(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function ensureClientRegistered(redirectUri) {
  if (registeredClients.has(redirectUri)) return registeredClients.get(redirectUri);

  const regRes = await fetch(OAUTH_REGISTER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'DropiFlow',
      redirect_uris: [redirectUri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none'
    }),
    signal: AbortSignal.timeout(8000)
  });

  if (!regRes.ok) {
    const errText = await regRes.text();
    throw new Error(`DCR failed (${regRes.status}): ${errText}`);
  }

  const data = await regRes.json();
  registeredClients.set(redirectUri, data.client_id);
  return data.client_id;
}

// Start OAuth 2.0 PKCE flow
app.get('/api/oauth/start', async (req, res) => {
  try {
    const redirectUri = getRedirectUri(req);
    const clientId = await ensureClientRegistered(redirectUri);
    const state = base64UrlEncode(crypto.randomBytes(24));
    const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
    const codeChallenge = base64UrlEncode(
      crypto.createHash('sha256').update(codeVerifier).digest()
    );

    pendingStates.set(state, { codeVerifier, clientId, redirectUri, createdAt: Date.now() });

    // Clean up stale states older than 10 min
    for (const [k, v] of pendingStates.entries()) {
      if (Date.now() - v.createdAt > 10 * 60 * 1000) pendingStates.delete(k);
    }

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state,
      scope: 'read:inventory read:orders read:reports'
    });

    return res.json({
      authUrl: `${OAUTH_AUTHORIZE_URL}?${params.toString()}`
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// OAuth Callback -> Exchange code for Bearer token and notify opener popup
app.get('/api/oauth/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;

  if (error) {
    return res.send(`<!doctype html><html><body style="font-family:sans-serif;padding:24px;">
      <h3>Error de autorización Dropi</h3>
      <p>${String(error_description || error)}</p>
      <script>
        if (window.opener) {
          window.opener.postMessage({ type: 'DROPI_OAUTH_ERROR', error: ${JSON.stringify(String(error_description || error))} }, '*');
        }
      </script>
    </body></html>`);
  }

  const session = pendingStates.get(state);
  if (!code || !session) {
    return res.status(400).send('Sesión OAuth inválida o expirada. Cierra esta ventana e intenta de nuevo.');
  }
  pendingStates.delete(state);

  try {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: String(code),
      redirect_uri: session.redirectUri,
      client_id: session.clientId,
      code_verifier: session.codeVerifier
    });

    const tokenRes = await fetch(OAUTH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(10000)
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'No se recibió access_token');
    }

    saveSession(tokenData);

    return res.send(`<!doctype html><html><body style="font-family:sans-serif;padding:24px;text-align:center;">
      <h3 style="color:#16a34a;">¡Conectado a Dropi MCP!</h3>
      <p>Puedes cerrar esta ventana.</p>
      <script>
        if (window.opener) {
          window.opener.postMessage({
            type: 'DROPI_OAUTH_SUCCESS',
            access_token: ${JSON.stringify(tokenData.access_token)},
            expires_in: ${JSON.stringify(tokenData.expires_in || 3600)}
          }, '*');
        }
        setTimeout(() => window.close(), 700);
      </script>
    </body></html>`);
  } catch (err) {
    return res.status(500).send(`<!doctype html><html><body style="font-family:sans-serif;padding:24px;">
      <h3 style="color:#dc2626;">Error al obtener token</h3>
      <p>${err.message}</p>
      <script>
        if (window.opener) {
          window.opener.postMessage({ type: 'DROPI_OAUTH_ERROR', error: ${JSON.stringify(err.message)} }, '*');
        }
      </script>
    </body></html>`);
  }
});

// Check live MCP server availability and OAuth metadata
app.get('/api/mcp/discover', async (_req, res) => {
  try {
    const oauthRes = await fetch('https://mcp.dropi.co/.well-known/oauth-authorization-server', {
      signal: AbortSignal.timeout(5000)
    });
    if (oauthRes.ok) {
      const metadata = await oauthRes.json();
      return res.json({
        reachable: true,
        mcpUrl: MCP_URL,
        oauth: metadata
      });
    }
    return res.json({ reachable: false, mcpUrl: MCP_URL });
  } catch (err) {
    return res.json({
      reachable: false,
      mcpUrl: MCP_URL,
      error: err.message
    });
  }
});

// List real MCP tools once connected
app.post('/api/mcp/tools', async (req, res) => {
  const { bearerToken } = req.body || {};
  if (!bearerToken) return res.status(401).json({ error: 'Token requerido' });

  try {
    const rpcRes = await fetch(MCP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${bearerToken}`
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'tools/list',
        params: {}
      }),
      signal: AbortSignal.timeout(10000)
    });

    const text = await rpcRes.text();
    return res.status(rpcRes.status).json({ raw: text });
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }
});

function parseMcpSseOrJson(text) {
  const lines = String(text || '').split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      try {
        return JSON.parse(line.slice(6));
      } catch {}
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

async function callDropiMcp(bearerToken, toolName, args = {}) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: `Bearer ${bearerToken}`
  };

  // 1. Initialize MCP Streamable HTTP session
  const initRes = await fetch(MCP_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'DropiFlow', version: '1.0.0' }
      }
    }),
    signal: AbortSignal.timeout(8000)
  });

  const sid = initRes.headers.get('mcp-session-id');
  await initRes.text();
  if (!sid) {
    throw new Error(`No mcp-session-id (status ${initRes.status})`);
  }

  // 2. Call target tool with session id
  const callRes = await fetch(MCP_URL, {
    method: 'POST',
    headers: { ...headers, 'Mcp-Session-Id': sid },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: toolName, arguments: args }
    }),
    signal: AbortSignal.timeout(12000)
  });

  const text = await callRes.text();
  const parsed = parseMcpSseOrJson(text);
  const contentText = parsed?.result?.content?.[0]?.text;
  let toolPayload = parsed?.result || parsed;
  if (typeof contentText === 'string') {
    try {
      toolPayload = JSON.parse(contentText);
    } catch {
      toolPayload = contentText;
    }
  }
  return { status: callRes.status, parsed, payload: toolPayload };
}

// Proxy real MCP JSON-RPC tool calls when an OAuth Bearer token is supplied
app.post('/api/mcp/call', async (req, res) => {
  const { toolName, args = {}, bearerToken } = req.body || {};
  if (!toolName) {
    return res.status(400).json({ error: 'toolName is required' });
  }

  if (!bearerToken) {
    return res.status(200).json({
      mode: 'simulation',
      toolName,
      args,
      note: 'Sin token OAuth activo: ejecutado en modo simulación operativa.'
    });
  }

  try {
    const result = await callDropiMcp(bearerToken, toolName, args);
    return res.status(result.status).json({
      mode: 'live',
      status: result.status,
      toolName,
      data: result.payload
    });
  } catch (err) {
    return res.status(502).json({
      mode: 'live_error',
      toolName,
      error: err.message
    });
  }
});

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseToonTable(text, headerName) {
  const lines = String(text || '').split(/\r?\n/);
  const regex = new RegExp(`^${headerName}\\[\\d+\\]\\{([^}]+)\\}:`);
  let cols = null;
  const rows = [];

  for (const line of lines) {
    const m = line.match(regex);
    if (m) {
      cols = m[1].split(',').map((c) => c.trim());
      continue;
    }
    if (cols) {
      if (!line.startsWith('  ')) break;
      const vals = splitCsvLine(line.trim());
      const obj = {};
      cols.forEach((col, idx) => {
        const v = vals[idx] ?? '';
        obj[col] = v === 'null' ? null : v;
      });
      rows.push(obj);
    }
  }
  return rows;
}

function parseToonProducts(text) {
  const lines = String(text || '').split(/\r?\n/);
  const products = [];
  let current = null;
  let inVariations = false;
  let inGallery = false;
  let currentVar = null;
  let currency = null;

  for (const line of lines) {
    if (line.startsWith('currency:')) {
      currency = line.split(':')[1].trim();
      continue;
    }
    const itemStart = line.match(/^  - id:\s*(\d+)/);
    if (itemStart) {
      if (current) {
        if (currentVar) current.variations.push(currentVar);
        products.push(current);
      }
      current = { id: Number(itemStart[1]), variations: [], categories: [], imageUrl: null };
      inVariations = false;
      inGallery = false;
      currentVar = null;
      continue;
    }
    if (!current) continue;

    if (line.match(/^    gallery\[\d+\]/)) {
      inGallery = true;
      inVariations = false;
      continue;
    }

    if (inGallery) {
      if (line.startsWith('      ')) {
        const url = line.trim().replace(/^"|"$/g, '');
        if (!current.imageUrl && url.startsWith('http')) {
          current.imageUrl = url;
        }
        continue;
      } else {
        inGallery = false;
      }
    }

    if (line.match(/^    variations\[\d+\]:/)) {
      inVariations = true;
      continue;
    }

    if (inVariations) {
      const varStart = line.match(/^      - id:\s*(\d+)/);
      if (varStart) {
        if (currentVar) current.variations.push(currentVar);
        currentVar = { id: Number(varStart[1]) };
        continue;
      }
      const varKv = line.match(/^        ([a-zA-Z0-9_]+):\s*(.*)$/);
      if (varKv && currentVar) {
        const k = varKv[1];
        const v = varKv[2].trim();
        currentVar[k] = v === 'null' ? null : isNaN(Number(v)) ? v : Number(v);
      }
      continue;
    }

    const catMatch = line.match(/^    categories\[\d+\]:\s*(.*)$/);
    if (catMatch) {
      current.categories = catMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
      continue;
    }

    const kv = line.match(/^    ([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kv) {
      const k = kv[1];
      const v = kv[2].trim();
      current[k] = v === 'null' ? null : v === '' ? '' : isNaN(Number(v)) ? v : Number(v);
    }
  }

  if (current) {
    if (currentVar) current.variations.push(currentVar);
    products.push(current);
  }
  return { products, currency };
}

// Live Dropi Products (deterministic order + 5-min cache)
let productsCache = { key: null, data: null, fetchedAt: 0 };

app.post('/api/mcp/live-products', async (req, res) => {
  const { bearerToken, search = '', refresh = false } = req.body || {};
  if (!bearerToken) return res.status(401).json({ error: 'Token requerido' });

  const cacheKey = `${bearerToken.slice(-12)}:${search.trim()}`;
  if (!refresh && productsCache.key === cacheKey && productsCache.data && Date.now() - productsCache.fetchedAt < 5 * 60 * 1000) {
    return res.json({ ok: true, cached: true, data: productsCache.data });
  }

  try {
    const args = { page_size: 20, active: true, get_stock: true, order_by: 'id', order_type: 'asc' };
    if (search.trim()) args.search = search.trim();
    const result = await callDropiMcp(bearerToken, 'list_products', args);
    const payload = typeof result.payload === 'string' ? parseToonProducts(result.payload) : result.payload;
    productsCache = { key: cacheKey, data: payload, fetchedAt: Date.now() };
    return res.json({ ok: true, data: payload });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

// Live Dropi Cities Search
app.post('/api/mcp/live-cities', async (req, res) => {
  const { bearerToken, name = '' } = req.body || {};
  if (!bearerToken) return res.status(401).json({ error: 'Token requerido' });
  try {
    const result = await callDropiMcp(bearerToken, 'search_cities', { name: name || 'a' });
    if (typeof result.payload === 'string') {
      const cities = parseToonTable(result.payload, 'items').map((c) => ({
        id: Number(c.id),
        department_id: Number(c.department_id),
        name: c.name,
        cod_dane: c.cod_dane || '',
        zip_code: c.zip_code || null
      }));
      return res.json({ ok: true, cities });
    }
    return res.json({ ok: true, data: result.payload });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

// Live Dropi Batch Quote across all country cities
app.post('/api/mcp/live-quote-matrix', async (req, res) => {
  const { bearerToken, cities = [], product, priceLocal, cash_on_delivery = true } = req.body || {};
  if (!bearerToken) return res.status(401).json({ error: 'Token requerido' });
  if (!product || !Array.isArray(cities) || cities.length === 0) {
    return res.status(400).json({ error: 'cities y product requeridos' });
  }

  try {
    const results = await Promise.allSettled(
      cities.map(async (cityInfo) => {
        const query = cityInfo.name.split('(')[0].split('/')[0].trim();
        const cityRes = await callDropiMcp(bearerToken, 'search_cities', { name: query });
        const cityList =
          typeof cityRes.payload === 'string'
            ? parseToonTable(cityRes.payload, 'items')
            : cityRes.payload?.objects || [];
        if (!Array.isArray(cityList) || cityList.length === 0) {
          return { cityLabel: cityInfo.name, returnRisk: cityInfo.returnRisk, available: false };
        }
        const target = cityList[0];
        const quoteRes = await callDropiMcp(bearerToken, 'quote_shipping', {
          cash_on_delivery,
          destination_city: {
            id: Number(target.id),
            ...(target.cod_dane ? { dane_code: String(target.cod_dane) } : {}),
            zip_code: target.zip_code ? String(target.zip_code) : null
          },
          products: [
            {
              id: Number(product.rawId || product.id) || 1,
              type: product.type || 'SIMPLE',
              quantity: 1,
              price: Number(priceLocal),
              ...(product.type === 'VARIABLE' && product.variationId
                ? { variation_id: Number(product.variationId) }
                : {})
            }
          ]
        });
        const quotesRaw =
          typeof quoteRes.payload === 'string'
            ? parseToonTable(quoteRes.payload, 'carriers')
            : quoteRes.payload?.objects || [];
        const valid = Array.isArray(quotesRaw)
          ? quotesRaw.filter((q) => q.shipping_cost !== null && q.shipping_cost !== 'null' && !q.error)
          : [];
        if (valid.length === 0) {
          return {
            cityLabel: cityInfo.name,
            dropiCityName: target.name,
            returnRisk: cityInfo.returnRisk,
            available: false
          };
        }
        return {
          cityLabel: cityInfo.name,
          dropiCityName: target.name,
          returnRisk: cityInfo.returnRisk,
          available: true,
          quotes: valid
        };
      })
    );

    const matrix = results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => r.value);

    return res.json({ ok: true, matrix });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

// Live Dropi Shipping Quote
app.post('/api/mcp/live-quote', async (req, res) => {
  const { bearerToken, destination_city, products, cash_on_delivery = true } = req.body || {};
  if (!bearerToken) return res.status(401).json({ error: 'Token requerido' });
  try {
    const result = await callDropiMcp(bearerToken, 'quote_shipping', {
      cash_on_delivery,
      destination_city,
      products
    });
    if (typeof result.payload === 'string') {
      const quotes = parseToonTable(result.payload, 'carriers');
      return res.json({ ok: true, quotes, raw: result.payload });
    }
    return res.json({ ok: true, data: result.payload });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'DropiFlow MCP Bridge', mcpUrl: MCP_URL });
});

app.get('/api/oauth/session', (_req, res) => {
  const session = loadSession();
  if (session) {
    return res.json({ mode: 'live', token: session.token });
  }
  return res.json({ mode: 'simulation', token: '' });
});

app.post('/api/oauth/logout', (_req, res) => {
  try {
    if (fs.existsSync(SESSION_FILE)) fs.unlinkSync(SESSION_FILE);
  } catch {
    // Ignore delete errors
  }
  return res.json({ ok: true });
});

// Cached live official exchange rates
let ratesCache = { data: null, fetchedAt: 0 };

app.get('/api/rates/live', async (_req, res) => {
  if (ratesCache.data && Date.now() - ratesCache.fetchedAt < 10 * 60 * 1000) {
    return res.json({ cached: true, rates: ratesCache.data });
  }

  const rates = { VE: 939.32, CO: 3520, MX: 19.85, EC: 1, PE: 3.48, CL: 1035 };

  try {
    const [erRes, veRes] = await Promise.allSettled([
      fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5000) }),
      fetch('https://ve.dolarapi.com/v1/dolares/oficial', { signal: AbortSignal.timeout(5000) })
    ]);

    if (erRes.status === 'fulfilled' && erRes.value.ok) {
      const erJson = await erRes.value.json();
      if (erJson?.rates) {
        if (erJson.rates.COP) rates.CO = Number(erJson.rates.COP.toFixed(2));
        if (erJson.rates.MXN) rates.MX = Number(erJson.rates.MXN.toFixed(2));
        if (erJson.rates.PEN) rates.PE = Number(erJson.rates.PEN.toFixed(2));
        if (erJson.rates.CLP) rates.CL = Number(erJson.rates.CLP.toFixed(2));
      }
    }

    if (veRes.status === 'fulfilled' && veRes.value.ok) {
      const veJson = await veRes.value.json();
      if (veJson?.promedio) {
        rates.VE = Number(Number(veJson.promedio).toFixed(2));
      }
    }

    ratesCache = { data: rates, fetchedAt: Date.now() };
    return res.json({ cached: false, rates });
  } catch (err) {
    return res.json({ cached: false, fallback: true, rates, error: err.message });
  }
});

// Auto-detect Dropi account country from JWT claims or MCP list_departments
function detectCountryFromText(text) {
  const upper = String(text || '').toUpperCase();
  if (upper.includes('MIRANDA') || upper.includes('ZULIA') || upper.includes('CARABOBO') || upper.includes('DISTRITO CAPITAL') || upper.includes('DROPI.CO/VE')) return 'VE';
  if (upper.includes('ANTIOQUIA') || upper.includes('CUNDINAMARCA') || upper.includes('VALLE DEL CAUCA') || upper.includes('BOGOT')) return 'CO';
  if (upper.includes('JALISCO') || upper.includes('NUEVO LEON') || upper.includes('CIUDAD DE MEXICO')) return 'MX';
  if (upper.includes('PICHINCHA') || upper.includes('GUAYAS')) return 'EC';
  if (upper.includes('LIMA') || upper.includes('AREQUIPA')) return 'PE';
  if (upper.includes('METROPOLITANA') || upper.includes('VALPARAISO')) return 'CL';
  return null;
}

app.post('/api/mcp/detect-context', async (req, res) => {
  const { bearerToken } = req.body || {};
  if (!bearerToken) return res.status(400).json({ error: 'Token requerido' });

  let detectedCountry = null;

  // 1. Inspect JWT payload if token is a JWT
  try {
    const parts = bearerToken.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      const raw = JSON.stringify(payload).toUpperCase();
      for (const code of ['VE', 'CO', 'MX', 'EC', 'PE', 'CL']) {
        if (payload.country === code || payload.country_code === code || raw.includes(`"${code}"`)) {
          detectedCountry = code;
          break;
        }
      }
      if (!detectedCountry) detectedCountry = detectCountryFromText(raw);
    }
  } catch {
    // Opaque token, proceed to MCP call
  }

  // 2. Query list_departments via MCP if still unknown
  if (!detectedCountry) {
    try {
      const deptRes = await callDropiMcp(bearerToken, 'list_departments', {});
      detectedCountry = detectCountryFromText(JSON.stringify(deptRes.payload));
    } catch {
      // Ignore network errors
    }
  }

  return res.json({ countryCode: detectedCountry });
});

// Serve built frontend (dist/) in production hosting (Render/Railway)
const DIST_DIR = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`DropiGuard MCP Bridge running on http://localhost:${PORT}`);
});
