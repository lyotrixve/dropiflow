import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ShieldCheck, Building2, Radar, BarChart3, Flame } from 'lucide-react';
import { DROPI_COUNTRIES } from './data/dropiCountries';
import { INITIAL_ORDERS, CATALOG_PRODUCTS } from './data/mockOperations';
import TopBar from './components/TopBar';
import McpModal from './components/McpModal';
import PreDispatchShield from './components/PreDispatchShield';
import AgencyRescue from './components/AgencyRescue';
import CampaignRadar from './components/CampaignRadar';
import ImpactSimulator from './components/ImpactSimulator';
import WinningProducts from './components/WinningProducts';
import McpCopilot from './components/McpCopilot';

const TABS = [
  {
    id: 'shield',
    label: 'Revisar Pedidos',
    what: 'Revisa el historial del comprador y calcula si el envío te deja ganancia antes de despachar.',
    helps: 'Evita enviar paquetes que te hacen perder dinero en fletes si los devuelven.',
    icon: ShieldCheck
  },
  {
    id: 'agency',
    label: 'Paquetes en Agencia',
    what: 'Vigila cuántos días lleva un paquete esperando en agencia sin ser retirado.',
    helps: 'Te da el mensaje de WhatsApp listo con el monto exacto para rescatarlo antes de que lo devuelvan.',
    icon: Building2
  },
  {
    id: 'radar',
    label: 'Calcular Ganancia',
    what: 'Compara el costo de envío por ciudad y transportadora para cualquier producto.',
    helps: 'Sabes exactamente cuánto puedes gastar en publicidad por venta sin quedar en pérdida.',
    icon: Radar
  },
  {
    id: 'winners',
    label: 'Productos Ganadores',
    what: 'Ordena el catálogo de Dropi según margen, inventario disponible, baja devolución y rapidez.',
    helps: 'Eliges productos con mayor oportunidad de dejar ganancia antes de lanzar anuncios.',
    icon: Flame
  },
  {
    id: 'impact',
    label: 'Cuánto Ahorras',
    what: 'Proyecta cuántas entregas más logras al mes al filtrar pedidos riesgosos y rescatar paquetes.',
    helps: 'Ves en dinero real cuánto dejas de perder en envíos devueltos.',
    icon: BarChart3
  }
];

