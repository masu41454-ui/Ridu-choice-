import { CATEGORY_LABELS, Product } from '../types/models';

const BENGALI_CHAR_MAP: Record<string, string> = {
  // Independent vowels
  'অ': 'o',
  'আ': 'a',
  'ই': 'i',
  'ঈ': 'i',
  'উ': 'u',
  'ঊ': 'u',
  'ঋ': 'ri',
  'এ': 'e',
  'ঐ': 'oi',
  'ও': 'o',
  'ঔ': 'ou',
  // Vowel signs (kars)
  'া': 'a',
  'ি': 'i',
  'ী': 'i',
  'ু': 'u',
  'ূ': 'u',
  'ৃ': 'ri',
  'ে': 'e',
  'ৈ': 'oi',
  'ো': 'o',
  'ৌ': 'ou',
  // Consonants
  'ক': 'k',
  'খ': 'kh',
  'গ': 'g',
  'ঘ': 'gh',
  'ঙ': 'ng',
  'চ': 'ch',
  'ছ': 'ch',
  'জ': 'j',
  'ঝ': 'jh',
  'ঞ': 'n',
  'ট': 't',
  'ঠ': 'th',
  'ড': 'd',
  'ঢ': 'dh',
  'ণ': 'n',
  'ত': 't',
  'থ': 'th',
  'দ': 'd',
  'ধ': 'dh',
  'ন': 'n',
  'প': 'p',
  'ফ': 'f',
  'ব': 'b',
  'ভ': 'v',
  'ম': 'm',
  'য': 'j',
  'র': 'r',
  'ল': 'l',
  'শ': 'sh',
  'ষ': 'sh',
  'স': 's',
  'হ': 'h',
  'ড়': 'r',
  'ঢ়': 'r',
  'য়': 'y',
  'ৎ': 't',
  'ং': 'ng',
  'ঃ': 'h',
  'ঁ': '',
  '্': '',
  // Bengali digits
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const BILINGUAL_SYNONYMS: Array<string[]> = [
  ['cosmetic', 'cosmetics', 'makeup', 'beauty', 'কসমেটিক্স', 'কসমেটিক', 'বিউটি', 'মেকআপ'],
  ['skincare', 'skin', 'cream', 'lotion', 'serum', 'facewash', 'স্কিন', 'ক্রিম', 'লোশন', 'সিরাম', 'ফেসওয়াশ'],
  ['lipstick', 'lip', 'লিপস্টিক', 'লিপ'],
  ['perfume', 'attar', 'ator', 'fragrance', 'পারফিউম', 'আতর', 'সেন্ট'],
  ['panjabi', 'punjabi', 'panjabe', 'পাঞ্জাবি', 'পাঞ্জাবী'],
  ['saree', 'shari', 'sari', 'শাড়ি', 'শাড়ি'],
  ['shirt', 'tshirt', 'polo', 'শার্ট', 'টি-শার্ট', 'পোলো'],
  ['cotton', 'linen', 'কটন', 'লিনেন', 'সুতি', 'সুতী'],
  ['watch', 'smartwatch', 'ghori', 'ওয়াচ', 'ওয়াচ', 'ঘড়ি', 'ঘড়ি'],
  ['wallet', 'purse', 'manibag', 'ওয়ালেট', 'ওয়ালেট', 'মানিব্যাগ'],
  ['leather', 'chamra', 'লেদার', 'চামড়া', 'চামড়া'],
  ['earbuds', 'earbud', 'headphone', 'airpods', 'ইয়ারবাডস', 'ইয়ারবাডস', 'হেডফোন'],
  ['kettle', 'ketol', 'ketli', 'কেটল', 'কেটলি'],
  ['bag', 'backpack', 'ব্যাগ', 'ব্যাগপ্যাক'],
  ['shoe', 'shoes', 'juta', 'জুতা', 'জুতো'],
  ['jewelry', 'jewellery', 'gohona', 'ornament', 'জুয়েলারি', 'জুয়েলারি', 'গহনা'],
  ['baby', 'kids', 'baccha', 'বেবি', 'কিডস', 'বাচ্চা'],
  ['grocery', 'food', 'honey', 'oil', 'গ্রোসারি', 'ফুড', 'মধু', 'তেল', 'অর্গানিক'],
  ['sports', 'fitness', 'gym', 'স্পোর্টস', 'ফিটনেস', 'খেলা'],
  ['gift', 'stationery', 'গিফট', 'স্টেশনারি', 'উপহার'],
  ['electronics', 'gadget', 'charger', 'cable', 'ইলেকট্রনিক্স', 'গ্যাজেট', 'চার্জার'],
];

export function transliterateBengaliToLatin(input: string): string {
  let out = '';
  for (const ch of input) {
    if (ch in BENGALI_CHAR_MAP) {
      out += BENGALI_CHAR_MAP[ch];
    } else {
      out += ch;
    }
  }
  return out;
}

export function normalizePhonetic(input: string): string {
  const latin = transliterateBengaliToLatin(input.toLowerCase().trim());
  return latin
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/ph/g, 'f')
    .replace(/bh/g, 'v')
    .replace(/sh|chh/g, 's')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/ee|ea/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/w/g, 'o')
    .replace(/z/g, 'j')
    .replace(/q|c(?=[aoukrtlsn])/g, 'k')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j += 1) prev[j] = j;

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= n; j += 1) prev[j] = curr[j];
  }

  return prev[n];
}

