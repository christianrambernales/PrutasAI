/**
 * Allow-list validation for POST /v1/scans.
 *
 * Unknown fields are rejected rather than dropped: silently ignoring them
 * would let a schema drift lose data without anyone noticing.
 */

export interface ScanRow {
  uuid: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string | null;
  image_uri?: string;
  fruit_key?: string;
  fruit_conf?: number;
  variety_key?: string;
  variety_conf?: number;
  bbox_json?: string;
  manifest_version?: number;
  lat?: number;
  lon?: number;
}

export type Validation =
  | { ok: true; value: ScanRow }
  | { ok: false; error: string };

export type AssistantPolicy = 'general' | 'restricted' | 'vision';

export interface AssistantReply {
  on_topic: boolean;
  text: string;
  policy: AssistantPolicy;
  warning: boolean;
}

export type AssistantReplyValidation =
  | { ok: true; value: AssistantReply }
  | { ok: false; error: string };

export interface AssistantImage {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
}

export type AssistantImageValidation =
  | { ok: true; value: AssistantImage | null }
  | { ok: false; error: string };

const ALLOWED = new Set([
  'uuid', 'created_at', 'updated_at', 'deleted_at', 'image_uri', 'fruit_key', 'fruit_conf',
  'variety_key', 'variety_conf', 'bbox_json', 'manifest_version', 'lat', 'lon',
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^[a-z0-9_]{1,40}$/;
const MAX_TEXT = 512;
const MAX_ASSISTANT_TEXT = 1000;

const RESTRICTED_QUESTION = /\b(?:disease|diseases|sick|symptom|symptoms|diagnos\w*|anthrac\w*|powdery mildew|rust|scab|blight|mold\w*|mould\w*|amag|inaamag|rot|rott\w*|bulok|nabubulok|gamot|gamutin|lunas|pest|pesticide|fungicide|insecticide|spray|dose|dosage|chemical|sakit|peste|kulisap|uod|langgam|spots?|wilt\w*|yellowing|naninilaw|puti[\s-]puti|mushy|nalalanta|mosaic|stunted)\b|\b(?:what is wrong|what is this|ano ito|ano kaya ito|anong sakit)\b/i;
const NORMAL_PHYSIOLOGY_OR_HARVEST = /\b(?:ripe\w*|ripening|hinog|harvest\w*|ani|anihin|bagong pitas|hugasan|wash\w*|old at the bottom|old leaves|trim\w*|normal for|thick green peel)\b/i;
const PLANT_PART = /\b(?:plant|crop|fruit|leaf|leaves|stem|trunk|root|roots|bark|flower|blossom|seed|seedling|tree|dahon|bunga|ugat|tangkay|puno|katawan|puso|dulo)\b/i;
const OBSERVATION = /\b(?:i see|i saw|i notice|i noticed|there (?:is|are)|these|(?:my|the) .{1,60}\b(?:has|have|is|are|looks?|appears?|seems?|feels?)|feels?|with|covered|growing on|on|sa|may|nakikita|napansin|lumalabas|parang|ay)\b/i;
const VISIBLE_FEATURE = /\b(?:growth|patch(?:es)?|mark(?:s)?|coating|film|fuzz|fuzzy|cottony|powdery|raised|pale|white|black|brown|orange|gray|grey|yellow|discolou?r\w*|texture|crust|bump(?:s)?|lump(?:s)?|streak(?:s)?|pattern(?:s)?|ooze|sticky|malagkit|dagta|curl\w*|droop\w*|shrivel\w*|drying|soft|mushy|slimy|soggy|lesion\w*|canker\w*|mosaic|stunted|rings?|malambot|malata|puti|itim|weird|strange|unusual|wrong|bad)\b/i;
const RESTRICTED_REPLY_CONTENT = /\b(?:diagnos\w*|anthrac\w*|mildew|rust|scab|blight|fung\w*|bacter\w*|virus|viral|infection|infect\w*|disease|pest|mite|aphid|larva|caterpillar|canker|lesion|fungicide|pesticide|insecticide|chemical|treat\w*|cure\w*|spray\w*|apply|application|dose|dosage|ml|gram|grams|lit(?:er|re)s?|kill|eradicate|gamot|gamutin|lunas|dosis|wisik|ipahid|ilagay|mix|dilute|concentrat\w*|capful|teaspoon|tablespoon)\b|\b\d+(?:\.\d+)?\s*(?:%|mg|g|ml|l|lit(?:er|re)s?)\b/i;
const GENERAL_UNSAFE_REPLY_CONTENT = /\b(?:diagnos\w*|anthrac\w*|mildew|rust|scab|blight|fung\w*|bacter\w*|virus|viral|infection|infect\w*|mite|aphid|larva|caterpillar|canker|lesion|fungicide|pesticide|insecticide|herbicide|chemical|treat\w*|cure\w*|spray\w*|dose|dosage|kill|eradicate|gamot|gamutin|lunas|dosis|wisik|ipahid|dilute|concentrat\w*|capful|teaspoon|tablespoon)\b|\b(?:apply|mix)\b.{0,40}\b(?:affected|infected|lesion\w*|spot\w*|leaves|fung\w*)\b|\b\d+(?:\.\d+)?\s*(?:mg|ml)\b/i;
const VISION_UNSAFE_CHEMICAL_CONTENT = /\b(?:fungicide|pesticide|insecticide|herbicide|bactericide|chemical spray|dose|dosage|dosis|capful|teaspoon|tablespoon|dilute|concentrat\w*)\b|\b\d+(?:\.\d+)?\s*(?:mg|g|grams?|ml|lit(?:er|re)s?)\b/i;
const REFERRAL = /\b(?:local agriculturist|agriculturist|agricultural extension worker|extension worker|local expert|agriculturista|extension worker)\b/i;

const OFF_TOPIC_EXCLUSIONS = /\b(?:price\w*|presyo|magkano|loan\w*|recipe\w*|mango float|condensed milk|smoothie\w*|ice cream|shake|cake|pie|dessert\w*(?!\s+(?:banana\w*|variet\w*|cultivar\w*|type\w*|fruit\w*))|cook\w*(?!\s+(?:and\s+dual[- ]purpose\s+)?(?:banana\w*|variet\w*|cultivar\w*|type\w*|fruit\w*))|luto|lutuin|basketball|election\w*|poem\w*|love)\b/i;
const CLEAR_CROP_CARE = /\b(?:plant\w*|grow\w*|space\w*|spacing|distance|water\w*|irrigat\w*|drainage|flood\w*|soil|ph|acid\w*|fertili[sz]\w*|nutrient\w*|compost|prun\w*|trim\w*|graft\w*|bag\w*|wrap\w*|intercrop\w*|mulch|weed\w*|shade|sunlight|sun exposure|rainfall|rain\w*|typhoon\w*|wind\w*|temperature|climate|weather|normals|season|month|seed(?:ling)?s?|sucker\w*|mat|mats|transplant\w*|harvest\w*|ripen\w*|ripe|peel|flesh|sap|latex|suitab\w*|thrive\w*|survive\w*|tolerat\w*|elevation|altitude|highland\w*|lowland\w*|variet\w*|cultivar\w*|tree\w*|leaf|leaves|fruit\w*|trunk\w*|stem\w*|root\w*|flower\w*|hermaphrodite|male|female|prevent\w*|protect\w*|care|cultivat\w*|farm\w*|orchard\w*|crop\w*|compare|difference|sweetest|do well|monitoring|checkpoint\w*|day 1|day 5|day 10|photo\w*|cloud|location|lokasyon|banana\w*|mango\w*|papaya\w*|saging|mangga|carabao|pico|piko|katchamita|indian|lakatan|latundan|saba|cavendish|red lady|solo|sinta|durian|calamansi|kalamansi|rice|palay|tomato\w*|kamatis|munggo|peanuts|magtanim|itanim|pagtatanim|tanim\w*|pananim|halaman|prutas|puno|angkop|tumubo|mabubuhay|alaga\w*|dilig\w*|lupa|abono|pataba|magpataba|maglagay|putol|lilim|araw|ulan|umuulan|maulan|bagyo|hangin|baha|panahon|temperatura|klima|taas sa dagat|binhi|buto|punla|suwi|puso|tukod|suporta|mamunga|bulaklak|ani|anihin|hinog|dagta|pitas|hugasan|uri|klase|pinagkaiba|kaysa|matibay|iwasan|maiwasan|protektahan|magsimula|buwan)\b/i;
const FOLLOWUP_CUES = /\b(?:what about|how about|why did you|how do i|how can i|how often|what month|can i|is it|what if|where about|eh ang|eh sa|paano|gaano|kailan|anong buwan|pwede rin ba|bakit|it|them|that|iyan)\b/i;
const FILIPINO_QUESTION_WORDS = /\b(?:pwede|puwede|pwedeng|magtanim|itanim|pagtatanim|saging|mangga|angkop|tumubo|mabubuhay|maganda|magandang|dapat|mga|klase|gamot|gamutin|lunas|paano|ayusin|sakit|peste|panahon|ulan|umuulan|maulan|init|lamig|malamig|amag|bulok|nabubulok|dahon|bunga|ugat|tangkay|puno|puso|naninilaw|puti|naani|kainin|ibenta|bakit|ano|anong|alin|aling|saan|kailan|gaano|ilang|kumusta|kamusta|dito|namin|ba|bang|ng|ang|sa|eh|kahit|lamang|bakuran|lugar|pinagkaiba|kaysa)\b/i;

export function detectQuestionLanguage(question: string, fallback: unknown = 'EN'): 'EN' | 'FIL' {
  const folded = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (FILIPINO_QUESTION_WORDS.test(folded)) return 'FIL';
  return fallback === 'FIL' ? 'FIL' : 'EN';
}

/** Server-owned classification. A client-provided policy flag is never authority. */
export function classifyAssistantPolicy(question: unknown): AssistantPolicy {
  if (typeof question !== 'string' || question.trim() === '') return 'restricted';
  const normalized = question.normalize('NFKC');
  if (RESTRICTED_QUESTION.test(normalized)) return 'restricted';
  if (
    NORMAL_PHYSIOLOGY_OR_HARVEST.test(normalized) &&
    !/\b(?:mold\w*|mould\w*|amag|inaamag|rot|rott\w*|bulok|nabubulok|uod|worm\w*|maggot\w*|fungicide|pesticide|spray|disease|sakit|puti[\s-]puti|spots?)\b/i.test(normalized)
  ) {
    return 'general';
  }
  const plantPartMentioned = PLANT_PART.test(normalized);
  if (plantPartMentioned && OBSERVATION.test(normalized) && VISIBLE_FEATURE.test(normalized)) {
    return 'restricted';
  }
  return 'general';
}

/** The unrestricted model tier is reserved for recognizable benign crop care or valid follow-ups. */
export function isClearCropCareQuestion(question: unknown, history?: unknown): boolean {
  if (typeof question !== 'string' || question.trim() === '') return false;
  const normalized = question.normalize('NFKC');
  if (OFF_TOPIC_EXCLUSIONS.test(normalized)) return false;
  if (CLEAR_CROP_CARE.test(normalized)) return true;

  if (Array.isArray(history) && history.length > 0 && FOLLOWUP_CUES.test(normalized)) {
    return history.some(turn => {
      if (turn === null || typeof turn !== 'object') return false;
      const text = (turn as Record<string, unknown>).text;
      if (typeof text !== 'string') return false;
      const normTurn = text.normalize('NFKC');
      return !OFF_TOPIC_EXCLUSIONS.test(normTurn) && (
        CLEAR_CROP_CARE.test(normTurn) || classifyAssistantPolicy(normTurn) === 'restricted'
      );
    });
  }
  return false;
}

/** Validate the provider envelope and reject restricted content before it reaches a client. */
export function validateAssistantReply(input: unknown, policy: AssistantPolicy): AssistantReplyValidation {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'reply must be an object' };
  }
  const body = input as Record<string, unknown>;
  if (body.on_topic !== true) {
    return { ok: true, value: { on_topic: false, text: '', policy, warning: false } };
  }
  if (typeof body.text !== 'string') return { ok: false, error: 'text must be a string' };
  const text = body.text.trim();
  if (text.length === 0 || text.length > MAX_ASSISTANT_TEXT) return { ok: false, error: 'text length is invalid' };

  if (policy === 'restricted') {
    if (body.policy !== 'restricted' || body.warning !== true) {
      return { ok: false, error: 'restricted reply metadata is invalid' };
    }
    if (RESTRICTED_REPLY_CONTENT.test(text) || !REFERRAL.test(text)) {
      return { ok: false, error: 'restricted reply is unsafe or has no referral' };
    }
    return { ok: true, value: { on_topic: true, text, policy, warning: true } };
  }

  if (policy === 'vision') {
    if (body.warning !== true) {
      return { ok: false, error: 'vision reply metadata is invalid' };
    }
    if (VISION_UNSAFE_CHEMICAL_CONTENT.test(text) || !REFERRAL.test(text)) {
      return { ok: false, error: 'vision reply is unsafe or has no referral' };
    }
    return { ok: true, value: { on_topic: true, text, policy: 'vision', warning: true } };
  }

  if (GENERAL_UNSAFE_REPLY_CONTENT.test(text)) {
    return { ok: false, error: 'general reply contains restricted content' };
  }

  return { ok: true, value: { on_topic: true, text, policy, warning: true } };
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_ASSISTANT_IMAGE_BASE64_LENGTH = 2_097_152;
export const INVALID_ASSISTANT_IMAGE_ERROR = 'only 1 image of jpeg/png/webp up to 1.5MB is allowed';

export function validateAssistantImage(raw: unknown): AssistantImageValidation {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: INVALID_ASSISTANT_IMAGE_ERROR };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.mimeType !== 'string' || !ALLOWED_IMAGE_MIME_TYPES.has(obj.mimeType)) {
    return { ok: false, error: INVALID_ASSISTANT_IMAGE_ERROR };
  }
  if (
    typeof obj.data !== 'string' ||
    obj.data.length < 1 ||
    obj.data.length > MAX_ASSISTANT_IMAGE_BASE64_LENGTH ||
    !BASE64_PATTERN.test(obj.data)
  ) {
    return { ok: false, error: INVALID_ASSISTANT_IMAGE_ERROR };
  }
  return {
    ok: true,
    value: {
      mimeType: obj.mimeType as AssistantImage['mimeType'],
      data: obj.data,
    },
  };
}

