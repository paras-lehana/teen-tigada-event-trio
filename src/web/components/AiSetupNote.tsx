/**
 * The live AI set-up, read from GET /api/health: which models answer, in failover order, and
 * the version that is running.
 *
 * Responsibility: tell the reader honestly whether answers can come from Gemini on this server
 * or only from the offline helper. Boundary: reads health once per mount; a failed check says so
 * in words and never blocks the page; the sentences live in lib/ai-setup.ts.
 */
import { type ReactElement, useEffect, useState } from 'react';
import type { HealthResponse } from '../../core/schemas/index.js';
import { HEALTH_FAILED_WORDS, setupWords } from '../lib/ai-setup.js';
import { fetchHealth } from '../lib/api.js';
import { useLatestRequest } from '../lib/use-latest-request.js';

type HealthState = HealthResponse | 'loading' | 'failed';

export function AiSetupNote(): ReactElement {
  const runLatest = useLatestRequest();
  const [health, setHealth] = useState<HealthState>('loading');

  useEffect(() => {
    runLatest(fetchHealth, (result) => {
      setHealth(result.ok ? result.value : 'failed');
    });
  }, [runLatest]);

  if (health === 'loading') return <p>Checking the AI set-up…</p>;
  if (health === 'failed') return <p>{HEALTH_FAILED_WORDS}</p>;
  return (
    <>
      <p>{setupWords(health)}</p>
      <p>Version {health.version}.</p>
    </>
  );
}
