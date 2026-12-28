import {
  GOLD_TYPES,
  ARTICLE_TYPES,
  GOLD_GEM_TYPES,
  SILVER_GEM_TYPES,
  KARAT_PRESETS,
  formatArticleName,
} from './constants.js';
import {
  calculateGoldCosting,
  calculateSilverCosting,
  formatCurrency,
  formatWeight,
  parseNum,
  roundTo,
} from './calculations.js';
import { buildReportHtml } from './report.js';
import {
  loadHistory,
  saveToHistory,
  deleteFromHistory,
  clearAllHistory,
  saveDraft as saveLocalDraft,
  loadAllDrafts,
  getNextBillNumber,
  replaceHistory,
  parseBillSeq,
  setStoredBillSeq,
} from './storage.js';
import {
  fetchCostingsFromSupabase,
  upsertCostingToSupabase,
  upsertManyCostingsToSupabase,
  deleteCostingFromSupabase,
  clearAllCostingsInSupabase,
  upsertBillSequenceToSupabase,
  fetchBillSequenceFromSupabase,
  upsertDraftToSupabase,
  fetchDraftsFromSupabase,
} from './supabase.js';

function createDefaultGoldState() {
  return {
    billNumber: getNextBillNumber(),
    gold8g: '',
    karat: '22',
    goldType: 'Yellow GOLD',
    perGramOverride: '',
    silverGrams: '',
    silverRate: '',
    copperGrams: '',
    copperRate: '',
    alloyGrams: '',
    alloyRate: '',
    palladiumGrams: '',
    palladiumRate: '',
    articleType: '',
    gemType: '',
    description: '',
    descriptionManual: false,
    imageDataUrl: null,
    pieces: '1',
    totalWeight: '',
    gemWeightCt: '',
    gemWeightManual: false,
    gemWeightGramsOverride: '',
    wastagePercent: '',
    otherWastage: '',
    gemRatePerCt: '',
    gemCostCt: '',
    diamondRatePerCt: '',
    diamondCostCt: '',
    labour: '',
    stoneSetting: '',
    gemCuttingWastage: '',
    gemCuttingWastageWeightCt: '',
    gemCuttingWastageManual: false,
    gemCuttingCharges: '',
    plating: '',
    testing: '',
    otherCharges: '',
    profitPercent: '',
  };
}

function createDefaultSilverState() {
  return {
    billNumber: getNextBillNumber(),
    tolaRate: '',
    perGramRate: '',
    rateMode: 'tola',
    silverGrams: '',
    silverRateOverride: '',
    copperGrams: '',
    copperRate: '',
    alloyGrams: '',
    alloyRate: '',
    articleType: '',
    gemType: '',
    description: '',
    descriptionManual: false,
    imageDataUrl: null,
    pieces: '1',
    totalWeight: '',
    gemWeightCt: '',
    gemWeightManual: false,
    gemWeightGramsOverride: '',
    wastagePercent: '',
    otherWastage: '',
    gemRatePerCt: '',
    gemCostCt: '',
    otherGemRatePerCt: '',
    otherGemCostCt: '',
    labour: '',
    stoneSetting: '',
    gemCuttingWastage: '',
    gemCuttingWastageWeightCt: '',
    gemCuttingWastageManual: false,
    gemCuttingCharges: '',
    plating: '',
    testing: '',
    otherCharges: '',
    profitPercent: '',
  };
}

let currentMode = 'gold';
let historyFilter = 'all';
let historySearchQuery = '';

const states = {
  gold: createDefaultGoldState(),
  silver: createDefaultSilverState(),
};

// DOM references
const $ = (id) => document.getElementById(id);

function populateSelect(selectEl, options, placeholder) {
  selectEl.innerHTML = '';
  const emptyOpt = document.createElement('option');
  emptyOpt.value = '';
  emptyOpt.textContent = placeholder;
  selectEl.appendChild(emptyOpt);
  for (const item of options) {
    const opt = document.createElement('option');
    opt.value = item;
    opt.textContent = item;
    selectEl.appendChild(opt);
  }
}

function initStaticControls() {
  populateSelect($('goldType'), GOLD_TYPES, 'Select Gold Type');
  populateSelect($('articleType'), ARTICLE_TYPES, 'Select Article Type');

  const presetWrap = $('karatPresets');
  presetWrap.innerHTML = '';
  for (const kt of KARAT_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'karat-chip';
    btn.textContent = `${kt}K`;
    btn.dataset.karat = String(kt);
    btn.addEventListener('click', () => {
      states.gold.karat = String(kt);
      states.gold.perGramOverride = '';
      $('karat').value = String(kt);
      $('goldPerGram').value = '';
      recalculateAndRender();
    });
    presetWrap.appendChild(btn);
  }
}

function syncModeUI() {
  document.body.dataset.mode = currentMode;
  $('tabGold').classList.toggle('active', currentMode === 'gold');
  $('tabGold').setAttribute('aria-selected', String(currentMode === 'gold'));
  $('tabSilver').classList.toggle('active', currentMode === 'silver');
  $('tabSilver').setAttribute('aria-selected', String(currentMode === 'silver'));

  const isGold = currentMode === 'gold';
  $('goldBasisSection').classList.toggle('hidden', !isGold);
  $('silverBasisSection').classList.toggle('hidden', isGold);
  $('palladiumRow').classList.toggle('hidden', !isGold);

  $('metalCardTitle').textContent = isGold
    ? 'Gold Rate & Purity Basis'
    : 'Silver Rate & Tola Basis';
  $('metalCardSub').textContent = isGold
    ? '24K Sovereign (8 gr) & alloy mix calculation'
    : '1 Tola = 11.6 gr · Per-gram & mixed tola calculation';
  $('lblMainRate').textContent = isGold ? 'Sovereign Rate (8gr)' : 'TOLA Rate (11.6gr)';
  $('lblNetWeight').textContent = isGold ? 'Net Gold Weight' : 'Net Silver Weight';
  $('lblMetalValue').textContent = isGold ? 'Gold Value' : 'Silver Value';
  $('lblSecondGem').textContent = isGold ? 'Diamond Value' : 'Other Gems';

  populateSelect(
    $('gemType'),
    isGold ? GOLD_GEM_TYPES : SILVER_GEM_TYPES,
    'Select Gem Type'
  );

  hydrateInputsFromState();
  recalculateAndRender();
}

