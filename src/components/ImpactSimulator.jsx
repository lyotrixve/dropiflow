import React, { useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { formatMoney } from '../data/dropiCountries';

export default function ImpactSimulator({ country, exchangeRate, cpaUSD, onChangeCpa }) {
  const [monthlyOrders, setMonthlyOrders] = useState(300);
  const [currentReturnPct, setCurrentReturnPct] = useState(28);
  const [avgOrderProfitUSD, setAvgOrderProfitUSD] = useState(14);
  const avgFreightUSD = 5.4;

  const improvedReturnPct = Math.max(8, Math.round(currentReturnPct * 0.58));

  const currentDelivered = Math.round(monthlyOrders * (1 - currentReturnPct / 100));
  const currentReturned = monthlyOrders - currentDelivered;
  const currentNetUSD =
    currentDelivered * avgOrderProfitUSD - currentReturned * (avgFreightUSD * 1.85 + cpaUSD);

  const improvedDelivered = Math.round(monthlyOrders * (1 - improvedReturnPct / 100));
  const improvedReturned = monthlyOrders - improvedDelivered;
  const improvedNetUSD =
    improvedDelivered * avgOrderProfitUSD - improvedReturned * (avgFreightUSD * 1.85 + cpaUSD);

  const extraDelivered = improvedDelivered - currentDelivered;
  const netGainUSD = improvedNetUSD - currentNetUSD;
  const netGainMoney = formatMoney(netGainUSD, country, exchangeRate);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <h3 className="mb-4 text-sm font-bold text-slate-900">
          Mueve los controles según tus ventas del mes
        </h3>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Pedidos al mes</span>
              <span className="font-bold text-slate-900">{monthlyOrders}</span>
            </div>
            <input
              type="range"
              min="50"
              max="2000"
              step="50"
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Devoluciones hoy</span>
              <span className="font-bold text-rose-600">{currentReturnPct}%</span>
            </div>
            <input
              type="range"
              min="12"
              max="45"
              step="1"
              value={currentReturnPct}
              onChange={(e) => setCurrentReturnPct(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Publicidad por venta</span>
              <span className="font-bold text-slate-900">${cpaUSD}</span>
            </div>
            <input
              type="range"
              min="2"
              max="15"
              step="0.5"
              value={cpaUSD}
              onChange={(e) => onChangeCpa(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Ganancia por entrega</span>
              <span className="font-bold text-emerald-600">${avgOrderProfitUSD}</span>
            </div>
            <input
              type="range"
              min="6"
              max="35"
              step="1"
              value={avgOrderProfitUSD}
              onChange={(e) => setAvgOrderProfitUSD(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="text-xs text-slate-500">Sin DropiFlow</div>
          <div className="mt-1.5 text-xl font-bold text-slate-900">{currentDelivered} entregas</div>
          <div className="mt-1 text-xs text-rose-600">{currentReturned} paquetes devueltos</div>
          <div className="mt-2 text-xs font-semibold text-slate-600">
            Ganancia libre: ${currentNetUSD.toFixed(0)} USD/mes
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs">
          <div className="text-xs font-medium text-emerald-700">Con DropiFlow</div>
          <div className="mt-1.5 text-xl font-bold text-slate-900">{improvedDelivered} entregas</div>
          <div className="mt-1 text-xs text-emerald-600">
            Devoluciones bajan a {improvedReturnPct}%
          </div>
          <div className="mt-2 text-xs font-semibold text-emerald-700">
            Ganancia libre: ${improvedNetUSD.toFixed(0)} USD/mes
          </div>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-5 shadow-2xs">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700">
            <PackageCheck className="h-4 w-4" />
            Dinero que recuperas
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">+{extraDelivered} entregas</div>
          <div className="mt-1 text-sm font-bold text-orange-600">+{netGainMoney.usd} / mes</div>
          {netGainMoney.local && (
            <div className="text-xs font-medium text-slate-600">{netGainMoney.local} / mes</div>
          )}
        </div>
      </div>
    </div>
  );
}
