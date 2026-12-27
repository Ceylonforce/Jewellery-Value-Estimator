import { COMPANY_INFO, formatArticleName } from './constants.js';
import { formatCurrency, formatWeight, parseNum } from './calculations.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtOrDash(val, formatter = (v) => formatCurrency(v, 2)) {
  const n = parseNum(val);
  if (!n) return '—';
  return formatter(n);
}

function formatSubtitleArticle(state, formattedArticle) {
  if (state.descriptionManual && state.description) {
    return state.pieces ? `${state.description} (${state.pieces})` : state.description;
  }
  const countAndArticle = [state.pieces, formattedArticle].filter(Boolean).join(' ');
  const countParen = countAndArticle ? `(${countAndArticle})` : '';
  return [state.gemType, countParen].filter(Boolean).join(' ');
}

/**
 * Generates the printable A4 Costing Sheet HTML matching Report1.rdlc (Gold) and Report2.rdlc (Silver).
 */
export function buildReportHtml(mode, state, calc, variant = 'wholesale') {
  const isRetail = variant === 'retail';
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (mode === 'gold') {
    const showSecondGem =
      (state.gemType || '').includes('&') && (state.gemType || '').toLowerCase().includes('diamond');
    const gemLabel = state.gemType ? `${state.gemType.split('&')[0].trim()} Value` : 'Gems Value';
    const secondGemLabel =
      state.gemType && state.gemType.includes('&')
        ? `${state.gemType.split('&')[1].trim()} Value`
        : 'Diamond Value';

    const formattedArticle = formatArticleName(state.articleType, parseNum(state.pieces));
    const displayArticle =
      state.descriptionManual && state.description
        ? state.description
        : [state.gemType, formattedArticle].filter(Boolean).join(' ') || state.description || '—';

    const subtitleArticle = formatSubtitleArticle(state, formattedArticle);
    const subtitleParts = [];
    if (state.karat) subtitleParts.push(`( ${state.karat} Karat )`);
    if (state.goldType) subtitleParts.push(state.goldType);
    if (subtitleArticle) subtitleParts.push(`- ${subtitleArticle}`);
    const subtitle = subtitleParts.join(' ') || 'Gold Jewellery Costing Sheet';

    const imageBlock = state.imageDataUrl
      ? `<div class="report-image-box"><img src="${state.imageDataUrl}" alt="Article Design" /></div>`
      : `<div class="report-image-box report-image-empty"><span>No Design Image</span></div>`;

    return `
      <div class="report-sheet report-gold">
        <header class="report-header">
          <img src="assets/logo.png" alt="Devasurendra Jewellers" class="report-logo" />
          <div class="report-brand">
            <h1>Devasurendra Jewellers</h1>
            <p class="report-company-sub">(Private) Ltd.</p>
            <p class="report-phones">Tel: ${esc(COMPANY_INFO.phones)} &nbsp;&middot;&nbsp; ${esc(COMPANY_INFO.website)}</p>
            <p class="report-doc-subtitle">${esc(subtitle)}</p>
          </div>
          <div class="report-meta">
            ${state.billNumber ? `<div class="report-bill-no num">Bill No: ${esc(state.billNumber)}</div>` : ''}
            <span class="report-badge report-badge-gold">GOLD JEWELLERY COSTING</span>
            <div class="report-date">${esc(dateStr)} · ${esc(timeStr)}</div>
          </div>
        </header>

        <section class="report-top-grid">
          <div class="report-card report-image-card">
            <h3>Article Design</h3>
            ${imageBlock}
          </div>

          ${isRetail ? `<div class="report-card">
            <h3>Gold Details</h3>
            <table class="report-kv">
              <tr><td>Gold Type</td><td class="val">${esc(state.goldType || '—')}</td></tr>
              <tr><td>Karat</td><td class="val num">${state.karat ? `${esc(state.karat)} KT` : '—'}</td></tr>
              <tr><td>Per Gram Rate</td><td class="val num strong">Rs. ${formatCurrency(calc.perGramRate)}</td></tr>
            </table>
          </div>` : `<div class="report-card">
            <h3>Gold &amp; Purity Basis</h3>
            <table class="report-kv">
              <tr><td>Article Type</td><td class="val">${esc(displayArticle)}</td></tr>
              <tr><td>Gold Type</td><td class="val">${esc(state.goldType || '—')}</td></tr>
              <tr><td>Gold (24 KT · 8 gr)</td><td class="val num">Rs. ${formatCurrency(parseNum(state.gold8g))}</td></tr>
              <tr><td>Karat</td><td class="val num">${state.karat ? `${esc(state.karat)} KT` : '—'}</td></tr>
              <tr><td>Add Metal</td><td class="val num">${formatWeight(calc.addMetalGrams, 3)} gr</td></tr>
              <tr><td>${state.karat ? `${esc(state.karat)} KT ` : ''}Sovereign Rate (8 gr)</td><td class="val num strong">Rs. ${formatCurrency(calc.sovereignRate)}</td></tr>
              <tr><td>Per Gram Rate</td><td class="val num strong">Rs. ${formatCurrency(calc.perGramRate)}</td></tr>
            </table>
          </div>

          <div class="report-card">
            <h3>Added Metal Details</h3>
            <table class="report-table compact">
              <thead>
                <tr><th>Metal</th><th class="num">Rate (Rs./gr)</th><th class="num">Weight (gr)</th><th class="num">Cost (Rs.)</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>Silver</td>
                  <td class="num">${fmtOrDash(state.silverRate)}</td>
                  <td class="num">${fmtOrDash(state.silverGrams, (v) => formatWeight(v, 3))}</td>
                  <td class="num">${fmtOrDash(calc.silverCost)}</td>
                </tr>
                <tr>
                  <td>Copper</td>
                  <td class="num">${fmtOrDash(state.copperRate)}</td>
                  <td class="num">${fmtOrDash(state.copperGrams, (v) => formatWeight(v, 3))}</td>
                  <td class="num">${fmtOrDash(calc.copperCost)}</td>
                </tr>
                <tr>
                  <td>Alloy</td>
                  <td class="num">${fmtOrDash(state.alloyRate)}</td>
                  <td class="num">${fmtOrDash(state.alloyGrams, (v) => formatWeight(v, 3))}</td>
                  <td class="num">${fmtOrDash(calc.alloyCost)}</td>
                </tr>
                <tr>
                  <td>Palladium</td>
                  <td class="num">${fmtOrDash(state.palladiumRate)}</td>
                  <td class="num">${fmtOrDash(state.palladiumGrams, (v) => formatWeight(v, 3))}</td>
                  <td class="num">${fmtOrDash(calc.palladiumCost)}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="report-table-total">
                  <td>Total</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatWeight(calc.totalAddedMetalGrams, 3)} gr</td>
                  <td class="num">Rs. ${formatCurrency(calc.totalAddedMetalCost)}</td>
                </tr>
              </tfoot>
            </table>
          </div>`}
        </section>

        <section class="report-main-grid">
          <div class="report-card">
            <h3>Details of Article (Weights)</h3>
            <table class="report-kv">
              <tr><td>No. of Articles</td><td class="val num strong">${esc(state.pieces || '—')}</td></tr>
              <tr><td>Total Weight</td><td class="val num">${formatWeight(parseNum(state.totalWeight), 3)} gr</td></tr>
              <tr><td>Gems Weight</td><td class="val num">${formatWeight(parseNum(state.gemWeightCt), 3)} Ct. &nbsp;/&nbsp; ${formatWeight(calc.gemWeightGrams, 3)} gr</td></tr>
              <tr><td>Net Gold Weight</td><td class="val num">${formatWeight(calc.netWeight, 3)} gr</td></tr>
              <tr><td>Wastage (${formatWeight(parseNum(state.wastagePercent), 2)}%)</td><td class="val num">${formatWeight(calc.wastageGrams, 3)} gr</td></tr>
              <tr><td>Other Wastage</td><td class="val num">${formatWeight(parseNum(state.otherWastage), 3)} gr</td></tr>
              <tr><td>Gross Weight</td><td class="val num">${formatWeight(calc.grossWeight, 3)} gr</td></tr>
              <tr><td>Each Article Weight</td><td class="val num">${formatWeight(calc.averageWeight, 3)} gr</td></tr>
            </table>
          </div>

          <div class="report-card">
            <h3>Cost of Article Breakdown</h3>
            <table class="report-table">
              <thead>
                <tr>
                  <th>Cost Component</th>
                  <th class="num">Price per Ct</th>
                  <th class="num">Weight (Ct/gr)</th>
                  <th class="num">Single Article</th>
                  <th class="num">Total Value (Rs.)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Gold Value</td>
                  <td class="num muted">—</td>
                  <td class="num muted">${formatWeight(calc.grossWeight, 3)} gr</td>
                  <td class="num">${formatCurrency(calc.each.goldValue)}</td>
                  <td class="num strong">${formatCurrency(calc.goldValue)}</td>
                </tr>
                <tr>
                  <td>${esc(gemLabel)}</td>
                  <td class="num muted">${parseNum(state.gemRatePerCt) ? `Rs. ${formatCurrency(parseNum(state.gemRatePerCt))}` : '—'}</td>
                  <td class="num muted">${parseNum(state.gemCostCt) ? `${formatWeight(parseNum(state.gemCostCt), 3)} Ct.` : '—'}</td>
                  <td class="num">${formatCurrency(calc.each.gemTotal)}</td>
                  <td class="num strong">${formatCurrency(calc.gemTotal)}</td>
                </tr>
                ${!showSecondGem ? '' : `<tr>
                  <td>${esc(secondGemLabel)}</td>
                  <td class="num muted">${parseNum(state.diamondRatePerCt) ? `Rs. ${formatCurrency(parseNum(state.diamondRatePerCt))}` : '—'}</td>
                  <td class="num muted">${parseNum(state.diamondCostCt) ? `${formatWeight(parseNum(state.diamondCostCt), 3)} Ct.` : '—'}</td>
                  <td class="num">${formatCurrency(calc.each.diamondTotal)}</td>
                  <td class="num strong">${formatCurrency(calc.diamondTotal)}</td>
                </tr>`}
                <tr>
                  <td>Labour Charges</td>
                  <td class="num muted">—</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatCurrency(calc.each.labour)}</td>
                  <td class="num">${formatCurrency(parseNum(state.labour))}</td>
                </tr>
                <tr>
                  <td>Stone Settings</td>
                  <td class="num muted">—</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatCurrency(calc.each.stoneSetting)}</td>
                  <td class="num">${formatCurrency(parseNum(state.stoneSetting))}</td>
                </tr>
                <tr>
                  <td>Gem Cutting Wastage</td>
                  <td class="num muted">—</td>
                  <td class="num muted">${calc.gemCuttingWastageWeightCt > 0 ? `${formatWeight(calc.gemCuttingWastageWeightCt, 3)} Ct.` : '—'}</td>
                  <td class="num">${formatCurrency(calc.each.gemCuttingWastage)}</td>
                  <td class="num">${formatCurrency(parseNum(state.gemCuttingWastage))}</td>
                </tr>
                <tr>
                  <td>Gem Cutting Charges</td>
                  <td class="num muted">—</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatCurrency(calc.each.gemCuttingCharges)}</td>
                  <td class="num">${formatCurrency(parseNum(state.gemCuttingCharges))}</td>
                </tr>
                <tr>
                  <td>Plating Charges</td>
                  <td class="num muted">—</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatCurrency(calc.each.plating)}</td>
                  <td class="num">${formatCurrency(parseNum(state.plating))}</td>
                </tr>
                <tr>
                  <td>Testing Charges</td>
                  <td class="num muted">—</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatCurrency(calc.each.testing)}</td>
                  <td class="num">${formatCurrency(parseNum(state.testing))}</td>
                </tr>
                <tr>
                  <td>Other Charges</td>
                  <td class="num muted">—</td>
                  <td class="num muted">—</td>
                  <td class="num">${formatCurrency(calc.each.otherCharges)}</td>
                  <td class="num">${formatCurrency(parseNum(state.otherCharges))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="report-summary-strip">
          <div class="summary-cell">
            <span class="summary-label">Cost of Articles (Lot)</span>
            <span class="summary-val">Rs. ${formatCurrency(calc.totalCost)}</span>
          </div>
          <div class="summary-cell">
            <span class="summary-label">Each Article Cost</span>
            <span class="summary-val">Rs. ${formatCurrency(calc.costPerArticle)}</span>
          </div>
          <div class="summary-cell">
            <span class="summary-label">Profit (${formatWeight(calc.profitPercent, 2)}%)</span>
            <span class="summary-val">Rs. ${formatCurrency(calc.profitAmount)}</span>
          </div>
          <div class="summary-cell summary-accent">
            <span class="summary-label">Lot Cost + Profit</span>
            <span class="summary-val">Rs. ${formatCurrency(calc.totalWithProfit)}</span>
          </div>
          <div class="summary-cell summary-accent summary-cell-wide">
            <span class="summary-label">Each Article (Cost with Profit)</span>
            <span class="summary-val summary-val-red">Rs. ${formatCurrency(calc.costPerArticleWithProfit)}</span>
          </div>
        </section>

        <footer class="report-footer">
          <span>${esc(COMPANY_INFO.name)} — ${esc(COMPANY_INFO.phones)} &middot; ${esc(COMPANY_INFO.website)}</span>
        </footer>
      </div>
    `;
  }

  // SILVER REPORT (Report2.rdlc)
  const isDiamondOnly = (state.gemType || '').trim().toLowerCase() === 'diamond';
  const gemLabel = state.gemType ? `${state.gemType.split('&')[0].trim()} Value` : 'Gems Value';
  const otherGemLabel =
    state.gemType && state.gemType.includes('&')
      ? `${state.gemType.split('&')[1].trim()} Value`
      : 'Other Gems';

  const formattedArticle = formatArticleName(state.articleType, parseNum(state.pieces));
  const displayArticle =
    state.descriptionManual && state.description
      ? state.description
      : [state.gemType, formattedArticle].filter(Boolean).join(' ') || state.description || '—';

  const subtitleArticle = formatSubtitleArticle(state, formattedArticle);
  const subtitle = subtitleArticle || 'Silver Jewellery Costing Sheet';

  const imageBlock = state.imageDataUrl
    ? `<div class="report-image-box"><img src="${state.imageDataUrl}" alt="Article Design" /></div>`
    : `<div class="report-image-box report-image-empty"><span>No Design Image</span></div>`;

  return `
    <div class="report-sheet report-silver">
      <header class="report-header">
        <img src="assets/logo.png" alt="Devasurendra Jewellers" class="report-logo" />
        <div class="report-brand">
          <h1>Devasurendra Jewellers</h1>
          <p class="report-company-sub">(Private) Ltd.</p>
          <p class="report-phones">Tel: ${esc(COMPANY_INFO.phones)} &nbsp;&middot;&nbsp; ${esc(COMPANY_INFO.website)}</p>
          <p class="report-doc-subtitle">${esc(subtitle)}</p>
        </div>
        <div class="report-meta">
          ${state.billNumber ? `<div class="report-bill-no num">Bill No: ${esc(state.billNumber)}</div>` : ''}
          <span class="report-badge report-badge-silver">SILVER JEWELLERY COSTING</span>
          <div class="report-date">${esc(dateStr)} · ${esc(timeStr)}</div>
        </div>
      </header>

      <section class="report-top-grid">
        <div class="report-card report-image-card">
          <h3>Article Design</h3>
          ${imageBlock}
        </div>

        ${isRetail ? '' : `<div class="report-card">
          <h3>Silver &amp; Tola Basis</h3>
          <table class="report-kv">
            <tr><td>Article Type</td><td class="val">${esc(displayArticle)}</td></tr>
            <tr><td>TOLA Rate (11.6 gr)</td><td class="val num">Rs. ${formatCurrency(calc.tolaRate)}</td></tr>
            <tr><td>Per Gram Rate</td><td class="val num strong">Rs. ${formatCurrency(calc.perGramRate)}</td></tr>
            <tr><td>Mixed Tola Rate</td><td class="val num">Rs. ${formatCurrency(calc.mixedTolaRate)}</td></tr>
            <tr><td>Mixed Per Gram</td><td class="val num">Rs. ${formatCurrency(calc.mixedPerGramRate)}</td></tr>
          </table>
        </div>

        <div class="report-card">
          <h3>Added Metal Details</h3>
          <table class="report-table compact">
            <thead>
              <tr><th>Metal</th><th class="num">Rate (Rs./gr)</th><th class="num">Weight (gr)</th><th class="num">Cost (Rs.)</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Silver</td>
                <td class="num">${fmtOrDash(calc.silverRate)}</td>
                <td class="num">${fmtOrDash(state.silverGrams, (v) => formatWeight(v, 3))}</td>
                <td class="num">${fmtOrDash(calc.silverCost)}</td>
              </tr>
              <tr>
                <td>Copper</td>
                <td class="num">${fmtOrDash(state.copperRate)}</td>
                <td class="num">${fmtOrDash(state.copperGrams, (v) => formatWeight(v, 3))}</td>
                <td class="num">${fmtOrDash(calc.copperCost)}</td>
              </tr>
              <tr>
                <td>Alloy</td>
                <td class="num">${fmtOrDash(state.alloyRate)}</td>
                <td class="num">${fmtOrDash(state.alloyGrams, (v) => formatWeight(v, 3))}</td>
                <td class="num">${fmtOrDash(calc.alloyCost)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="report-table-total">
                <td>Total</td>
                <td class="num muted">—</td>
                <td class="num">${formatWeight(calc.totalAddedMetalGrams, 3)} gr</td>
                <td class="num">Rs. ${formatCurrency(calc.totalAddedMetalCost)}</td>
              </tr>
            </tfoot>
          </table>
        </div>`}
      </section>

      <section class="report-main-grid">
        <div class="report-card">
          <h3>Details of Article (Weights)</h3>
          <table class="report-kv">
            <tr><td>No. of Articles</td><td class="val num strong">${esc(state.pieces || '—')}</td></tr>
            <tr><td>Total Weight</td><td class="val num">${formatWeight(parseNum(state.totalWeight), 3)} gr</td></tr>
            <tr><td>Gems Weight</td><td class="val num">${formatWeight(parseNum(state.gemWeightCt), 3)} Ct. &nbsp;/&nbsp; ${formatWeight(calc.gemWeightGrams, 3)} gr</td></tr>
            <tr><td>Net Silver Weight</td><td class="val num">${formatWeight(calc.netWeight, 3)} gr</td></tr>
            <tr><td>Wastage (${formatWeight(parseNum(state.wastagePercent), 2)}%)</td><td class="val num">${formatWeight(calc.wastageGrams, 3)} gr</td></tr>
            <tr><td>Other Wastage</td><td class="val num">${formatWeight(parseNum(state.otherWastage), 3)} gr</td></tr>
            <tr><td>Gross Weight</td><td class="val num">${formatWeight(calc.grossWeight, 3)} gr</td></tr>
            <tr><td>Each Article Weight</td><td class="val num">${formatWeight(calc.averageWeight, 3)} gr</td></tr>
          </table>
        </div>

        <div class="report-card">
          <h3>Cost of Article Breakdown</h3>
          <table class="report-table">
            <thead>
              <tr>
                <th>Cost Component</th>
                <th class="num">Price per Ct</th>
                <th class="num">Weight (Ct/gr)</th>
                <th class="num">Single Article</th>
                <th class="num">Total Value (Rs.)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Silver Value</td>
                <td class="num muted">—</td>
                <td class="num muted">${formatWeight(calc.grossWeight, 3)} gr</td>
                <td class="num">${formatCurrency(calc.each.silverValue)}</td>
                <td class="num strong">${formatCurrency(calc.silverValue)}</td>
              </tr>
              <tr>
                <td>${esc(gemLabel)}</td>
                <td class="num muted">${parseNum(state.gemRatePerCt) ? `Rs. ${formatCurrency(parseNum(state.gemRatePerCt))}` : '—'}</td>
                <td class="num muted">${parseNum(state.gemCostCt) ? `${formatWeight(parseNum(state.gemCostCt), 3)} Ct.` : '—'}</td>
                <td class="num">${formatCurrency(calc.each.gemTotal)}</td>
                <td class="num strong">${formatCurrency(calc.gemTotal)}</td>
              </tr>
              ${isDiamondOnly ? '' : `<tr>
                <td>${esc(otherGemLabel)}</td>
                <td class="num muted">${parseNum(state.otherGemRatePerCt) ? `Rs. ${formatCurrency(parseNum(state.otherGemRatePerCt))}` : '—'}</td>
                <td class="num muted">${parseNum(state.otherGemCostCt) ? `${formatWeight(parseNum(state.otherGemCostCt), 3)} Ct.` : '—'}</td>
                <td class="num">${formatCurrency(calc.each.otherGemTotal)}</td>
                <td class="num strong">${formatCurrency(calc.otherGemTotal)}</td>
              </tr>`}
              <tr>
                <td>Labour Charges</td>
                <td class="num muted">—</td>
                <td class="num muted">—</td>
                <td class="num">${formatCurrency(calc.each.labour)}</td>
                <td class="num">${formatCurrency(parseNum(state.labour))}</td>
              </tr>
              <tr>
                <td>Stone Settings</td>
                <td class="num muted">—</td>
                <td class="num muted">—</td>
                <td class="num">${formatCurrency(calc.each.stoneSetting)}</td>
                <td class="num">${formatCurrency(parseNum(state.stoneSetting))}</td>
              </tr>
              <tr>
                <td>Gem Cutting Wastage</td>
                <td class="num muted">—</td>
                <td class="num muted">${calc.gemCuttingWastageWeightCt > 0 ? `${formatWeight(calc.gemCuttingWastageWeightCt, 3)} Ct.` : '—'}</td>
                <td class="num">${formatCurrency(calc.each.gemCuttingWastage)}</td>
                <td class="num">${formatCurrency(parseNum(state.gemCuttingWastage))}</td>
              </tr>
              <tr>
                <td>Gem Cutting Charges</td>
                <td class="num muted">—</td>
                <td class="num muted">—</td>
                <td class="num">${formatCurrency(calc.each.gemCuttingCharges)}</td>
                <td class="num">${formatCurrency(parseNum(state.gemCuttingCharges))}</td>
              </tr>
              <tr>
                <td>Plating Charges</td>
                <td class="num muted">—</td>
                <td class="num muted">—</td>
                <td class="num">${formatCurrency(calc.each.plating)}</td>
                <td class="num">${formatCurrency(parseNum(state.plating))}</td>
              </tr>
              <tr>
                <td>Testing Charges</td>
                <td class="num muted">—</td>
                <td class="num muted">—</td>
                <td class="num">${formatCurrency(calc.each.testing)}</td>
                <td class="num">${formatCurrency(parseNum(state.testing))}</td>
              </tr>
              <tr>
                <td>Other Charges</td>
                <td class="num muted">—</td>
                <td class="num muted">—</td>
                <td class="num">${formatCurrency(calc.each.otherCharges)}</td>
                <td class="num">${formatCurrency(parseNum(state.otherCharges))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="report-summary-strip">
        <div class="summary-cell">
          <span class="summary-label">No. of Articles</span>
          <span class="summary-val">${esc(state.pieces || '0')}</span>
        </div>
        <div class="summary-cell">
          <span class="summary-label">Total Cost (Lot)</span>
          <span class="summary-val">Rs. ${formatCurrency(calc.totalCost)}</span>
        </div>
        <div class="summary-cell summary-accent">
          <span class="summary-label">Cost Per Article</span>
          <span class="summary-val">Rs. ${formatCurrency(calc.costPerArticle)}</span>
        </div>
        ${
          calc.profitPercent > 0
            ? `
          <div class="summary-cell">
            <span class="summary-label">Profit (${formatWeight(calc.profitPercent, 2)}%)</span>
            <span class="summary-val">Rs. ${formatCurrency(calc.profitAmount)}</span>
          </div>
          <div class="summary-cell summary-accent summary-cell-wide">
            <span class="summary-label">Each Article (Cost with Profit)</span>
            <span class="summary-val summary-val-red">Rs. ${formatCurrency(calc.costPerArticleWithProfit)}</span>
          </div>
        `
            : ''
        }
      </section>

      <footer class="report-footer">
        <span>${esc(COMPANY_INFO.name)} — ${esc(COMPANY_INFO.phones)} &middot; ${esc(COMPANY_INFO.website)}</span>
      </footer>
    </div>
  `;
}