function fmtInputVal(val) {
  if (val === null || val === undefined || String(val).trim() === '') return '';
  return formatCurrency(parseNum(val), 2);
}

const CURRENCY_INPUT_IDS = [
  'gold8g',
  'goldPerGram',
  'silverTolaRate',
  'silverPerGram',
  'silverRate',
  'copperRate',
  'alloyRate',
  'palladiumRate',
  'gemRatePerCt',
  'secondGemRatePerCt',
  'gemTotal',
  'secondGemTotal',
  'labour',
  'stoneSetting',
  'gemCuttingWastage',
  'gemCuttingCharges',
  'plating',
  'testing',
  'otherCharges',
  'eachLabour',
  'eachStoneSetting',
  'eachGemCuttingWastage',
  'eachGemCuttingCharges',
  'eachPlating',
  'eachTesting',
  'eachOtherCharges',
];

function hydrateInputsFromState() {
  const s = states[currentMode];
  if (!s.billNumber) s.billNumber = getNextBillNumber();
  $('billNumberInput').value = s.billNumber;
  if (currentMode === 'gold') {
    $('gold8g').value = fmtInputVal(s.gold8g);
    $('karat').value = s.karat ?? '';
    $('goldType').value = s.goldType ?? '';
    $('goldPerGram').value = fmtInputVal(s.perGramOverride);
    $('palladiumGrams').value = s.palladiumGrams ?? '';
    $('palladiumRate').value = fmtInputVal(s.palladiumRate);
    $('silverRate').value = fmtInputVal(s.silverRate);
    $('secondGemRatePerCt').value = fmtInputVal(s.diamondRatePerCt);
    $('secondGemCostCt').value = s.diamondCostCt ?? '';
  } else {
    $('silverTolaRate').value = fmtInputVal(s.tolaRate);
    $('silverPerGram').value = fmtInputVal(s.perGramRate);
    $('silverRate').value = fmtInputVal(s.silverRateOverride);
    $('secondGemRatePerCt').value = fmtInputVal(s.otherGemRatePerCt);
    $('secondGemCostCt').value = s.otherGemCostCt ?? '';
  }

  $('silverGrams').value = s.silverGrams ?? '';
  $('copperGrams').value = s.copperGrams ?? '';
  $('copperRate').value = fmtInputVal(s.copperRate);
  $('alloyGrams').value = s.alloyGrams ?? '';
  $('alloyRate').value = fmtInputVal(s.alloyRate);

  $('articleType').value = s.articleType ?? '';
  syncArticleTypeOptions();
  $('gemType').value = s.gemType ?? '';
  $('description').value = s.description ?? '';

  $('pieces').value = s.pieces ?? '';
  $('totalWeight').value = s.totalWeight ?? '';
  $('gemWeightCt').value = s.gemWeightCt ?? '';
  $('gemWeightGrams').value = s.gemWeightGramsOverride ?? '';
  $('wastagePercent').value = s.wastagePercent ?? '';
  $('otherWastage').value = s.otherWastage ?? '';

  $('gemRatePerCt').value = fmtInputVal(s.gemRatePerCt);
  $('gemCostCt').value = s.gemCostCt ?? '';
  $('labour').value = fmtInputVal(s.labour);
  $('stoneSetting').value = fmtInputVal(s.stoneSetting);
  $('gemCuttingWastage').value = fmtInputVal(s.gemCuttingWastage);
  $('gemCuttingWastageWeightCt').value = s.gemCuttingWastageWeightCt ?? '';
  $('gemCuttingCharges').value = fmtInputVal(s.gemCuttingCharges);
  $('plating').value = fmtInputVal(s.plating);
  $('testing').value = fmtInputVal(s.testing);
  $('otherCharges').value = fmtInputVal(s.otherCharges);
  $('profitPercent').value = s.profitPercent ?? '';

  renderImagePreview(s.imageDataUrl);
}

function renderImagePreview(dataUrl) {
  if (dataUrl) {
    $('imagePreview').src = dataUrl;
    $('imagePreview').classList.remove('hidden');
    $('imagePlaceholder').classList.add('hidden');
    $('btnRemoveImage').classList.remove('hidden');
  } else {
    $('imagePreview').removeAttribute('src');
    $('imagePreview').classList.add('hidden');
    $('imagePlaceholder').classList.remove('hidden');
    $('btnRemoveImage').classList.add('hidden');
  }
}

function getCurrentCalculation() {
  return currentMode === 'gold'
    ? calculateGoldCosting(states.gold)
    : calculateSilverCosting(states.silver);
}

