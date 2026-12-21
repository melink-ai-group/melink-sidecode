import { expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from './App';
import { postMessage, sendHostMessage } from './domSetup';
import type { HostToWebviewMessage } from '../protocol';
// @ts-expect-error The shared JavaScript visual fixtures have no declaration file.
import { screenMessages } from '../../tools/visual-harness/fixtures.mjs';
import { checkGoSubscription, fetchGoCatalog } from '../backends/opencode/goCatalog';
import { buildZenOpencodeConfig, GO_GATEWAY } from '../backends/opencode/zenConfig';

it('installs bundled v2 from the unsaved draft and shows pending and failure states', async () => {
  render(<App />);
  act(() => {
    for (const message of screenMessages('settings') as HostToWebviewMessage[]) sendHostMessage(message);
  });
  fireEvent.click(screen.getByRole('tab', { name: 'CLI' }));
  const source = screen.getByLabelText('opencode CLI source') as HTMLSelectElement;
  fireEvent.change(source, { target: { value: 'bundled-v2' } });
  expect(source.value).toBe('bundled-v2');
  expect(screen.getByText('Bundled CLI not found. Install opencode to download it.')).toBeTruthy();
  source.focus();
  expect(document.activeElement).toBe(source);
  fireEvent.click(screen.getByRole('button', { name: 'Install bundled opencode' }));
  expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'installOpencode', cliSource: 'bundled-v2' }));
  act(() => sendHostMessage({ type: 'opencodeInstall', pending: true }));
  expect(screen.getByRole('button', { name: 'Installing...' }).hasAttribute('disabled')).toBe(true);
  expect(source.disabled).toBe(true);
  act(() => sendHostMessage({ type: 'opencodeInstall', pending: false, ok: false, message: 'Download failed. Try again.' }));
  await waitFor(() => expect(screen.getByText('Download failed. Try again.')).toBeTruthy());
  expect(source.disabled).toBe(false);
  fireEvent.change(source, { target: { value: 'local' } });
  expect(screen.queryByText('Download failed. Try again.')).toBeNull();
});

it('keeps Go/Plus credentials and model checks on their own settings page', async () => {
  render(<App />);
  const messages = screenMessages('settings') as HostToWebviewMessage[];
  const snapshot = messages.find((message) => message.type === 'settings')!;
  act(() => {
    for (const message of messages) sendHostMessage(message);
    sendHostMessage({ type: 'showSettings', section: 'opencode-go' });
  });
  const panel = within(screen.getByRole('tabpanel', { name: 'OpenCode Go/Plus' }));
  const key = panel.getByLabelText('Go/Plus API key') as HTMLInputElement;
  const check = panel.getByRole('button', { name: 'Check models' }) as HTMLButtonElement;
  expect(key.type).toBe('password');
  expect(check.disabled).toBe(true);
  fireEvent.change(key, { target: { value: 'invalid key' } });
  expect(key.getAttribute('aria-invalid')).toBe('true');
  expect(panel.getByText('Enter an API key without spaces.')).toBeTruthy();
  fireEvent.change(key, { target: { value: ' test-key ' } });
  fireEvent.keyDown(key, { key: 'Enter' });
  expect(postMessage).toHaveBeenCalledWith({ type: 'setOpencodeGoToken', value: 'test-key' });
  expect(key.value).toBe('');

  act(() => sendHostMessage({ ...snapshot, settings: {
    ...snapshot.settings,
    opencodeGo: { ...snapshot.settings.opencodeGo, hasToken: true },
    models: { 'opencode-go': [{ id: 'glm-test', label: 'GLM Test' }] }
  } }));
  fireEvent.click(check);
  expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'testConnection', backendId: 'opencode-go' }));
  expect(check.disabled).toBe(true);
  act(() => sendHostMessage({ type: 'connectionTest', result: {
    backendId: 'opencode-go', outcome: 'invalid-key', message: 'Subscription required.'
  } }));
  await waitFor(() => expect(panel.getByRole('status').textContent).toContain('Subscription required.'));
  fireEvent.change(panel.getByLabelText('Default model'), { target: { value: 'glm-test' } });
  fireEvent.click(screen.getByRole('button', { name: /Save settings/ }));
  expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({
    type: 'saveSettings', patch: expect.objectContaining({ opencodeGoDefaultModel: 'glm-test' })
  }));
  fireEvent.click(panel.getByRole('button', { name: 'Clear key' }));
  expect(postMessage).toHaveBeenCalledWith({ type: 'clearOpencodeGoToken' });
  expect(panel.queryByText('Subscription required.')).toBeNull();
});

it('authenticates the Go catalog and routes chat models to the Go inference gateway', async () => {
  const models = await fetchGoCatalog('test-key', async (url, init) => {
    expect(url).toBe('https://opencode.ai/inference/go/v1/models');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-key');
    return Response.json({ data: [
      { id: 'deepseek-v4.1-flash', type: 'chat', limit: { context: 1_000_000, output: 384_000 },
        modalities: { input: ['text', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'] } },
      { id: 'embedding', type: 'embedding' }
    ] });
  });
  expect(models.map(({ id }) => id)).toEqual(['deepseek-v4.1-flash']);
  await expect(checkGoSubscription('bad-key', async (url) => {
    expect(url).toBe('https://opencode.ai/inference/go/v1/usage');
    return new Response(null, { status: 403 });
  })).rejects.toMatchObject({ code: 'unauthenticated' });
  const input = {
    modelId: models[0].id,
    modelIds: models.map(({ id }) => id),
    capabilities: models[0].capabilities,
    mode: 'agent',
    permissionLevel: 'default'
  } as const;
  const built = buildZenOpencodeConfig(input, GO_GATEWAY);
  expect(built.modelRef).toBe('melink-opencode-go/deepseek-v4.1-flash');
  expect(built.config.provider).toMatchObject({
    'melink-opencode-go': {
      env: ['MELINK_OPENCODE_GO_API_KEY'],
      options: { baseURL: 'https://opencode.ai/inference/go/openai/v1' },
      models: {
        'deepseek-v4.1-flash': {
          modalities: { input: ['text', 'image'], output: ['text'] },
          limit: { context: 1_000_000, output: 384_000 }
        }
      }
    }
  });
  const limited = buildZenOpencodeConfig({ ...input, settings: { contextWindow: 500_000 } }, GO_GATEWAY);
  expect(limited.config.provider).toMatchObject({
    'melink-opencode-go': {
      models: {
        'deepseek-v4.1-flash': { limit: { context: 500_000, output: 250_000 } }
      }
    }
  });
});

it('saves bundled v2 and uses its detected version and update action', () => {
  render(<App />);
  act(() => {
    for (const message of screenMessages('settings') as HostToWebviewMessage[]) {
      if (message.type === 'settings') message.settings.opencode.bundledV2 = { path: '/storage/opencode-v2/bin/opencode', status: 'detected', version: '2.2.6' };
      sendHostMessage(message);
    }
  });
  fireEvent.click(screen.getByRole('tab', { name: 'CLI' }));
  fireEvent.change(screen.getByLabelText('opencode CLI source'), { target: { value: 'bundled-v2' } });
  expect(screen.getByText('2.2.6')).toBeTruthy();
  expect(screen.getByText('/storage/opencode-v2/bin/opencode')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Update bundled opencode' }));
  expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'upgradeOpencode', cliSource: 'bundled-v2' }));
  fireEvent.click(screen.getByRole('button', { name: /Save settings/ }));
  expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'saveSettings', patch: expect.objectContaining({ opencodeCliSource: 'bundled-v2' }) }));
});
