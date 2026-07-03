# Stock Portfolio — Sistema de Gestión de Tesis

App web local para gestionar un portafolio concentrado de acciones según la tesis definida en [TEISIS-INVERSION.md](./TEISIS-INVERSION.md).

## Funcionalidades

- **Dashboard** — valor total, P&L, pesos actuales vs objetivo, alertas de la tesis
- **Transacciones** — registro manual de compras iniciales, aportes mensuales, rebalanceos y ventas
- **Rebalanceo** — calculadora de distribución mensual con reglas automáticas (bloqueo de posiciones sobredimensionadas, modo ADBE en caída)
- **Historial** — log cronológico de todas las operaciones
- **Tesis** — edición de pesos objetivo, límites, aporte mensual y estado de cada acción
- **Precios** — actualización vía Yahoo Finance (sin API key)

## Requisitos

- Node.js 18+
- npm

## Instalación

```bash
npm install
```

La primera ejecución crea automáticamente los archivos de datos en `data/` a partir de las plantillas `*.example.json`.

## Uso

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

### Flujo mensual recomendado

1. **Dashboard** — revisa alertas y desviaciones de peso
2. **Rebalanceo** — consulta cuánto aportar a cada acción este mes
3. **Transacciones** — registra el aporte con ticker, acciones, precio y fecha
4. **Trimestral** — revisa tesis y resultados de earnings en la página Tesis
5. **Semestral** — evalúa si alguna posición requiere rebalanceo real

### Registrar una transacción

En **Transacciones**, completa:

| Campo | Descripción |
|-------|-------------|
| Fecha | Día de la operación |
| Tipo | Compra inicial, aporte mensual, rebalanceo o venta |
| Ticker | MSFT, META, ADBE, MELI o NU |
| Acciones | Cantidad (fracciones permitidas) |
| Precio | Precio por acción al momento de compra |

El monto se calcula automáticamente (`acciones × precio`).

## Datos y persistencia

Los datos se guardan en archivos JSON locales:

| Archivo | Contenido |
|---------|-----------|
| `data/thesis.json` | Pesos objetivo, límites, distribución mensual |
| `data/portfolio.json` | Holdings actuales (derivado de transacciones) |
| `data/transactions.json` | Historial inmutable de operaciones |

**Importante:** los archivos `data/*.json` están en `.gitignore` para proteger tus datos personales. Las plantillas `data/*.example.json` sí se versionan.

### Backup

En la página **Tesis**, usa el botón **Exportar backup JSON** para descargar una copia de todos los datos.

## Portafolio objetivo (referencia)

| Acción | Peso | Rol |
|--------|------|-----|
| MSFT | 27% | Ancla de calidad |
| META | 22% | Ads + IA + cash flow |
| ADBE | 18% | Deep value / re-rating |
| MELI | 17% | Growth LatAm |
| NU | 16% | Fintech LatAm |

Aporte mensual sugerido: **US$500** (150 / 125 / 100 / 75 / 50).

## Reglas automáticas

- Desviación > ±5pp del peso objetivo → alerta
- Posición > 30% → bloquear aportes
- ADBE > 22% → no aumentar
- NU > 18–20% → no aumentar
- Tesis marcada como "rota" → excluir de sugerencias

## Scripts

```bash
npm run dev      # Desarrollo local
npm run build    # Build de producción
npm run start    # Servidor de producción
npm run lint     # Linter
```

## Estructura del proyecto

```
src/
├── app/              # Páginas (Dashboard, Transacciones, etc.)
├── actions/          # Server Actions (lectura/escritura JSON)
├── components/       # Componentes UI
└── lib/              # Lógica: precios, portafolio, rebalanceo, aportes
data/                 # Datos persistentes (JSON)
```

## Notas

- Esta app es de uso personal y local. No ejecuta órdenes en ningún broker.
- Los precios provienen de Yahoo Finance y pueden tener retraso o imprecisiones.
- El portafolio se recalcula desde el historial de transacciones en cada consulta.