function recalculateAndRender(activeEl = null) {
  const s = states[currentMode];
  if (!s.gemCuttingWastageManual) {
    const gemParts = (s.gemType || '').split('&').map((p) => p.trim().toLowerCase());
    const isPrimaryDiamond = gemParts[0] === 'diamond';
    const gem1Rate = isPrimaryDiamond ? 0 : Math.abs(parseNum(s.gemRatePerCt));
    const gem2Rate =
      currentMode === 'silver' && gemParts[1] !== 'diamond'
        ? Math.abs(parseNum(s.otherGemRatePerCt))
        : 0;
    const totalNonDiamondRate = gem1Rate + gem2Rate;
    const wastageWeightCt = Math.max(0, parseNum(s.gemCuttingWastageWeightCt));
    const autoWastage = roundTo((totalNonDiamondRate / 100) * wastageWeightCt, 2);
    s.gemCuttingWastage = autoWastage > 0 ? String(autoWastage) : '';
    if (activeEl !== $('gemCuttingWastage')) {
      $('gemCuttingWastage').value = autoWastage > 0 ? formatCurrency(autoWastage, 2) : '';
    }
  }
  const calc = getCurrentCalculation();

  if (currentMode === 'gold') {
    const ktPrefix = s.karat ? `${s.karat} KT ` : '';
    $('lblMainRate').textContent = `${ktPrefix}Sovereign Rate (8gr)`;
    $('lblGoldSovereignRate').textContent = `${ktPrefix}Sovereign Rate (8 gr)`;
    $('addMetalGrams').value = formatCurrency(calc.addMetalGrams, 2);
    $('goldSovereignRate').value = formatCurrency(calc.sovereignRate, 2);
    if (activeEl !== $('goldPerGram') && !s.perGramOverride) {
      $('goldPerGram').placeholder = formatCurrency(calc.perGramRate, 2);
    }
    $('pillMainRate').textContent = `Rs. ${formatCurrency(calc.sovereignRate, 2)}`;
    $('pillPerGram').textContent = `Rs. ${formatCurrency(calc.perGramRate, 2)}`;
    $('palladiumCost').value = formatCurrency(calc.palladiumCost, 2);

    // Update karat preset active highlight
    document.querySelectorAll('.karat-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.karat === String(parseNum(s.karat)));
    });
  } else {
    if (activeEl !== $('silverTolaRate') && s.rateMode === 'perGram') {
      $('silverTolaRate').value = calc.tolaRate ? String(calc.tolaRate) : '';
    }
    if (activeEl !== $('silverPerGram') && s.rateMode === 'tola') {
      $('silverPerGram').value = calc.perGramRate ? String(calc.perGramRate) : '';
    }
    if (activeEl !== $('silverRate') && !s.silverRateOverride) {
      $('silverRate').placeholder = formatCurrency(calc.perGramRate, 2);
    }
    $('silverMixedTola').value = formatCurrency(calc.mixedTolaRate, 2);
    $('silverMixedPerGram').value = formatCurrency(calc.mixedPerGramRate, 2);
    $('pillMainRate').textContent = `Rs. ${formatCurrency(calc.tolaRate, 2)}`;
    $('pillPerGram').textContent = `Rs. ${formatCurrency(calc.perGramRate, 2)}`;
  }

  $('silverCost').value = formatCurrency(calc.silverCost, 2);
  $('copperCost').value = formatCurrency(calc.copperCost, 2);
  $('alloyCost').value = formatCurrency(calc.alloyCost, 2);
  $('totalAddedMetalGrams').value = formatWeight(calc.totalAddedMetalGrams, 3);
  $('totalAddedMetalCost').value = formatCurrency(calc.totalAddedMetalCost, 2);

  // Dynamic gem row label (split '&' so combined gem types show "<Primary Gem> Value" above Diamond Value)
  const primaryGem = s.gemType ? s.gemType.split('&')[0].trim() : '';
  $('lblGemValue').textContent = primaryGem ? `${primaryGem} Value` : 'Gems Value';
  const showSecondGem =
    currentMode === 'gold'
      ? (s.gemType || '').includes('&') && (s.gemType || '').toLowerCase().includes('diamond')
      : (s.gemType || '').trim().toLowerCase() !== 'diamond';
  $('secondGemRow').classList.toggle('hidden', !showSecondGem);

  // Weights
  if (activeEl !== $('gemWeightGrams') && !s.gemWeightGramsOverride) {
    $('gemWeightGrams').value = parseNum(s.gemWeightCt) ? formatWeight(calc.gemWeightGrams, 3) : '';
  }
  $('netWeight').value = formatWeight(calc.netWeight, 3);
  $('wastageGrams').value = formatWeight(calc.wastageGrams, 3);
  $('grossWeight').value = formatWeight(calc.grossWeight, 3);
  $('averageWeight').value = formatWeight(calc.averageWeight, 3);
  $('cellMetalWeight').textContent = `${formatWeight(calc.grossWeight, 3)} gr`;

  // Cost Table
  const metalVal = currentMode === 'gold' ? calc.goldValue : calc.silverValue;
  const eachMetalVal = currentMode === 'gold' ? calc.each.goldValue : calc.each.silverValue;
  const secondGemVal = currentMode === 'gold' ? calc.diamondTotal : calc.otherGemTotal;
  const eachSecondGemVal =
    currentMode === 'gold' ? calc.each.diamondTotal : calc.each.otherGemTotal;

  $('metalValue').value = formatCurrency(metalVal, 2);
  $('eachMetalValue').value = formatCurrency(eachMetalVal, 2);

  if (activeEl !== $('gemTotal')) {
    $('gemTotal').value = calc.gemTotal ? formatCurrency(calc.gemTotal, 2) : '';
  }
  $('eachGemTotal').value = formatCurrency(calc.each.gemTotal, 2);

  if (activeEl !== $('secondGemTotal')) {
    $('secondGemTotal').value = secondGemVal ? formatCurrency(secondGemVal, 2) : '';
  }
  $('eachSecondGemTotal').value = formatCurrency(eachSecondGemVal, 2);

  if (activeEl !== $('eachLabour')) {
    $('eachLabour').value = calc.each.labour ? formatCurrency(calc.each.labour, 2) : '';
  }
  if (activeEl !== $('eachStoneSetting')) {
    $('eachStoneSetting').value = calc.each.stoneSetting ? formatCurrency(calc.each.stoneSetting, 2) : '';
  }
  if (activeEl !== $('eachGemCuttingWastage')) {
    $('eachGemCuttingWastage').value = calc.each.gemCuttingWastage ? formatCurrency(calc.each.gemCuttingWastage, 2) : '';
  }
  if (activeEl !== $('eachGemCuttingCharges')) {
    $('eachGemCuttingCharges').value = calc.each.gemCuttingCharges ? formatCurrency(calc.each.gemCuttingCharges, 2) : '';
  }
  if (activeEl !== $('eachPlating')) {
    $('eachPlating').value = calc.each.plating ? formatCurrency(calc.each.plating, 2) : '';
  }
  if (activeEl !== $('eachTesting')) {
    $('eachTesting').value = calc.each.testing ? formatCurrency(calc.each.testing, 2) : '';
  }
  if (activeEl !== $('eachOtherCharges')) {
    $('eachOtherCharges').value = calc.each.otherCharges ? formatCurrency(calc.each.otherCharges, 2) : '';
  }

  // Summary Bar
  $('outTotalCost').textContent = `Rs. ${formatCurrency(calc.totalCost, 2)}`;
  $('outProfitAmount').textContent = `Rs. ${formatCurrency(calc.profitAmount, 2)}`;
  $('outTotalWithProfit').textContent = `Rs. ${formatCurrency(calc.totalWithProfit, 2)}`;
  $('outPieces').textContent = s.pieces || '0';
  $('outCostPerArticle').textContent = `Rs. ${formatCurrency(calc.costPerArticle, 2)}`;
  $('outCostPerArticleWithProfit').textContent = `Rs. ${formatCurrency(
    calc.costPerArticleWithProfit,
    2
  )}`;

  syncGemWeightValidation(activeEl);
  saveDraft(currentMode, s);
}

