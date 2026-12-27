import { CONSTANTS } from './constants.js';

/**
 * Safely parse a numeric string (handling commas and empty values).
 */
export function parseNum(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const cleaned = String(value).replace(/,/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Round to a fixed number of decimal places.
 */
export function roundTo(value, decimals = 2) {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Format currency / decimal numbers with thousands separators (matching C# "{0:#,##0.00}").
 */
export function formatCurrency(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0.00';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format weight values up to 3 decimal places cleanly.
 */
export function formatWeight(value, decimals = 3) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0';
  const rounded = roundTo(value, decimals);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * Gold Costing Engine — faithfully implements every formula from Form1.cs & Report1.rdlc
 */
export function calculateGoldCosting(input) {
  const gold8g = parseNum(input.gold8g);
  const karat = parseNum(input.karat);

  // Added metals: grams * ratePerGram = cost (rounded to 2 dec)
  const silverGrams = parseNum(input.silverGrams);
  const silverRate = parseNum(input.silverRate);
  const silverCost = roundTo(silverGrams * silverRate, 2);

  const copperGrams = parseNum(input.copperGrams);
  const copperRate = parseNum(input.copperRate);
  const copperCost = roundTo(copperGrams * copperRate, 2);

  const alloyGrams = parseNum(input.alloyGrams);
  const alloyRate = parseNum(input.alloyRate);
  const alloyCost = roundTo(alloyGrams * alloyRate, 2);

  const palladiumGrams = parseNum(input.palladiumGrams);
  const palladiumRate = parseNum(input.palladiumRate);
  const palladiumCost = roundTo(palladiumGrams * palladiumRate, 2);

  const totalAddedMetalGrams = roundTo(
    silverGrams + copperGrams + alloyGrams + palladiumGrams,
    3
  );
  const totalAddedMetalCost = roundTo(
    silverCost + copperCost + alloyCost + palladiumCost,
    2
  );

  // Add Metal (g) = ((24 / Karat) * 8) - 8
  let addMetalGrams = 0;
  if (karat > 0) {
    const raw = (CONSTANTS.PURE_KARAT / karat) * CONSTANTS.SOVEREIGN_GRAMS;
    addMetalGrams = raw > 0 ? roundTo(raw - CONSTANTS.SOVEREIGN_GRAMS, 2) : 0;
  }

  // Sovereign Rate & Per Gram Rate
  // Form1.CaluclateSouvering() = gold8g + silverCost + copperCost + alloyCost + palladiumCost
  // Form1.CalSoveringValue() = Math.Abs((totalMetalMix / 24) * karat)
  // Also supports direct Per Gram override (Form1.txtPerGram_TextChanged: SoverRate = PerGram * 8)
  const totalMetalMix = gold8g + silverCost + copperCost + alloyCost + palladiumCost;
  let sovereignRate = 0;
  let perGramRate = 0;

  if (input.perGramOverride !== null && input.perGramOverride !== undefined && input.perGramOverride !== '') {
    perGramRate = parseNum(input.perGramOverride);
    sovereignRate = roundTo(perGramRate * CONSTANTS.SOVEREIGN_GRAMS, 1);
  } else {
    sovereignRate = roundTo(Math.abs((totalMetalMix / CONSTANTS.PURE_KARAT) * karat), 1);
    perGramRate = roundTo(sovereignRate / CONSTANTS.SOVEREIGN_GRAMS, 1);
  }

  // Article Weights
  const pieces = parseNum(input.pieces);
  const totalWeight = parseNum(input.totalWeight);
  const gemWeightCt = parseNum(input.gemWeightCt);

  // Gem weight in grams: Ct * 0.2 (unless manually overridden)
  const gemWeightGrams =
    input.gemWeightGramsOverride !== null &&
    input.gemWeightGramsOverride !== undefined &&
    input.gemWeightGramsOverride !== ''
      ? parseNum(input.gemWeightGramsOverride)
      : roundTo(gemWeightCt * CONSTANTS.CARAT_TO_GRAM, 3);

  // Net Gold Weight = Total Weight - Gem Weight (g)
  const netWeight = roundTo(totalWeight - gemWeightGrams, 3);

  // Wastage (g) = (Net Weight / 100) * Wastage %
  const wastagePercent = parseNum(input.wastagePercent);
  const wastageGrams = roundTo((netWeight / 100) * wastagePercent, 3);

  // Other Wastage (g)
  const otherWastage = parseNum(input.otherWastage);

  // Gross Weight = Net Weight + Wastage (g) + Other Wastage (g)
  const grossWeight = roundTo(netWeight + wastageGrams + otherWastage, 3);

  // Average Weight = Gross Weight / No of Articles
  const averageWeight = pieces > 0 ? roundTo(grossWeight / pieces, 3) : 0;

  // Cost of Article (Lot Totals)
  // Gold Value = (Sovereign Rate / 8) * Gross Weight
  const goldValue = roundTo((sovereignRate / CONSTANTS.SOVEREIGN_GRAMS) * grossWeight, 1);

  // Gems Value = Per Ct Rate * Carat Weight (or direct total if overridden)
  const gemRatePerCt = parseNum(input.gemRatePerCt);
  const gemCostCt = parseNum(input.gemCostCt);
  const gemTotal = roundTo(Math.abs(gemRatePerCt * gemCostCt), 1);

  // Diamond Value = Per Ct Rate * Carat Weight
  const diamondRatePerCt = parseNum(input.diamondRatePerCt);
  const diamondCostCt = parseNum(input.diamondCostCt);
  const diamondTotal = roundTo(Math.abs(diamondRatePerCt * diamondCostCt), 1);

  // Auto Gem Cutting Wastage: (total non-diamond price per Ct / 100) * user-entered weight (Ct)
  const primaryGemName = (input.gemType || '').split('&')[0].trim().toLowerCase();
  const isPrimaryDiamond = primaryGemName === 'diamond';
  const nonDiamondPricePerCtSum = isPrimaryDiamond ? 0 : Math.abs(gemRatePerCt);
  const gemCuttingWastageWeightCt = roundTo(Math.max(0, parseNum(input.gemCuttingWastageWeightCt)), 3);
  const autoGemCuttingWastage = roundTo(
    (nonDiamondPricePerCtSum / 100) * gemCuttingWastageWeightCt,
    2
  );

  const labour = parseNum(input.labour);
  const stoneSetting = parseNum(input.stoneSetting);
  const gemCuttingWastage = input.gemCuttingWastageManual
    ? parseNum(input.gemCuttingWastage)
    : input.gemCuttingWastage !== '' && input.gemCuttingWastage !== undefined
      ? parseNum(input.gemCuttingWastage)
      : autoGemCuttingWastage;
  const effectiveGemCuttingWastageWeightCt = gemCuttingWastage > 0 ? gemCuttingWastageWeightCt : 0;
  const gemCuttingCharges = parseNum(input.gemCuttingCharges);
  const plating = parseNum(input.plating);
  const testing = parseNum(input.testing);
  const otherCharges = parseNum(input.otherCharges);

  // Per-article breakdown (GetPerCost = amount / pieces, rounded to 1 dec as in Form1)
  const perPiece = (amt) => (pieces > 0 ? roundTo(amt / pieces, 1) : 0);

  const each = {
    goldValue: perPiece(goldValue),
    gemTotal: perPiece(gemTotal),
    diamondTotal: perPiece(diamondTotal),
    labour: perPiece(labour),
    stoneSetting: perPiece(stoneSetting),
    gemCuttingWastage: perPiece(gemCuttingWastage),
    gemCuttingCharges: perPiece(gemCuttingCharges),
    plating: perPiece(plating),
    testing: perPiece(testing),
    otherCharges: perPiece(otherCharges),
  };

  // Lot Total Cost & Each Article Cost
  const rawTotalCost =
    goldValue +
    gemTotal +
    diamondTotal +
    labour +
    stoneSetting +
    gemCuttingWastage +
    gemCuttingCharges +
    plating +
    testing +
    otherCharges;

  const totalCost = rawTotalCost > 0 ? roundTo(rawTotalCost, 1) : 0;
  const costPerArticle = pieces > 0 && rawTotalCost > 0 ? roundTo(rawTotalCost / pieces, 1) : 0;

  // Profit calculations (matching Form1.txtProfit_TextChanged)
  const profitPercent = parseNum(input.profitPercent);
  const profitAmount = totalCost > 0 ? roundTo((totalCost * profitPercent) / 100, 1) : 0;
  const totalWithProfit = totalCost > 0 ? Math.round(totalCost + profitAmount) : 0;
  const costPerArticleWithProfit =
    pieces > 0 && totalWithProfit > 0 ? Math.round(totalWithProfit / pieces) : 0;

  return {
    silverCost,
    copperCost,
    alloyCost,
    palladiumCost,
    totalAddedMetalGrams,
    totalAddedMetalCost,
    totalMetalMix,
    addMetalGrams,
    sovereignRate,
    perGramRate,
    gemWeightGrams,
    netWeight,
    wastageGrams,
    grossWeight,
    averageWeight,
    goldValue,
    gemTotal,
    diamondTotal,
    gemCuttingWastageWeightCt: effectiveGemCuttingWastageWeightCt,
    each,
    totalCost,
    costPerArticle,
    profitPercent,
    profitAmount,
    totalWithProfit,
    costPerArticleWithProfit,
  };
}

/**
 * Silver Costing Engine — faithfully implements every formula from Form3.cs & Report2.rdlc
 */
export function calculateSilverCosting(input) {
  // TOLA Rate <-> Per Gram (1 Tola = 11.6 g)
  let tolaRate = parseNum(input.tolaRate);
  let perGramRate = 0;

  if (input.rateMode === 'perGram') {
    perGramRate = parseNum(input.perGramRate);
    tolaRate = roundTo(perGramRate * CONSTANTS.TOLA_GRAMS, 1);
  } else {
    perGramRate = roundTo(tolaRate / CONSTANTS.TOLA_GRAMS, 1);
  }

  // Added Metals (Silver, Copper, Alloy)
  const silverGrams = parseNum(input.silverGrams);
  const silverRate =
    input.silverRateOverride !== null &&
    input.silverRateOverride !== undefined &&
    input.silverRateOverride !== ''
      ? parseNum(input.silverRateOverride)
      : perGramRate;
  const silverCost = roundTo(silverGrams * silverRate, 1);

  const copperGrams = parseNum(input.copperGrams);
  const copperRate = parseNum(input.copperRate);
  const copperCost = roundTo(copperGrams * copperRate, 1);

  const alloyGrams = parseNum(input.alloyGrams);
  const alloyRate = parseNum(input.alloyRate);
  const alloyCost = roundTo(alloyGrams * alloyRate, 1);

  const totalAddedMetalGrams = roundTo(silverGrams + copperGrams + alloyGrams, 3);
  const totalAddedMetalCost = roundTo(silverCost + copperCost + alloyCost, 2);

  // Mixed Tola Rate (Form3.SoverRate):
  // ((perGram * 11.6) + copperCost + alloyCost) / (11.6 + copperGrams + alloyGrams) * 11.6
  const mixNumerator = perGramRate * CONSTANTS.TOLA_GRAMS + copperCost + alloyCost;
  const mixDenominator = CONSTANTS.TOLA_GRAMS + copperGrams + alloyGrams;
  const mixedTolaRate = mixDenominator > 0 ? Math.round((mixNumerator / mixDenominator) * CONSTANTS.TOLA_GRAMS) : 0;
  const mixedPerGramRate = roundTo(mixedTolaRate / CONSTANTS.TOLA_GRAMS, 1);

  // Weights
  const pieces = parseNum(input.pieces);
  const totalWeight = parseNum(input.totalWeight);
  const gemWeightCt = parseNum(input.gemWeightCt);

  const gemWeightGrams =
    input.gemWeightGramsOverride !== null &&
    input.gemWeightGramsOverride !== undefined &&
    input.gemWeightGramsOverride !== ''
      ? parseNum(input.gemWeightGramsOverride)
      : roundTo(gemWeightCt * CONSTANTS.CARAT_TO_GRAM, 3);

  const netWeight = roundTo(totalWeight - gemWeightGrams, 3);
  const wastagePercent = parseNum(input.wastagePercent);
  const wastageGrams = roundTo((netWeight / 100) * wastagePercent, 3);
  const otherWastage = parseNum(input.otherWastage);
  const grossWeight = roundTo(netWeight + wastageGrams + otherWastage, 3);
  const averageWeight = pieces > 0 ? roundTo(grossWeight / pieces, 3) : 0;

  // Silver Value = Per Gram * Gross Weight (Form3.CalulateSilverValue)
  const silverValue = roundTo(perGramRate * grossWeight, 1);

  // Gems Value & Other Gems Value
  const gemRatePerCt = parseNum(input.gemRatePerCt);
  const gemCostCt = parseNum(input.gemCostCt);
  const gemTotal = roundTo(Math.abs(gemRatePerCt * gemCostCt), 1);

  const otherGemRatePerCt = parseNum(input.otherGemRatePerCt);
  const otherGemCostCt = parseNum(input.otherGemCostCt);
  const otherGemTotal = roundTo(Math.abs(otherGemRatePerCt * otherGemCostCt), 1);

  const primaryGemName = (input.gemType || '').split('&')[0].trim().toLowerCase();
  const isPrimaryDiamond = primaryGemName === 'diamond';
  const secondaryGemName = (input.gemType || '').split('&')[1]?.trim().toLowerCase() || '';
  const isSecondaryDiamond = secondaryGemName === 'diamond';
  const nonDiamondPricePerCtSum =
    (isPrimaryDiamond ? 0 : Math.abs(gemRatePerCt)) +
    (isSecondaryDiamond ? 0 : Math.abs(otherGemRatePerCt));
  const gemCuttingWastageWeightCt = roundTo(Math.max(0, parseNum(input.gemCuttingWastageWeightCt)), 3);
  const autoGemCuttingWastage = roundTo(
    (nonDiamondPricePerCtSum / 100) * gemCuttingWastageWeightCt,
    2
  );

  const labour = parseNum(input.labour);
  const stoneSetting = parseNum(input.stoneSetting);
  const gemCuttingWastage = input.gemCuttingWastageManual
    ? parseNum(input.gemCuttingWastage)
    : input.gemCuttingWastage !== '' && input.gemCuttingWastage !== undefined
      ? parseNum(input.gemCuttingWastage)
      : autoGemCuttingWastage;
  const effectiveGemCuttingWastageWeightCt = gemCuttingWastage > 0 ? gemCuttingWastageWeightCt : 0;
  const gemCuttingCharges = parseNum(input.gemCuttingCharges);
  const plating = parseNum(input.plating);
  const testing = parseNum(input.testing);
  const otherCharges = parseNum(input.otherCharges);

  const perPiece = (amt) => (pieces > 0 ? roundTo(amt / pieces, 1) : 0);

  const each = {
    silverValue: pieces > 0 ? Math.round(silverValue / pieces) : 0,
    gemTotal: perPiece(gemTotal),
    otherGemTotal: perPiece(otherGemTotal),
    labour: perPiece(labour),
    stoneSetting: perPiece(stoneSetting),
    gemCuttingWastage: perPiece(gemCuttingWastage),
    gemCuttingCharges: perPiece(gemCuttingCharges),
    plating: perPiece(plating),
    testing: perPiece(testing),
    otherCharges: perPiece(otherCharges),
  };

  // Note: Form3.CalFinalAmountTotal sums all cost items
  const rawTotalCost =
    silverValue +
    gemTotal +
    otherGemTotal +
    labour +
    stoneSetting +
    gemCuttingWastage +
    gemCuttingCharges +
    plating +
    testing +
    otherCharges;

  const totalCost = rawTotalCost > 0 ? roundTo(rawTotalCost, 1) : 0;
  const costPerArticle = pieces > 0 && rawTotalCost > 0 ? roundTo(rawTotalCost / pieces, 1) : 0;

  // Optional Profit % support (0 by default so Silver matches original Form3 when blank)
  const profitPercent = parseNum(input.profitPercent);
  const profitAmount = totalCost > 0 && profitPercent > 0 ? roundTo((totalCost * profitPercent) / 100, 1) : 0;
  const totalWithProfit = totalCost > 0 ? Math.round(totalCost + profitAmount) : 0;
  const costPerArticleWithProfit =
    pieces > 0 && totalWithProfit > 0 ? Math.round(totalWithProfit / pieces) : 0;

  return {
    tolaRate,
    perGramRate,
    silverRate,
    silverCost,
    copperCost,
    alloyCost,
    totalAddedMetalGrams,
    totalAddedMetalCost,
    mixedTolaRate,
    mixedPerGramRate,
    gemWeightGrams,
    netWeight,
    wastageGrams,
    grossWeight,
    averageWeight,
    silverValue,
    gemTotal,
    otherGemTotal,
    gemCuttingWastageWeightCt: effectiveGemCuttingWastageWeightCt,
    each,
    totalCost,
    costPerArticle,
    profitPercent,
    profitAmount,
    totalWithProfit,
    costPerArticleWithProfit,
  };
}