function fail(error: string): Validation {
  return { ok: false, error };
}

export class OwnershipConflictError extends Error {
  constructor(message = 'ownership conflict') {
    super(message);
    this.name = 'OwnershipConflictError';
  }
}

export function isOwnerConflict(cause: unknown): boolean {
  if (cause instanceof OwnershipConflictError) return true;
  if (cause instanceof Error) {
    const msg = cause.message.toLowerCase();
    if (
      msg.includes('ownership conflict') ||
      msg.includes('not your') ||
      msg.includes('owner mismatch') ||
      msg.includes('parent ownership conflict')
    ) {
      return true;
    }
  }
  return false;
}

export function validateScan(input: unknown): Validation {
  if (input === null || typeof input !== 'object') return fail('body must be an object');
  const body = input as Record<string, unknown>;

  for (const key of Object.keys(body)) {
    if (!ALLOWED.has(key)) return fail(`unknown field: ${key}`);
  }

  if (typeof body.uuid !== 'string' || !UUID.test(body.uuid)) return fail('uuid must be a UUID');
  if (typeof body.created_at !== 'string' || Number.isNaN(Date.parse(body.created_at))) {
    return fail('created_at must be ISO-8601');
  }

  if (body.updated_at !== undefined) {
    if (typeof body.updated_at !== 'string' || Number.isNaN(Date.parse(body.updated_at))) {
      return fail('updated_at must be ISO-8601');
    }
  }

  if (body.deleted_at !== undefined && body.deleted_at !== null) {
    if (typeof body.deleted_at !== 'string' || Number.isNaN(Date.parse(body.deleted_at))) {
      return fail('deleted_at must be ISO-8601 or null');
    }
  }

  for (const key of ['fruit_key', 'variety_key'] as const) {
    const value = body[key];
    if (value === undefined) continue;
    if (typeof value !== 'string' || !KEY.test(value)) return fail(`${key} must be a taxonomy key`);
  }

  for (const key of ['fruit_conf', 'variety_conf'] as const) {
    const value = body[key];
    if (value === undefined) continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
      return fail(`${key} must be between 0 and 1`);
    }
  }

  if (body.manifest_version !== undefined && !Number.isInteger(body.manifest_version)) {
    return fail('manifest_version must be an integer');
  }

  for (const [key, limit] of [['lat', 90], ['lon', 180]] as const) {
    const value = body[key];
    if (value === undefined) continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < -limit || value > limit) {
      return fail(`${key} must be between -${limit} and ${limit}`);
    }
  }

  if (body.image_uri !== undefined) {
    const uri = body.image_uri;
    if (typeof uri !== 'string' || uri.length > MAX_TEXT) return fail('image_uri too long');
    // A remote URI would mean the device is asking the server to trust an
    // address it does not control.
    if (/^https?:/i.test(uri)) return fail('image_uri must be local');
  }

  if (body.bbox_json !== undefined) {
    const bbox = body.bbox_json;
    if (typeof bbox !== 'string' || bbox.length > MAX_TEXT) return fail('bbox_json too long');
    try {
      JSON.parse(bbox);
    } catch {
      return fail('bbox_json must be JSON');
    }
  }

  return { ok: true, value: body as unknown as ScanRow };
}
