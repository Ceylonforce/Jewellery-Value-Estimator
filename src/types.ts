export type MetalMode = 'gold' | 'silver';

export type GoldType = 'White Gold' | 'Yellow Gold' | 'Red Gold' | 'Rose Gold' | 'Mixed Gold';

export interface AlloyMetalEntry {
  weight: number; // grams
  rate: number;   // Rs. per gram
}

export interface GemCostEntry {
  id: string;
  name: string;
  ratePerCarat: number; // Rs. per carat
  weightCarats: number; // carats
}

export interface CostingInput {
  id: string;
  referenceNo: string;
  createdAt: string;
  mode: MetalMode;

  // Article Info
  articleType: string;
  gemType: string;
  description: string;
  descriptionManual: boolean;
  articlePhoto: string | null; // Data URL (offline)
  notes: string;

  // Gold / Silver Mix Inputs
  goldPrice8g: number; // 24K gold price for 8g (1 Sovereign)
  goldType: GoldType;
  karat: number; // e.g., 14.2, 18, 22, 24

  // Silver mode inputs
  silverPureRatePerGram: number;
  silverPurityPercent: number; // e.g., 92.5

  // Added metals (for 8g gold batch, or per 10g silver batch)
  silver: AlloyMetalEntry;
  copper: AlloyMetalEntry;
  alloy: AlloyMetalEntry;
  palladium: AlloyMetalEntry;

  // Details of Article
  numberOfArticles: number;
  totalWeightGrams: number;
  gemsWeightCarats: number;
  gemsWeightAutoSync: boolean; // When true, gemsWeightCarats auto-sums from gemRows
  wastagePercent: number;
  otherWastageGrams: number;
  includeWastageInGoldValue: boolean;

  // Gem Cost Rows
  gemRows: GemCostEntry[];

  // Additional Charges (Lot Totals in Rs.)
  labourCharges: number;
  stoneSettings: number;
  platingCharges: number;
  testingCharges: number;
  otherCharges: number;

  // Profit
  profitPercent: number;
}

export interface CostingResult {
  // Metal Mix
  addMetalGrams: number;
  totalAddedMetalGrams: number;
  remainingMetalGrams: number;
  metalMixBalanced: boolean;
  metalMixOverAllocated: boolean;

  silverAmount: number;
  copperAmount: number;
  alloyAmount: number;
  palladiumAmount: number;

  perGramRate: number;
  sovereignRate: number; // 8g rate

  // Weights
  effectiveGemsCarats: number;
  gemsWeightGrams: number;
  totalGemRowsCarats: number;
  remainingGemCarats: number;
  gemsCaratsOverAllocated: boolean;
  gemsCaratsMismatch: boolean;

  netGoldWeight: number;
  wastageGrams: number;
  grossWeight: number;
  averageWeightPerArticle: number;

  // Cost Line Items
  metalValueTotal: number;
  metalValueEach: number;

  gemRowResults: Array<{
    id: string;
    name: string;
    total: number;
    each: number;
  }>;
  totalGemsCost: number;
  totalGemsCostEach: number;

  labourEach: number;
  stoneSettingsEach: number;
  platingEach: number;
  testingEach: number;
  otherChargesEach: number;

  // Totals
  totalCostOfArticles: number;
  profitAmount: number;
  costWithProfit: number;

  eachArticleCost: number;
  eachArticleCostWithProfit: number;
}

export interface ShopSettings {
  shopName: string;
  shopSubtitle: string;
  shopPhone: string;
  shopAddress: string;
  defaultGoldPrice8g: number;
  defaultSilverRate: number;
  defaultCopperRate: number;
  defaultAlloyRate: number;
  defaultPalladiumRate: number;
  defaultWastagePercent: number;
  defaultProfitPercent: number;
}

export interface SavedEstimate {
  id: string;
  referenceNo: string;
  savedAt: string;
  input: CostingInput;
  summary: {
    description: string;
    mode: MetalMode;
    numberOfArticles: number;
    totalCost: number;
    costWithProfit: number;
    eachArticleCost: number;
    eachArticleCostWithProfit: number;
  };
}
