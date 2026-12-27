export const COMPANY_INFO = {
  name: 'Devasurendra Jewellers (Private) Ltd.',
  phones: '0776074619 / 0777717260',
  website: 'www.devasurendrajewellers.com',
  currency: 'Rs.',
};

export const CONSTANTS = {
  SOVEREIGN_GRAMS: 8,
  TOLA_GRAMS: 11.6,
  PURE_KARAT: 24,
  CARAT_TO_GRAM: 0.2,
};

export const GOLD_TYPES = [
  'Yellow GOLD',
  'White GOLD',
  'Red GOLD',
  'Mixed GOLD',
];

export const ARTICLE_TYPES = [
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

export const GOLD_GEM_TYPES = [
  'Diamond',
  'Blue Sapphire',
  'Blue Sapphire & Diamond',
  'Ruby & Diamond',
  'Yellow Sapphire',
  'Pink Sapphire',
  'White Sapphire',
  'Green Sapphire',
  'Star Sapphire',
  'Ruby',
  "Cat's Eye",
  'Tsavorite',
  'Aquamarine',
  'Garnet',
  'H. Garnet',
  'Tourmaline',
  'Peridot',
  'Amethyst',
  'Citrine',
  'Emerald',
  'Moonstone',
  'Topaz',
  'Blue Topaz',
  'White Topaz',
  'Opal',
];

export const SILVER_GEM_TYPES = [
  'Diamond',
  'Blue Sapphire',
  'Yellow Sapphire',
  'Pink Sapphire',
  'White Sapphire',
  'Green Sapphire',
  'Star Sapphire',
  'Ruby',
  "Cat's Eye",
  'Tsavorite',
  'Aquamarine',
  'Garnet',
  'H. Garnet',
  'Tourmaline',
  'Peridot',
  'Amethyst',
  'Citrine',
  'Emerald',
  'Moonstone',
  'Topaz',
  'Blue Topaz',
  'White Topaz',
  'Opal',
];

export const KARAT_PRESETS = [24, 22, 21, 18, 14, 9];

const UNCOUNTABLE_ARTICLES = new Set(['Repair Jewellery', 'Other']);

/**
 * Return singular or plural form of an article type based on piece count (> 1 => plural).
 */
export function formatArticleName(articleType, pieces) {
  if (!articleType) return '';
  const name = String(articleType).trim();
  if (!name || UNCOUNTABLE_ARTICLES.has(name)) return name;

  const isPlural = Number(pieces) > 1;
  if (isPlural) {
    return name.endsWith('s') ? name : `${name}s`;
  }
  return name.endsWith('s') ? name.slice(0, -1) : name;
}
