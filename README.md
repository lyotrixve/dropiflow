# DropiFlow — Copiloto Operativo Anti-Devoluciones para Dropi (MCP)

Aplicación web construida para la **Hackatón Dropi** que conecta directamente con el servidor oficial **Dropi MCP** (`https://mcp.dropi.co/mcp`) mediante **OAuth 2.0 + PKCE** para reducir devoluciones en contraentrega, rescatar paquetes estancados en agencia y calcular rentabilidad real por ciudad en múltiples países y monedas de LATAM.

---

## Qué problema resuelve

1. **Revisar Pedidos (Filtro Pre-Despacho):** Evalúa la huella del comprador y el costo de envío ida/vuelta antes de generar guía. Clasifica cada pedido en *Listo para enviar*, *Confirmar por WhatsApp* o *Pedir adelanto de envío*, e incluye alertas de inventario bajo con cambio de proveedor en 1 clic.
2. **Paquetes en Agencia (Rescate antes de 72h):** Monitorea paquetes que llevan horas esperando en taquilla (Zoom, MRW, Tealca u oficinas de retiro) y genera el mensaje de WhatsApp con el monto exacto en USD y moneda local para evitar devoluciones por abandono.
3. **Calcular Ganancia (Cotización Automática Multi-Ciudad):** Al elegir un producto y precio de venta, cotiza automáticamente todas las ciudades disponibles del país vía Dropi MCP (`search_cities` + `quote_shipping`), mostrando las rutas con cobertura real, el mejor courier y el tope máximo de gasto en publicidad por venta.
4. **Productos Ganadores:** Ordena el catálogo real de Dropi con un puntaje (0–100) según margen libre, inventario disponible, baja devolución estimada y velocidad de despacho.
5. **Cuánto Ahorras (Simulador Mensual):** Proyecta entregas adicionales y dinero recuperado al mes al reducir devoluciones.
6. **Asistente Flotante:** Ventana de chat integrada para consultar pedidos en agencia, inventario y cotizaciones en lenguaje natural.

---

## Arquitectura del Proyecto

```text
dropiguard-mcp/
├── server/
│   └── index.js                 # Puente Express: OAuth 2.0 PKCE, tasas oficiales en vivo y parser TOON MCP
├── src/
│   ├── data/
│   │   ├── dropiCountries.js    # Configuración multi-país (VE, CO, MX, EC, PE, CL) y formato multimoneda
│   │   └── mockOperations.js    # Datos anonimizados para Modo de prueba (sin PII)
│   ├── components/
│   │   ├── TopBar.jsx           # Selector de país personalizado, tasa oficial editable y estado de conexión
│   │   ├── McpModal.jsx         # Login OAuth 2.0 en 1 clic con Dropi
│   │   ├── PreDispatchShield.jsx# Filtro pre-despacho + stock crítico + WhatsApp multimoneda
│   │   ├── AgencyRescue.jsx     # Seguimiento de estadía en agencia (<72h)
│   │   ├── CampaignRadar.jsx    # Cotización automática multi-ciudad
│   │   ├── WinningProducts.jsx  # Ranking de oportunidades del catálogo
│   │   ├── ImpactSimulator.jsx  # Simulador financiero mensual
│   │   └── McpCopilot.jsx       # Ventana flotante de chat operativo
│   ├── App.jsx                  # Orquestador principal y persistencia de sesión
│   ├── main.jsx                 # Punto de entrada React
│   └── index.css                # Estilos Tailwind v4 y animaciones
├── index.html
├── vite.config.js
├── package.json
└── .gitignore
```

---

## Cómo funciona la integración con Dropi MCP

- **Autenticación (`OAuth 2.0 + PKCE`):** El backend registra dinámicamente el cliente en `https://mcp.dropi.co/oauth/register`, abre `https://mcp.dropi.co/login/authorize` y guarda la sesión localmente en `server/.dropi_session.json` (ignorado por Git).
- **Protocolo Streamable HTTP:** Cada consulta ejecuta `initialize` para obtener `Mcp-Session-Id` y luego `tools/call`.
- **Parser TOON:** Dropi MCP responde en formato tabular/YAML compacto (`TOON`). El backend (`parseToonTable` y `parseToonProducts`) extrae ciudades, productos, fotos (`gallery`), variaciones, moneda (`VES`, `COP`, etc.) y cotizaciones de transportadoras.
- **Tasas oficiales en vivo:** `/api/rates/live` consulta la tasa oficial BCV para Venezuela (`ve.dolarapi.com`) y tasas oficiales para Colombia, México, Perú y Chile (`open.er-api.com`), con caché de 10 minutos.

---

## Instalación y ejecución local

Requisitos: **Node.js 18+** (probado en `v26.13.0`).

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor backend (puerto 3001) + frontend Vite (puerto 5173)
npm run dev
```

Abrir en el navegador: `http://localhost:5173`

Para generar compilación de producción:
```bash
npm run build
```

---

## Transparencia (Reglas Hackatón Dropi)

- **Datos en vivo:** Conexión OAuth real a `https://mcp.dropi.co/mcp`, detección de país/moneda, catálogo real de productos (`list_products`), búsqueda de ciudades (`search_cities`), cotización de envíos (`quote_shipping`) y tasas oficiales de cambio.
- **Datos simulados (Modo de prueba / sin historial previo):** Las órdenes pendientes, horas de estadía en agencia y perfiles de huella de comprador en la cola inicial son ejemplos anonimizados sin datos personales reales (sin nombres, teléfonos ni direcciones de compradores).