function expandSynonyms(token: string, phoneticToken: string): string[] {
  const expansions = new Set<string>([token, phoneticToken]);
  for (const group of BILINGUAL_SYNONYMS) {
    const matched = group.some((word) => {
      const normWord = normalizePhonetic(word);
      return (
        word === token ||
        normWord === phoneticToken ||
        (token.length >= 3 && (word.includes(token) || normWord.includes(phoneticToken)))
      );
    });
    if (matched) {
      for (const word of group) {
        expansions.add(word.toLowerCase());
        expansions.add(normalizePhonetic(word));
      }
    }
  }
  return Array.from(expansions).filter(Boolean);
}

function fuzzyMatchesWord(queryWord: string, targetWords: string[]): boolean {
  if (!queryWord) return true;

  for (const target of targetWords) {
    if (!target) continue;
    // Direct substring / prefix match
    if (target.includes(queryWord)) return true;

    // Prefix fuzzy match for partial / misspelled words (>= 3 chars)
    if (queryWord.length >= 3) {
      const maxDist = queryWord.length <= 4 ? 1 : 2;
      if (Math.abs(target.length - queryWord.length) <= maxDist) {
        if (editDistance(queryWord, target) <= maxDist) {
          return true;
        }
      }
      if (target.length > queryWord.length) {
        const targetPrefix = target.slice(0, queryWord.length);
        if (editDistance(queryWord, targetPrefix) <= 1) {
          return true;
        }
      }
    }
  }

  return false;
}

export function productMatchesSearch(product: Product, rawQuery: string): boolean {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return true;

  const categoryLabel = CATEGORY_LABELS[product.category] || '';
  const combinedRaw = [
    product.name,
    product.description,
    product.sku,
    product.category,
    categoryLabel,
  ]
    .join(' ')
    .toLowerCase();

  if (combinedRaw.includes(trimmed)) {
    return true;
  }

  const combinedPhonetic = normalizePhonetic(combinedRaw);
  const rawWords = combinedRaw.split(/[\s,.\-_/|()]+/).filter(Boolean);
  const phoneticWords = combinedPhonetic.split(/\s+/).filter(Boolean);
  const allTargetWords = Array.from(new Set([...rawWords, ...phoneticWords]));

  const queryTokens = trimmed.split(/\s+/).filter(Boolean);

  return queryTokens.every((token) => {
    const phoneticToken = normalizePhonetic(token);
    const candidates = expandSynonyms(token, phoneticToken);
    return candidates.some(
      (candidate) =>
        combinedRaw.includes(candidate) ||
        combinedPhonetic.includes(candidate) ||
        fuzzyMatchesWord(candidate, allTargetWords)
    );
  });
}