export default function App() {
  const [countryCode, setCountryCode] = useState('VE');
  const selectedCountry = DROPI_COUNTRIES.find((c) => c.code === countryCode) || DROPI_COUNTRIES[0];
  const [liveRates, setLiveRates] = useState(null);
  const liveRatesRef = useRef(null);
  const [exchangeRate, setExchangeRate] = useState(selectedCountry.defaultRateToUSD);
  const [activeTab, setActiveTab] = useState('shield');
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [cpaUSD, setCpaUSD] = useState(6.0);
  const [radarProductId, setRadarProductId] = useState(CATALOG_PRODUCTS[0].id);
  const [products, setProducts] = useState(CATALOG_PRODUCTS);
  const [isLiveProducts, setIsLiveProducts] = useState(false);
  const [mcpStatus, setMcpStatus] = useState(() => {
    try {
      const saved = localStorage.getItem('dropiguard_mcp_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.mode === 'live' && parsed?.token) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return { mode: 'simulation', token: '' };
  });
  const [mcpModalOpen, setMcpModalOpen] = useState(false);

  const handleUpdateMcp = useCallback((nextStatus) => {
    setMcpStatus(nextStatus);
    try {
      if (nextStatus.mode === 'live' && nextStatus.token) {
        localStorage.setItem('dropiguard_mcp_session', JSON.stringify(nextStatus));
      } else {
        localStorage.removeItem('dropiguard_mcp_session');
        fetch('/api/oauth/logout', { method: 'POST' }).catch(() => {});
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Restore persisted backend session if localStorage was empty
  useEffect(() => {
    fetch('/api/oauth/session')
      .then((r) => r.json())
      .then((data) => {
        if (data?.mode === 'live' && data?.token) {
          setMcpStatus({ mode: 'live', token: data.token });
          try {
            localStorage.setItem('dropiguard_mcp_session', JSON.stringify({ mode: 'live', token: data.token }));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const applyCountry = useCallback((code, ratesMap = liveRatesRef.current) => {
    const next = DROPI_COUNTRIES.find((c) => c.code === code) || DROPI_COUNTRIES[0];
    setCountryCode(code);
    const officialRate = ratesMap?.[code] ?? next.defaultRateToUSD;
    setExchangeRate(officialRate);
    setOrders((prev) =>
      prev.map((o, idx) => ({
        ...o,
        cityIndex: idx % next.cities.length,
        carrierName: next.carriers[idx % next.carriers.length].name,
        deliveryMode: next.cities[idx % next.cities.length].agency
      }))
    );
  }, []);

  // Fetch official live rates on startup
  useEffect(() => {
    let active = true;
    fetch('/api/rates/live')
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.rates) return;
        liveRatesRef.current = data.rates;
        setLiveRates(data.rates);
        setCountryCode((currentCode) => {
          if (data.rates[currentCode]) {
            setExchangeRate(data.rates[currentCode]);
          }
          return currentCode;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Auto-detect country & load real Dropi products when connected
  useEffect(() => {
    if (mcpStatus.mode !== 'live' || !mcpStatus.token) {
      setProducts(CATALOG_PRODUCTS);
      setIsLiveProducts(false);
      return;
    }

    fetch('/api/mcp/detect-context', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bearerToken: mcpStatus.token })
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.countryCode) {
          applyCountry(data.countryCode, liveRatesRef.current);
        }
      })
      .catch(() => {});

    Promise.all([
      fetch('/api/rates/live').then((r) => r.json()).catch(() => null),
      fetch('/api/mcp/live-products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bearerToken: mcpStatus.token })
      }).then((r) => r.json())
    ])
      .then(([ratesRes, res]) => {
        const rates = ratesRes?.rates || liveRatesRef.current;
        if (ratesRes?.rates) {
          liveRatesRef.current = ratesRes.rates;
          setLiveRates(ratesRes.rates);
        }

        const list = res?.data?.products || res?.data?.objects || (Array.isArray(res?.data) ? res.data : null);
        const dropiCurrency = res?.data?.currency;
        const detectedFromCurr =
          dropiCurrency === 'VES'
            ? 'VE'
            : dropiCurrency === 'COP'
            ? 'CO'
            : dropiCurrency === 'MXN'
            ? 'MX'
            : dropiCurrency === 'PEN'
            ? 'PE'
            : dropiCurrency === 'CLP'
            ? 'CL'
            : null;
        if (detectedFromCurr) {
          applyCountry(detectedFromCurr, rates);
        }

        if (Array.isArray(list) && list.length > 0) {
          const rate = (detectedFromCurr && rates ? rates[detectedFromCurr] : null) || exchangeRate || 1;
          const mapped = list
            .slice(0, 20)
            .map((item) => {
              const firstVar = Array.isArray(item.variations) ? item.variations[0] : null;
              const rawCost = Number(item.sale_price ?? firstVar?.sale_price ?? item.simple_price ?? 10);
              let rawSale = Number(firstVar?.suggested_price ?? item.suggested_price ?? rawCost * 2);
              if (item.suggested_price && item.suggested_price <= rawCost * 4.5) {
                rawSale = Number(item.suggested_price);
              }
              const isLocal = Boolean(dropiCurrency && dropiCurrency !== 'USD') || (rawSale > 150 && rate > 10);
              const costUSD = isLocal ? Number((rawCost / rate).toFixed(2)) : Number(rawCost.toFixed(2)) || 15;
              let suggestedUSD = isLocal ? Number((rawSale / rate).toFixed(2)) : Number(rawSale.toFixed(2)) || 30;
              // Guard against supplier price typos in Dropi (e.g. 5,436,106 Bs instead of 10,894 Bs)
              if (suggestedUSD > costUSD * 4.5 || suggestedUSD > 350) {
                suggestedUSD = Number((costUSD * 2.2).toFixed(2));
              }
              const stock = Number(item.stock || firstVar?.stock || 50);
              return {
                id: String(item.id),
                rawId: item.id,
                name: item.name || `Producto #${item.id}`,
                category: item.categories?.[0] || item.category?.name || 'Catálogo Dropi',
                providerCostUSD: costUSD,
                suggestedPriceUSD: Math.max(suggestedUSD, Number((costUSD + 5).toFixed(2))),
                stock,
                stockStatus: stock <= 10 ? 'critical' : stock <= 25 ? 'low' : 'healthy',
                avgReturnPct: 18,
                supplierSpeed: '24h despacho',
                weightKg: Number(item.weight || 0.5),
                imageUrl: item.imageUrl || null,
                type: Array.isArray(item.variations) && item.variations.length > 0 ? 'VARIABLE' : 'SIMPLE',
                variationId: firstVar?.id || null
              };
            })
            .filter((p) => p.providerCostUSD > 0.5 && p.providerCostUSD < 300);

          if (mapped.length > 0) {
            setProducts(mapped);
            setRadarProductId(mapped[0].id);
            setIsLiveProducts(true);
          }
        }
      })
      .catch(() => {});
  }, [mcpStatus.mode, mcpStatus.token]);

  function handleSelectCountry(code) {
    applyCountry(code, liveRates);
  }

  function handleMarkDispatched(orderId) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'DESPACHADO_SEGURO' } : o))
    );
  }

  function handleRescueOrder(orderId) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, rescued: true } : o))
    );
  }

  function handleSwapProduct(oldId, newId) {
    const replacement = CATALOG_PRODUCTS.find((p) => p.id === newId);
    if (!replacement) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.productId === oldId
          ? {
              ...o,
              productId: replacement.id,
              productName: replacement.name,
              providerCostUSD: replacement.providerCostUSD,
              salePriceUSD: replacement.suggestedPriceUSD
            }
          : o
      )
    );
  }

  const agencyPendingCount = orders.filter(
    (o) => o.status === 'EN_AGENCIA_SIN_RETIRO' && !o.rescued
  ).length;
  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        selectedCountry={selectedCountry}
        onSelectCountry={handleSelectCountry}
        exchangeRate={exchangeRate}
        onChangeRate={setExchangeRate}
        mcpStatus={mcpStatus}
        onOpenMcpModal={() => setMcpModalOpen(true)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-6 space-y-5">
        {/* Responsive Pill Navigation: horizontal scroll on mobile, wrap on desktop */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.id === 'agency' && agencyPendingCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white text-orange-600' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {agencyPendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Clear Plain-Language Description Card */}
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 sm:px-5">
          <h2 className="text-base font-bold text-slate-900">{currentTab.label}</h2>
          <p className="mt-1 text-xs text-slate-600">
            <strong className="text-slate-800">Qué hace:</strong> {currentTab.what}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            <strong className="text-orange-600">En qué te ayuda:</strong> {currentTab.helps}
          </p>
        </div>

        {activeTab === 'radar' && (
          <div key="radar" className="animate-fade-up">
            <CampaignRadar
              country={selectedCountry}
              exchangeRate={exchangeRate}
              initialProductId={radarProductId}
              products={products}
              isLiveProducts={isLiveProducts}
              mcpStatus={mcpStatus}
            />
          </div>
        )}
        {activeTab === 'winners' && (
          <div key="winners" className="animate-fade-up">
            <WinningProducts
              country={selectedCountry}
              exchangeRate={exchangeRate}
              products={products}
              isLiveProducts={isLiveProducts}
              onSimulateProduct={(id) => {
                setRadarProductId(id);
                setActiveTab('radar');
              }}
            />
          </div>
        )}
        {activeTab === 'shield' && (
          <div key="shield" className="animate-fade-up">
            <PreDispatchShield
              orders={orders}
              country={selectedCountry}
              exchangeRate={exchangeRate}
              cpaUSD={cpaUSD}
              onMarkDispatched={handleMarkDispatched}
              onSwapProduct={handleSwapProduct}
            />
          </div>
        )}
        {activeTab === 'agency' && (
          <div key="agency" className="animate-fade-up">
            <AgencyRescue
              orders={orders}
              country={selectedCountry}
              exchangeRate={exchangeRate}
              onRescueOrder={handleRescueOrder}
            />
          </div>
        )}
        {activeTab === 'impact' && (
          <div key="impact" className="animate-fade-up">
            <ImpactSimulator
              country={selectedCountry}
              exchangeRate={exchangeRate}
              cpaUSD={cpaUSD}
              onChangeCpa={setCpaUSD}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-3 text-center text-[11px] text-slate-400">
        DropiFlow · Asistente de entregas para vendedores Dropi
      </footer>

      <McpModal
        isOpen={mcpModalOpen}
        onClose={() => setMcpModalOpen(false)}
        mcpStatus={mcpStatus}
        onUpdateMcp={handleUpdateMcp}
      />

      <McpCopilot
        orders={orders}
        products={products}
        isLiveProducts={isLiveProducts}
        country={selectedCountry}
        exchangeRate={exchangeRate}
        mcpStatus={mcpStatus}
      />
    </div>
  );
}
