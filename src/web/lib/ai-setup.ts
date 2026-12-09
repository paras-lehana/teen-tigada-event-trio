/**
 * The words of the live AI set-up note: which models answer, or why none can.
 *
 * Responsibility: turn a GET /api/health reply into one honest sentence, and hold the sentences
 * for a failed check and for a server with no model. Boundary: words only; AiSetupNote fetches
 * health and owns the markup.
 */
import type { HealthResponse } from '../../core/schemas/index.js';

export const HEALTH_FAILED_WORDS = 'We could not check the AI set-up just now.';
export const NO_MODEL_WORDS =
  'No AI model is set up on this server, so every answer comes from the offline helper.';

/**
 * The set-up sentence for a health reply.
 * @example
 * setupWords({ status: 'ok', version: '0.1.0', ai: { configured: true, models: ['a', 'b'] } });
 * // 'Answers come from Gemini, trying a, then b. If none answers, the offline helper does.'
 */
export function setupWords(health: HealthResponse): string {
  const { configured, models } = health.ai;
  if (!configured || models.length === 0) return NO_MODEL_WORDS;
  return `Answers come from Gemini, trying ${models.join(', then ')}. If none answers, the offline helper does.`;
}
