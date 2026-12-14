// Anonymized operational dataset (no PII: no real names, phones, or addresses)
// Used in declared Simulation Mode when Dropi OAuth token is not connected.

export const CATALOG_PRODUCTS = [
  {
    id: 'DRP-4012',
    name: 'Mini Proyector Portátil HD WiFi',
    category: 'Tecnología',
    providerCostUSD: 24.0,
    suggestedPriceUSD: 54.0,
    stock: 142,
    stockStatus: 'healthy',
    avgReturnPct: 16,
    supplierSpeed: '24h despacho',
    weightKg: 0.75
  },
  {
    id: 'DRP-7729',
    name: 'Corrector de Postura Inteligente con Sensor',
    category: 'Salud y Bienestar',
    providerCostUSD: 8.5,
    suggestedPriceUSD: 26.0,
    stock: 9,
    stockStatus: 'critical',
    avgReturnPct: 24,
    supplierSpeed: '48-72h despacho',
    weightKg: 0.3,
    replacementId: 'DRP-7790'
  },
  {
    id: 'DRP-7790',
    name: 'Corrector Postura Magnético Pro (Stock Alto)',
    category: 'Salud y Bienestar',
    providerCostUSD: 9.0,
    suggestedPriceUSD: 27.5,
    stock: 310,
    stockStatus: 'healthy',
    avgReturnPct: 15,
    supplierSpeed: '24h despacho',
    weightKg: 0.32
  },
  {
    id: 'DRP-5518',
    name: 'Kit Cepillo Alisador Iónico 3 en 1',
    category: 'Belleza',
    providerCostUSD: 11.2,
    suggestedPriceUSD: 32.0,
    stock: 18,
    stockStatus: 'low',
    avgReturnPct: 19,
    supplierSpeed: '24h despacho',
    weightKg: 0.55
  },
  {
    id: 'DRP-9021',
    name: 'Aspiradora Inalámbrica Auto 12000Pa',
    category: 'Automotriz',
    providerCostUSD: 13.5,
    suggestedPriceUSD: 36.0,
    stock: 86,
    stockStatus: 'healthy',
    avgReturnPct: 21,
    supplierSpeed: '24h despacho',
    weightKg: 0.65
  }
];

