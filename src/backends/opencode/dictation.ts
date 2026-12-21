import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DICTATION_INSTRUCTIONS, dictationText } from '../../dictation/prompt.ts';
import { BackendError, type BackendModel } from '../types.ts';
import { runOpencodeTurn } from './runtime.ts';
import { buildZenOpencodeConfig, type ZEN_GATEWAY } from './zenConfig.ts';

/** Run a text-only cleanup outside the workspace and independently of chat threads. */
export async function cleanOpencodeDictation(
  executable: string,
  gateway: typeof ZEN_GATEWAY,
  token: string,
  model: BackendModel,
  source: string
): Promise<string> {
  const built = buildZenOpencodeConfig({
    modelIds: [model.id],
    modelId: model.id,
    capabilities: model.capabilities,
    mode: 'ask',
    permissionLevel: 'read-only'
  }, gateway);
  const permission = { '*': 'deny', todowrite: 'deny' };
  const agents = built.config.agent as Record<string, Record<string, unknown>>;
  const config = {
    ...built.config,
    permission,
    agent: {
      ...agents,
      [built.agent]: { ...agents[built.agent], prompt: DICTATION_INSTRUCTIONS, permission }
    }
  };
  const cwd = await mkdtemp(join(tmpdir(), 'sidecode-dictation-'));
  const parts = new Map<string, string>();
  const signal = AbortSignal.timeout(45_000);
  try {
    const result = await runOpencodeTurn({
      ...built,
      config,
      executable,
      cwd,
      token,
      apiKeyEnv: gateway.apiKeyEnv,
      prompt: source,
      questionPermission: 'deny',
      signal
    }, (event) => {
      if (event.kind === 'text') {
        parts.set(event.partId, (parts.get(event.partId) ?? '') + event.text);
      }
    });
    if (signal.aborted) {
      throw new BackendError('provider', 'Dictation cleanup did not finish.');
    }
    if (result.outcome !== 'completed') {
      if (result.outcome === 'unauthenticated') {
        throw new BackendError('unauthenticated', `Check your ${gateway.label} API key in Settings.`);
      }
      throw new BackendError('provider', result.detail || `${gateway.label} dictation cleanup failed.`);
    }
    const cleaned = dictationText([...parts.values()].join('\n'));
    if (!cleaned) {
      throw new BackendError('provider', 'Dictation cleanup returned nothing.');
    }
    return cleaned;
  } finally {
    await rm(cwd, { recursive: true, force: true }).catch(() => undefined);
  }
}
