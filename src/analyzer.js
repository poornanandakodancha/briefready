import { BRIEF_FIELDS, VAGUE_PATTERNS } from './fields.js';

export const STATUS = Object.freeze({
  CONFIRMED: 'Confirmed',
  UNCLEAR: 'Unclear',
  MISSING: 'Missing',
});

export const STATUS_CYCLE = [STATUS.CONFIRMED, STATUS.UNCLEAR, STATUS.MISSING];

/**
 * Return the next status in the cycle: Confirmed -> Unclear -> Missing -> Confirmed.
 * @param {string} currentStatus
 * @returns {string}
 */
export function nextStatus(currentStatus) {
  const index = STATUS_CYCLE.indexOf(currentStatus);
  if (index === -1) return STATUS.CONFIRMED;
  return STATUS_CYCLE[(index + 1) % STATUS_CYCLE.length];
}

/**
 * Split a raw client request into trimmed, non-empty sentences on ., !, ?, and line breaks,
 * without breaking decimals (3.5), domains/emails (a@b.com), or tech names (Node.js).
 * @param {string} text
 * @returns {string[]}
 */
export function splitSentences(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return [];
  }

  return text
    .split(/(?<=[!?])\s*|(?<=\.)(?=\s|$)|\r?\n+/)
    .map((sentence) => sentence.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Return the first vague word or phrase found in text, or null if none match.
 * @param {string} text
 * @returns {string | null}
 */
export function findVagueWord(text) {
  if (typeof text !== 'string' || !text) return null;

  for (const pattern of VAGUE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return match[0].replace(/\.+$/, '').trim().toLowerCase();
    }
  }
  return null;
}

/**
 * Check whether text contains a concrete number (used for budget).
 * @param {string} text
 * @returns {boolean}
 */
export function hasConcreteNumber(text) {
  return /\d/.test(text);
}

/**
 * Check whether text contains a concrete date or duration number (used for timeline).
 * @param {string} text
 * @returns {boolean}
 */
export function hasConcreteDateOrNumber(text) {
  return /(?:\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(?:days?|weeks?|months?|years?)\b)/i.test(
    text
  );
}

/**
 * Trim combined matched sentences to at most maxLength characters (~240 by default).
 * @param {string} text
 * @param {number} [maxLength=240]
 * @returns {string}
 */
export function trimValue(text, maxLength = 240) {
  const normalized = (text || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }

  const slice = normalized.slice(0, maxLength - 3);
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > Math.floor(maxLength * 0.6) ? lastSpace : slice.length;
  return `${slice.slice(0, cutoff).trimEnd()}...`;
}

/**
 * Build a polite clarification question for a field based on its status and detected vague word.
 * @param {object} fieldDef
 * @param {string} status
 * @param {string | null} vagueWord
 * @returns {string}
 */
export function buildQuestionForField(fieldDef, status, vagueWord = null) {
  if (status === STATUS.CONFIRMED) {
    return '';
  }

  if (status === STATUS.MISSING) {
    return fieldDef.missingTemplate;
  }

  if (vagueWord && typeof fieldDef.unclearTemplate === 'function') {
    return fieldDef.unclearTemplate(vagueWord);
  }

  if (fieldDef.missingConcreteTemplate) {
    return fieldDef.missingConcreteTemplate;
  }

  return fieldDef.missingTemplate;
}

/**
 * Compute counts, readiness score (0..100), and readiness verdict label from field results.
 * Formula: (confirmed + 0.5 * unclear) / totalFields * 100.
 * @param {Array<{status: string}>} fields
 * @returns {{counts: {confirmed: number, unclear: number, missing: number, total: number}, score: number, readinessLabel: string, readinessTier: string}}
 */
export function calculateReadiness(fields) {
  const total = fields.length;
  let confirmed = 0;
  let unclear = 0;
  let missing = 0;

  for (const field of fields) {
    if (field.status === STATUS.CONFIRMED) confirmed += 1;
    else if (field.status === STATUS.UNCLEAR) unclear += 1;
    else missing += 1;
  }

  const score = total === 0 ? 0 : Math.round(((confirmed + 0.5 * unclear) / total) * 100);

  let readinessLabel = 'Not ready, send questions first';
  let readinessTier = 'low';
  if (score >= 75) {
    readinessLabel = 'Ready to hand over';
    readinessTier = 'high';
  } else if (score >= 40) {
    readinessLabel = 'Almost there';
    readinessTier = 'medium';
  }

  return {
    counts: { confirmed, unclear, missing, total },
    score,
    readinessLabel,
    readinessTier,
  };
}

/**
 * Analyze a raw client request across all brief fields and generate clarification questions.
 * Pure function with no DOM access.
 * @param {string} rawText
 * @param {Array} [fieldDefs=BRIEF_FIELDS]
 * @returns {object}
 */
export function analyzeRequest(rawText, fieldDefs = BRIEF_FIELDS) {
  const sentences = splitSentences(rawText);

  const fields = fieldDefs.map((fieldDef) => {
    const matchedSentences = [];
    for (const sentence of sentences) {
      if (fieldDef.keywords.test(sentence)) {
        matchedSentences.push(sentence);
        if (matchedSentences.length === 2) break;
      }
    }

    if (matchedSentences.length === 0) {
      return {
        id: fieldDef.id,
        label: fieldDef.label,
        shortLabel: fieldDef.shortLabel,
        hint: fieldDef.hint,
        status: STATUS.MISSING,
        value: '',
        vagueWord: null,
        matchedSentences: [],
        question: buildQuestionForField(fieldDef, STATUS.MISSING, null),
      };
    }

    const combinedValue = trimValue(matchedSentences.join(' '), 240);
    const vagueWord = findVagueWord(combinedValue);

    let lacksConcrete = false;
    if (fieldDef.requiresConcrete === 'dateOrNumber') {
      lacksConcrete = !hasConcreteDateOrNumber(combinedValue);
    } else if (fieldDef.requiresConcrete === 'number') {
      lacksConcrete = !hasConcreteNumber(combinedValue);
    }

    const status = vagueWord || lacksConcrete ? STATUS.UNCLEAR : STATUS.CONFIRMED;

    return {
      id: fieldDef.id,
      label: fieldDef.label,
      shortLabel: fieldDef.shortLabel,
      hint: fieldDef.hint,
      status,
      value: combinedValue,
      vagueWord,
      matchedSentences,
      question: buildQuestionForField(fieldDef, status, vagueWord),
    };
  });

  const readiness = calculateReadiness(fields);
  const questions = fields
    .filter((field) => field.status !== STATUS.CONFIRMED && field.question)
    .map((field) => ({
      id: `q-${field.id}`,
      fieldId: field.id,
      fieldLabel: field.label,
      text: field.question,
      isCustom: false,
    }));

  return {
    rawText: typeof rawText === 'string' ? rawText : '',
    sentences,
    fields,
    ...readiness,
    questions,
  };
}
