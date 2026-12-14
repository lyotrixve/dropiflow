import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, ChevronDown, Check } from 'lucide-react';
import { DROPI_COUNTRIES } from '../data/dropiCountries';

const COUNTRY_BADGES = {
  VE: 'bg-amber-100 text-amber-800 border-amber-200',
  CO: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  MX: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  EC: 'bg-sky-100 text-sky-800 border-sky-200',
  PE: 'bg-rose-100 text-rose-800 border-rose-200',
  CL: 'bg-indigo-100 text-indigo-800 border-indigo-200'
};

export default function TopBar({
  selectedCountry,
  onSelectCountry,
  exchangeRate,
  onChangeRate,
  mcpStatus,
  onOpenMcpModal
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        {/* Row 1 on mobile: Brand + Connection Status */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">DropiFlow</h1>
              <p className="text-[11px] text-slate-500">Menos devoluciones · Más entregas</p>
            </div>
          </div>

          <button
            onClick={onOpenMcpModal}
            className="flex sm:hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                mcpStatus.mode === 'live' ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {mcpStatus.mode === 'live' ? 'Conectado' : 'Prueba'}
          </button>
        </div>

        {/* Row 2 on mobile: Equal-width Country + Rate grid; single row on desktop */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          {/* Custom Country Selector */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold ${
                    COUNTRY_BADGES[selectedCountry.code] || 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {selectedCountry.code}
                </span>
                <span className="truncate">{selectedCountry.name}</span>
                <span className="hidden sm:inline text-[11px] font-normal text-slate-400">
                  ({selectedCountry.localCurrency})
                </span>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="animate-pop-in absolute left-0 sm:right-0 sm:left-auto mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl z-40">
                {DROPI_COUNTRIES.map((c) => {
                  const active = c.code === selectedCountry.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        onSelectCountry(c.code);
                        setDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition cursor-pointer ${
                        active
                          ? 'bg-orange-50 text-orange-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-5 w-6 items-center justify-center rounded-md border text-[10px] font-bold ${
                            COUNTRY_BADGES[c.code] || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {c.code}
                        </span>
                        <span>{c.name}</span>
                        <span className="text-[11px] text-slate-400">{c.localCurrency}</span>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 text-orange-600" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Exchange rate */}
          {selectedCountry.hasDualCurrency && (
            <div className="flex items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <span className="truncate text-[11px] font-medium text-slate-500">
                {selectedCountry.code === 'VE' ? 'BCV:' : `${selectedCountry.localCurrency}:`}
              </span>
              <input
                type="number"
                step="any"
                min="0.01"
                value={exchangeRate}
                onChange={(e) => onChangeRate(parseFloat(e.target.value) || 1)}
                className="w-16 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-right text-xs font-bold text-slate-800 outline-none focus:border-orange-500"
              />
            </div>
          )}

          {/* Desktop Account Status */}
          <button
            onClick={onOpenMcpModal}
            className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                mcpStatus.mode === 'live' ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {mcpStatus.mode === 'live' ? 'Dropi conectado' : 'Modo de prueba'}
          </button>
        </div>
      </div>
    </header>
  );
}
