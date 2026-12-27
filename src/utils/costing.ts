import { CostingInput, CostingResult } from '../types';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Core jewellery costing engine matching the exact workshop formulas:
 *
 * Gold Mode (per 1 Sovereign = 8g of 24K pure gold):
 *   Add Metal (g) = 8 * (24 - Karat) / Karat
 *   Total Batch Weight = 8 + Add Metal (g) = 8 * 24 / Karat
 *   Batch Cost = Gold(8g) + Silver(g*rate) + Copper(g*rate) + Alloy(g*rate) + Palladium(g*rate)
 *   Per Gram Rate = round(Batch Cost / Total Batch Weight)
 *   Sovereign Rate (8g) = Per Gram Rate * 8
 *
 * Silver Mode (per 10g of pure 999 silver):
 *   Add Metal (g) = 10 * (100 - Purity%) / Purity%
 *   Total Batch Weight = 10 + Add Metal (g)
 *   Batch Cost = (10 * Pure Silver Rate/g) + Copper + Alloy + Palladium
 *   Per Gram Rate = round(Batch Cost / Total Batch Weight)
 *   Sovereign Rate (8g) = Per Gram Rate * 8
 *
 * Weights & Valuation:
 *   1 Carat (Ct.) = 0.2 grams
 *   Net Gold Weight = max(0, Total Weight - Gems Weight in grams)
 *   Wastage (g) = Net Gold Weight * (Wastage % / 100)
 *   Gross Weight = includeWastageInGoldValue
 *     ? Net Gold Weight + Wastage (g) + Other Wastage (g)
 *     : Net Gold Weight + Other Wastage (g)
 *   Average Weight / Article = Net Gold Weight / Number of Articles
 */
