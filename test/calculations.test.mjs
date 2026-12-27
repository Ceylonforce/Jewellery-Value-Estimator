import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGoldCosting, calculateSilverCosting } from '../js/calculations.js';

test('Gold Costing: 22K Gold with alloy mix, gems, wastage, charges, and profit', () => {
  const res = calculateGoldCosting({
    gold8g: '200000',
    karat: '22',
    silverGrams: '0.5',
    silverRate: '400',
    copperGrams: '0.23',
    copperRate: '100',
    alloyGrams: '0',
    alloyRate: '0',
    palladiumGrams: '0',
    palladiumRate: '0',
    pieces: '2',
    totalWeight: '10',
    gemWeightCt: '2.5', // 2.5 * 0.2 = 0.5 g
    wastagePercent: '10', // 9.5 * 10% = 0.95 g
    otherWastage: '0.05', // gross = 9.5 + 0.95 + 0.05 = 10.5 g
    gemRatePerCt: '10000',
    gemCostCt: '2.5', // 25,000
    diamondRatePerCt: '50000',
    diamondCostCt: '0.2', // 10,000
    labour: '5000',
    stoneSetting: '2000',
    gemCuttingWastage: '0',
    plating: '1000',
    testing: '500',
    otherCharges: '1500',
    profitPercent: '20',
  });

  // Silver = 200, Copper = 23 -> Total mix = 200,223
  assert.equal(res.silverCost, 200);
  assert.equal(res.copperCost, 23);
  // Add metal = (24 / 22 * 8) - 8 = 0.7272... -> 0.73
  assert.equal(res.addMetalGrams, 0.73);
  // Sovereign Rate = (200223 / 24) * 22 = 183537.75 -> rounded 1 dec = 183537.8
  assert.equal(res.sovereignRate, 183537.8);
  // Per Gram = 183537.8 / 8 = 22942.225 -> rounded 1 dec = 22942.2
  assert.equal(res.perGramRate, 22942.2);

  // Weights
  assert.equal(res.gemWeightGrams, 0.5);
  assert.equal(res.netWeight, 9.5);
  assert.equal(res.wastageGrams, 0.95);
  assert.equal(res.grossWeight, 10.5);
  assert.equal(res.averageWeight, 5.25);

  // Gold Value = (183537.8 / 8) * 10.5 = 240893.3625 -> 240893.4
  assert.equal(res.goldValue, 240893.4);
  assert.equal(res.gemTotal, 25000);
  assert.equal(res.diamondTotal, 10000);

  // Total Cost = 240893.4 + 25000 + 10000 + 5000 + 2000 + 1000 + 500 + 1500 = 285893.4
  assert.equal(res.totalCost, 285893.4);
  assert.equal(res.costPerArticle, 142946.7);

  // Profit 20% = 57178.68 -> 57178.7
  assert.equal(res.profitAmount, 57178.7);
  // Total with profit = Math.round(285893.4 + 57178.7) = 343072
  assert.equal(res.totalWithProfit, 343072);
  // Per article with profit = Math.round(343072 / 2) = 171536
  assert.equal(res.costPerArticleWithProfit, 171536);
});

test('Gold Costing: direct Per Gram override computes Sovereign Rate = Per Gram * 8', () => {
  const res = calculateGoldCosting({
    perGramOverride: '25000',
    pieces: '1',
    totalWeight: '8',
  });
  assert.equal(res.sovereignRate, 200000);
  assert.equal(res.goldValue, 200000);
});

test('Silver Costing: TOLA Rate (11.6g), Mixed Tola Rate, and full breakdown', () => {
  const res = calculateSilverCosting({
    rateMode: 'tola',
    tolaRate: '5800', // 5800 / 11.6 = 500 per gram
    silverGrams: '11.6',
    copperGrams: '0.8',
    copperRate: '100', // 80
    alloyGrams: '0.2',
    alloyRate: '200', // 40
    pieces: '4',
    totalWeight: '40',
    gemWeightCt: '5', // 1 g
    wastagePercent: '10', // 3.9 g
    otherWastage: '0.1', // gross = 39 + 3.9 + 0.1 = 43 g
    gemRatePerCt: '1000',
    gemCostCt: '5', // 5,000
    otherGemRatePerCt: '500',
    otherGemCostCt: '2', // 1,000
    labour: '4000',
    stoneSetting: '1200',
    gemCuttingWastage: '0',
    plating: '800',
    testing: '400',
    otherCharges: '600',
  });

  assert.equal(res.perGramRate, 500);
  assert.equal(res.silverCost, 5800);
  assert.equal(res.copperCost, 80);
  assert.equal(res.alloyCost, 40);
  // Mixed tola = ((500*11.6 + 80 + 40) / (11.6 + 0.8 + 0.2)) * 11.6 = (5920 / 12.6) * 11.6 = 5450.158 -> 5450
  assert.equal(res.mixedTolaRate, 5450);

  assert.equal(res.netWeight, 39);
  assert.equal(res.wastageGrams, 3.9);
  assert.equal(res.grossWeight, 43);
  assert.equal(res.averageWeight, 10.75);

  // Silver Value = 500 * 43 = 21,500
  assert.equal(res.silverValue, 21500);
  // Total = 21500 + 5000 + 1000 + 4000 + 1200 + 800 + 400 + 600 = 34,500
  assert.equal(res.totalCost, 34500);
  assert.equal(res.costPerArticle, 8625);
});

test('Gold Costing: auto Gem Cutting Wastage excludes Diamond', () => {
  const res = calculateGoldCosting({
    gemType: 'Blue Sapphire & Diamond',
    gemRatePerCt: '25000',
    gemCostCt: '1',
    gemCuttingWastageWeightCt: '1', // (25000 / 100) * 1 = 250
    diamondRatePerCt: '120000',
    diamondCostCt: '0.2', // excluded
    pieces: '1',
  });
  assert.equal(res.totalCost, 250 + 25000 + 24000);

  const diamondOnly = calculateGoldCosting({
    gemType: 'Diamond',
    gemRatePerCt: '120000',
    gemCostCt: '1',
    gemCuttingWastageWeightCt: '1',
    pieces: '1',
  });
  assert.equal(diamondOnly.totalCost, 120000);
});
