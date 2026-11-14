/**
 * Deterministic intent matcher — step 1 of the chatbot described in design spec
 * §12. No model is involved: a fixed intent set, matched by keyword in English
 * and Filipino, so the same question always routes the same way and the app can
 * answer with the network off.
 *
 * Order matters. `remedy` is checked before `disease_info` because "anthracnose
 * remedy" names a disease but asks for a cure.
 */

export type Intent =
  | 'crop_suitability'
  | 'fruit_info'
  | 'variety_info'
  | 'disease_info'
  | 'remedy'
  | 'climate_now'
  | 'model_status'
  | 'fallback';

export interface Slots {
  fruitKey?: string;
  varietyKey?: string;
  diseaseName?: string;
  locationName?: string;
  unsupportedCrop?: string;
}

export interface Match {
  intent: Intent;
  slots: Slots;
}

export interface IntentHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export type GeneralPolicy = 'general' | 'restricted';

/** Fruit names the knowledge base carries, in both languages. */
const FRUIT_WORDS: Record<string, string[]> = {
  banana: ['banana', 'bananas', 'saging'],
  mango: ['mango', 'mangoes', 'mangos', 'mangga'],
  papaya: ['papaya', 'papayas'],
};

/** Varieties, with the fruit each belongs to. Mirrors knowledge/taxonomy.yaml. */
const VARIETY_WORDS: Record<string, { key: string; fruitKey: string; words: string[] }> = {
  lakatan: { key: 'lakatan', fruitKey: 'banana', words: ['lakatan'] },
  latundan: { key: 'latundan', fruitKey: 'banana', words: ['latundan'] },
  saba: { key: 'saba', fruitKey: 'banana', words: ['saba'] },
  cavendish: { key: 'cavendish', fruitKey: 'banana', words: ['cavendish'] },
  carabao: { key: 'carabao', fruitKey: 'mango', words: ['carabao'] },
  pico: { key: 'pico', fruitKey: 'mango', words: ['pico', 'piko'] },
  katchamita: { key: 'katchamita', fruitKey: 'mango', words: ['katchamita', 'indian'] },
  solo: { key: 'solo', fruitKey: 'papaya', words: ['solo'] },
  cavite_special: { key: 'cavite_special', fruitKey: 'papaya', words: ['cavite special'] },
  red_lady: { key: 'red_lady', fruitKey: 'papaya', words: ['red lady'] },
  sinta: { key: 'sinta', fruitKey: 'papaya', words: ['sinta'] },
};

const UNSUPPORTED_CROP_MAP: Record<string, string[]> = {
  durian: ['durian'],
  calamansi: ['calamansi', 'kalamansi'],
  rice: ['rice', 'palay'],
  tomato: ['tomato', 'tomatoes', 'kamatis'],
  coconut: ['coconut', 'niyog'],
  pineapple: ['pineapple', 'pinya'],
  avocado: ['avocado', 'abukado'],
  jackfruit: ['jackfruit', 'langka'],
  rambutan: ['rambutan'],
  lanzones: ['lanzones', 'lansones'],
  guava: ['guava', 'bayabas'],
  guyabano: ['guyabano', 'soursop'],
  pomelo: ['pomelo', 'suha'],
  coffee: ['coffee', 'kape'],
  cacao: ['cacao'],
  corn: ['corn', 'mais'],
  eggplant: ['eggplant', 'talong'],
  mungbean: ['munggo', 'monggo', 'mungbean'],
  peanut: ['peanut', 'peanuts', 'mani'],
};