export const INITIAL_ORDERS = [
  {
    id: 'ORD-9041',
    productId: 'DRP-4012',
    productName: 'Mini Proyector Portátil HD WiFi',
    salePriceUSD: 54.0,
    providerCostUSD: 24.0,
    freightUSD: 5.5,
    cityIndex: 0,
    carrierName: 'Zoom',
    deliveryMode: 'Agencia Zoom Altamira',
    fingerprint: {
      buyerType: 'Recurrente',
      riskLabel: 'Confiable',
      deliveryProb: 88,
      returnProb: 12
    },
    status: 'PENDIENTE_DESPACHO',
    hoursInAgency: 0,
    rescued: false
  },
  {
    id: 'ORD-9042',
    productId: 'DRP-5518',
    productName: 'Kit Cepillo Alisador Iónico 3 en 1',
    salePriceUSD: 32.0,
    providerCostUSD: 11.2,
    freightUSD: 5.9,
    cityIndex: 2,
    carrierName: 'MRW',
    deliveryMode: 'Agencia MRW 5 de Julio',
    fingerprint: {
      buyerType: 'Esporádico',
      riskLabel: 'Probable',
      deliveryProb: 52,
      returnProb: 48
    },
    status: 'PENDIENTE_DESPACHO',
    hoursInAgency: 0,
    rescued: false
  },
  {
    id: 'ORD-9043',
    productId: 'DRP-7729',
    productName: 'Corrector de Postura Inteligente con Sensor',
    salePriceUSD: 26.0,
    providerCostUSD: 8.5,
    freightUSD: 5.9,
    cityIndex: 5,
    carrierName: 'Tealca',
    deliveryMode: 'Agencia Tealca Viaducto',
    fingerprint: {
      buyerType: 'Nuevo / Sin historial',
      riskLabel: 'Alto Riesgo',
      deliveryProb: 31,
      returnProb: 69
    },
    status: 'PENDIENTE_DESPACHO',
    hoursInAgency: 0,
    rescued: false
  },
  {
    id: 'ORD-8910',
    productId: 'DRP-9021',
    productName: 'Aspiradora Inalámbrica Auto 12000Pa',
    salePriceUSD: 36.0,
    providerCostUSD: 13.5,
    freightUSD: 4.8,
    cityIndex: 1,
    carrierName: 'Tealca',
    deliveryMode: 'Agencia Tealca Naguanagua',
    fingerprint: {
      buyerType: 'Esporádico',
      riskLabel: 'Probable',
      deliveryProb: 64,
      returnProb: 36
    },
    status: 'EN_AGENCIA_SIN_RETIRO',
    hoursInAgency: 68, // Critical: close to return window (72-96h)
    trackingCode: 'TLC-78412-VE',
    agencyAlertReason: '68h en taquilla sin retirar (límite 72h antes de devolución)',
    rescued: false
  },
  {
    id: 'ORD-8915',
    productId: 'DRP-4012',
    productName: 'Mini Proyector Portátil HD WiFi',
    salePriceUSD: 54.0,
    providerCostUSD: 24.0,
    freightUSD: 5.5,
    cityIndex: 2,
    carrierName: 'Zoom',
    deliveryMode: 'Agencia Zoom Delicias',
    fingerprint: {
      buyerType: 'Recurrente',
      riskLabel: 'Confiable',
      deliveryProb: 81,
      returnProb: 19
    },
    status: 'EN_AGENCIA_SIN_RETIRO',
    hoursInAgency: 42,
    trackingCode: 'ZM-99301-VE',
    agencyAlertReason: '42h en agencia · cliente no ha confirmado monto en moneda local',
    rescued: false
  },
  {
    id: 'ORD-8922',
    productId: 'DRP-5518',
    productName: 'Kit Cepillo Alisador Iónico 3 en 1',
    salePriceUSD: 32.0,
    providerCostUSD: 11.2,
    freightUSD: 4.8,
    cityIndex: 3,
    carrierName: 'MRW',
    deliveryMode: 'Agencia MRW Centro',
    fingerprint: {
      buyerType: 'Nuevo / Sin historial',
      riskLabel: 'Riesgo Medio',
      deliveryProb: 58,
      returnProb: 42
    },
    status: 'EN_AGENCIA_SIN_RETIRO',
    hoursInAgency: 29,
    trackingCode: 'MRW-44108-VE',
    agencyAlertReason: 'Cliente pensó que era a domicilio; requiere aviso de taquilla',
    rescued: false
  }
];

export function evaluateOrderVerdict(order, cpaUSD = 6.0) {
  const grossMargin = order.salePriceUSD - order.providerCostUSD - order.freightUSD - cpaUSD;
  const expectedLossOnReturn = order.freightUSD * 1.85 + cpaUSD; // Ida + retorno + pauta quemada
  const pDeliver = order.fingerprint.deliveryProb / 100;
  const pReturn = order.fingerprint.returnProb / 100;
  const expectedNetUSD = pDeliver * grossMargin - pReturn * expectedLossOnReturn;

  if (order.fingerprint.returnProb >= 60 || expectedNetUSD < 0) {
    return {
      level: 'RED',
      label: 'BLOQUEAR COD · PEDIR ANTICIPO',
      expectedNetUSD,
      grossMargin,
      color: 'rose'
    };
  }
  if (order.fingerprint.returnProb >= 30 || expectedNetUSD < 6) {
    return {
      level: 'YELLOW',
      label: 'CONFIRMAR WHATSAPP + MONTO',
      expectedNetUSD,
      grossMargin,
      color: 'amber'
    };
  }
  return {
    level: 'GREEN',
    label: 'DESPACHAR DIRECTO',
    expectedNetUSD,
    grossMargin,
    color: 'emerald'
  };
}
