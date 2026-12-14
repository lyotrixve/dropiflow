// Multi-country & multi-currency configuration for all Dropi LATAM markets

export const DROPI_COUNTRIES = [
  {
    code: 'VE',
    name: 'Venezuela',
    flag: '🇻🇪',
    baseCurrency: 'USD',
    localCurrency: 'VES',
    localSymbol: 'Bs.',
    defaultRateToUSD: 49.5, // Editable reference rate (e.g. BCV)
    rateLabel: 'Tasa BCV (Bs/USD)',
    hasDualCurrency: true,
    deliveryModel: 'agency_first', // Mostly agency pickup (Zoom/MRW/Tealca)
    carriers: [
      { id: 'zoom', name: 'Zoom', avgDays: '2-3 días', codFeePct: 3.5, baseFreightUSD: 5.5, agencyPickup: true },
      { id: 'mrw', name: 'MRW', avgDays: '2-4 días', codFeePct: 3.0, baseFreightUSD: 4.8, agencyPickup: true },
      { id: 'tealca', name: 'Tealca', avgDays: '2-3 días', codFeePct: 3.8, baseFreightUSD: 5.9, agencyPickup: true },
      { id: 'domesa', name: 'Domesa', avgDays: '3-5 días', codFeePct: 3.2, baseFreightUSD: 5.2, agencyPickup: true }
    ],
    cities: [
      { name: 'Caracas (Chacao / Altamira)', returnRisk: 14, agency: 'Zoom Altamira / MRW Chacao' },
      { name: 'Valencia (Naguanagua / Centro)', returnRisk: 18, agency: 'Tealca Naguanagua / Zoom Av. Bolívar' },
      { name: 'Maracaibo (Bella Vista / Delicias)', returnRisk: 24, agency: 'MRW 5 de Julio / Zoom Delicias' },
      { name: 'Barquisimeto (Este / Centro)', returnRisk: 21, agency: 'Tealca Av. Lara / MRW Centro' },
      { name: 'Puerto La Cruz / Lechería', returnRisk: 26, agency: 'Zoom Lechería / MRW PLC' },
      { name: 'Mérida / San Cristóbal', returnRisk: 31, agency: 'Tealca Viaducto / Zoom Barrio Obrero' }
    ]
  },
  {
    code: 'CO',
    name: 'Colombia',
    flag: '🇨🇴',
    baseCurrency: 'USD',
    localCurrency: 'COP',
    localSymbol: '$',
    defaultRateToUSD: 4350,
    rateLabel: 'TRM (COP/USD)',
    hasDualCurrency: true,
    deliveryModel: 'door_and_agency',
    carriers: [
      { id: 'servientrega', name: 'Servientrega', avgDays: '2-3 días', codFeePct: 4.0, baseFreightUSD: 4.2, agencyPickup: false },
      { id: 'interrapidisimo', name: 'Interrapidísimo', avgDays: '2-4 días', codFeePct: 3.8, baseFreightUSD: 3.9, agencyPickup: true },
      { id: 'coordinadora', name: 'Coordinadora', avgDays: '2-3 días', codFeePct: 4.2, baseFreightUSD: 4.4, agencyPickup: false },
      { id: 'envia', name: 'Envía', avgDays: '3-4 días', codFeePct: 3.7, baseFreightUSD: 3.8, agencyPickup: false }
    ],
    cities: [
      { name: 'Bogotá D.C.', returnRisk: 16, agency: 'Domicilio / Punto Inter' },
      { name: 'Medellín / Valle de Aburrá', returnRisk: 15, agency: 'Domicilio / Punto Inter' },
      { name: 'Cali', returnRisk: 22, agency: 'Domicilio / Servientrega' },
      { name: 'Barranquilla / Cartagena', returnRisk: 28, agency: 'Domicilio / Punto Inter' }
    ]
  },
  {
    code: 'MX',
    name: 'México',
    flag: '🇲🇽',
    baseCurrency: 'USD',
    localCurrency: 'MXN',
    localSymbol: 'MX$',
    defaultRateToUSD: 20.1,
    rateLabel: 'Tipo cambio (MXN/USD)',
    hasDualCurrency: true,
    deliveryModel: 'door_and_agency',
    carriers: [
      { id: 'estafeta', name: 'Estafeta', avgDays: '2-4 días', codFeePct: 4.5, baseFreightUSD: 6.2, agencyPickup: true },
      { id: 'ampm', name: 'AMPM', avgDays: '1-3 días', codFeePct: 4.0, baseFreightUSD: 5.5, agencyPickup: false },
      { id: '99minutos', name: '99 Minutos', avgDays: '1-2 días', codFeePct: 4.2, baseFreightUSD: 5.8, agencyPickup: false }
    ],
    cities: [
      { name: 'CDMX / Área Metropolitana', returnRisk: 15, agency: 'Domicilio / Estafeta' },
      { name: 'Guadalajara', returnRisk: 18, agency: 'Domicilio / Estafeta' },
      { name: 'Monterrey', returnRisk: 17, agency: 'Domicilio / AMPM' },
      { name: 'Puebla / Mérida', returnRisk: 24, agency: 'Domicilio / Sucursal' }
    ]
  },
  {
    code: 'EC',
    name: 'Ecuador',
    flag: '🇪🇨',
    baseCurrency: 'USD',
    localCurrency: 'USD',
    localSymbol: '$',
    defaultRateToUSD: 1,
    rateLabel: 'Dolarizado (USD)',
    hasDualCurrency: false,
    deliveryModel: 'door_and_agency',
    carriers: [
      { id: 'servientrega_ec', name: 'Servientrega EC', avgDays: '2-3 días', codFeePct: 4.0, baseFreightUSD: 4.5, agencyPickup: true },
      { id: 'urbano', name: 'Urbano', avgDays: '2-4 días', codFeePct: 3.8, baseFreightUSD: 4.2, agencyPickup: false }
    ],
    cities: [
      { name: 'Quito', returnRisk: 16, agency: 'Domicilio / Agencia Servientrega' },
      { name: 'Guayaquil', returnRisk: 22, agency: 'Domicilio / Agencia Servientrega' },
      { name: 'Cuenca', returnRisk: 18, agency: 'Domicilio / Agencia' }
    ]
  },
  {
    code: 'PE',
    name: 'Perú',
    flag: '🇵🇪',
    baseCurrency: 'USD',
    localCurrency: 'PEN',
    localSymbol: 'S/',
    defaultRateToUSD: 3.75,
    rateLabel: 'Tipo cambio (PEN/USD)',
    hasDualCurrency: true,
    deliveryModel: 'door_and_agency',
    carriers: [
      { id: 'olva', name: 'Olva Courier', avgDays: '2-4 días', codFeePct: 3.8, baseFreightUSD: 4.4, agencyPickup: true },
      { id: 'shalom', name: 'Shalom', avgDays: '2-3 días', codFeePct: 3.2, baseFreightUSD: 3.6, agencyPickup: true }
    ],
    cities: [
      { name: 'Lima Metropolitana', returnRisk: 16, agency: 'Domicilio / Shalom' },
      { name: 'Arequipa', returnRisk: 20, agency: 'Agencia Shalom / Olva' },
      { name: 'Trujillo', returnRisk: 23, agency: 'Agencia Shalom / Olva' }
    ]
  },
  {
    code: 'CL',
    name: 'Chile',
    flag: '🇨🇱',
    baseCurrency: 'USD',
    localCurrency: 'CLP',
    localSymbol: 'CLP$',
    defaultRateToUSD: 975,
    rateLabel: 'Tipo cambio (CLP/USD)',
    hasDualCurrency: true,
    deliveryModel: 'door_and_agency',
    carriers: [
      { id: 'blue', name: 'Blue Express', avgDays: '2-3 días', codFeePct: 4.0, baseFreightUSD: 5.0, agencyPickup: true },
      { id: 'starken', name: 'Starken', avgDays: '2-4 días', codFeePct: 3.9, baseFreightUSD: 4.8, agencyPickup: true }
    ],
    cities: [
      { name: 'Santiago (RM)', returnRisk: 14, agency: 'Domicilio / Punto Blue' },
      { name: 'Valparaíso / Viña', returnRisk: 19, agency: 'Domicilio / Starken' },
      { name: 'Concepción', returnRisk: 22, agency: 'Sucursal Starken' }
    ]
  }
];

export function formatMoney(usdAmount, country, exchangeRate) {
  const usdFormatted = `$${usdAmount.toFixed(2)} USD`;
  if (!country.hasDualCurrency) {
    return { usd: usdFormatted, local: null, combined: usdFormatted };
  }
  const localVal = usdAmount * exchangeRate;
  const decimals = exchangeRate >= 100 ? 0 : 2;
  const localFormatted = `${country.localSymbol} ${localVal.toLocaleString('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
  return {
    usd: usdFormatted,
    local: localFormatted,
    combined: `${usdFormatted} (${localFormatted})`
  };
}