const NAMED_LOCATIONS: { canonical: string; match: string }[] = [
  { canonical: 'Baguio', match: 'baguio' },
  { canonical: 'Benguet', match: 'benguet' },
  { canonical: 'Cordillera', match: 'cordillera' },
  { canonical: 'Ilocos Norte', match: 'ilocos norte' },
  { canonical: 'Ilocos Sur', match: 'ilocos sur' },
  { canonical: 'La Union', match: 'la union' },
  { canonical: 'Pangasinan', match: 'pangasinan' },
  { canonical: 'Isabela', match: 'isabela' },
  { canonical: 'Cagayan', match: 'cagayan' },
  { canonical: 'Nueva Vizcaya', match: 'nueva vizcaya' },
  { canonical: 'Quirino', match: 'quirino' },
  { canonical: 'Batanes', match: 'batanes' },
  { canonical: 'Tarlac', match: 'tarlac' },
  { canonical: 'Pampanga', match: 'pampanga' },
  { canonical: 'Bulacan', match: 'bulacan' },
  { canonical: 'Nueva Ecija', match: 'nueva ecija' },
  { canonical: 'Zambales', match: 'zambales' },
  { canonical: 'Bataan', match: 'bataan' },
  { canonical: 'Aurora', match: 'aurora' },
  { canonical: 'Bacoor Cavite', match: 'bacoor cavite' },
  { canonical: 'Bacoor', match: 'bacoor' },
  { canonical: 'Tagaytay', match: 'tagaytay' },
  { canonical: 'Cavite', match: 'cavite' },
  { canonical: 'Los Baños', match: 'los banos' },
  { canonical: 'Laguna', match: 'laguna' },
  { canonical: 'Batangas', match: 'batangas' },
  { canonical: 'Rizal', match: 'rizal' },
  { canonical: 'Quezon', match: 'quezon' },
  { canonical: 'Calabarzon', match: 'calabarzon' },
  { canonical: 'Mindoro', match: 'mindoro' },
  { canonical: 'Palawan', match: 'palawan' },
  { canonical: 'Romblon', match: 'romblon' },
  { canonical: 'Marinduque', match: 'marinduque' },
  { canonical: 'Bicol', match: 'bicol' },
  { canonical: 'Albay', match: 'albay' },
  { canonical: 'Camarines', match: 'camarines' },
  { canonical: 'Sorsogon', match: 'sorsogon' },
  { canonical: 'Iloilo', match: 'iloilo' },
  { canonical: 'Negros', match: 'negros' },
  { canonical: 'Cebu', match: 'cebu' },
  { canonical: 'Bohol', match: 'bohol' },
  { canonical: 'Leyte', match: 'leyte' },
  { canonical: 'Samar', match: 'samar' },
  { canonical: 'Bukidnon', match: 'bukidnon' },
  { canonical: 'Davao City', match: 'davao city' },
  { canonical: 'Davao', match: 'davao' },
  { canonical: 'Cotabato', match: 'cotabato' },
  { canonical: 'Zamboanga', match: 'zamboanga' },
  { canonical: 'Misamis', match: 'misamis' },
  { canonical: 'Surigao', match: 'surigao' },
  { canonical: 'Agusan', match: 'agusan' },
  { canonical: 'Sarangani', match: 'sarangani' },
  { canonical: 'Sultan Kudarat', match: 'sultan kudarat' },
  { canonical: 'Lanao', match: 'lanao' },
  { canonical: 'Mindanao', match: 'mindanao' },
  { canonical: 'Visayas', match: 'visayas' },
  { canonical: 'Luzon', match: 'luzon' },
  { canonical: 'Metro Manila', match: 'metro manila' },
  { canonical: 'Manila', match: 'manila' },
];

const DISEASE_WORDS = ['anthracnose', 'powdery mildew', 'rust', 'scab', 'blight'];

const SUITABILITY_WORDS = [
  'can i grow', 'can i plant', 'grow here', 'suitable', 'suitability', 'thrive',
  'is it good to plant', 'good to plant', 'should i plant', 'worth planting',
  'will it grow', 'best to plant',
  'magtanim', 'pwede ba', 'puwede ba', 'angkop', 'tumubo', 'mabubuhay',
  'ok ba', 'okay ba', 'maganda ba', 'dapat ba', 'itanim',
];
const VARIETY_QUESTION_WORDS = ['variety', 'varieties', 'cultivar', 'uri ng', 'mga uri', 'klase'];
const REMEDY_WORDS = ['remedy', 'remedies', 'treat', 'treatment', 'cure', 'spray', 'fungicide',
  'gamot', 'gamutin', 'lunas', 'paano ayusin'];