function syncGemWeightValidation(activeEl = null) {
  const s = states[currentMode];
  const secondField = currentMode === 'gold' ? 'diamondCostCt' : 'otherGemCostCt';
  const expectedCt = parseNum(s.gemWeightCt);
  const sumCt = roundTo(parseNum(s.gemCostCt) + parseNum(s[secondField]), 3);
  const hasMismatch = Math.abs(sumCt - expectedCt) > 1e-6;
  const shouldShowPopup =
    hasMismatch && (activeEl !== $('gemWeightCt') || sumCt > 0);

  const popup = $('gemMismatchPopup');
  const detail = $('gemMismatchDetail');
  if (shouldShowPopup) {
    detail.textContent = `Gems Weight: ${formatWeight(expectedCt, 3)} Ct. · Separate Total: ${formatWeight(sumCt, 3)} Ct.`;
    popup.classList.remove('hidden');
  } else {
    popup.classList.add('hidden');
  }

  const lockActive = shouldShowPopup;
  const gemGroupEls = [$('gemWeightCt'), $('gemCostCt'), $('secondGemCostCt')];
  for (const el of gemGroupEls) {
    el.closest('.input-group')?.classList.toggle('input-mismatch', lockActive);
  }

  // Lock all other sections & controls until gem weights match
  const lockContainers = [
    document.querySelector('.card-identity'),
    document.querySelector('.card-metal'),
    document.querySelector('.summary-bar'),
    document.querySelector('.mode-switcher'),
    document.querySelector('.bill-no-pill'),
  ];
  for (const container of lockContainers) {
    if (!container) continue;
    container.classList.toggle('system-locked', lockActive);
    container.inert = lockActive;
  }

  const lockButtons = [$('btnSave'), $('btnPrintRetail'), $('btnPrintWholesale'), $('btnHistory')];
  for (const btn of lockButtons) {
    btn.disabled = lockActive;
    btn.classList.toggle('system-locked', lockActive);
  }

  const lockInputs = [
    'pieces',
    'totalWeight',
    'gemWeightGrams',
    'wastagePercent',
    'otherWastage',
    'gemRatePerCt',
    'gemTotal',
    'secondGemRatePerCt',
    'secondGemTotal',
    'labour',
    'stoneSetting',
    'gemCuttingWastageWeightCt',
    'gemCuttingWastage',
    'gemCuttingCharges',
    'plating',
    'testing',
    'otherCharges',
    'eachLabour',
    'eachStoneSetting',
    'eachGemCuttingWastage',
    'eachGemCuttingCharges',
    'eachPlating',
    'eachTesting',
    'eachOtherCharges',
  ];
  for (const id of lockInputs) {
    const el = $(id);
    if (!el) continue;
    el.disabled = lockActive;
    el.closest('.input-group')?.classList.toggle('system-locked', lockActive);
  }
}

function syncArticleTypeOptions() {
  const pieces = parseNum(states[currentMode].pieces);
  const sel = $('articleType');
  for (const opt of sel.options) {
    if (!opt.value) continue;
    opt.textContent = formatArticleName(opt.value, pieces);
  }
}

function updateAutoDescription() {
  const s = states[currentMode];
  if (s.descriptionManual) return;
  const parts = [];
  if (s.gemType) parts.push(s.gemType);
  if (s.articleType) parts.push(formatArticleName(s.articleType, parseNum(s.pieces)));
  s.description = parts.join(' ').trim();
  $('description').value = s.description;
}

