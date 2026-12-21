import { BackendError, type BackendModel } from '../types.ts';
import {
  PROVIDER_PROBE_TIMEOUT_MS,
  fetchWithProbeSignal,
  probeSignal,
  withProbeTimeout
} from '../probeTimeout.ts';
import { capabilitiesFromMeta } from './zenCatalog.ts';
import { GO_GATEWAY } from './zenConfig.ts';

const GO_API_URL = 'https://opencode.ai/inference/go/v1';

interface GoModel {
  id?: string;
  name?: string;
  type?: string;
  limit?: { context?: number; output?: number };
  modalities?: { input?: string[] };
  capabilities?: {
    tools?: { supported?: boolean };
    reasoning?: { supported?: boolean; effort?: string[] };
  };
}

/** Console lists MIME types, while the CLI model schema accepts modality names. */
function goInputModalities(input?: string[]): string[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const supported = new Set<string>();
  for (const value of input) {
    if (value === 'application/pdf') {
      supported.add('pdf');
    } else if (typeof value === 'string') {
      const [type] = value.split('/', 1);
      if (['text', 'image', 'audio', 'video', 'pdf'].includes(type)) {
        supported.add(type);
      }
    }
  }
  return supported.size ? [...supported] : undefined;
}

async function requestGo(path: 'usage' | 'models', token: string, signal: AbortSignal, fetchImpl: typeof fetch) {
  const response = await fetchWithProbeSignal(
    `${GO_API_URL}/${path}`,
    { headers: { Authorization: `Bearer ${token}` } },
    GO_GATEWAY.label,
    PROVIDER_PROBE_TIMEOUT_MS,
    signal,
    fetchImpl
  );
  if (!response.ok) {
    await response.body?.cancel();
    if (response.status === 401) {
      throw new BackendError('unauthenticated', 'OpenCode rejected the API key. Check the key in Settings.');
    }
    if (response.status === 403) {
      throw new BackendError('unauthenticated', path === 'usage'
        ? 'This key does not have access to an active OpenCode Go or Go Plus subscription.'
        : 'This key cannot list OpenCode Go models. Check its Models Read permission.');
    }
    throw new BackendError('provider', `${GO_GATEWAY.label} returned HTTP ${response.status}.`);
  }
  return response;
}

/** Check entitlement without generating a billable completion. */
export async function checkGoSubscription(token: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  const response = await requestGo('usage', token, probeSignal(PROVIDER_PROBE_TIMEOUT_MS), fetchImpl);
  await response.body?.cancel();
}

export async function fetchGoCatalog(token: string, fetchImpl: typeof fetch = fetch): Promise<BackendModel[]> {
  const signal = probeSignal(PROVIDER_PROBE_TIMEOUT_MS);
  const response = await requestGo('models', token, signal, fetchImpl);
  const body = await withProbeTimeout(GO_GATEWAY.label, PROVIDER_PROBE_TIMEOUT_MS, signal, response.json()) as {
    data?: GoModel[];
  } | null;
  if (!Array.isArray(body?.data)) {
    throw new BackendError('provider', 'OpenCode Go returned an invalid model catalog.');
  }
  const models = new Map<string, BackendModel>();
  for (const model of body.data) {
    if (typeof model?.id !== 'string' || !model.id.trim() || (model.type && model.type !== 'chat')) {
      continue;
    }
    const reasoning = model.capabilities?.reasoning;
    const input = goInputModalities(model.modalities?.input);
    const output = model.limit?.output;
    const capabilities = capabilitiesFromMeta({
      limit: model.limit,
      modalities: input ? { input } : undefined,
      tool_call: model.capabilities?.tools?.supported,
      reasoning: reasoning?.supported,
      reasoning_options: reasoning?.effort ? [{ type: 'effort', values: reasoning.effort }] : undefined
    });
    models.set(model.id, {
      id: model.id,
      label: model.name || model.id,
      capabilities: capabilities && {
        ...capabilities,
        ...(typeof output === 'number' && Number.isSafeInteger(output) && output > 0 ? { maxOutputTokens: output } : {})
      }
    });
  }
  return [...models.values()];
}
