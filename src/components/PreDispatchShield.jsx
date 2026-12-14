import React, { useState } from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Copy,
  Check,
  PackageX,
  ArrowRightLeft
} from 'lucide-react';
import { evaluateOrderVerdict, CATALOG_PRODUCTS } from '../data/mockOperations';
import { formatMoney } from '../data/dropiCountries';

export default function PreDispatchShield({
  orders,
  country,
  exchangeRate,
  cpaUSD,
  onMarkDispatched,
  onSwapProduct
}) {
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [swappedAlert, setSwappedAlert] = useState(false);

  const pendingOrders = orders.filter((o) => o.status === 'PENDIENTE_DESPACHO');
  const criticalProducts = CATALOG_PRODUCTS.filter((p) => p.stockStatus === 'critical');

  function buildWhatsAppMessage(order, verdict) {
    const city = country.cities[order.cityIndex] || country.cities[0];
    const carrier = country.carriers.find((c) => c.name === order.carrierName) || country.carriers[0];
    const totalPrice = formatMoney(order.salePriceUSD, country, exchangeRate);
    const freightPrice = formatMoney(order.freightUSD, country, exchangeRate);

    if (verdict.level === 'RED') {
      return `Hola, te escribimos por tu pedido *${order.id}* (${order.productName}).\n\nPara enviarlo hoy a *${city.name}* por *${carrier.name}*, necesitamos que adelantes el costo del envío: *${freightPrice.combined}*.\n\nEl resto lo pagas al retirar. ¿Te paso los datos de pago?`;
    }

    return `Hola, confirmamos tu pedido *${order.id}*: *${order.productName}*.\n\nEnvío por *${carrier.name}* hacia *${city.name}*.\nTotal exacto a pagar al recibir: *${totalPrice.combined}*.\n\nResponde *SÍ CONFIRMO* para enviarlo hoy.`;
  }

  function handleCopy(text, id) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function getPlainVerdict(level) {
    if (level === 'GREEN') return 'Listo para enviar';
    if (level === 'YELLOW') return 'Confirmar por WhatsApp';
    return 'Pedir adelanto de envío';
  }

  return (
    <div className="space-y-4">
      {/* Low Stock Alert */}
      {criticalProducts.length > 0 && !swappedAlert && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <PackageX className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            <div className="text-xs text-slate-700">
              <span className="font-semibold text-rose-700">Pocas unidades (quedan 9):</span>{' '}
              {criticalProducts[0].name}. Cámbialo por otro proveedor con inventario para no cancelar ventas.
            </div>
          </div>
          <button
            onClick={() => {
              onSwapProduct(criticalProducts[0].id, 'DRP-7790');
              setSwappedAlert(true);
            }}
            className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Cambiar a proveedor con 310 uds
          </button>
        </div>
      )}

      {swappedAlert && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Listo: cambiamos tus pedidos pendientes al proveedor con 310 unidades disponibles.
        </div>
      )}

      {/* Order Cards */}
      <div className="space-y-3">
        {pendingOrders.map((order) => {
          const verdict = evaluateOrderVerdict(order, cpaUSD);
          const city = country.cities[order.cityIndex] || country.cities[0];
          const saleMoney = formatMoney(order.salePriceUSD, country, exchangeRate);
          const netMoney = formatMoney(verdict.expectedNetUSD, country, exchangeRate);
          const waMsg = buildWhatsAppMessage(order, verdict);

          const badgeStyle =
            verdict.level === 'GREEN'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : verdict.level === 'YELLOW'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-rose-50 text-rose-700 border-rose-200';

          return (
            <div
              key={order.id}
              className="card-interactive rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-orange-600">{order.id}</span>
                    <h3 className="text-sm font-semibold text-slate-900">{order.productName}</h3>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}>
                      {getPlainVerdict(verdict.level)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {city.name} · Envío por {order.carrierName}
                  </p>
                </div>

                <div className="sm:text-right">
                  <div className="text-sm font-bold text-slate-900">{saleMoney.usd}</div>
                  {saleMoney.local && (
                    <div className="text-xs font-medium text-slate-500">{saleMoney.local}</div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-400">Historial del comprador</span>
                    <span className="font-semibold text-slate-800">
                      {order.fingerprint.buyerType} · {order.fingerprint.deliveryProb}% suele recibir
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">Ganancia estimada</span>
                    <span
                      className={`font-semibold ${
                        verdict.expectedNetUSD >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {verdict.expectedNetUSD >= 0 ? '+' : ''}
                      {netMoney.usd}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setSelectedOrder(selectedOrder === order.id ? null : order.id)}
                    className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                    Mensaje WhatsApp
                  </button>
                  {verdict.level !== 'RED' && (
                    <button
                      onClick={() => onMarkDispatched(order.id)}
                      className="flex-1 sm:flex-none rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 cursor-pointer"
                    >
                      Aprobar envío
                    </button>
                  )}
                </div>
              </div>

              {selectedOrder === order.id && (
                <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Mensaje listo con monto en {country.localCurrency}
                    </span>
                    <button
                      onClick={() => handleCopy(waMsg, order.id)}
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
                  <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700">{waMsg}</pre>
                </div>
              )}
            </div>
          );
        })}

        {pendingOrders.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
            No tienes pedidos pendientes por revisar.
          </div>
        )}
      </div>
    </div>
  );
}
