import React, { useState } from 'react';
import { Clock, Copy, Check, CheckCircle2, MessageSquare, Info } from 'lucide-react';
import { formatMoney } from '../data/dropiCountries';

export default function AgencyRescue({ orders, country, exchangeRate, onRescueOrder }) {
  const [activeId, setActiveId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const agencyOrders = orders.filter((o) => o.status === 'EN_AGENCIA_SIN_RETIRO');

  function buildRescueScript(order) {
    const city = country.cities[order.cityIndex] || country.cities[0];
    const totalMoney = formatMoney(order.salePriceUSD, country, exchangeRate);

    return `Hola, tu pedido *${order.id}* (${order.productName}) ya llegó a *${order.deliveryMode}* (${city.name}).\n\nGuía: *${order.trackingCode || 'En taquilla'}*\nLleva *${order.hoursInAgency} horas* esperando (a las 72h lo devuelven).\nTotal exacto a pagar: *${totalMoney.combined}*.\n\n¿Puedes pasar hoy a retirarlo?`;
  }

  function handleCopy(text, id) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
        <span>
          <strong>Cómo medimos el tiempo:</strong> cuando la transportadora cambia el pedido a <em>"En agencia"</em> en Dropi, contamos las horas desde ese cambio hasta que aparece como entregado.
        </span>
      </div>

      {agencyOrders.map((order) => {
        const pct = Math.min(100, Math.round((order.hoursInAgency / 72) * 100));
        const urgent = order.hoursInAgency >= 48;
        const totalMoney = formatMoney(order.salePriceUSD, country, exchangeRate);
        const script = buildRescueScript(order);

        return (
          <div
            key={order.id}
            className={`card-interactive rounded-2xl border bg-white p-4 sm:p-5 shadow-2xs ${
              order.rescued ? 'border-emerald-200' : urgent ? 'border-rose-200' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-orange-600">{order.id}</span>
                  <h3 className="text-sm font-semibold text-slate-900">{order.productName}</h3>
                  {order.rescued ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Recordatorio enviado
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        urgent ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <Clock className="h-3 w-3" /> {order.hoursInAgency}h sin retirar
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {order.deliveryMode} · Guía: <span className="font-medium text-slate-700">{order.trackingCode}</span>
                </p>
              </div>

              <div className="sm:text-right">
                <div className="text-sm font-bold text-slate-900">{totalMoney.usd}</div>
                {totalMoney.local && (
                  <div className="text-xs font-medium text-slate-500">{totalMoney.local}</div>
                )}
              </div>
            </div>

            <div className="mt-3.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    order.rescued ? 'bg-emerald-500' : urgent ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-1.5 flex flex-wrap justify-between gap-1 text-[11px] text-slate-400">
                <span>{order.agencyAlertReason}</span>
                <span>Límite: 72h</span>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                onClick={() => setActiveId(activeId === order.id ? null : order.id)}
                className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
                Ver mensaje
              </button>
              {!order.rescued && (
                <button
                  onClick={() => {
                    onRescueOrder(order.id);
                    setActiveId(order.id);
                  }}
                  className="flex-1 sm:flex-none rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 cursor-pointer"
                >
                  Enviar recordatorio
                </button>
              )}
            </div>

            {activeId === order.id && (
              <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Mensaje listo con monto en {country.localCurrency}
                  </span>
                  <button
                    onClick={() => handleCopy(script, order.id)}
                    className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {copiedId === order.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700">{script}</pre>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
