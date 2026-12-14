import React, { useState, useEffect } from 'react';
import { Truck, TrendingUp, Loader2, Package, AlertCircle } from 'lucide-react';
import { CATALOG_PRODUCTS } from '../data/mockOperations';
import { formatMoney } from '../data/dropiCountries';

function computeCityRow(cityLabel, returnRisk, carrierQuotes, productCostUSD, salePriceUSD) {
  const evaluated = carrierQuotes
    .map((q) => {
      const marginBeforeAds = Number((salePriceUSD - productCostUSD - q.freightUSD - q.codFeeUSD).toFixed(2));
      const pDeliver = 1 - returnRisk / 100;
      const pReturn = returnRisk / 100;
      const maxCpa = Number((pDeliver * marginBeforeAds - pReturn * q.freightUSD * 1.85).toFixed(2));
      return { ...q, marginBeforeAds, maxCpa };
    })
    .sort((a, b) => b.maxCpa - a.maxCpa);

  return {
    cityLabel,
    returnRisk,
    best: evaluated[0],
    allCarriersCount: evaluated.length
  };
}

export default function CampaignRadar({
  country,
  exchangeRate,
  initialProductId,
  products = CATALOG_PRODUCTS,
  isLiveProducts = false,
  mcpStatus = { mode: 'simulation', token: '' }
}) {
  const activeProducts = products.length > 0 ? products : CATALOG_PRODUCTS;
  const [productId, setProductId] = useState(initialProductId || activeProducts[0].id);
  const [salePriceUSD, setSalePriceUSD] = useState(() => {
    const p = activeProducts.find((item) => item.id === (initialProductId || activeProducts[0].id));
    return p ? p.suggestedPriceUSD : activeProducts[0].suggestedPriceUSD;
  });

  const [liveRows, setLiveRows] = useState(null);
  const [unavailableCities, setUnavailableCities] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!initialProductId) return;
    setProductId(initialProductId);
    const p = activeProducts.find((item) => item.id === initialProductId);
    if (p) setSalePriceUSD(p.suggestedPriceUSD);
  }, [initialProductId, activeProducts]);

  const product = activeProducts.find((p) => p.id === productId) || activeProducts[0];

  function handleSelectProduct(id) {
    setProductId(id);
    const p = activeProducts.find((item) => item.id === id);
    if (p) setSalePriceUSD(p.suggestedPriceUSD);
  }

  // Automatically fetch live quotes for ALL country cities whenever product, country, or price changes
  useEffect(() => {
    if (mcpStatus.mode !== 'live' || !mcpStatus.token) {
      setLiveRows(null);
      setUnavailableCities([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const localUnitPrice = country.hasDualCurrency
          ? Math.round(salePriceUSD * exchangeRate)
          : Number(salePriceUSD.toFixed(2));

        const res = await fetch('/api/mcp/live-quote-matrix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bearerToken: mcpStatus.token,
            cities: country.cities,
            product,
            priceLocal: localUnitPrice,
            cash_on_delivery: true
          })
        });
        const data = await res.json();
        if (cancelled) return;

        if (data?.ok && Array.isArray(data.matrix)) {
          const available = [];
          const missing = [];

          for (const entry of data.matrix) {
            if (!entry.available || !entry.quotes?.length) {
              missing.push(entry.dropiCityName || entry.cityLabel.split('(')[0].trim());
              continue;
            }
            const normalizedCarriers = entry.quotes.map((q, i) => {
              const rawCost = Number(q.shipping_cost || 0);
              const freightUSD =
                country.hasDualCurrency && exchangeRate > 10 && rawCost > 100
                  ? Number((rawCost / exchangeRate).toFixed(2))
                  : Number(rawCost.toFixed(2));
              return {
                id: `live-${i}`,
                name: q.carrier || `Transportadora ${i + 1}`,
                avgDays: q.trajectory || '2-4 días',
                freightUSD,
                codFeeUSD: Number(((salePriceUSD * 3.5) / 100).toFixed(2))
              };
            });
            available.push(
              computeCityRow(
                entry.dropiCityName || entry.cityLabel,
                entry.returnRisk,
                normalizedCarriers,
                product.providerCostUSD,
                salePriceUSD
              )
            );
          }

          setLiveRows(available.sort((a, b) => b.best.maxCpa - a.best.maxCpa));
          setUnavailableCities(missing);
        }
      } catch {
        if (!cancelled) {
          setLiveRows(null);
          setUnavailableCities([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mcpStatus.mode, mcpStatus.token, product.id, country.code, salePriceUSD, exchangeRate]);

  // Simulated fallback rows when not connected or when Dropi has 0 active carrier quotes
  const simulatedRows = country.cities
    .map((city) => {
      const weightSurcharge = Math.max(0, product.weightKg - 0.5) * 1.4;
      const carriers = country.carriers.map((c) => ({
        ...c,
        freightUSD: Number((c.baseFreightUSD + weightSurcharge).toFixed(2)),
        codFeeUSD: Number(((salePriceUSD * c.codFeePct) / 100).toFixed(2))
      }));
      return computeCityRow(city.name, city.returnRisk, carriers, product.providerCostUSD, salePriceUSD);
    })
    .sort((a, b) => b.best.maxCpa - a.best.maxCpa);

  const showingLive = Boolean(liveRows && liveRows.length > 0);
  const rows = showingLive ? liveRows : simulatedRows;
  const bestRoute = rows[0];
  const saleMoney = formatMoney(salePriceUSD, country, exchangeRate);
  const cpaMoney = formatMoney(Math.max(0, bestRoute.best.maxCpa), country, exchangeRate);

  return (
    <div className="space-y-4">
      {/* Simple 2-Field Selector (No city picker, no manual button) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
              <Package className="h-6 w-6" />
            </div>
          )}

          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>Producto a evaluar</span>
                {isLiveProducts && (
                  <span className="text-[10px] font-semibold text-emerald-600">Cuenta real</span>
                )}
              </label>
              <select
                value={productId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-orange-500"
              >
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Costo: ${p.providerCostUSD})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Tu precio de venta USD {saleMoney.local ? `(${saleMoney.local})` : ''}
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={salePriceUSD}
                onChange={(e) => setSalePriceUSD(parseFloat(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Auto Status Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
          {loading ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-orange-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Consultando automáticamente todas las ciudades en Dropi...
            </span>
          ) : showingLive ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Mostrando {rows.length} ciudades con cobertura real en tu cuenta Dropi.
            </span>
          ) : mcpStatus.mode === 'live' ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <AlertCircle className="h-3.5 w-3.5" />
              Dropi no devolvió transportadoras activas para este producto; mostrando referencia estimada.
            </span>
          ) : (
            <span className="text-slate-500">
              Mostrando todas las ciudades de {country.name} automáticamente (Modo de prueba).
            </span>
          )}
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Truck className="h-4 w-4 text-orange-500" />
            Ciudad más rentable hoy
          </div>
          <div className="mt-1 text-base font-bold text-slate-900">{bestRoute.cityLabel}</div>
          <div className="text-xs text-slate-500">
            Mejor envío: {bestRoute.best.name} (${bestRoute.best.freightUSD.toFixed(2)} USD)
          </div>
        </div>

        <div className="card-interactive rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <TrendingUp className="h-4 w-4" />
            Tope máximo en publicidad
          </div>
          <div className="mt-1 text-lg font-bold text-emerald-700">
            {bestRoute.best.maxCpa > 0 ? cpaMoney.usd : 'No da ganancia'}
          </div>
          <div className="text-xs text-emerald-600">
            {bestRoute.best.maxCpa > 0
              ? 'Máximo que puedes pagar por venta en esta ciudad'
              : 'Sube el precio de venta para cubrir costos'}
          </div>
        </div>
      </div>

      {/* All Available Cities: Mobile Cards */}
      <div className="space-y-2.5 sm:hidden">
        {rows.map((row, idx) => (
          <div
            key={row.cityLabel}
            className={`card-interactive rounded-2xl border p-4 ${
              idx === 0 ? 'border-orange-200 bg-orange-50/40' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">{row.cityLabel}</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                {row.best.name}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div className="text-slate-500">
                Envío: <span className="font-medium text-slate-800">${row.best.freightUSD.toFixed(2)}</span>
              </div>
              <div className="text-slate-500">
                Ganancia libre:{' '}
                <span className="font-medium text-slate-800">${row.best.marginBeforeAds.toFixed(2)}</span>
              </div>
              <div className="text-slate-500">
                Devolución: <span className="font-medium text-slate-800">{row.returnRisk}%</span>
              </div>
              <div className="text-slate-500">
                Tope anuncios:{' '}
                <span className={`font-bold ${row.best.maxCpa > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  ${row.best.maxCpa.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* All Available Cities: Desktop Table */}
      <div className="hidden sm:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Ciudad disponible</th>
              <th className="px-5 py-3">Mejor envío</th>
              <th className="px-5 py-3">Costo envío</th>
              <th className="px-5 py-3">Ganancia antes de anuncios</th>
              <th className="px-5 py-3">Máximo en publicidad</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, idx) => (
              <tr key={row.cityLabel} className={`transition hover:bg-slate-50/70 ${idx === 0 ? 'bg-orange-50/40' : ''}`}>
                <td className="px-5 py-3 font-semibold text-slate-900">
                  {row.cityLabel}
                  {idx === 0 && (
                    <span className="ml-2 rounded-md bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                      Más rentable
                    </span>
                  )}
                </td>
                <td className="px-5 py-3 text-slate-700">{row.best.name}</td>
                <td className="px-5 py-3 text-slate-700">${row.best.freightUSD.toFixed(2)}</td>
                <td className="px-5 py-3 text-slate-700">${row.best.marginBeforeAds.toFixed(2)}</td>
                <td
                  className={`px-5 py-3 font-bold ${
                    row.best.maxCpa > 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  ${row.best.maxCpa.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {unavailableCities.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
          <strong>Sin cobertura en Dropi para este producto:</strong> {unavailableCities.join(', ')}.
        </div>
      )}
    </div>
  );
}