const DISEASE_QUESTION_WORDS = ['disease', 'sick', 'infection', 'sakit', 'peste'];
const CLIMATE_WORDS = ['weather', 'climate', 'rainfall', 'rain', 'temperature', 'humid',
  'panahon', 'ulan', 'init', 'lamig'];
const MODEL_UNCONDITIONAL_WORDS = ['model', 'models', 'scan', 'scanning', 'scanner', 'weights', 'installed'];
const MODEL_CONTEXTUAL_VERBS = /\b(?:detect|detection|identify)\b/i;
const MODEL_APP_CONTEXT = /\b(?:app|photo\w*|picture\w*|image\w*|camera|ai|model\w*|phone|larawan|litrato)\b/i;

/** Questions asking about spacing, how-to-plant, timing, comparisons, or condition tolerance go to general tier. */
const NON_SUITABILITY_HOW_TO = /\b(?:how to|how do i|how can i|how far|far apart|spacing|space|how deep|how often|when should|when is|when to|what month|best month|why does|instead of|paano|gaano kalayo|distansya|agwat|kailan|anong buwan|mula sa buto|malamig na lugar|cool climate|kahit maulan|heavy rain|survive|tolerate|anong magandang itanim|intercrop\w*)\b/i;
const NON_VARIETY_LOOKUP = /\b(?:where in|where is|where to|when is|when to|when should|what month|best month|how to|how do i|how can i|how far|how often|how long|ilang buwan|compare|difference|versus|vs|kaysa|mas matibay|sweetest|for selling|pinagkaiba|kailan|anong buwan|saan|saang|paano|why is|why does|bakit|is it normal|mature enough|ready to harvest|wrap|bag|bagging|peel|flesh)\b/i;
const CROP_CONDITION_TOLERANCE = /\b(?:survive\w*|tolerat\w*|heavy rain|kahit maulan|malamig na lugar|drought|flood\w*|baha|bagyo|typhoon|umuulan|drainage|flower\w*|bulaklak|nalalaglag)\b/i;
const CURRENT_WEATHER_CUES = /\b(?:right now|today|current\w*|ngayon|kumusta ang panahon|kamusta ang panahon|what is the weather|how is the weather|ano ang panahon)\b/i;
const BARE_FRUIT_ACTION_EXCLUSIONS = /\b(?:when|how|what|why|where|best|soil|prune|pruning|graft\w*|water\w*|fertiliz\w*|space|spacing|distance|harvest\w*|plant\w*|grow\w*|care|compare|difference|versus|vs|paano|kailan|saan|bakit|anong|ano|magpataba|abono|dilig\w*|anihin|ani|putol|tanim|magtanim|lupa|agwat|distansya|pinagkaiba|kaysa)\b/i;

/** Longest a fruit mention can be and still count as "tell me about X". */
const BARE_MENTION_WORDS = 4;

