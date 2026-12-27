# Jewellery Value Estimator (Offline Desktop App)

A modern, 100% offline jewellery manufacturing costing application built for **Devasurendra Gems & Jewellers (Private) LTD.**

## Quick Start (100% Offline — No Internet or Server Needed)

1. Double-click **`Open-Jewellery-Estimator.bat`** (or open **`dist/index.html`** directly in Edge / Chrome).
2. Everything runs locally in your browser with zero internet required. Saved estimates and daily metal rates are stored offline on your computer.

## Features

- **Gold & Silver Costing Modes**: Exact 24K sovereign (8g) alloy mixing (`Add Metal = 8 × (24 - Karat) / Karat`), effective Per Gram & Sovereign rates, and Silver purity mixing.
- **Alloy Balance Guard**: Prevents Silver + Copper + Alloy + Palladium from exceeding `Add Metal`, with live allocation progress and 1-click fill-remaining buttons.
- **Gem Weight Synchronization**: Auto-converts Carats to Grams (`1 Ct = 0.20 g`) and syncs or caps individual gemstone weights against total `Gems Weight`.
- **Live Thousand-Separator Formatting**: All LKR figures format automatically with commas (e.g., `347,000`, `25,000`, `110,000`).
- **Complete Cost Breakdown**: Metal value, unlimited gemstone rows, Labour, Stone Settings, Plating, Testing, and Other charges — automatically split into **Lot Total** and **Each Article** costs.
- **Break-Even & Profit Pricing**: Clear minimum break-even price per article and selling price with customizable profit margin.
- **Clean A4 Print Sheet**: Dedicated executive costing report layout (with optional article design photo) when clicking **Print**.
- **Offline History & JSON Backup**: Save, search, reload, export, and import costing sheets completely offline.

## Development

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Rebuild standalone offline dist/index.html
```