function bindEvents() {
  // Mode tabs
  document.querySelectorAll('[data-mode-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.modeBtn;
      if (nextMode !== currentMode) {
        currentMode = nextMode;
        syncModeUI();
      }
    });
  });

  // Generic numeric & select bindings
  const simpleInputMap = [
    ['gold8g', 'gold8g', 'gold'],
    ['karat', 'karat', 'gold'],
    ['goldType', 'goldType', 'gold'],
    ['palladiumGrams', 'palladiumGrams', 'gold'],
    ['palladiumRate', 'palladiumRate', 'gold'],
    ['silverGrams', 'silverGrams', 'both'],
    ['copperGrams', 'copperGrams', 'both'],
    ['copperRate', 'copperRate', 'both'],
    ['alloyGrams', 'alloyGrams', 'both'],
    ['alloyRate', 'alloyRate', 'both'],
    ['pieces', 'pieces', 'both'],
    ['totalWeight', 'totalWeight', 'both'],
    ['wastagePercent', 'wastagePercent', 'both'],
    ['otherWastage', 'otherWastage', 'both'],
    ['gemRatePerCt', 'gemRatePerCt', 'both'],
    ['labour', 'labour', 'both'],
    ['stoneSetting', 'stoneSetting', 'both'],
    ['gemCuttingWastageWeightCt', 'gemCuttingWastageWeightCt', 'both'],
    ['gemCuttingWastage', 'gemCuttingWastage', 'both'],
    ['gemCuttingCharges', 'gemCuttingCharges', 'both'],
    ['plating', 'plating', 'both'],
    ['testing', 'testing', 'both'],
    ['otherCharges', 'otherCharges', 'both'],
    ['profitPercent', 'profitPercent', 'both'],
  ];

  for (const [elId, field, scope] of simpleInputMap) {
    const el = $(elId);
    const ev = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      if (scope === 'gold' && currentMode !== 'gold') return;
      states[currentMode][field] = el.value;
      if (field === 'gold8g' || field === 'karat') {
        states.gold.perGramOverride = '';
        $('goldPerGram').value = '';
      }
      if (field === 'pieces') {
        syncArticleTypeOptions();
        updateAutoDescription();
      }
      if (field === 'gemCuttingWastageWeightCt') {
        states[currentMode].gemCuttingWastageManual = false;
      }
      if (field === 'gemCuttingWastage') {
        states[currentMode].gemCuttingWastageManual = true;
        if (el.value.trim() === '') {
          states[currentMode].gemCuttingWastageWeightCt = '';
          $('gemCuttingWastageWeightCt').value = '';
        }
      }
      recalculateAndRender(el);
    });
  }

  // Pieces: ArrowUp/ArrowDown increment/decrement with minimum 1, and clamp on blur/change
  const piecesEl = $('pieces');
  piecesEl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const current = Math.max(1, Math.floor(parseNum(piecesEl.value) || 1));
    const next = e.key === 'ArrowUp' ? current + 1 : Math.max(1, current - 1);
    piecesEl.value = String(next);
    states[currentMode].pieces = String(next);
    syncArticleTypeOptions();
    updateAutoDescription();
    recalculateAndRender(piecesEl);
  });
  piecesEl.addEventListener('change', () => {
    const clamped = Math.max(1, Math.floor(parseNum(piecesEl.value) || 1));
    piecesEl.value = String(clamped);
    states[currentMode].pieces = String(clamped);
    syncArticleTypeOptions();
    updateAutoDescription();
    recalculateAndRender(piecesEl);
  });

  // Currency input comma formatting on blur & clean unformatted value on focus
  for (const id of CURRENCY_INPUT_IDS) {
    const el = $(id);
    el.addEventListener('blur', () => {
      if (el.value.trim() === '') return;
      el.value = formatCurrency(parseNum(el.value), 2);
    });
    el.addEventListener('focus', () => {
      if (el.value.trim() === '') return;
      const num = parseNum(el.value);
      el.value = num === 0 ? '' : String(num);
      el.select();
    });
  }

  // Bidirectional Each (Rs.) -> Total Amount (Rs.) for Labour, Stone Settings, Plating, Testing, Other Charges
  const eachChargePairs = [
    ['labour', 'eachLabour'],
    ['stoneSetting', 'eachStoneSetting'],
    ['gemCuttingWastage', 'eachGemCuttingWastage'],
    ['gemCuttingCharges', 'eachGemCuttingCharges'],
    ['plating', 'eachPlating'],
    ['testing', 'eachTesting'],
    ['otherCharges', 'eachOtherCharges'],
  ];
  for (const [totalField, eachId] of eachChargePairs) {
    const eachEl = $(eachId);
    eachEl.addEventListener('input', () => {
      const pieces = Math.max(1, parseNum(states[currentMode].pieces) || 1);
      if (eachEl.value.trim() === '') {
        states[currentMode][totalField] = '';
        $(totalField).value = '';
        if (totalField === 'gemCuttingWastage') {
          states[currentMode].gemCuttingWastageWeightCt = '';
          $('gemCuttingWastageWeightCt').value = '';
        }
      } else {
        const totalNum = roundTo(parseNum(eachEl.value) * pieces, 2);
        states[currentMode][totalField] = String(totalNum);
        $(totalField).value = formatCurrency(totalNum, 2);
      }
      if (totalField === 'gemCuttingWastage') {
        states[currentMode].gemCuttingWastageManual = true;
      }
      recalculateAndRender(eachEl);
    });
  }

  // Gold Per Gram direct override
  $('goldPerGram').addEventListener('input', (e) => {
    states.gold.perGramOverride = e.target.value;
    recalculateAndRender(e.target);
  });

  // Silver Rate per gram (Gold uses silverRate, Silver uses silverRateOverride)
  $('silverRate').addEventListener('input', (e) => {
    if (currentMode === 'gold') {
      states.gold.silverRate = e.target.value;
    } else {
      states.silver.silverRateOverride = e.target.value;
    }
    recalculateAndRender(e.target);
  });

  // Silver Tola <-> Per Gram bidirectional sync
  $('silverTolaRate').addEventListener('input', (e) => {
    states.silver.rateMode = 'tola';
    states.silver.tolaRate = e.target.value;
    const perG = roundTo(parseNum(e.target.value) / 11.6, 1);
    states.silver.perGramRate = e.target.value ? String(perG) : '';
    recalculateAndRender(e.target);
  });

  $('silverPerGram').addEventListener('input', (e) => {
    states.silver.rateMode = 'perGram';
    states.silver.perGramRate = e.target.value;
    const tola = roundTo(parseNum(e.target.value) * 11.6, 1);
    states.silver.tolaRate = e.target.value ? String(tola) : '';
    recalculateAndRender(e.target);
  });

  // Article Type & Gem Type -> auto description
  $('articleType').addEventListener('change', (e) => {
    states[currentMode].articleType = e.target.value;
    updateAutoDescription();
    recalculateAndRender(e.target);
  });

  $('gemType').addEventListener('change', (e) => {
    const s = states[currentMode];
    s.gemType = e.target.value;
    const hideSecondInGold = currentMode === 'gold' && !(s.gemType || '').includes('&');
    const hideSecondInSilver =
      currentMode === 'silver' && (s.gemType || '').trim().toLowerCase() === 'diamond';
    if (hideSecondInGold || hideSecondInSilver) {
      if (currentMode === 'gold') {
        s.diamondRatePerCt = '';
        s.diamondCostCt = '';
      } else {
        s.otherGemRatePerCt = '';
        s.otherGemCostCt = '';
      }
      $('secondGemRatePerCt').value = '';
      $('secondGemCostCt').value = '';
      $('secondGemTotal').value = '';
      $('eachSecondGemTotal').value = '0.00';
      if (!s.gemWeightManual) {
        const sumCt = roundTo(parseNum(s.gemCostCt), 3);
        s.gemWeightCt = sumCt > 0 ? String(sumCt) : '';
        s.gemWeightGramsOverride = '';
        $('gemWeightCt').value = s.gemWeightCt;
      }
    }
    updateAutoDescription();
    recalculateAndRender(e.target);
  });

  $('description').addEventListener('input', (e) => {
    states[currentMode].description = e.target.value;
    states[currentMode].descriptionManual = e.target.value.trim().length > 0;
    saveDraft(currentMode, states[currentMode]);
  });

  // Gem Weight Ct (Total): manual entry requires separate gem weights to match; clearing re-enables auto-sum
  $('gemWeightCt').addEventListener('input', (e) => {
    const s = states[currentMode];
    const secondField = currentMode === 'gold' ? 'diamondCostCt' : 'otherGemCostCt';
    const sumCt = roundTo(parseNum(s.gemCostCt) + parseNum(s[secondField]), 3);
    s.gemWeightGramsOverride = '';
    if (e.target.value.trim() === '' && sumCt === 0) {
      s.gemWeightManual = false;
      s.gemWeightCt = '';
    } else {
      s.gemWeightManual = true;
      s.gemWeightCt = e.target.value;
    }
    recalculateAndRender(e.target);
  });
  $('gemWeightCt').addEventListener('blur', () => syncGemWeightValidation(null));

  $('gemWeightGrams').addEventListener('input', (e) => {
    states[currentMode].gemWeightGramsOverride = e.target.value;
    recalculateAndRender(e.target);
  });

  // Separate Gem & Diamond/Other Gem Ct weights:
  // - If Gems Weight was entered manually first, validate sum === Gems Weight
  // - Otherwise, auto-update Gems Weight = sum of separate gem weights
  const handleSeparateGemCt = (which, inputEl) => {
    const s = states[currentMode];
    const secondField = currentMode === 'gold' ? 'diamondCostCt' : 'otherGemCostCt';
    const targetField = which === 'primary' ? 'gemCostCt' : secondField;
    s[targetField] = inputEl.value;

    if (!s.gemWeightManual) {
      const sumCt = roundTo(parseNum(s.gemCostCt) + parseNum(s[secondField]), 3);
      s.gemWeightCt = sumCt > 0 ? String(sumCt) : '';
      s.gemWeightGramsOverride = '';
      $('gemWeightCt').value = s.gemWeightCt;
    }
    recalculateAndRender(inputEl);
  };

  $('gemCostCt').addEventListener('input', (e) => handleSeparateGemCt('primary', e.target));

  // Second gem rate & carat (Diamond in Gold / Other Gems in Silver)
  $('secondGemRatePerCt').addEventListener('input', (e) => {
    if (currentMode === 'gold') {
      states.gold.diamondRatePerCt = e.target.value;
    } else {
      states.silver.otherGemRatePerCt = e.target.value;
    }
    recalculateAndRender(e.target);
  });

  $('secondGemCostCt').addEventListener('input', (e) => handleSeparateGemCt('secondary', e.target));

  // Bidirectional Total Rs -> Per Cts back-calculation (matches txtGemRupee_Leave / txtDimondRupee_Leave)
  $('gemTotal').addEventListener('change', (e) => {
    const s = states[currentMode];
    const ct = parseNum(s.gemCostCt);
    const total = parseNum(e.target.value);
    if (ct > 0 && total >= 0) {
      const rate = roundTo(total / ct, 2);
      s.gemRatePerCt = String(rate);
      $('gemRatePerCt').value = String(rate);
      recalculateAndRender();
    }
  });

  $('secondGemTotal').addEventListener('change', (e) => {
    const s = states[currentMode];
    const ct = parseNum(currentMode === 'gold' ? s.diamondCostCt : s.otherGemCostCt);
    const total = parseNum(e.target.value);
    if (ct > 0 && total >= 0) {
      const rate = roundTo(total / ct, 2);
      if (currentMode === 'gold') {
        s.diamondRatePerCt = String(rate);
      } else {
        s.otherGemRatePerCt = String(rate);
      }
      $('secondGemRatePerCt').value = String(rate);
      recalculateAndRender();
    }
  });

  // Enter-key progression across inputs (matching WinForms KeyDown workflow)
  const focusOrder = [
    'gold8g',
    'karat',
    'goldType',
    'silverTolaRate',
    'silverPerGram',
    'silverRate',
    'silverGrams',
    'copperRate',
    'copperGrams',
    'alloyRate',
    'alloyGrams',
    'palladiumRate',
    'palladiumGrams',
    'pieces',
    'totalWeight',
    'gemWeightCt',
    'gemWeightGrams',
    'wastagePercent',
    'otherWastage',
    'gemRatePerCt',
    'gemCostCt',
    'secondGemRatePerCt',
    'secondGemCostCt',
    'labour',
    'stoneSetting',
    'gemCuttingWastageWeightCt',
    'gemCuttingWastage',
    'gemCuttingCharges',
    'plating',
    'testing',
    'otherCharges',
    'profitPercent',
  ];

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const active = document.activeElement;
    if (!active || !active.id) return;
    const idx = focusOrder.indexOf(active.id);
    if (idx === -1) return;
    e.preventDefault();
    for (let i = idx + 1; i < focusOrder.length; i++) {
      const next = $(focusOrder[i]);
      if (next && next.offsetParent !== null && !next.readOnly && !next.disabled) {
        next.focus();
        if (next.select) next.select();
        break;
      }
    }
  });

  // Image upload (file picker & drag-and-drop)
  const handleImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      states[currentMode].imageDataUrl = reader.result;
      renderImagePreview(reader.result);
      saveDraft(currentMode, states[currentMode]);
    };
    reader.readAsDataURL(file);
  };

  $('imageInput').addEventListener('change', (e) => {
    handleImageFile(e.target.files?.[0]);
    e.target.value = '';
  });

  const dropzone = $('imageDropzone');
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    handleImageFile(e.dataTransfer?.files?.[0]);
  });

  $('btnRemoveImage').addEventListener('click', () => {
    states[currentMode].imageDataUrl = null;
    renderImagePreview(null);
    saveDraft(currentMode, states[currentMode]);
  });

  // Clear Modal
  $('btnClear').addEventListener('click', () => $('clearModal').classList.remove('hidden'));
  $('btnCancelClear').addEventListener('click', () => $('clearModal').classList.add('hidden'));
  $('clearModal').addEventListener('click', (e) => {
    if (e.target === $('clearModal')) $('clearModal').classList.add('hidden');
  });

  $('btnClearAll').addEventListener('click', () => {
    states[currentMode] =
      currentMode === 'gold' ? createDefaultGoldState() : createDefaultSilverState();
    hydrateInputsFromState();
    recalculateAndRender();
    $('clearModal').classList.add('hidden');
    showToast('Cleared all form values');
  });

  $('btnClearArticleOnly').addEventListener('click', () => {
    const prev = states[currentMode];
    const fresh =
      currentMode === 'gold' ? createDefaultGoldState() : createDefaultSilverState();
    if (currentMode === 'gold') {
      fresh.gold8g = prev.gold8g;
      fresh.karat = prev.karat;
      fresh.goldType = prev.goldType;
      fresh.perGramOverride = prev.perGramOverride;
      fresh.silverGrams = prev.silverGrams;
      fresh.silverRate = prev.silverRate;
      fresh.copperGrams = prev.copperGrams;
      fresh.copperRate = prev.copperRate;
      fresh.alloyGrams = prev.alloyGrams;
      fresh.alloyRate = prev.alloyRate;
      fresh.palladiumGrams = prev.palladiumGrams;
      fresh.palladiumRate = prev.palladiumRate;
    } else {
      fresh.tolaRate = prev.tolaRate;
      fresh.perGramRate = prev.perGramRate;
      fresh.rateMode = prev.rateMode;
      fresh.silverGrams = prev.silverGrams;
      fresh.silverRateOverride = prev.silverRateOverride;
      fresh.copperGrams = prev.copperGrams;
      fresh.copperRate = prev.copperRate;
      fresh.alloyGrams = prev.alloyGrams;
      fresh.alloyRate = prev.alloyRate;
    }
    states[currentMode] = fresh;
    hydrateInputsFromState();
    recalculateAndRender();
    $('clearModal').classList.add('hidden');
    showToast('Started new article — metal rates preserved');
  });

  // Print Preview Modal (Retail vs Wholesale)
  const openPrintPreview = (variant) => {
    const calc = getCurrentCalculation();
    const html = buildReportHtml(currentMode, states[currentMode], calc, variant);
    $('printModalTitle').textContent =
      variant === 'retail'
        ? 'Costing Sheet Preview — Retail'
        : 'Costing Sheet Preview — Wholesale';
    $('printPreviewBody').innerHTML = html;
    $('printMount').innerHTML = html;
    $('printModal').classList.remove('hidden');
  };

  $('btnPrintRetail').addEventListener('click', () => openPrintPreview('retail'));
  $('btnPrintWholesale').addEventListener('click', () => openPrintPreview('wholesale'));

  $('btnClosePrint').addEventListener('click', () => $('printModal').classList.add('hidden'));
  $('printModal').addEventListener('click', (e) => {
    if (e.target === $('printModal')) $('printModal').classList.add('hidden');
  });

  $('btnDoPrint').addEventListener('click', () => {
    window.print();
  });

  // Save to History + Supabase
  $('btnSave').addEventListener('click', () => {
    const s = states[currentMode];
    const billNumber = ($('billNumberInput').value || '').trim() || getNextBillNumber();
    s.billNumber = billNumber;
    const calc = getCurrentCalculation();
    const title =
      s.description ||
      [s.gemType, s.articleType].filter(Boolean).join(' ') ||
      (currentMode === 'gold' ? 'Untitled Gold Article' : 'Untitled Silver Article');
    const saved = saveToHistory({
      mode: currentMode,
      billNumber,
      title,
      pieces: s.pieces || '1',
      totalCost: calc.totalCost,
      costPerArticle: calc.costPerArticle,
      costPerArticleWithProfit: calc.costPerArticleWithProfit,
      calculations: calc,
      state: { ...s, billNumber },
    });
    updateHistoryBadge();
    showToast(`Saved ${billNumber} ("${title}")`);

    upsertCostingToSupabase(saved)
      .then(() => {
        const seq = parseBillSeq(billNumber);
        if (seq !== null) return upsertBillSequenceToSupabase(seq + 1);
      })
      .then(() => setSyncStatus(true, 'Supabase Synced'))
      .catch(() => setSyncStatus(false, 'Offline (Saved Local)'));
  });

  $('billNumberInput').addEventListener('input', (e) => {
    states.gold.billNumber = e.target.value;
    states.silver.billNumber = e.target.value;
    saveDraft(currentMode, states[currentMode]);
  });
  $('billNumberInput').addEventListener('blur', (e) => {
    const trimmed = e.target.value.trim() || getNextBillNumber();
    e.target.value = trimmed;
    states.gold.billNumber = trimmed;
    states.silver.billNumber = trimmed;
    saveDraft(currentMode, states[currentMode]);
  });

  // History Drawer
  $('btnHistory').addEventListener('click', () => {
    renderHistoryList();
    $('historyDrawerBackdrop').classList.remove('hidden');
    $('historySearch').focus();
  });
  $('historySearch').addEventListener('input', (e) => {
    historySearchQuery = e.target.value;
    renderHistoryList();
  });
  $('btnCloseHistory').addEventListener('click', () =>
    $('historyDrawerBackdrop').classList.add('hidden')
  );
  $('btnClearHistory').addEventListener('click', () => {
    clearAllHistory();
    const freshBill = getNextBillNumber();
    states.gold.billNumber = freshBill;
    states.silver.billNumber = freshBill;
    $('billNumberInput').value = freshBill;
    saveLocalDraft('gold', states.gold);
    saveLocalDraft('silver', states.silver);
    updateHistoryBadge();
    renderHistoryList();
    showToast(`History cleared — bill number reset to ${freshBill}`);
    clearAllCostingsInSupabase()
      .then(() => setSyncStatus(true, 'Supabase Synced'))
      .catch(() => setSyncStatus(false, 'Offline (Local)'));
  });
  $('historyDrawerBackdrop').addEventListener('click', (e) => {
    if (e.target === $('historyDrawerBackdrop')) {
      $('historyDrawerBackdrop').classList.add('hidden');
    }
  });

  document.querySelectorAll('[data-history-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      historyFilter = chip.dataset.historyFilter;
      document
        .querySelectorAll('[data-history-filter]')
        .forEach((c) => c.classList.toggle('active', c === chip));
      renderHistoryList();
    });
  });

  // Escape closes modals/drawer
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('clearModal').classList.add('hidden');
      $('printModal').classList.add('hidden');
      $('historyDrawerBackdrop').classList.add('hidden');
    }
  });
}

