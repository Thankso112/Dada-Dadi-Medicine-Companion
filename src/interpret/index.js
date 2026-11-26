/**
 * ============================================================================
 * STUB. REPLACE THIS FILE WITH THE REAL INTERPRET MODULE.
 * Must keep the same export signature:
 *
 *     interpret(transcript, language) -> { intent, confidence, followup_needed }
 *
 *   intent          : 'yes' | 'no' | 'not_yet' | 'unclear' | 'medical_question'
 *   confidence      : number between 0 and 1
 *   followup_needed : boolean (true means "ask her again, do not trust this")
 *
 * The function may be synchronous or async. responseService awaits it.
 * The GOLDEN RULE (only mark "taken" for a confident yes) lives in
 * responseService.isConfirmedTaken, NOT here, so a better Interpret module
 * can never weaken the safety check.
 *
 * This stub is simple keyword matching for English + Hindi/Hinglish.
 * ============================================================================
 */
'use strict';

// Phrase lists. Matching is on whole words / phrases (see has()).
const MEDICAL = [
  'doctor', 'daktar', 'dard', 'pain', 'side effect', 'side effects',
  'dose kitni', 'kitni dose', 'kitni goli', 'can i take', 'should i take',
  'chakkar', 'dizzy', 'ulti', 'vomit', 'bukhar', 'fever',
  'डॉक्टर', 'दर्द',
];

const NOT_YET = [
  'abhi nahi', 'abhi nahin', 'abhi nhi', 'baad mein', 'baad me', 'bad mein',
  'later', 'not yet', 'thodi der', 'thodi der mein', 'ruko', 'wait',
  'अभी नहीं', 'बाद में',
];

const NO = ['nahi', 'nahin', 'nhi', 'no', 'nope', 'नहीं'];

const YES = [
  'haan', 'han', 'haa', 'ha', 'ji haan', 'le li', 'le liya', 'kha li',
  'kha liya', 'ho gaya', 'yes', 'yeah', 'yep', 'taken', 'i took it',
  'i have taken', 'हाँ', 'हां', 'ले ली', 'खा ली', 'हो गया',
];

// Weak "maybe yes" words. These are NOT enough to mark a dose as taken.
const WEAK_YES = ['ok', 'okay', 'theek hai', 'thik hai', 'ji', 'hmm', 'achha', 'accha'];

/** Lowercase, drop punctuation, collapse spaces. Keeps Devanagari letters and marks. */
function normalize(text) {
  return String(text == null ? '' : text)
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True if any phrase appears as whole words inside the padded text. */
function has(paddedText, phrases) {
  return phrases.some((p) => paddedText.includes(` ${p} `));
}

const UNCLEAR = () => ({ intent: 'unclear', confidence: 0.3, followup_needed: true });

/**
 * Interpret what the senior said.
 * @param {string} transcript
 * @param {string} language  e.g. 'hi-IN' (unused by the stub)
 * @returns {{intent:string, confidence:number, followup_needed:boolean}}
 */
function interpret(transcript, language) { // eslint-disable-line no-unused-vars
  const text = normalize(transcript);
  if (text.length < 2) return UNCLEAR(); // empty or single character

  const padded = ` ${text} `;

  // Medical questions come first: we never want to treat them as yes/no.
  if (has(padded, MEDICAL)) {
    return { intent: 'medical_question', confidence: 0.9, followup_needed: false };
  }

  // "abhi nahi" must be checked before plain "nahi".
  if (has(padded, NOT_YET)) {
    return { intent: 'not_yet', confidence: 0.9, followup_needed: false };
  }

  const yes = has(padded, YES);
  const no = has(padded, NO);

  // Mixed signals, for example "haan nahi": do not guess.
  if (yes && no) return { intent: 'unclear', confidence: 0.4, followup_needed: true };
  if (no) return { intent: 'no', confidence: 0.9, followup_needed: false };
  if (yes) return { intent: 'yes', confidence: 0.9, followup_needed: false };

  // Weak yes: realistic but deliberately NOT trusted (needs a follow-up).
  if (has(padded, WEAK_YES)) {
    return { intent: 'yes', confidence: 0.6, followup_needed: true };
  }

  return UNCLEAR();
}

module.exports = { interpret };