function normalise(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

function foldAscii(text: string): string {
  return normalise(text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
}

const FILIPINO_MARKERS = /\b(?:pwede|puwede|pwedeng|magtanim|itanim|pagtatanim|saging|mangga|angkop|tumubo|mabubuhay|maganda|magandang|dapat|mga|klase|gamot|gamutin|lunas|paano|ayusin|sakit|peste|panahon|ulan|umuulan|maulan|init|lamig|malamig|amag|bulok|nabubulok|dahon|bunga|ugat|tangkay|puno|puso|naninilaw|puti|naani|kainin|ibenta|bakit|ano|anong|alin|aling|saan|kailan|gaano|ilang|kumusta|kamusta|dito|namin|ba|bang|ng|ang|sa|eh|kahit|lamang|bakuran|lugar|pinagkaiba|kaysa)\b/i;

/** Detects whether the user's message is written in Filipino/Taglish, falling back when neutral/English. */
export function detectMessageLanguage(raw: string, fallback: 'EN' | 'FIL' = 'EN'): 'EN' | 'FIL' {
  if (FILIPINO_MARKERS.test(foldAscii(raw))) return 'FIL';
  return fallback;
}

const RESTRICTED_TOPIC = /\b(?:disease|diseases|sick|symptom|symptoms|diagnos\w*|anthrac\w*|powdery mildew|rust|scab|blight|mold\w*|mould\w*|amag|inaamag|rot|rott\w*|bulok|nabubulok|gamot|gamutin|lunas|pest|pesticide|fungicide|insecticide|spray|dose|dosage|chemical|sakit|peste|kulisap|uod|langgam|spots?|wilt\w*|yellowing|naninilaw|puti\s+puti|mushy|nalalanta|mosaic|stunted)\b|\b(?:what is wrong|what is this|ano ito|ano kaya ito|anong sakit)\b/i;
const NORMAL_PHYSIOLOGY_OR_HARVEST = /\b(?:ripe\w*|ripening|hinog|harvest\w*|ani|anihin|bagong pitas|hugasan|wash\w*|old at the bottom|old leaves|trim\w*|normal for|thick green peel)\b/i;
const PLANT_PART = /\b(?:plant|crop|fruit|leaf|leaves|stem|trunk|root|roots|bark|flower|blossom|seed|seedling|tree|dahon|bunga|ugat|tangkay|puno|katawan|puso|dulo)\b/i;
const OBSERVATION = /\b(?:i see|i saw|i notice|i noticed|there (?:is|are)|these|(?:my|the) .{1,60}\b(?:has|have|is|are|looks?|appears?|seems?|feels?)|feels?|with|covered|growing on|on|sa|may|nakikita|napansin|lumalabas|parang|ay)\b/i;
const VISIBLE_FEATURE = /\b(?:growth|patch(?:es)?|mark(?:s)?|coating|film|fuzz|fuzzy|cottony|powdery|raised|pale|white|black|brown|orange|gray|grey|yellow|discolou?r\w*|texture|crust|bump(?:s)?|lump(?:s)?|streak(?:s)?|pattern(?:s)?|ooze|sticky|malagkit|dagta|curl\w*|droop\w*|shrivel\w*|drying|soft|mushy|slimy|soggy|lesion\w*|canker\w*|mosaic|stunted|rings?|malambot|malata|puti|itim|weird|strange|unusual|wrong|bad)\b/i;

/** Conservative client-side policy classification for open crop-health questions. */
export function classifyAssistantPolicy(raw: string): GeneralPolicy {
  const text = normalise(raw);
  if (RESTRICTED_TOPIC.test(text)) return 'restricted';
  if (
    NORMAL_PHYSIOLOGY_OR_HARVEST.test(text) &&
    !/\b(?:mold\w*|mould\w*|amag|inaamag|rot|rott\w*|bulok|nabubulok|uod|worm\w*|maggot\w*|fungicide|pesticide|spray|disease|sakit|puti\s+puti|spots?)\b/.test(text)
  ) {
    return 'general';
  }
  if (PLANT_PART.test(text) && OBSERVATION.test(text) && VISIBLE_FEATURE.test(text)) {
    return 'restricted';
  }
  return 'general';
}

/** Whole-word match, so "saba" does not fire inside "sabaw" and "rain" does not fire inside "drainage". */
function containsWord(haystack: string, needle: string): boolean {
  if (needle.includes(' ')) return haystack.includes(needle);
  return new RegExp(`\\b${needle}\\b`, 'u').test(haystack);
}

function containsAnyWord(haystack: string, needles: string[]): boolean {
  return needles.some(n => containsWord(haystack, n));
}

function findFruit(text: string): string | undefined {
  for (const [key, words] of Object.entries(FRUIT_WORDS)) {
    if (words.some(w => containsWord(text, w))) return key;
  }
  return undefined;
}

function findUnsupportedCrop(text: string): string | undefined {
  for (const [canonical, words] of Object.entries(UNSUPPORTED_CROP_MAP)) {
    if (words.some(w => containsWord(text, w))) return canonical;
  }
  return undefined;
}

function findVarieties(text: string, explicitFruit?: string): { key: string; fruitKey: string }[] {
  const matches: { key: string; fruitKey: string }[] = [];
  for (const entry of Object.values(VARIETY_WORDS)) {
    if (entry.words.some(w => containsWord(text, w))) {
      if (
        entry.key === 'solo' &&
        (/\bsolo\s+(?:farmer|grower|gardener|orchard|farm)\b/.test(text) ||
          (explicitFruit && explicitFruit !== 'papaya'))
      ) {
        continue;
      }
      matches.push({ key: entry.key, fruitKey: entry.fruitKey });
    }
  }
  return matches;
}

function findDisease(text: string): string | undefined {
  return DISEASE_WORDS.find(d => containsWord(text, d));
}

function findLocationName(raw: string): string | undefined {
  const folded = foldAscii(raw);
  if (/\bcar\b/.test(folded) && /\b(?:in|on|sa|region|cordillera|plant\w*|grow\w*|mango\w*|banana\w*|papaya\w*|saging|mangga)\b/.test(folded)) {
    return 'CAR';
  }
  for (const entry of NAMED_LOCATIONS) {
    if (containsWord(folded, entry.match)) {
      return entry.canonical;
    }
  }
  return undefined;
}

/**
 * Checks whether a requested place name in the question refers to the user's
 * currently saved location label (e.g. "Bacoor Cavite" matches "Bacoor, Calabarzon").
 */
export function isSameLocation(
  requested: string | undefined,
  savedLabel: string | undefined | null,
): boolean {
  if (!requested) return true;
  if (!savedLabel) return false;
  const reqTokens = foldAscii(requested).split(' ').filter(t => t.length > 2 && t !== 'city' && t !== 'province' && t !== 'region');
  const savedFolded = foldAscii(savedLabel);
  if (reqTokens.length === 0) return savedFolded.includes(foldAscii(requested));
  return reqTokens.some(token => containsWord(savedFolded, token));
}

const LOCATION_FOLLOWUP = /^(?:what about|how about|and in|and on|eh sa|paano sa|pwede ba sa|puwede ba sa|pwede rin ba.*sa)\b/i;
const CROP_FOLLOWUP = /^(?:what about|how about|what about for|and|eh ang|eh yung|paano ang|paano yung)\b/i;
const PRONOUN_REFERENCE = /\b(?:it|them|they|this|that|those|ito|iyan|iyon|nila|sila)\b/i;

function matchSingleTurn(raw: string, prevMatch?: Match): Match {
  const text = normalise(raw);
  if (text === '') return { intent: 'fallback', slots: {} };

  const explicitFruit = findFruit(text);
  const varieties = findVarieties(text, explicitFruit);
  const variety = varieties[0];
  const fruitKey = explicitFruit ?? variety?.fruitKey;
  const unsupportedCrop = !fruitKey ? findUnsupportedCrop(text) : undefined;
  const diseaseName = findDisease(text);
  const locationName = findLocationName(raw);

  const slots: Slots = {};
  if (fruitKey) slots.fruitKey = fruitKey;
  if (variety) slots.varietyKey = variety.key;
  if (diseaseName) slots.diseaseName = diseaseName;
  if (locationName) slots.locationName = locationName;
  if (unsupportedCrop) slots.unsupportedCrop = unsupportedCrop;

  const isModelQuestion =
    containsAnyWord(text, MODEL_UNCONDITIONAL_WORDS) ||
    (MODEL_CONTEXTUAL_VERBS.test(text) && MODEL_APP_CONTEXT.test(text));
  const isRemedyQuestion = containsAnyWord(text, REMEDY_WORDS);
  const isVarietyQuestionWord =
    containsAnyWord(text, VARIETY_QUESTION_WORDS) &&
    varieties.length <= 1 &&
    !NON_VARIETY_LOOKUP.test(text) &&
    !CROP_CONDITION_TOLERANCE.test(text);
  const isDiseaseQuestion = Boolean(diseaseName) || containsAnyWord(text, DISEASE_QUESTION_WORDS);
  const isClimateQuestion =
    containsAnyWord(text, CLIMATE_WORDS) &&
    !NON_SUITABILITY_HOW_TO.test(text) &&
    (CURRENT_WEATHER_CUES.test(text) || (!slots.fruitKey && !CROP_CONDITION_TOLERANCE.test(text)));
  const hasExplicitNonFollowupIntent =
    isModelQuestion ||
    isRemedyQuestion ||
    isVarietyQuestionWord ||
    isDiseaseQuestion ||
    isClimateQuestion;

  if (prevMatch) {
    if (
      locationName &&
      !fruitKey &&
      !unsupportedCrop &&
      !hasExplicitNonFollowupIntent &&
      LOCATION_FOLLOWUP.test(text)
    ) {
      if (prevMatch.slots.fruitKey) slots.fruitKey = prevMatch.slots.fruitKey;
      if (prevMatch.slots.varietyKey) slots.varietyKey = prevMatch.slots.varietyKey;
      if (!slots.fruitKey && prevMatch.slots.unsupportedCrop) {
        slots.unsupportedCrop = prevMatch.slots.unsupportedCrop;
      }
      if (prevMatch.intent === 'crop_suitability') {
        return { intent: 'crop_suitability', slots };
      }
    }
    if (
      (fruitKey || variety || unsupportedCrop) &&
      !locationName &&
      !hasExplicitNonFollowupIntent &&
      CROP_FOLLOWUP.test(text) &&
      text.split(' ').length <= 5
    ) {
      if (prevMatch.slots.locationName) slots.locationName = prevMatch.slots.locationName;
      if (prevMatch.intent === 'crop_suitability') {
        return { intent: 'crop_suitability', slots };
      }
      return { intent: 'fallback', slots };
    }
    if (!slots.fruitKey && !slots.unsupportedCrop && PRONOUN_REFERENCE.test(text)) {
      if (prevMatch.slots.fruitKey) {
        slots.fruitKey = prevMatch.slots.fruitKey;
        if (!slots.varietyKey && prevMatch.slots.varietyKey) {
          slots.varietyKey = prevMatch.slots.varietyKey;
        }
      } else if (prevMatch.slots.unsupportedCrop) {
        slots.unsupportedCrop = prevMatch.slots.unsupportedCrop;
      }
    }
  }

  if (isModelQuestion) return { intent: 'model_status', slots };

  if (isRemedyQuestion) return { intent: 'remedy', slots };

  if (containsAnyWord(text, SUITABILITY_WORDS) && !NON_SUITABILITY_HOW_TO.test(text)) {
    return { intent: 'crop_suitability', slots };
  }

  if (
    (isVarietyQuestionWord || Boolean(variety)) &&
    varieties.length <= 1 &&
    !NON_VARIETY_LOOKUP.test(text) &&
    !CROP_CONDITION_TOLERANCE.test(text)
  ) {
    return { intent: 'variety_info', slots };
  }

  if (isDiseaseQuestion) {
    return { intent: 'disease_info', slots };
  }

  if (isClimateQuestion) {
    return { intent: 'climate_now', slots };
  }

  const strippedBare = text.replace(/^(?:tell me about|what is|ano ang|tungkol sa)\s+/i, '');
  if (
    fruitKey &&
    varieties.length <= 1 &&
    text.split(' ').length <= BARE_MENTION_WORDS &&
    !NON_VARIETY_LOOKUP.test(text) &&
    !BARE_FRUIT_ACTION_EXCLUSIONS.test(strippedBare)
  ) {
    return { intent: 'fruit_info', slots };
  }

  return { intent: 'fallback', slots };
}

export function matchIntent(raw: string, history?: IntentHistoryTurn[]): Match {
  let prevContextualMatch: Match | undefined;
  if (history && history.length > 0) {
    for (const turn of history) {
      if (turn.role !== 'user') continue;
      const turnMatch = matchSingleTurn(turn.text, prevContextualMatch);
      if (
        turnMatch.intent !== 'fallback' ||
        turnMatch.slots.fruitKey ||
        turnMatch.slots.unsupportedCrop ||
        turnMatch.slots.locationName
      ) {
        prevContextualMatch = turnMatch;
      }
    }
  }
  return matchSingleTurn(raw, prevContextualMatch);
}