export function calculateCosting(input: CostingInput): CostingResult {
  const count = Math.max(1, Math.floor(input.numberOfArticles || 1));

  let addMetalExact = 0;
  let totalBatchGrams = 8;
  let baseMetalCost = 0;

  const silverAmount = round2((input.silver.weight || 0) * (input.silver.rate || 0));
  const copperAmount = round2((input.copper.weight || 0) * (input.copper.rate || 0));
  const alloyAmount = round2((input.alloy.weight || 0) * (input.alloy.rate || 0));
  const palladiumAmount = round2((input.palladium.weight || 0) * (input.palladium.rate || 0));

  let totalAddedMetalGrams = 0;

  if (input.mode === 'gold') {
    const karat = Math.min(24, Math.max(0, input.karat || 0));
    addMetalExact = karat > 0 && karat < 24 ? (8 * (24 - karat)) / karat : 0;
    totalBatchGrams = 8 + addMetalExact;
    baseMetalCost =
      (input.goldPrice8g || 0) +
      silverAmount +
      copperAmount +
      alloyAmount +
      palladiumAmount;
    totalAddedMetalGrams = round2(
      (input.silver.weight || 0) +
        (input.copper.weight || 0) +
        (input.alloy.weight || 0) +
        (input.palladium.weight || 0)
    );
  } else {
    // Silver mode: base batch is 10g of pure silver
    const purity = Math.min(100, Math.max(1, input.silverPurityPercent || 92.5));
    addMetalExact = purity < 100 ? (10 * (100 - purity)) / purity : 0;
    totalBatchGrams = 10 + addMetalExact;
    baseMetalCost =
      10 * (input.silverPureRatePerGram || 0) +
      copperAmount +
      alloyAmount +
      palladiumAmount;
    totalAddedMetalGrams = round2(
      (input.copper.weight || 0) +
        (input.alloy.weight || 0) +
        (input.palladium.weight || 0)
    );
  }

  const addMetalGrams = round2(addMetalExact);
  const remainingMetalGrams = round2(addMetalGrams - totalAddedMetalGrams);
  const metalMixOverAllocated = remainingMetalGrams < -0.005;
  const metalMixBalanced =
    addMetalGrams === 0
      ? totalAddedMetalGrams === 0
      : Math.abs(remainingMetalGrams) <= 0.01;

  const perGramRate =
    totalBatchGrams > 0 ? Math.round(baseMetalCost / totalBatchGrams) : 0;
  const sovereignRate = perGramRate * 8;

  // Gem weights
  const totalGemRowsCarats = round2(
    input.gemRows.reduce((sum, g) => sum + (g.weightCarats || 0), 0)
  );
  const effectiveGemsCarats = input.gemsWeightAutoSync
    ? totalGemRowsCarats
    : round2(input.gemsWeightCarats || 0);

  const remainingGemCarats = round2(effectiveGemsCarats - totalGemRowsCarats);
  const gemsCaratsOverAllocated =
    !input.gemsWeightAutoSync && remainingGemCarats < -0.005;
  const gemsCaratsMismatch =
    !input.gemsWeightAutoSync &&
    effectiveGemsCarats > 0 &&
    Math.abs(remainingGemCarats) > 0.005;

  const gemsWeightGrams = round2(effectiveGemsCarats * 0.2);
  const netGoldWeight = round2(
    Math.max(0, (input.totalWeightGrams || 0) - gemsWeightGrams)
  );
  const wastageGrams = round2(
    netGoldWeight * ((input.wastagePercent || 0) / 100)
  );
  const otherWastage = round2(input.otherWastageGrams || 0);

  const grossWeight = round2(
    input.includeWastageInGoldValue
      ? netGoldWeight + wastageGrams + otherWastage
      : netGoldWeight + otherWastage
  );

  const averageWeightPerArticle = round2(netGoldWeight / count);

  // Cost of Article
  const metalValueTotal = Math.round(grossWeight * perGramRate);
  const metalValueEach = Math.round(metalValueTotal / count);

  const gemRowResults = input.gemRows.map((g) => {
    const total = Math.round((g.ratePerCarat || 0) * (g.weightCarats || 0));
    return {
      id: g.id,
      name: g.name,
      total,
      each: Math.round(total / count),
    };
  });

  const totalGemsCost = gemRowResults.reduce((sum, r) => sum + r.total, 0);
  const totalGemsCostEach = Math.round(totalGemsCost / count);

  const labour = Math.round(input.labourCharges || 0);
  const stoneSettings = Math.round(input.stoneSettings || 0);
  const plating = Math.round(input.platingCharges || 0);
  const testing = Math.round(input.testingCharges || 0);
  const otherCharges = Math.round(input.otherCharges || 0);

  const totalCostOfArticles =
    metalValueTotal +
    totalGemsCost +
    labour +
    stoneSettings +
    plating +
    testing +
    otherCharges;

  const profitAmount = Math.round(
    totalCostOfArticles * ((input.profitPercent || 0) / 100)
  );
  const costWithProfit = totalCostOfArticles + profitAmount;

  const eachArticleCost = Math.round(totalCostOfArticles / count);
  const eachArticleCostWithProfit = Math.round(costWithProfit / count);

  return {
    addMetalGrams,
    totalAddedMetalGrams,
    remainingMetalGrams,
    metalMixBalanced,
    metalMixOverAllocated,

    silverAmount,
    copperAmount,
    alloyAmount,
    palladiumAmount,

    perGramRate,
    sovereignRate,

    effectiveGemsCarats,
    gemsWeightGrams,
    totalGemRowsCarats,
    remainingGemCarats,
    gemsCaratsOverAllocated,
    gemsCaratsMismatch,

    netGoldWeight,
    wastageGrams,
    grossWeight,
    averageWeightPerArticle,

    metalValueTotal,
    metalValueEach,

    gemRowResults,
    totalGemsCost,
    totalGemsCostEach,

    labourEach: Math.round(labour / count),
    stoneSettingsEach: Math.round(stoneSettings / count),
    platingEach: Math.round(plating / count),
    testingEach: Math.round(testing / count),
    otherChargesEach: Math.round(otherCharges / count),

    totalCostOfArticles,
    profitAmount,
    costWithProfit,

    eachArticleCost,
    eachArticleCostWithProfit,
  };
}