function updateHistoryBadge() {
  $('historyCount').textContent = String(loadHistory().length);
}

function renderHistoryList() {
  const listEl = $('historyList');
  const all = loadHistory();
  const byMode =
    historyFilter === 'all' ? all : all.filter((item) => item.mode === historyFilter);

  const q = historySearchQuery.trim().toLowerCase();
  const qCompact = q.replace(/\s+/g, '');
  const filtered = q
    ? byMode.filter((item) => {
        const bill = (item.billNumber || '').toLowerCase();
        const billCompact = bill.replace(/\s+/g, '');
        const title = (item.title || '').toLowerCase();
        return (
          bill.includes(q) ||
          (qCompact && billCompact.includes(qCompact)) ||
          title.includes(q)
        );
      })
    : byMode;

  if (!filtered.length) {
    listEl.innerHTML = q
      ? `<div class="history-empty">No bills matching "<strong>${q.replace(/</g, '&lt;')}</strong>".</div>`
      : `<div class="history-empty">No saved costings yet.<br/>Click <strong>Save</strong> to store a costing sheet.</div>`;
    return;
  }

  listEl.innerHTML = '';
  for (const item of filtered) {
    const card = document.createElement('div');
    card.className = 'history-item';
    const dt = new Date(item.savedAt).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    const billNo = item.billNumber || '—';

    card.innerHTML = `
      <div class="history-item-top">
        <div>
          <div class="history-item-title-row">
            <span class="history-bill-badge num">${billNo.replace(/</g, '&lt;')}</span>
            <span class="history-item-title">${item.title.replace(/</g, '&lt;')}</span>
          </div>
          <div class="history-item-meta"><span class="history-date">${dt}</span> &middot; ${item.pieces} pcs</div>
        </div>
        <span class="history-badge ${
          item.mode === 'gold' ? 'history-badge-gold' : 'history-badge-silver'
        }">${item.mode}</span>
      </div>
      <div class="history-item-stats num">
        <span>Lot: <strong>Rs. ${formatCurrency(item.totalCost)}</strong></span>
        <span>Each: <strong>Rs. ${formatCurrency(
          item.costPerArticleWithProfit || item.costPerArticle
        )}</strong></span>
      </div>
      <div class="history-item-actions">
        <button type="button" class="btn btn-secondary" style="flex:1;padding:5px 10px;font-size:12px" data-load-id="${item.id}">Load</button>
        <button type="button" class="btn btn-danger-ghost" style="padding:5px 10px;font-size:12px" data-delete-id="${item.id}">Delete</button>
      </div>
    `;

    card.querySelector('[data-load-id]').addEventListener('click', () => {
      currentMode = item.mode;
      states[currentMode] = {
        ...(currentMode === 'gold' ? createDefaultGoldState() : createDefaultSilverState()),
        ...item.state,
        billNumber: item.billNumber || item.state?.billNumber || getNextBillNumber(),
      };
      syncModeUI();
      $('historyDrawerBackdrop').classList.add('hidden');
      showToast(`Loaded ${billNo} ("${item.title}")`);
    });

    card.querySelector('[data-delete-id]').addEventListener('click', () => {
      deleteFromHistory(item.id);
      updateHistoryBadge();
      renderHistoryList();
      deleteCostingFromSupabase(item.id)
        .then(() => setSyncStatus(true, 'Supabase Synced'))
        .catch(() => setSyncStatus(false, 'Offline (Local)'));
    });

    listEl.appendChild(card);
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function setSyncStatus(online, label) {
  const pill = $('syncStatusPill');
  const text = $('syncStatusText');
  if (!pill || !text) return;
  pill.classList.remove('sync-connecting', 'sync-online', 'sync-offline');
  pill.classList.add(online ? 'sync-online' : 'sync-offline');
  text.textContent = label;
}

let draftSyncTimer = null;
function saveDraft(mode, state) {
  saveLocalDraft(mode, state);
  clearTimeout(draftSyncTimer);
  draftSyncTimer = setTimeout(() => {
    upsertDraftToSupabase(mode, state)
      .then(() => setSyncStatus(true, 'Supabase Synced'))
      .catch(() => setSyncStatus(false, 'Offline (Local)'));
  }, 1500);
}

async function initSupabaseSync() {
  try {
    const [remoteCostings, remoteSeq, remoteDrafts] = await Promise.all([
      fetchCostingsFromSupabase(),
      fetchBillSequenceFromSupabase(),
      fetchDraftsFromSupabase(),
    ]);

    const localCostings = loadHistory();
    const remoteIds = new Set(remoteCostings.map((r) => r.id));
    const localOnly = localCostings.filter((l) => !remoteIds.has(l.id));

    if (localOnly.length > 0) {
      await upsertManyCostingsToSupabase(localOnly);
    }

    const mergedMap = new Map();
    for (const item of [...remoteCostings, ...localOnly]) {
      const prev = mergedMap.get(item.id);
      if (!prev || new Date(item.savedAt) > new Date(prev.savedAt)) {
        mergedMap.set(item.id, item);
      }
    }
    const merged = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.savedAt) - new Date(a.savedAt)
    );

    replaceHistory(merged);
    if (remoteSeq > 0) setStoredBillSeq(remoteSeq);

    const nextBill = getNextBillNumber();
    if (!states.gold.gold8g && !states.gold.totalWeight && remoteDrafts.gold) {
      states.gold = { ...createDefaultGoldState(), ...remoteDrafts.gold };
    }
    if (!states.silver.tolaRate && !states.silver.totalWeight && remoteDrafts.silver) {
      states.silver = { ...createDefaultSilverState(), ...remoteDrafts.silver };
    }
    if (!states.gold.billNumber || states.gold.billNumber === 'A 0000000') {
      states.gold.billNumber = nextBill;
    }
    if (!states.silver.billNumber || states.silver.billNumber === 'A 0000000') {
      states.silver.billNumber = nextBill;
    }

    updateHistoryBadge();
    hydrateInputsFromState();
    recalculateAndRender();
    setSyncStatus(true, 'Supabase Synced');
  } catch {
    setSyncStatus(false, 'Offline (Local)');
  }
}

// Boot
initStaticControls();
bindEvents();
updateHistoryBadge();
syncModeUI();
initSupabaseSync();
