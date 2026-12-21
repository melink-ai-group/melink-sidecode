import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildOpencodeConfig } from './config.ts';
import { runOpencodeTurn, type OpencodeRunOptions } from './runtime.ts';
import type { OpencodeEvent } from './events.ts';
import { UNKNOWN_CAPABILITIES } from '../capabilities.ts';
import { fetchGoCatalog } from './goCatalog.ts';
import { buildZenOpencodeConfig, GO_GATEWAY } from './zenConfig.ts';
import { cleanOpencodeDictation } from './dictation.ts';
import { invalidateZvecGrepServerProbe } from './zvecGrep.ts';

function fixturePng(): Buffer {
  const chunk = (type: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(type), data]);
    let crc = 0xffffffff;
    for (const byte of body) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const size = Buffer.alloc(4); size.writeUInt32BE(data.length);
    const checksum = Buffer.alloc(4); checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([size, body, checksum]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(1, 0); header.writeUInt32BE(1, 4); header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from([0, 255, 0, 0, 255]))), chunk('IEND', Buffer.alloc(0))]);
}

function fixturePdf(): Buffer {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>', '<< /Length 0 >>\nstream\n\nendstream'];
  let text = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(text)); text += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const start = Buffer.byteLength(text);
  text += `xref\n0 5\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(text);
}

// Explicit opt-in; never download a binary or call an external model from tests.
for (const major of [1, 2] as const) {
const executable = process.env[major === 2 ? 'OPENCODE_V2_BIN' : 'OPENCODE_V1_BIN'];
test(`real v${major} server completes, resumes, and asks for shell approval`, { skip: !executable, timeout: 90_000 }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'sidecode-v2-'));
  const previous = { ...process.env };
  const work = join(root, 'work');
  await mkdir(work);
  for (const key of Object.keys(process.env)) if (key.startsWith('OPENCODE_')) delete process.env[key];
  for (const key of ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME']) process.env[key] = join(root, key);
  let requests = 0;
  let toolReply = false;
  let toolSent = false;
  let asked = 0;
  let questionReply = false;
  let todoReply = false;
  let answered = 0;
  let questionPrompt = '';
  const offered = new Set<string>();
  const modelRequests: Record<string, unknown>[] = [];
  const goRequests: Array<{ path?: string; hasGoKey: boolean }> = [];
  const provider = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => { body += chunk; });
    request.on('end', () => {
      requests++;
      response.writeHead(200, { 'content-type': 'text/event-stream' });
      const base = { id: 'fixture', object: 'chat.completion.chunk', created: 1, model: 'fixture' };
      const parsed = JSON.parse(body);
      modelRequests.push(parsed);
      if (parsed.model === 'deepseek-v4.1-flash') {
        goRequests.push({ path: request.url, hasGoKey: request.headers.authorization === 'Bearer fixture-go-key' });
      }
      const tools = parsed.tools ?? [];
      for (const tool of tools) offered.add(tool.function?.name ?? tool.name);
      const toolName = todoReply ? 'todowrite' : questionReply ? 'question' : major === 2 ? 'shell' : 'bash';
      const useTool = toolReply && !toolSent && tools.some((tool: { function?: { name: string } }) => tool.function?.name === toolName);
      if (useTool) toolSent = true;
      const delta = useTool ? { role: 'assistant', tool_calls: [{ index: 0, id: 'fixture-call', type: 'function',
        function: { name: toolName, arguments: JSON.stringify(todoReply ? { todos: [{ content: 'Run checks and build', status: 'completed', priority: 'high' }] } : questionReply ? { questions: [{ header: 'Choice', question: 'Which approach?', options: [{ label: 'Keep', description: 'Keep it' }], multiple: false }] }
          : { command: 'echo fixture-shell', description: 'Test shell approval' }) } }] }
        : { role: 'assistant', content: 'fixture response' };
      response.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta, finish_reason: null }] })}\n\n`);
      response.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: useTool ? 'tool_calls' : 'stop' }] })}\n\n`);
      response.end('data: [DONE]\n\n');
    });
  });
  await new Promise<void>((resolve) => provider.listen(0, '127.0.0.1', resolve));
  const address = provider.address();
  assert.ok(address && typeof address === 'object');
  let rejectShell = false;
  const mcpScript = `require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
    const message=JSON.parse(line); if(message.id===undefined)return;
    const result=message.method==='initialize'?{protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'fixture',version:'1.0.0'}}:
      message.method==='tools/list'?{tools:[{name:'echo',description:'Compatibility fixture',inputSchema:{type:'object',properties:{}}}]}:{};
    process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:message.id,result})+'\\n');
  });`;
  const run = async (sessionId?: string, overrides: Partial<OpencodeRunOptions> = {}, expected = 'completed',
    zvecCommand?: string[]) => {
    const built = buildOpencodeConfig({ baseUrl: `http://127.0.0.1:${address.port}`, modelIds: ['fixture'], modelId: 'fixture', permissionLevel: 'default', mode: 'agent',
      settings: { contextWindow: 131072, thinking: 'high' },
      capabilities: { ...UNKNOWN_CAPABILITIES, inputModalities: ['text', 'image', 'pdf'], thinking: { supported: ['high'], default: 'high' } },
      skillMcp: {
        ...(major === 2 ? { fixture: { type: 'local', command: [process.execPath, '-e', mcpScript], enabled: true } } : {}),
        ...(zvecCommand ? { zvec_grep: { type: 'local', command: zvecCommand, enabled: true } } : {})
      } });
    const events: OpencodeEvent[] = [];
    const result = await runOpencodeTurn({ executable: executable!, cwd: work, ...built,
      token: 'fixture-key', prompt: 'Reply briefly.', sessionId, signal: AbortSignal.timeout(35_000),
      decidePermission: async (ask) => { if (ask.permission === 'bash') asked++; else assert.equal(ask.permission, 'question', 'Todo bookkeeping must not need a tool approval'); assert.ok(ask.patterns.length); return rejectShell ? 'reject' : 'once'; },
      questionPermission: 'ask',
      answerQuestion: async (ask) => { answered++; questionPrompt = ask.questions[0]?.prompt ?? ''; return [['Keep']]; },
      ...overrides }, (event) => events.push(event));
    assert.equal(result.outcome, expected, JSON.stringify(result));
    if (expected !== 'completed') return result.sessionId;
    assert.ok(events.some((event) => event.kind === 'text' && event.text.includes('fixture response')), JSON.stringify(events));
    assert.match(result.sessionId!, major === 2 ? /^v2:/ : /^ses/);
    if (todoReply) {
      assert.ok(events.some((event) => event.kind === 'tool' && event.status === 'completed' && event.todos?.[0]?.status === 'completed'), JSON.stringify(events));
      if (major === 2) assert.equal(events.filter((event) => event.kind === 'tool' && event.todos).length, 2,
        'The final persisted todo snapshot must reach the host before turn completion');
    } else if (toolReply && !questionReply) {
      assert.equal(asked, 1, JSON.stringify({ offered: [...offered], events }));
      assert.ok(events.some((event) => event.kind === 'tool' && event.status === (rejectShell ? 'error' : 'completed') &&
        (rejectShell || event.output?.includes('fixture-shell'))), JSON.stringify(events));
    }
    return result.sessionId;
  };
  try {
    const id = await run();
    assert.equal(await run(id), id);
    let skipped = 0;
    const onZvecGrepSkipped = () => { skipped += 1; };
    await run(id, { onZvecGrepSkipped }, 'completed', [process.execPath, '-e', mcpScript]);
    assert.equal(skipped, 0, 'A connected zvec-grep server remains enabled');
    const beforeBrokenMcp = modelRequests.length;
    assert.equal(await run(id, { onZvecGrepSkipped }, 'completed', [process.execPath, '-e', 'process.exit(1)']), id);
    assert.equal(skipped, 1, 'A broken zvec-grep server is skipped once');
    const afterBrokenMcp = modelRequests.slice(beforeBrokenMcp);
    assert.equal(afterBrokenMcp.length, 1, 'The prompt is submitted only after MCP recovery');
    assert.doesNotMatch(JSON.stringify(afterBrokenMcp[0].tools), /zvec_grep_echo/);
    const launches = join(root, 'zvec-launches');
    const hungZvec = [process.execPath, '-e',
      `require('node:fs').appendFileSync(${JSON.stringify(launches)}, 'started\\n'); setInterval(() => {}, 1000);`];
    await run(id, { onZvecGrepSkipped }, 'completed', hungZvec);
    assert.equal(skipped, 2, 'An unresponsive zvec-grep server times out and the turn continues');
    await run(id, { onZvecGrepSkipped }, 'completed', hungZvec);
    assert.equal(skipped, 3);
    assert.equal(await readFile(launches, 'utf8'), 'started\n', 'The next turn does not launch the same broken server again');
    invalidateZvecGrepServerProbe();
    await run(id, { onZvecGrepSkipped }, 'completed', hungZvec);
    assert.equal(await readFile(launches, 'utf8'), 'started\nstarted\n', 'Explicit recovery permits another probe');
    const png = fixturePng();
    const pickedImage = join(root, 'picked # image.png');
    const pickedText = join(root, 'notes # text.txt');
    const pickedPdf = join(root, 'document # test.pdf');
    const pickedSvg = join(root, 'diagram.svg');
    await writeFile(pickedImage, png);
    await writeFile(pickedText, 'attachment text sentinel');
    await writeFile(pickedPdf, fixturePdf());
    await writeFile(pickedSvg, '<svg xmlns="http://www.w3.org/2000/svg"><title>svg attachment sentinel</title></svg>');
    const beforeFiles = modelRequests.length;
    await run(id, { prompt: 'Read the attached images and text.', attachments: [
      { id: 'clipboard', name: 'paste.png', kind: 'image', mimeType: 'image/png', dataUrl: `data:image/png;base64,${png.toString('base64')}` },
      { id: 'picked', name: 'picked # image.png', kind: 'image', mimeType: 'image/png', path: pickedImage },
      { id: 'text', name: 'notes # text.txt', kind: 'text', mimeType: 'text/plain', path: pickedText },
      { id: 'pdf', name: 'document # test.pdf', kind: 'file', mimeType: 'application/pdf', path: pickedPdf },
      { id: 'svg', name: 'diagram.svg', kind: 'image', mimeType: 'image/svg+xml', path: pickedSvg }
    ] });
    const delivered = JSON.stringify(modelRequests.slice(beforeFiles));
    assert.match(delivered, /data:image\/png;base64,/, 'Image bytes must reach the model request');
    assert.match(delivered, /attachment text sentinel/, 'Picked text content must reach the model request');
    assert.match(delivered, /data:application\/pdf;base64,/, 'PDF bytes must reach the model request');
    assert.match(delivered, /svg attachment sentinel/, 'SVG attachments must reach the model as text');
    assert.ok(modelRequests.slice(beforeFiles).some((body) => {
      const messages = body.messages as Array<{ content?: unknown }>;
      return messages.flatMap((message) => Array.isArray(message.content) ? message.content : [])
        .filter((part) => part.type === 'image_url').length >= 2;
    }), 'Both clipboard and picked images must reach the same provider request');
    // v1 applies its own 32,000-token ceiling; v2 honors this model's larger limit.
    const outputBudget = major === 1 ? 32000 : 65536;
    assert.ok(modelRequests.some((body) => body.max_tokens === outputBudget || body.max_completion_tokens === outputBudget),
      'The selected model output budget must survive the runtime mapping');
    assert.ok(modelRequests.some((body) => body.reasoning_effort === 'high'), 'Thinking effort must reach the provider');
    const beforeImageOnly = modelRequests.length;
    await run(undefined, { prompt: '', attachments: [
      { id: 'image-only', name: 'only.png', kind: 'image', mimeType: 'image/png', dataUrl: `data:image/png;base64,${png.toString('base64')}` }
    ] });
    assert.match(JSON.stringify(modelRequests.slice(beforeImageOnly)), /data:image\/png;base64,/, 'An image-only message must carry image bytes without requiring prompt text');
    const beforeMigration = requests;
    await run(major === 2 ? 'ses_old_v1' : 'v2:ses_old_v2', {}, 'stale-session');
    assert.equal(requests, beforeMigration, 'switching majors must recover before sending another prompt');
    const modelId = 'deepseek-v4.1-flash';
    // Use a budget below either CLI's ceiling so the request proves that
    // the CLI read the catalog limit rather than applying its own ceiling.
    const catalogOutputBudget = 24_000;
    const [goModel] = await fetchGoCatalog('fixture-go-key', async () => Response.json({ data: [{
      id: modelId,
      type: 'chat',
      limit: { context: 1_000_000, output: catalogOutputBudget },
      modalities: { input: ['text', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'] }
    }] }));
    const go = buildZenOpencodeConfig({
      modelId,
      modelIds: [modelId],
      capabilities: goModel.capabilities,
      mode: 'agent',
      permissionLevel: 'default'
    }, { ...GO_GATEWAY, baseUrl: `http://127.0.0.1:${address.port}/go/openai/v1` });
    await run(undefined, { ...go, token: 'fixture-go-key', apiKeyEnv: GO_GATEWAY.apiKeyEnv });
    assert.ok(goRequests.length > 0, 'A Go turn must reach its inference gateway');
    assert.ok(goRequests.every(({ path, hasGoKey }) => path === '/go/openai/v1/chat/completions' && hasGoKey),
      'Go inference requests must use the Go gateway and its own credential');
    const goOutputBudgets = modelRequests.filter((body) => body.model === modelId)
      .map((body) => body.max_tokens ?? body.max_completion_tokens);
    assert.ok(goOutputBudgets.includes(catalogOutputBudget),
      `Expected Go output budget ${catalogOutputBudget} without a context override, got ${JSON.stringify(goOutputBudgets)}`);
    const beforeDictation = modelRequests.length;
    assert.equal(await cleanOpencodeDictation(executable!,
      { ...GO_GATEWAY, baseUrl: `http://127.0.0.1:${address.port}/go/openai/v1` },
      'fixture-go-key', goModel, 'Um, please check the tests.'), 'fixture response');
    const cleanupRequests = modelRequests.slice(beforeDictation);
    assert.ok(cleanupRequests.some((body) => body.model === modelId &&
      JSON.stringify(body.messages).includes('Um, please check the tests.') &&
      JSON.stringify(body.messages).includes('Return only the cleaned utterance.')));
    assert.ok(cleanupRequests.every((body) => !Array.isArray(body.tools) || body.tools.length === 0),
      'Dictation cleanup must run without tools');
    toolReply = true;
    await run();
    todoReply = true;
    toolSent = false;
    await run();
    todoReply = false;
    if (major === 2) {
      questionReply = true;
      toolSent = false;
      await run();
      assert.equal(answered, 1);
      assert.equal(questionPrompt, 'Which approach?');
      questionReply = false;
      toolSent = false;
      asked = 0;
      rejectShell = true;
      await run(undefined, {}, 'permission');
      assert.equal(asked, 1);
      toolSent = false;
      const cancel = new AbortController();
      await run(undefined, { signal: cancel.signal, decidePermission: async () => { cancel.abort(); return 'reject'; } }, 'canceled');
    }
    assert.ok(requests >= 2);
    if (major === 2) {
      assert.ok(!offered.has('execute'), 'Code Mode must not bypass sidebar permission checks');
      assert.ok(offered.has('fixture_echo'), JSON.stringify([...offered]));
    }
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
    provider.closeAllConnections();
    await new Promise<void>((resolve) => provider.close(() => resolve()));
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});
}
