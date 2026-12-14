import React, { useState } from 'react';
import { Flame, ArrowRight, PackageCheck, Clock, Package } from 'lucide-react';
import { CATALOG_PRODUCTS } from '../data/mockOperations';
import { formatMoney } from '../data/dropiCountries';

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

export default function WinningProducts({
  country,
  exchangeRate,
  products = CATALOG_PRODUCTS,
  isLiveProducts = false,
  onSimulateProduct
}) {
  const [category, setCategory] = useState('Todas');
  const avgFreight = country.carriers[0]?.baseFreightUSD || 5.0;
  const activeList = products.length > 0 ? products : CATALOG_PRODUCTS;
  const categories = ['Todas', ...new Set(activeList.map((p) => p.category))];

  const ranked = activeList
    .filter((p) => category === 'Todas' || p.category === category)
    .map((p) => {
      const { total, marginUSD } = scoreProduct(p, avgFreight);
      return { ...p, score: total, marginUSD };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {isLiveProducts && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Catálogo real de tu cuenta Dropi
          </span>
        )}
      </div>

      {/* Ranked Products */}
      <div className="space-y-3">
        {ranked.map((product, idx) => {
          const sellMoney = formatMoney(product.suggestedPriceUSD, country, exchangeRate);
          const marginMoney = formatMoney(product.marginUSD, country, exchangeRate);
          const isTop = idx === 0;
          const lowStock = product.stockStatus === 'critical';

          return (
            <div
              key={product.id}
              className={`card-interactive rounded-2xl border bg-white p-4 sm:p-5 shadow-2xs ${
                isTop ? 'border-orange-300 ring-1 ring-orange-100' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                      <Package className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-600">
                        <Flame className="h-3 w-3" /> {product.score}/100
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{product.name}</h3>
                      {isTop && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Mejor opción hoy
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {product.category} · Costo proveedor: ${product.providerCostUSD.toFixed(2)} USD
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="text-xs text-slate-400">Precio sugerido</div>
                  <div className="text-sm font-bold text-slate-900">{sellMoney.usd}</div>
                  {sellMoney.local && (
                    <div className="text-xs font-medium text-slate-500">{sellMoney.local}</div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-400">Ganancia libre est.</span>
                    <span className="font-bold text-emerald-600">+{marginMoney.usd}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">Inventario</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        lowStock ? 'text-rose-600' : 'text-slate-800'
                      }`}
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      {product.stock} uds
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">Despacho</span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {product.supplierSpeed}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onSimulateProduct(product.id)}
                  className="flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 cursor-pointer"
                >
                  Calcular envío y anuncios
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
