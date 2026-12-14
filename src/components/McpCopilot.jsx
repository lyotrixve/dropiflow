import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, MessageCircle, Sparkles } from 'lucide-react';
import { CATALOG_PRODUCTS } from '../data/mockOperations';
import { formatMoney } from '../data/dropiCountries';

const QUICK_PROMPTS = [
  'Top 5 productos ganadores hoy',
  '¿Qué paquetes esperan en agencia?',
  'Productos con pocas unidades',
  '¿Dónde es más rentable enviar?'
];

function scoreProduct(product, avgFreightUSD) {
  const marginUSD = product.suggestedPriceUSD - product.providerCostUSD - avgFreightUSD;
  const marginScore = Math.min(40, Math.max(0, Math.round((marginUSD / 25) * 40)));
  const stockScore = product.stock >= 100 ? 25 : product.stock >= 50 ? 18 : product.stock >= 15 ? 10 : 3;
  const returnScore = Math.min(25, Math.max(0, Math.round(((35 - product.avgReturnPct) / 25) * 25)));
  const speedScore = product.supplierSpeed.includes('24h') ? 10 : 4;
  return {
    total: Math.min(99, marginScore + stockScore + returnScore + speedScore),
    marginUSD
  };
}

export default function McpCopilot({
  orders,
  products = CATALOG_PRODUCTS,
  isLiveProducts = false,
  country,
  exchangeRate,
  mcpStatus
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `¡Hola! Soy tu asistente de envíos.\nPregúntame sobre pedidos en agencia, inventario o costos en ${country.name} (${country.localCurrency}).`
    }
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  async function runPrompt(promptText) {
    const q = (promptText || input).trim();
    if (!q || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    const lower = q.toLowerCase();
    const activeProducts = products.length > 0 ? products : CATALOG_PRODUCTS;
    const avgFreight = country.carriers[0]?.baseFreightUSD || 5.0;
    let toolName = 'list_orders';
    let reply = '';

    if (
      lower.includes('top') ||
      lower.includes('ganador') ||
      lower.includes('mejor') ||
      lower.includes('recomienda') ||
      (lower.includes('producto') && !lower.includes('poco') && !lower.includes('stock') && !lower.includes('unidad'))
    ) {
      toolName = 'list_products';
      const ranked = activeProducts
        .map((p) => ({ ...p, ...scoreProduct(p, avgFreight) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);
      reply =
        `Top ${ranked.length} productos con mejor oportunidad (${isLiveProducts ? 'tu catálogo real Dropi' : 'modo de prueba'}):\n\n` +
        ranked
          .map((p, idx) => {
            const sell = formatMoney(p.suggestedPriceUSD, country, exchangeRate);
            return `${idx + 1}. ${p.name} (${p.total}/100)\n   Costo: $${p.providerCostUSD.toFixed(2)} · Venta: ${sell.combined} · Stock: ${p.stock}`;
          })
          .join('\n');
    } else if (lower.includes('agencia') || lower.includes('esperan') || lower.includes('retirar') || lower.includes('72')) {
      toolName = 'list_orders';
      const agencyList = orders.filter((o) => o.status === 'EN_AGENCIA_SIN_RETIRO' && !o.rescued);
      reply =
        agencyList.length > 0
          ? `Tienes ${agencyList.length} paquetes esperando en agencia:\n` +
            agencyList
              .map(
                (o) =>
                  `• ${o.id} (${o.deliveryMode}): ${o.hoursInAgency}h · Cobrar ${
                    formatMoney(o.salePriceUSD, country, exchangeRate).combined
                  }`
              )
              .join('\n')
          : 'No tienes paquetes pendientes por retirar en agencia.';
    } else if (lower.includes('stock') || lower.includes('unidades') || lower.includes('poco') || lower.includes('inventario')) {
      toolName = 'list_products';
      const lowList = activeProducts.filter((p) => p.stock <= 25);
      const healthy = activeProducts.find((p) => p.stock >= 50);
      reply =
        lowList.length > 0
          ? `Productos con inventario bajo:\n` +
            lowList.map((p) => `• ${p.name}: quedan ${p.stock} uds.`).join('\n') +
            (healthy ? `\n\nAlternativa con buen stock: "${healthy.name}" (${healthy.stock} uds).` : '')
          : 'Todos los productos del catálogo tienen buen inventario.';
    } else if (
      lower.includes('cotiza') ||
      lower.includes('envío') ||
      lower.includes('envio') ||
      lower.includes('flete') ||
      lower.includes('ciudad') ||
      lower.includes('rentable') ||
      lower.includes('publicidad')
    ) {
      toolName = 'quote_shipping';
      const topProd = [...activeProducts]
        .map((p) => ({ ...p, ...scoreProduct(p, avgFreight) }))
        .sort((a, b) => b.total - a.total)[0];
      const bestCarrier = country.carriers[0];
      const bestCity = [...country.cities].sort((a, b) => a.returnRisk - b.returnRisk)[0];
      const margin = topProd.suggestedPriceUSD - topProd.providerCostUSD - bestCarrier.baseFreightUSD;
      const money = formatMoney(topProd.suggestedPriceUSD, country, exchangeRate);
      reply = `Para "${topProd.name}" en ${country.name}:\n• Ciudad con menos devolución: ${bestCity.name} (${bestCity.returnRisk}%)\n• Envío sugerido: ${bestCarrier.name} (~$${bestCarrier.baseFreightUSD} USD)\n• Venta: ${money.combined}\n• Ganancia antes de anuncios: ~$${margin.toFixed(2)} USD\n\nTip: Entra a "Calcular Ganancia" para ver todas las ciudades en vivo.`;
    } else if (lower.includes('riesgo') || lower.includes('pedido') || lower.includes('devoluci') || lower.includes('ahorr')) {
      toolName = 'get_customer_fingerprint_profile';
      const pending = orders.filter((o) => o.status === 'PENDIENTE_DESPACHO');
      const highRisk = pending.filter((o) => o.fingerprint.returnProb >= 45);
      reply = `Tienes ${pending.length} pedidos por revisar y ${highRisk.length} con riesgo alto de devolución.\nTe recomiendo confirmar el monto exacto en ${country.localCurrency} por WhatsApp o pedir adelanto del envío antes de despachar.`;
    } else {
      toolName = 'help';
      reply = `Puedo ayudarte con esto ahora mismo:\n• "Top 5 productos ganadores"\n• "¿Qué paquetes esperan en agencia?"\n• "Productos con pocas unidades"\n• "¿Dónde es más rentable enviar?"\n• "¿Qué pedidos tienen riesgo?"`;
    }

    try {
      await fetch('/api/mcp/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolName,
          args: { country: country.code },
          bearerToken: mcpStatus.mode === 'live' ? mcpStatus.token : ''
        })
      });
    } catch {
      // Keep UI responsive
    }

    setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    setLoading(false);
  }

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="animate-float group relative flex items-center gap-2.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/30 transition hover:scale-105 hover:shadow-xl cursor-pointer"
          aria-label="Abrir asistente"
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <MessageCircle className="h-5 w-5" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-orange-500 bg-emerald-400" />
          </span>
          <span className="hidden sm:inline">Asistente</span>
        </button>
      )}

      {/* Floating Chat Window */}
      {isOpen && (
        <div className="animate-pop-in flex h-[520px] max-h-[82vh] w-[calc(100vw-2rem)] sm:w-[390px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">Asistente DropiFlow</h3>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-orange-50">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  <span>En línea · {country.name}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-xl p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white cursor-pointer"
              aria-label="Cerrar chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                    m.role === 'user'
                      ? 'rounded-br-sm bg-orange-500 text-white'
                      : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                </div>
                <span className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
                  Consultando...
                </span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Chips */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3.5 py-2.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => runPrompt(q)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runPrompt();
            }}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu pregunta..."
              className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-800 outline-none focus:border-orange-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white shadow-xs transition hover:bg-orange-600 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
