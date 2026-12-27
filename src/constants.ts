import { CostingInput, GoldType, ShopSettings } from './types';

export const ARTICLE_TYPES: string[] = [
  'Ring',
  'Pendant',
  'Bangle',
  'Bracelet',
  'Necklace',
  'Earring',
  'Coin',
  'Chain',
  'Savadi',
  'Set',
  'Repair Jewellery',
  'Other',
  'Cluster',
  'Single Cluster Ring',
  'Single Cluster Pendant',
  'Single Cluster Earrings',
  'Single Cluster Set',
  'Double Cluster Ring',
  'Double Cluster Pendant',
  'Double Cluster Earrings',
  'Double Cluster Set',
  'Triple Cluster Ring',
  'Triple Cluster Pendant',
  'Triple Cluster Earrings',
  'Triple Cluster Set',
  'Long Chain',
  'Tuzzle',
];

export const GEM_TYPES: string[] = [
  'Blue Sapphire & Diamond',
  'Blue Sapphire',
  'Diamond',
  'Ruby & Diamond',
  'Ruby',
  'Emerald & Diamond',
  'Emerald',
  'Yellow Sapphire & Diamond',
  'Yellow Sapphire',
  'Pink Sapphire & Diamond',
  'Pink Sapphire',
  'Padparadscha & Diamond',
  'Cat\'s Eye & Diamond',
  'Alexandrite & Diamond',
  'White Sapphire',
  'Garnet',
  'Amethyst',
  'Blue Topaz',
  'Pearl',
  'Mixed Gems',
  'None (Plain Metal)',
];

export const GOLD_TYPES: GoldType[] = [
  'White Gold',
  'Yellow Gold',
  'Red Gold',
  'Rose Gold',
  'Mixed Gold',
];

export const COMMON_KARATS: number[] = [24, 22, 18, 14.2, 14, 10, 9];

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'Devasurendra Gems & Jewellers (Private) LTD.',
  shopSubtitle: 'Fine Gems & Custom Jewellery Manufacturing',
  shopPhone: '',
  shopAddress: '',
  defaultGoldPrice8g: 347000,
  defaultSilverRate: 700,
  defaultCopperRate: 50,
  defaultAlloyRate: 1500,
  defaultPalladiumRate: 20000,
  defaultWastagePercent: 10,
  defaultProfitPercent: 10,
};

export function generateReferenceNo(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(100 + Math.random() * 900);
  return `EST-${y}${m}${d}-${rand}`;
}

export function createBlankEstimate(settings: ShopSettings, mode: 'gold' | 'silver' = 'gold'): CostingInput {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `est-${Date.now()}`,
    referenceNo: generateReferenceNo(),
    createdAt: new Date().toISOString(),
    mode,

    articleType: 'Single Cluster Ring',
    gemType: 'Blue Sapphire & Diamond',
    description: 'Blue Sapphire & Diamond Single Cluster Ring',
    descriptionManual: false,
    articlePhoto: null,
    notes: '',

    goldPrice8g: settings.defaultGoldPrice8g,
    goldType: 'White Gold',
    karat: 18,

    silverPureRatePerGram: settings.defaultSilverRate,
    silverPurityPercent: 92.5,

    silver: { weight: 0, rate: settings.defaultSilverRate },
    copper: { weight: 0, rate: settings.defaultCopperRate },
    alloy: { weight: 0, rate: settings.defaultAlloyRate },
    palladium: { weight: 0, rate: settings.defaultPalladiumRate },

    numberOfArticles: 1,
    totalWeightGrams: 0,
    gemsWeightCarats: 0,
    gemsWeightAutoSync: true,
    wastagePercent: settings.defaultWastagePercent,
    otherWastageGrams: 0,
    includeWastageInGoldValue: true,

    gemRows: [
      { id: 'gem-1', name: 'Blue Sapphire', ratePerCarat: 0, weightCarats: 0 },
      { id: 'gem-2', name: 'Diamond', ratePerCarat: 0, weightCarats: 0 },
    ],

    labourCharges: 0,
    stoneSettings: 0,
    platingCharges: 0,
    testingCharges: 0,
    otherCharges: 0,

    profitPercent: settings.defaultProfitPercent,
  };
}

/**
 * Sample estimate matching the owner's walkthrough from the recording
 * so the user can test and verify every calculation immediately.
 */
export function createSampleEstimate(settings: ShopSettings): CostingInput {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `est-${Date.now()}`,
    referenceNo: generateReferenceNo(),
    createdAt: new Date().toISOString(),
    mode: 'gold',

    articleType: 'Single Cluster Ring',
    gemType: 'Blue Sapphire & Diamond',
    description: 'Blue Sapphire & Diamond Single Cluster Ring',
    descriptionManual: false,
    articlePhoto: null,
    notes: 'Sample lot of 6 white gold single cluster rings (14.2 Kt).',

    goldPrice8g: 347000,
    goldType: 'White Gold',
    karat: 14.2,

    silverPureRatePerGram: settings.defaultSilverRate,
    silverPurityPercent: 92.5,

    silver: { weight: 4, rate: 700 },
    copper: { weight: 0, rate: 0 },
    alloy: { weight: 0, rate: 0 },
    palladium: { weight: 1.52, rate: 20000 },

    numberOfArticles: 6,
    totalWeightGrams: 10,
    gemsWeightCarats: 5,
    gemsWeightAutoSync: false,
    wastagePercent: 10,
    otherWastageGrams: 0,
    includeWastageInGoldValue: true,

    gemRows: [
      { id: 'gem-1', name: 'Blue Sapphire', ratePerCarat: 25000, weightCarats: 4 },
      { id: 'gem-2', name: 'Diamond', ratePerCarat: 110000, weightCarats: 1 },
    ],

    labourCharges: 30000,
    stoneSettings: 0,
    platingCharges: 6000,
    testingCharges: 1500,
    otherCharges: 1000,

    profitPercent: 10,
  };
}
