/**
 * Optional AI Refine module for BriefReady.
 *
 * Disabled by default so the entire application works locally with zero setup,
 * zero network calls, and no API key. To enable in a future release or fork,
 * set AI_ENABLED = true and implement the provider call inside refineBriefWithAI.
 */

export const AI_ENABLED = false;

/**
 * Check whether optional AI refinement is enabled.
 * @returns {boolean}
 */
export function isAiAvailable() {
  return AI_ENABLED;
}

/**
 * Optional post-processing hook for refining a rule-generated brief with an LLM.
 * When AI_ENABLED is false, returns the original brief untouched.
 *
 * @param {object} briefResult
 * @param {{ apiKey?: string, endpoint?: string }} [_options]
 * @returns {Promise<{ ok: boolean, refined: boolean, reason: string, brief: object }>}
 */
export async function refineBriefWithAI(briefResult, _options = {}) {
  if (!AI_ENABLED) {
    return {
      ok: false,
      refined: false,
      reason: 'AI refine is disabled by default. BriefReady runs offline using local rules.',
      brief: briefResult,
    };
  }

  return {
    ok: false,
    refined: false,
    reason: 'No AI provider configured.',
    brief: briefResult,
  };
}
