# Using sideCode

A tour of what the sidebar does and how to drive it. For installation, see the
[README](../README.md).

## Opening a chat

Click the **sideCode** icon in the Activity Bar, or run **View: Show sideCode** from the
Command Palette. Each conversation is a tab in the sidebar. A new tab is named
**sideCode** until you send a message; the tab is then renamed to a short truncation
of that message. **+** opens another sidebar tab (an unused sideCode tab is focused
instead of stacking a second blank one). History opens a chat in a new sidebar tab, or
focuses that tab when it is already open.

## The layout at a glance

```
+--------------------------------------------------+
| sideCode | Fix the login            x   [+][history] |
+--------------------------------------------------+
| Model  <provider> <model> v          [context][cog] |
+--------------------------------------------------+
|                                                  |
|   transcript: your turns, agent replies,         |
|   command cards, diffs, notices                  |
|                                                  |
+--------------------------------------------------+
| [ ask the agent...                          ]    |
| [attach]                             [ Send ]    |
+--------------------------------------------------+
```

The view title, from left to right, is **Refresh project context**, **Refresh
backend availability**, and the settings gear. On the tab row, conversation
history sits to the left of the primary **+** new-chat button, which is the
rightmost control. History is a searchable list (title and model) that still
shows Busy and Unread. Drag a tab to reorder it.

## Install the matching platform package

GitHub Releases publishes one VSIX per supported OS and architecture:

| Release asset | Platform |
|---|---|
| `melink-sidecode-<version>-win32-x64.vsix` | Windows x64 |
| `melink-sidecode-<version>-linux-x64.vsix` | Linux x64 |
| `melink-sidecode-<version>-darwin-x64.vsix` | macOS Intel (x64) |
| `melink-sidecode-<version>-darwin-arm64.vsix` | macOS Apple Silicon (arm64) |

Download and install the file that matches the machine running VS Code. Open VSX
hosts publish through their own channels and do not offer these per-platform
release assets. The platform-specific dictation binaries (`ffmpeg` and the ONNX
Whisper runtime) are staged into `dist/` at build time from that same platform,
so no native binary is downloaded at first run. (The Whisper speech model itself
is downloaded once and cached.) A VSIX for another OS/architecture still
opens the sidebar but cannot run dictation. macOS arm64 is supported; Windows
arm64 and Linux arm64 are not published.

## Providers

The sidebar can talk to five providers, independently:

- **Ollama Cloud** — hosted models, needs a token.
- **Ollama Local** — a local Ollama server; no key, but it must expose `/v1`.
- **OpenAI Codex CLI** — the local `codex` CLI, needs the CLI installed and signed in.
- **OpenCode Zen** — the shared `opencode` CLI; free models need no key, and paid
  models need a Zen API key.
- **OpenCode Go/Plus** — the shared `opencode` CLI and an API key with Go or Go
  Plus access. Save the key under **Settings → Providers → OpenCode Go/Plus**.

There are four possible states per provider:

| State | Meaning |
|---|---|
| **available** | Usable now; its models appear in the picker. OpenCode Zen is available with free models even when no key is stored. |
| **unauthenticated** | Runs, but has no usable credential. Ollama Cloud shows a **Set token** action; Codex jumps to settings. A missing OpenCode Zen key does not make Zen unauthenticated: it only blocks paid models per turn, while free models stay selectable. |
| **incompatible** | Runs, but reports a protocol version outside the range this build supports (pin: `codex-cli 0.156.1`, window `0.154.0–0.164.x`). Shown with the version and an **Open settings** action, so a CLI update that breaks Codex is diagnosable instead of silent. |
| **unavailable** | Cannot run at all (e.g. the Codex CLI is not installed, or a local Ollama server is stopped or has no `/v1`). Hidden entirely — never rendered as broken. The provider page shows the actionable reason. |

**Providers are isolated.** If one provider is missing, unauthenticated, or
incompatible, it cannot block the other and produces no error noise in the
transcript. When at least one provider is available, only available providers are
listed in the picker; the others are surfaced only when they are the whole story,
so the picker is never empty.

### Shared OpenCode runtime

Every Ollama Cloud, Ollama Local, and OpenCode Zen turn runs through
[opencode](https://opencode.ai), so those models can read the project, edit
files, and run commands. There is no direct turn adapter and no toggle: the
direct `/api/chat` API remains only for context compaction and dictation
cleanup. **Settings → CLI** chooses a CLI source: **Local machine**
(path / PATH) or **Bundled** (extension global storage; survives closing VS Code).
When the CLI is not detected, **Install opencode** downloads the current GitHub
release into that source's install directory. When opencode is already connected,
**Update opencode** re-downloads the same way (it does not run `opencode upgrade`,
which can leave a custom install on an old version).

- **Two Ollama providers, one runtime.** Ollama Cloud and Ollama Local keep
  separate identities, settings and dots; both use the same OpenCode binary.
- **Models are the same list.** The runtime is pointed at exactly the models
  `GET /api/tags` returns, against the configured base URL
  (`melink.ollama.baseUrl` or `melink.ollamaLocal.baseUrl`). A local turn sends
  no Authorization header; the generated config uses a fixed `local-no-key`
  placeholder in the child environment.
- **Streaming is the same experience.** Events are parsed as they arrive into
  the same transcript. (The installed opencode version emits whole message parts
  rather than token deltas, so a part appears when it completes.)
- **Sessions resume.** A second message in the same conversation continues the
  same opencode session. If that session is gone, a fresh one starts and a
  notice says so.
- **Modes and permissions.** Both Ollama providers and OpenCode Zen expose all three modes and all three permission levels. Each turn defines a freshly named,
  generated opencode agent with `disable: false`, the `task` tool off, and the
  selected permission as an agent property. A workspace `opencode.json` is still
  loaded for its MCP servers, skills, and other project settings, but the inline
  definition wins on overlapping keys: a workspace cannot disable our agent or
  fall back to `build` and `agent.build.permission` cannot widen the turn. A
  workspace-defined subagent is not callable because `task` is denied. Project
  plugins and remote `instructions` URLs are a separate, pre-existing concern and
  are not isolated by this fix. `plan` still honors the selected level; `ask`
  uses a read-only agent that cannot run commands, write, fetch the web, or
  delegate. Read-only and Ask deny edits, commands, external directories,
  webfetch, websearch, and subagent delegation. `default` auto-allows edits,
  writes and patches inside the workspace but asks before every command, external
  directory, webfetch, and websearch, and denies delegation; `unrestricted`
  (which the UI gates behind a labelled confirmation) allows them. opencode's own enforcement backs ours; it never replaces it. When
  a `default` turn hits an `ask`, the turn runs through `opencode serve` and
  the sidebar pauses on its approval card until you decide; a rejection is
  reported back to the agent instead of being silently auto-allowed. If no
  decision arrives within 120 seconds the request is refused (`APPROVAL_WAIT_MS`).
- **No fallback.** Every LLM turn uses this runtime; nothing silently switches
  back to a direct adapter.

If the `opencode` CLI is not installed (or `melink.ollama.opencode.path` does
not resolve), the turn reports a distinct, actionable notice — the missing CLI,
a spawn failure, a rejected generated config, and a rejected token each read
differently.

You can set all of this from **sideCode: Open settings** without editing JSON:
the CLI tab carries the **opencode CLI source** and path fields. The status line
shows one of three distinct states — detected (with the CLI version), missing, or
not runnable — and an invalid path is refused inline without overwriting a
previously stored valid one. The **Skills** tab configures **ast-grep** (structural search/rewrite) and
**zvec-grep** (semantic + keyword search). Each skill has a local or bundled CLI
source (bundled lives under extension global storage, like opencode). The
**enable toggle is the first control** in each panel; it is application-scoped,
like the path it runs, so a workspace value cannot flip it back after a reload.
Turning a skill on installs the CLI when needed, rewrites the one known legacy
`zg --server --stdio` entry to `zg server --stdio`, writes an absolute-path MCP
entry into your user OpenCode config, and injects that server into sideCode
turns. Turning it off removes the MCP entry and leaves the CLI installed. The
source, path and enabled flag are written only after the apply succeeded, so a
failed install never leaves a half-changed CLI selection behind.

Each panel shows a status chip: **Ready**, **Needs setup**, **Missing binary**,
**Index missing**, **Error** (with the reason) or **Working...**. **Test** probes
the CLI and its MCP server (`initialize` + `tools/list`) without writing
anything; a missing binary, an unsupported version and a server that does not
answer each get their own sentence. zvec-grep also needs a workspace index:
**Build index** runs the supported `zg index` in this workspace (an explicit
action; nothing indexes automatically), and until it succeeds searches return
`INDEX_MISSING`. A new index needs an embedding model (`zg config model set
<model> --default` or `ZVEC_GREP_EMBEDDING`); the build result names that when it
is missing. A JSONC OpenCode config with comments or trailing commas is read
safely, and the previous file is kept as `opencode.json.bak` before a rewrite.

**Saving settings.** The footer's primary action writes the scope that controls
the values on screen: it saves to this workspace's `.vscode/settings.json` when
a workspace override is in effect (labelled **Save to workspace**), otherwise to
your user settings. **Save user settings** is still offered beside it. Credential
hosts, CLI paths/sources and the permission default are always written to user
settings, with an inline notice saying so. While the host is saving, the button
is disabled and reads **Saving...** with a spinner and `aria-busy`; the result is
reported in the footer, and a failed or refused field keeps the draft for a
retry. Every changed control is in the patch, and the echo re-seeds the form, so
what you see is what was stored.


### Ollama Local

**Settings → Providers → Ollama Local** points sideCode at a local server.
The default base URL is `http://localhost:11434`. Start Ollama with
`ollama serve`, pull at least one model, then press **Test connection**. The
status chip reads **Running** only when both the native `/api/tags` API and the
OpenAI-compatible `/v1/models` endpoint answer; otherwise it reads **Not
reachable** with the actionable reason (server stopped, timeout, an endpoint
that rejects keys, a non-Ollama response, or an Ollama build without `/v1`).
No API key is stored or sent. The default model is the first model the local
server reports when `melink.ollamaLocal.defaultModel` is empty.

## Choosing a model

Click the **Model** trigger in the title bar. This opens a floating panel over
the chat with a bounded height and its own scrolling list. It contains:

- **One group per available provider**, each with its own provider badge and dot.
- **A live model list** fetched from that provider. For Ollama Cloud and
  Ollama Local this is exactly `GET /api/tags` -- no hardcoded fallback. Codex
  lists the models the local CLI reports. OpenCode Zen lists the live Zen
  catalog (free and, when a key is stored, paid models).
- **A filter box** to narrow long lists by name.
- **Per-provider entries** for a provider that is not signed in, with a **Set
  token** button.

![Model picker with provider tabs and a searchable model list](images/model-picker.png)

Selecting a model sets the check mark and updates the trigger label. Switching
applies to your **next message**; the current conversation is kept. The trigger
shows the selected provider's dot (blue for Ollama Cloud, neutral for Codex).

If a model list fails to load, the group shows an error with a **Retry** action
instead of spinning forever.

## Sending a message

- Type in the composer and press **Enter**, or click **Send**.
- **Shift+Enter** inserts a newline.
- The composer is disabled while restoring a conversation or when no backend is
  available (the placeholder reads *"No backend available"*).
- While a reply streams, **Stop** cancels the in-flight turn. A canceled turn
  keeps whatever was already generated and is marked *Stopped*, not as an error.
- You can still write and attach files while a turn runs. Press **Enter** or the
  **Send** action and the busy composer shows **Queue message**: the message is
  sent when the current turn finishes. A text-only message on a provider that
  can steer is sent into the running turn instead.
- The composer keeps the queued text and attachments until the host confirms
  them, then shows **N queued** above the input with a short preview and any
  file names. Remove one with its **Remove** button, or press **Stop** to
  discard the queue with the turn.
- Queued turns run in order, apply the mode, permission level and model they
  were queued with, and start automatically after the current turn;
  orchestration still applies. The provider, model and permission controls are
  locked until the turn and queue finish.
- The queue is stored in workspace state, so reloading the window or restarting
  the extension restores accepted messages; a restored chat sends them when it
  is shown idle. If another window on the same workspace owns the queue, this
  window leaves it alone until that window closes. Removing a message or
  pressing **Stop** deletes it from the stored queue.

An empty chat shows the sideCode logo and the name **sideCode**. The composer
opens tall so the first message has room to be written.

### Automatic mode selection

The host recognizes explicit plan requests and direct workspace action requests
before sending a turn. It can switch automatically to Plan; Ask remains a manual
choice in the mode selector. Switching to a mode that permits more activity
asks first in the sidebar; choose **Switch and continue** to send the original
request under that mode, or **Stay in** the current mode to send without
switching. Closing the dialog keeps the selected mode. Ambiguous requests keep
the current mode, and unsupported modes are never selected.

## Reading the transcript

Agent replies render as **Markdown**, with a streaming caret while text arrives
and a copy button on code blocks. Alongside messages you may see:

- **Command cards** — a command or tool invocation the agent ran, with a status
  chip (*Running* → *Passed*).
- **File-change cards** — edited files with `+/-` stats and an inline diff.
- **Reasoning** — the model's reasoning text, when the provider emits it.
- **Approval cards** — a decision the agent is waiting on. The turn stays paused
  until you choose **Allow once**, **Allow for this conversation**, **Always
  allow**, or **Reject**. If you do not answer within 120 seconds the request is
  auto-refused with a plain-language reason so the agent can try another
  approach; it is never auto-allowed. See below.
- **Notices** — see below.

Every agent turn shows the provider dot it came from, so a mixed-provider
conversation is easy to read.

## Conversations

- **Conversation history** (the clock icon on the tab row) opens a searchable list
  of recent conversations for the active provider, newest first, with a title
  taken from the first user turn, the model it used, and Busy / Unread when
  those apply. Choosing one opens that conversation in a new sidebar tab, or
  focuses the tab when it is already open.
- **New chat** (the primary `+` button, the rightmost control on the tab row)
  opens another sidebar tab. It does not clear the tab you are in. An unused
  sideCode tab is focused instead of opening a second blank one. Drag a tab to
  change the order.

### Reload resume

Reloading the window **reopens the sidebar tabs** that were open. Each tab
restores its own conversation: a brief *"Restoring conversation…"* status clears
and the prior turns repaint. A tab that never sent a message comes back as
sideCode. If a thread is no longer available, that tab shows a notice and stays
usable.

For Ollama Cloud, replaying the stored turns against the stateless `/api/chat`
*is* the resume: the next turn is sent with the conversation's context. For
Codex, the CLI's own thread store is authoritative and is replayed on resume.

## Notices and recovery

Notices appear above the composer with a plain-language message and, where
useful, an action:

| Situation | Notice | Action |
|---|---|---|
| Ollama token rejected/expired | *Needs attention* | **Set token** |
| Network or mid-stream drop | *Needs attention* | **Refresh backends** |
| Provider error | *Something went wrong* | **Retry** |
| User canceled a turn | *Response stopped* | — |
| Stale conversation on reload | *The previous conversation could not be restored…* | — |
| Plan steps remain after an Agent turn | *N plan steps still remain.* | **Prepare follow-up** |
| Post-turn checks failed | *The post-turn checks failed. See the change card for details.* | **Prepare follow-up** |

A temporary provider failure never waits for a click: when the model host is
full, an upstream rate limit answers, or the response stream drops, the same
turn is continued automatically (up to three times) with a notice naming the
attempt. **Retry** is for a failure that needs you, such as a usage limit, a
rejected credential, or a request the provider refused.

**Prepare follow-up** only fills a free composer with a fixed next-step sentence;
it never sends. An existing draft or attachment is left untouched, and while a
turn, restore, question, approval or mode switch is active it points at the plan
or change card instead of prefilling.

The view title, from left to right, is **Refresh project context** (rebuilds the
workspace snapshot for the next turn), **Refresh backend availability** (re-probes
every provider and drops cached model lists, so a model added or removed on the
server shows up after a refresh), and the **gear**, which opens the extension's
settings (**sideCode: Open settings**).

## Commands

| Command | What it does |
|---|---|
| **sideCode: Set Ollama Cloud token** | Prompt for the bearer token, store it in secret storage. |
| **sideCode: Clear Ollama Cloud token** | Delete the stored token. |
| **sideCode: Set OpenCode Zen API key** (`melink.setOpencodeZenToken`) | Prompt for the optional Zen key, store it in secret storage (paid models). |
| **sideCode: Clear OpenCode Zen API key** (`melink.clearOpencodeZenToken`) | Delete the stored Zen key. |
| **sideCode: Refresh project context** | Rebuild the project context snapshot for the next turn. |
| **sideCode: Refresh backend availability** | Re-probe every provider. |
| **sideCode: Open settings** | Open the inline settings screen. |

## Settings reference

| Setting | Default | Purpose |
|---|---|---|
| `melink.ollama.baseUrl` | `https://ollama.com` | Base URL for the Ollama Cloud API. The token is sent only to this host. |
| `melink.ollama.enabled` | `true` | Show Ollama Cloud in the model picker and use it for new conversations. |
| `melink.ollama.defaultModel` | *(empty)* | Default Ollama model; empty uses the first model reported. |
| `melink.ollamaLocal.baseUrl` | `http://localhost:11434` | Local Ollama server address. Application scope: a workspace cannot redirect local prompts. |
| `melink.ollamaLocal.enabled` | `true` | Show Ollama Local in the model picker and use it for new conversations. |
| `melink.ollamaLocal.defaultModel` | *(empty)* | Default local model; empty uses the first model the local server reports. |
| `melink.opencodeGo.enabled` | `true` | Providers -> OpenCode Go/Plus -> Enabled |
| `melink.opencodeGo.defaultModel` | *(empty)* | Providers -> OpenCode Go/Plus -> Default model |
| `melink.opencode.enabled` | `true` | Show OpenCode Zen in the model picker and use it for new conversations. |
| `melink.opencode.defaultModel` | *(empty)* | Default OpenCode Zen model; empty uses the first model in the catalog the app can show (free list without a key, full list with one). |
| `melink.ollama.opencode.cliSource` | `local` | Shared opencode CLI source: `local` uses the path / PATH; `bundled` uses the sideCode download in extension global storage (survives closing VS Code). |
| `melink.ollama.opencode.path` | `opencode` | Path to the `opencode` CLI when `cliSource` is `local`; a bare name is resolved from `PATH`. Ignored when bundled. |
| `melink.ollama.opencode.zvecGrep` | `false` | Legacy zvec-grep switch, read only when `melink.skills.zvecGrep` is unset. Prefer the skills key. |
| `melink.codex.path` | `codex` | Path to the Codex CLI executable; a bare name is resolved from `PATH`. |
| `melink.codex.enabled` | `true` | Show Codex in the model picker and use it for new conversations. |
| `melink.codex.defaultModel` | *(empty)* | Default model for Codex; empty uses the CLI default. |
| `melink.defaults.permissionLevel` | `default` | Permission level for a new conversation (`read-only` / `default` / `unrestricted`). A per-conversation choice overrides it; `unrestricted` must be confirmed. |
| `melink.safety.destructiveCommands` | `ask` | What to do with a recognised destructive command (`off` / `ask` / `block`). This runs before stored approval rules. |
| `melink.safety.destructivePatterns` | *(empty)* | Extra case-insensitive regular expressions that mark a command as destructive, using the same action as the built-in checks. Invalid or blank patterns are ignored. |
| `melink.defaults.mode` | `agent` | Starting mode for a new conversation (`agent` / `plan` / `ask`). `plan` and `ask` are applied to the Codex thread as developer instructions at thread start; `agent` leaves the CLI default. |
| `melink.defaults.thinking` | *(empty)* | App-level thinking level when a model has no reported default; model-level overrides take precedence. |
| `melink.defaults.dictationModel` | *(empty)* | Ollama or Codex model (`provider / model`) that cleans dictated speech; it does not answer. Empty disables the microphone. |
| `melink.context.includeInstructions` | `true` | Include instruction documents (`AGENTS.md`, `README.md`, `.github/copilot-instructions.md`) in the snapshot. |
| `melink.context.includeShape` | `true` | Include project shape (languages, directory tree, manifests) in the snapshot. |
| `melink.context.includeEditorState` | `true` | Follow the active file and open editors. When off, no active-file path, language, or open-editor list is read or sent, and the composer strip names no current file. |
| `melink.context.includeSelection` | `true` | Quote the current selection. When off, the selected text is never read. Selected text is sent verbatim. |
| `melink.context.includeChangedFiles` | `true` | Include the changed-files notice in the per-turn delta. |
| `melink.context.maxBytes` | `20480` | Overall byte cap for a rendered snapshot. When it is reached, categories truncate in order: open editors, then instruction documents, then the tree. |
| `melink.context.exclude` | *(empty)* | Extra glob patterns excluded from the project context snapshot, on top of the built-in ignore set and `files.exclude`/`search.exclude`. |
| `melink.review.checks.enabled` | `false` | Legacy fallback for post-turn checks, read only while `melink.orchestration.testing` is unset. An explicit value still wins; an untrusted workspace is always skipped. |
| `melink.review.checks.commands` | *(empty)* | Explicit commands to run. Empty means auto-detect `typecheck` (falling back to `lint`) and `test` from `package.json`; an explicitly saved empty list turns checks off. |
| `melink.review.checks.timeoutSeconds` | `120` | Per-check timeout in seconds, clamped to 5–600. A timed-out check is killed and reported as timed out. |
| `melink.orchestration.dictation` | `true` | Top-level switch: let a model decide which Auto post-turn passes run, based on your request and the files that changed. It can only narrow an Auto role; On and Off keep their meaning. Uses the configured dictation model when one is set, otherwise the chat's model. Off keeps the fixed rules and makes no decision call. |
| `melink.orchestration.testing` | `on` | Post-turn typecheck/lint and tests. `auto` runs only when code (non-documentation) files changed; `on` on any change set; `off` never. Falls back to `melink.review.checks.enabled` when unset. |
| `melink.orchestration.reviewing` | `auto` | Advisory read-only diff review. `auto` runs only for code changes; `on` for any change set; `off` never. Falls back to `melink.review.diffReview` when unset. |
| `melink.orchestration.styling` | `auto` | Advisory styling check for frontend work. `auto` and `on` both require a frontend file change; `off` never. Uses the project brand kit and tokens when present. |
| `melink.orchestration.doubleCheck` | `auto` | Sweep changed files for VS Code errors after a turn. `auto` runs only for code changes; `on` on any change set; `off` never. |
| `melink.orchestration.quickTask` | `off` | Quick detection always bypasses the post-turn passes for short single-question Agent turns. `off` hides the Quick notice; `auto` or `on` shows it. |
| `melink.orchestration.planning` | `auto` | Continue a built plan after a clean Agent turn. Agent mode and an active plan are required; `off` never continues. |
| `melink.context.repoMap` | `false` (off) | Include a bounded per-turn symbol/import map built from the files the snapshot already accepted. Off sends only an explicit disabled marker. |
| `melink.context.repoMapMaxFiles` | `200` | Maximum source files the repository map may read in one build. |
| `melink.context.repoMapMaxBytes` | `131072` | Maximum bytes the repository map may read in one build. |
| `melink.context.repoMapBuildMs` | `750` | Wall-clock budget for one repository-map build; a slow read times out. |
| `melink.context.repoMapMaxChars` | `1200` | Character cap for the rendered per-turn repository-map block. |
| `melink.skills.browserCodex` | `true` | Let Codex open a browser tab in the editor to check layout. |
| `melink.skills.browserOpencode` | `true` | Let OpenCode (Ollama runtime and OpenCode Zen) open a browser tab in the editor to check layout. |
| `melink.skills.browser` | `true` | Legacy single browser switch, read only when the per-provider browser keys are unset. |
| `melink.skills.zvecGrep` | `false` | Application-scoped. Connect zvec-grep (semantic + keyword + ripgrep MCP) to OpenCode. Enabling writes an absolute-path MCP entry and persists source/path/enabled only after the apply succeeds; disabling removes the entry and leaves the CLI installed. |
| `melink.skills.zvecGrep.cliSource` | `local` | `local` (path / PATH) or `bundled` (extension global storage). |
| `melink.skills.zvecGrep.path` | `zg` | Path to `zg` when `cliSource` is local. |
| `melink.skills.astGrep` | `false` | Application-scoped. Connect ast-grep (structural search/rewrite MCP) to OpenCode; source/path/enabled persist together after a successful apply. |
| `melink.skills.astGrep.cliSource` | `local` | `local` or `bundled` (extension global storage). |
| `melink.skills.astGrep.path` | `ast-grep` | Path to `ast-grep` when `cliSource` is local. |

The `melink.review.checks.*` values are read directly by the post-turn check host
for the explicit command list and timeout. Whether the pass runs at all is the
**Orchestration -> Testing** choice (`melink.orchestration.testing`), which
defaults to **On** and falls back to `melink.review.checks.enabled` until you
save it. Auto runs only when code files changed; Off never runs. The
review panel's
collapsed header shows the run summary and expanding it lists one row per check
with its status word, duration, and any bounded failure detail or skipped reason.

### Audit: every contributed setting and stored credential

| Configuration key / credential | Default | On the settings screen |
|---|---|---|
| `melink.review.checks.enabled` | `false` | Not yet on the screen - legacy fallback read by the post-turn check host |
| `melink.review.checks.commands` | *(empty)* | Not yet on the screen - explicit commands; empty means auto-detect |
| `melink.review.checks.timeoutSeconds` | `120` | Not yet on the screen - per-check timeout, clamped 5-600 |
| `melink.review.diffReview` | `false` | Settings JSON only (application scope): opt-in advisory diff review |
| `melink.orchestration.dictation` | `true` | Orchestration -> Dictation for orchestration (On/Off) |
| `melink.orchestration.testing` | `on` | Orchestration -> Testing (Auto/On/Off) |
| `melink.orchestration.reviewing` | `auto` | Orchestration -> Reviewing (Auto/On/Off) |
| `melink.orchestration.styling` | `auto` | Orchestration -> Styling check (Auto/On/Off) |
| `melink.orchestration.doubleCheck` | `auto` | Orchestration -> Double-check (Auto/On/Off) |
| `melink.orchestration.quickTask` | `off` | Orchestration -> Quick tasks (Auto/On/Off) |
| `melink.orchestration.planning` | `auto` | Orchestration -> Plan autopilot (Auto/On/Off) |
| `melink.telemetry.failureLog` | `false` | Settings JSON only (application scope): opt-in local missed-issue log; nothing is sent over the network |
| `melink.ollama.baseUrl` | `https://ollama.com` | Providers -> Ollama Cloud -> Base URL |
| `melink.ollama.enabled` | `true` | Providers -> Ollama Cloud -> Enabled |
| `melink.ollama.defaultModel` | *(empty)* | Defaults -> Default model |
| `melink.ollamaLocal.baseUrl` | `http://localhost:11434` | Providers -> Ollama Local -> Base URL |
| `melink.ollamaLocal.enabled` | `true` | Providers -> Ollama Local -> Enabled |
| `melink.ollamaLocal.defaultModel` | *(empty)* | Providers -> Ollama Local -> Default model |
| `melink.opencodeGo.enabled` | `true` | Providers -> OpenCode Go/Plus -> Enabled |
| `melink.opencodeGo.defaultModel` | *(empty)* | Providers -> OpenCode Go/Plus -> Default model |
| `melink.opencode.enabled` | `true` | Providers -> OpenCode Zen -> Enabled |
| `melink.opencode.defaultModel` | *(empty)* | Defaults -> Default model (OpenCode Zen) |
| `melink.ollama.opencode.cliSource` | `local` | CLI -> Source |
| `melink.ollama.opencode.path` | `opencode` | CLI -> opencode CLI path |
| `melink.ollama.opencode.zvecGrep` | `false` | Settings JSON only (legacy zvec-grep switch) |
| `melink.codex.path` | `codex` | Providers -> Codex -> Codex CLI path |
| `melink.codex.enabled` | `true` | Providers -> Codex -> Enabled |
| `melink.codex.defaultModel` | *(empty)* | Defaults -> Default model (Codex) |
| `melink.defaults.permissionLevel` | `default` | Defaults -> Default permission level |
| `melink.defaults.mode` | `agent` | Defaults -> Default mode |
| `melink.defaults.thinking` | *(empty)* | Defaults -> Default thinking level |
| `melink.defaults.dictationModel` | *(empty)* | Defaults -> Dictation model |
| `melink.safety.destructiveCommands` | `ask` | Not on the settings screen (application scope, user `settings.json`) |
| `melink.safety.destructivePatterns` | *(empty)* | Not on the settings screen (application scope, user `settings.json`) |
| `melink.context.includeInstructions` | `true` | Context -> Included by default |
| `melink.context.includeShape` | `true` | Context -> Included by default |
| `melink.context.includeEditorState` | `true` | Context -> Editor state |
| `melink.context.includeSelection` | `true` | Context -> Selection |
| `melink.context.includeChangedFiles` | `true` | Context -> Included by default |
| `melink.context.maxBytes` | `20480` | Context -> Maximum context size |
| `melink.context.exclude` | *(empty)* | Context -> Ignore patterns |
| `melink.context.repoMap` | `false` | Settings JSON only: bounded repository map |
| `melink.context.repoMapMaxFiles` | `200` | Settings JSON only: repository-map file cap |
| `melink.context.repoMapMaxBytes` | `131072` | Settings JSON only: repository-map byte cap |
| `melink.context.repoMapBuildMs` | `750` | Settings JSON only: repository-map build budget |
| `melink.context.repoMapMaxChars` | `1200` | Settings JSON only: rendered repository-map cap |
| `melink.skills.browserCodex` | `true` | Skills -> Browser -> Codex |
| `melink.skills.browserOpencode` | `true` | Skills -> Browser -> OpenCode |
| `melink.skills.browser` | `true` | Skills -> Browser (legacy fallback) |
| `melink.skills.zvecGrep` | `false` | Skills -> zvec-grep -> Use semantic search |
| `melink.skills.zvecGrep.cliSource` | `local` | Skills -> zvec-grep -> Source |
| `melink.skills.zvecGrep.path` | `zg` | Skills -> zvec-grep -> CLI path |
| `melink.skills.astGrep` | `false` | Skills -> ast-grep -> Use structural search |
| `melink.skills.astGrep.cliSource` | `local` | Skills -> ast-grep -> Source |
| `melink.skills.astGrep.path` | `ast-grep` | Skills -> ast-grep -> CLI path |
| `melink.ollama.token` (secret, not a setting) | *(none)* | Providers -> Ollama Cloud -> API key (Save / Clear); stored in VS Code `SecretStorage` |
| `melink.opencodeGo.token` (secret, not a setting) | *(none)* | Providers -> OpenCode Go/Plus -> Go/Plus API key (Save / Clear), stored in VS Code `SecretStorage` |
| `melink.opencode.zenToken` (secret, not a setting) | *(none)* | Providers -> OpenCode Zen -> API key (Save / Clear); stored in VS Code `SecretStorage` |
Codex has no stored credential of its own: it signs in through its own CLI, and
the screen reports that login state rather than holding a secret.

## Credentials

The Ollama Cloud token (`melink.ollama.token`) and the optional OpenCode Zen API
key (`melink.opencode.zenToken`) live only in VS Code **secret storage**. Each is
read only for its own provider request (the Ollama `Authorization` header, or the
Zen catalog / model request) and is never written to `settings.json`, output
channels, or logs. A rejected credential is reported as an actionable notice, not
as a raw HTTP status. Codex holds no sideCode secret: it uses its own CLI login.

## Project context

Before a question is asked, the extension host builds one bounded picture of the
open project and keeps it current, and hands a rendered version of it to the
backend for the session. It is the single source of project awareness; the
composer turns it on or off. This section documents what is collected, what is
refused, and exactly what is sent to a provider.

The picture has four categories, each with a fixed byte cap and a deterministic
order:

| Category | What it contains |
|---|---|
| **Workspace identity** | Folder name(s) and absolute root path(s) (every root in a multi-root workspace), the git branch and remote `owner/repo` when present, and whether the folder is a git repo at all. |
| **Project shape** | Language breakdown by file count, a bounded top-level/second-level directory tree, detected manifests and entry points (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `tsconfig.json`, `src/`, `app/`, `cmd/`). Only small structured fields are read from a manifest — never its body. |
| **Instruction documents** | `AGENTS.md` at the root and in nested packages up to a bounded depth, `README.md`, and `.github/copilot-instructions.md`, each as a bounded excerpt. When none exist the category says **none found** rather than being silently omitted. |
| **Editor state** | The active file's absolute and workspace-relative path, its language id, and the current selection range with the selected text when there is one; the visible/open editors; dirty files; and the active terminal's cwd when one is open. This is what "current page" means, and it is the cheapest category to refresh. |

When project shape is on, a compact **conventions** block is derived from repository config and manifest metadata: formatter, linter, test runner and test-file pattern, plus indentation, quotes, semicolons and file/component naming only when at least 70% of a bounded sample agrees (at most eight source files, 800 bytes each). Only evidenced facts are named, each with its source path; raw sample bodies are never included. Turning `melink.context.includeShape` off skips both the config reads and the samples.

Every capped category carries a visible marker of the form
`… truncated (N of M entries)`, so the model is told it is seeing a partial view
rather than assuming completeness. An overall cap can trim the open-editor list,
the instruction documents, and the tree; each drop is marked the same way.

The picture is cached by workspace root. It is rebuilt on a workspace-folder
change, a file create/save/delete, a git branch change, and a configuration
change. Editor and selection changes are **delta-only** and never rebuild the
tree, so typing costs nothing. `getDelta(previous)` reports only what changed and
is empty when nothing meaningful changed.

### What is sent to a provider

One pure renderer (`src/context/render.ts`) turns the picture into a text block,
so the wording and the budget are defined once and every backend sends the same
shape. **Snapshot once, delta after**: the full snapshot is sent at session start
(new or resumed), then only a compact per-turn delta (active file, language,
selection, changed-file notice), so the stable prefix stays cacheable and
per-turn cost stays flat.

| Provider | Where the snapshot goes | Where a delta goes |
|---|---|---|
| **Ollama Cloud / Ollama Local (OpenCode)** | Primed into the turn text; the child is spawned in the workspace root. | Only the delta is primed. |
| **Codex app-server** | The native `developerInstructions` field on `thread/start` and `thread/resume`. Codex is also started with the workspace root as its `cwd`, so its own file access and `AGENTS.md` discovery work from the right place. | Codex's own file access (the pinned app-server has no per-turn instructions field on `turn/start`). |
| **opencode runtime** | Primed into the turn text. opencode's `run` command exposes no system/instructions flag, so this is a deliberate prompt-priming fallback, not an oversight; the child is still spawned in the workspace root. | Only the delta is primed on later turns. |

Two rules hold on every path:

- **Context is system/provider input only.** It is never folded into a user
  turn, so the transcript you see is unchanged and the synthetic context can
  never be persisted as transcript content.
- **A failure degrades.** A snapshot that cannot be built (or a category over its
  budget) becomes a plain-language notice in place of the block, and the turn is
  never blocked.

**Resume re-primes.** A resumed thread is sent the snapshot again, because the
upstream context may be gone after the replay; its prior messages remain visible
and coherent.

**Manual refresh.** The context button in the header asks for a fresh snapshot on
demand, so a turn sent right after a workspace change reflects it without a
reload. The title-bar refresh re-probes backend availability.

Nothing about the rendered block is shown in the sidebar: it is sent to the
model, not rendered as a message.

### What is never read

Exclusions are on by default. An excluded path is never read, and a selection
inside an excluded file is reported as excluded rather than quoted. The built-in
ignore set is:

- **Secret stores** — `.env`, `.env.*`, `.envrc`, `.npmrc`, `.netrc`,
  `.htpasswd`, `credentials`, `secrets.json`.
- **Key material** — `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`, and `.pem`,
  `.key`, `.p12`, `.pfx`, `.jks`, `.keystore`, `.ppk` files.
- **Dependencies** — `node_modules`, `vendor`, `.venv`, `venv`, `__pycache__`.
- **VCS** — `.git`; other dot-directories except `.github`.
- **Build output** — `dist`, `out`, `build`, `coverage`, `bin`, `obj`, `target`,
  `.next`, plus `.min.js`, `.min.css`, and `.map` files.
- **Binaries** — images, archives, executables, libraries, fonts, and media.
- **Lockfiles** — `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`,
  `npm-shrinkwrap.json`, `Cargo.lock`, `go.sum`, `poetry.lock`, `composer.lock`,
  `Gemfile.lock` (the name is listed, the body is never read).

On top of those, every pattern in **Files: Exclude** and **Search: Exclude**, and
any pattern you add to `melink.context.exclude`, is honored.

No project-derived content from the picture is written to disk, logs, output
channels, telemetry, or error text.

## The browser tab

The browser tab is interactive. Clicks, drags, double-clicks, right-clicks,
wheel scrolling, typing, clipboard paste, and shortcuts are forwarded to the
page the agent is driving, and the page's cursor appears over the image. Escape
leaves snippet mode, or returns focus from the image to the address bar.

The address row sets the page viewport: the two number fields are width × height
(200-3840 × 200-2160), and the check icon applies them. The other icon buttons
are snippet selection and capture page.

The snippet icon turns the page into a selection surface. Drag over one area and
the selection becomes a PNG attachment in the open chat's composer, ready to
send with your next message. The capture icon attaches the whole visible
viewport the same way. Captures are written under `.melink/reports/browser/`
(local and gitignored) when a workspace is open; without a workspace the image
stays inline with the draft. If no chat tab is open, the tab says so instead of
dropping the capture.

## Browser origin approvals

Browser tools open a tab in the editor that you watch. Only **Ask mode** asks for
an origin: it is the mode that confirms before the agent reads anything. In
**Agent** and **Plan**, `browser_navigate` opens the address directly; the
turn's permission level still governs the agent's other actions. Agent and Plan
record no session grant when they navigate, so switching to Ask later still asks
for the origin. Localhost is never auto-allowed in Ask mode.

In Ask mode the first navigation to any `http(s)` origin asks you once. The
comparison is exact: scheme, host and port. Granting `http://localhost:3000`
does **not** grant `http://localhost:5173`, `http://127.0.0.1:3000`,
`http://[::1]:3000`, or `https://localhost:3000`. Non-http(s) addresses are
rejected without a prompt.

| Choice | Effect |
|---|---|
| **Allow once** | Opens this one navigation. Nothing is remembered, so the next navigation to the same origin asks again. |
| **Allow for this session** | Opens this navigation and remembers this exact origin for later navigations until the browser is stopped. Session grants are cleared when the browser skill is stopped — both providers off or extension deactivate — not merely when switching providers. |
| **Deny** | Does not open the address; the agent gets a clear "navigation was denied" error. |

Approval is for the URL passed to `browser_navigate` in Ask mode. Redirects and
in-page link or form navigation are **not** re-prompted, so the tab can reach
another page without a new decision. Because approving an origin also permits the
actions below, the agent can act on a page reached that way. Navigate explicitly
if you want a fresh approval.

Approving an origin approves the whole tab session for that origin: the agent
may also use `browser_click`, `browser_type`, `browser_press`, and
`browser_snapshot` there while you watch. There is no separate prompt for each
of those actions.

### Optional local missed-issue log

sideCode has **no network telemetry**. The only log the extension can write is
an opt-in, local-only missed-issue log. It is **off by default**, uses the
application-scoped `melink.telemetry.failureLog` setting (a workspace cannot
enable it), and never sends, uploads, or shares anything.

Enable that setting, then run **sideCode: Record a missed issue locally** to
append one JSON line to:

`<VS Code user data>/User/globalStorage/melink.melink-sidecode/failure-log.jsonl`

For example, on Windows that is
`%APPDATA%\Code\User\globalStorage\melink.melink-sidecode\failure-log.jsonl`;
on macOS it is under
`~/Library/Application Support/Code/User/globalStorage/melink.melink-sidecode/`;
on Linux it is under
`~/.config/Code/User/globalStorage/melink.melink-sidecode/`.

Each entry has exactly six fields: `timestamp`, `issueClass`, `modelId`,
`providerId`, `promptVersion`, and `summary`. The issue class is one of the
fixed taxonomy: `missed-fe-detail`, `missed-requirement`, `wrong-command`,
`bad-decision`, `tool-misuse`, `other`. The entry records the current
mode-prompt version (bumped whenever the mode prompts change), the active
provider and model (or `unknown` when no chat is open), and the short summary
you type.

The file is append-only JSONL: one compact object per line, never read back or
rewritten by the extension, and the directory and file are created only on the
first enabled write. The summary is treated as untrusted metadata: newlines and
control characters are stripped, secret-like values (`sk-...`, `ghp_...`,
`Bearer ...`, `token=...`, `password=...`, `AKIA...`) become `<redacted>`, and
the summary is capped at about 200 characters. The logger accepts no content,
code, prompt, stderr, or arbitrary fields.

Turn `melink.telemetry.failureLog` off to stop the command from writing; this
does not delete entries already on disk. The guarantee above still holds: no
project-derived content from the context picture is written to this log, and no
log path has any network call.

## Permission levels and approvals

The permission level governs **when the active backend asks you**; the sandbox
Codex enforces separately is what actually limits the files and commands it can
touch. Approval is not the sandbox.

| Level | What may happen | Asks you when |
|---|---|---|
| **Read-only** | Read only; a sandbox blocks writes, network access, external directories, and subagent delegation. | Anything that would write or fetch. |
| **Default** | Write inside the workspace; Codex network access is blocked. | Anything outside that sandbox, or an opencode edit, command, webfetch, or websearch. |
| **Unrestricted** | No sandbox and no network block. | Never. |

At **Default**, Codex uses `workspaceWrite` with `networkAccess: false`: sandboxed
commands run without a prompt, but a command that needs the network fails rather
than quietly opening it. The opencode runtime has no OS sandbox for a child
process or its HTTP tools, so at **Default** it allows workspace edits but asks
before every shell command, webfetch, and websearch, and before an external
directory.
Read-only and Ask deny edits, commands, external directories, webfetch, and
websearch outright; **Unrestricted** allows them all. At Read-only, Default, and
Ask, opencode also denies the `task` tool, so a workspace-defined subagent cannot
be used to escape the selected level; only **Unrestricted** may delegate. A
workspace `opencode.json` is still loaded for its MCP servers, skills, and other
project settings, but the generated agent's `disable: false` and its own
permission block win on overlapping keys, so the project cannot disable the
active agent, switch the turn to `build`, or widen these rules. Project plugins
and remote `instructions` URLs are a pre-existing concern tracked separately;
they are not isolated by this permission fix.

Select the level from the picker in the title bar. Choosing **Unrestricted** needs
an explicit, labelled confirmation first, because it removes the safety net rather
than sandboxing you more loosely; it is never enabled as a side effect of any
other action. The choice is saved for the next turn and for new conversations.

The picker is shown for every backend that exposes an approval channel: Codex,
OpenCode Zen, Ollama Cloud, and Ollama Local (`hasApprovalChannel` is true for
every Ollama and OpenCode turn). Every Ollama and OpenCode turn
enforces all three levels; each uses `opencode
serve` for a turn that can raise an `ask` and `opencode run` only when no `ask`
exists.

When the agent needs a decision, the turn is **paused** and a card appears above
the composer. You choose:

| Decision | Effect |
|---|---|
| **Allow once** | This request only. |
| **Allow for this conversation** | Remembered for this thread, cleared when the thread ends. |
| **Always allow** | A lasting rule, shown in the rules panel and revocable at any time. |
| **Reject** | Denied, and the agent is told so it can adapt rather than stall. |

A request that is not answered within **120 seconds** is auto-refused with the
reason *"No decision arrived within 120 seconds, so this action was refused and
the agent can try a different approach."* (`APPROVAL_WAIT_MS` in
`src/backends/approvalWait.ts`). It is never auto-allowed, and a late click cannot
apply a second answer; a retry or reconnect does not decide it either.

Stored **Always allow** rules are listed under the header, each showing exactly
what it permits (the command family or path root) and where it came from, with a
**Revoke** action. `Always allow` rules live in global state; `Allow for this
conversation` rules are scoped to the thread and survive a window reload without
either re-asking or silently escalating.

The direct Ollama Cloud adapter raises no approval prompts: it reports a single level
and never emits an approval request. The opencode runtime behind Ollama Cloud does
use the approval card above for its `ask` decisions.

## Reviewing changes

A turn that edits files is recorded and shown as a **Changes this turn** panel in
the transcript, under the reply it belongs to. The panel lists one row per
changed file with its status chip (**Created**, **Deleted**, **Renamed**, or
**Modified**), per-file `+`/`-` stats, a total, and the decision state of each
row (**No decision yet**, **Kept**, or **Rejected**). Open a row's chevron to
read its inline diff. A turn that changed nothing shows no panel at all.

### Opt-in diff review

The review is controlled by **Orchestration -> Reviewing**
(`melink.orchestration.reviewing`), which defaults to **Auto**: it runs only
when the turn changed code (non-documentation) files. **On** runs on any change
set and **Off** never runs. Until you save that key, it falls back to the older
`melink.review.diffReview` value. A live turn that resolves the role gets one
additional advisory pass before the review panel is repainted. It is read-only:
it never edits files, runs shell commands, asks for approvals, or keeps/rejects
changes. **Keep** and **Reject**
remain the only actions, and they are unchanged.

Completed Agent turns use a separate read-only subagent on the selected provider
and model. It receives a bounded diff, the opening request, and available
reference files. It assesses correctness and requested changes; a file mentioned
only as a reference does not need to be edited. Invalid output, provider failures,
and deadlines leave that pass unavailable rather than presenting a failed
assessment or a false clean result; the review's failed line is not shown and is
never sent to **Fix**.

A review is stored per turn and restored on reload; **no reviewer runs again on
reload**. Turning **Reviewing** or **Styling check** Off later hides nothing that
is already stored: the choice gates only whether a *new* turn runs a pass, so an
earlier turn keeps showing the evidence it produced. If the pass throws or misses
its 15-second deadline, the pass is treated as unavailable: it is not marked
failed, its line is hidden, and the change decisions stay available. The new
orchestration key is window-scoped; the legacy `melink.review.diffReview`
fallback stays application-scoped, so a workspace cannot turn it on through the
old key.

The panel owns a decision per file (and, from the row's actions, per hunk); it
never decides anything for you. A decision is only made when you click:

- **Keep** — accepts this file. **Keep writes nothing to disk**: the file already
  holds the agent's change, so accepting only records the decision. A file you
  keep is byte-for-byte what the turn left, and a rejected-then-kept file is
  byte-identical again.
- **Keep all** — accepts every file in the turn. It also writes nothing.
- **Reject** — restores this file's **pre-turn content**. Rejecting a modified
  file writes the exact pre-turn bytes back; rejecting a **Created** file deletes
  it; rejecting a **Deleted** file recreates it with its pre-turn bytes. Because
  Reject writes to disk it is destructive and never implicit: it opens a
  confirmation that names the affected path(s) first, and only the explicit
  **Reject file** / **Reject N files** confirms it.
- **Reject all** — rejects every file in the turn, behind the same confirmation.

Keep is not undoable from the panel; Reject overwrites what was on disk, so undo
it with your own tooling (for example `git checkout -- <path>`) if you reject by
mistake.

### Post-turn checks

After a turn that changed files is recorded, sideCode can run the project's own
checks before you keep it. Checks are **advisory evidence**, not an automatic
decision:

- **Default detection.** With `melink.review.checks.commands` unset, sideCode
  reads `package.json` and runs `typecheck` when present (otherwise `lint`), then
  `test`. Each command is `<packageManager> run <script>`, using the manifest's
  `packageManager` (for example `pnpm@9`) and falling back to `npm`. An explicit
  empty list turns checks off; a non-empty list runs those commands verbatim.
- **Trust.** Checks run only when the workspace is **trusted**. An untrusted
  workspace stores and shows *"Checks skipped: workspace is untrusted."* and
  spawns no process, regardless of settings.
- **One run at a time.** A new turn, or a new message in the same conversation,
  supersedes the previous run: the old child is killed and its late output is
  ignored. A run left in progress when the window reloads becomes **skipped**
  with the reason *"Checks were interrupted when the window reloaded."* rather
  than a spinner that never stops.
- **Bounded output.** Each stream is capped at 64 KiB as it arrives, and the
  stored result keeps only the last 4,000 characters with a leading `…`. Check
  output is shown only in the review surface: it is never sent to a model or
  provider and is never logged.
- **Keep gating.** While checks are **running**, Keep and Keep all are disabled.
  If any check **failed**, **timed out**, or **errored**, Keep opens a
  confirmation that names the failed check and says it will be bypassed; only
  confirming sends `overrideChecks: true`. Override is a deliberate user action,
  never automatic. Reject is never gated, so you can always undo a turn even
  when its checks are red.
- **No auto-keep.** A green run does not keep anything; the panel still waits for
  your decision.

### Orchestration

The **Orchestration** tab in the settings screen decides what sideCode does once a
reply finishes. Changes apply from the **next turn**; the summary at the top of
the tab spells out the current policy. Reviews are advisory and do not change
Keep/Reject or raise permissions. Relevant findings or failed host checks can
return to the main Agent for one automatic correction turn per user request.

![Orchestration settings with the effective policy banner and Testing, Reviewing, Styling check, Double-check, Quick tasks, and Plan autopilot rows](images/orchestration.png)

Every role has three states. **Auto** runs it only when this turn is relevant;
**On** runs it whenever the role's hard mode applies; **Off** never runs it. A
saved `true`/`false` from before this control existed is read as On/Off.

The main Agent can optionally request up to three host-managed read-only analysis
workers per batch, with two batches per user request. Their evidence returns to
the main Agent; workers never own edits or user decisions. This is separate from
OpenCode's native `task` tool and workspace-defined agents, which remain denied
at restricted permission levels. Compact expandable rows show worker reasons,
progress and results. Stop cancels workers and checks; closing a chat cancels its
workers. An extension-host restart marks unfinished worker rows Cancelled.

- **Dictation for orchestration** (`melink.orchestration.dictation`, default On)
  makes one bounded read-only model call after an Agent turn closes its change
  set. The model sees the request and the changed paths (never file contents)
  and decides which **Auto** passes are worth running; **On** and **Off** keep
  their meaning, and quick tasks, an empty change set, docs-only work, and a
  missing frontend change still win. It prefers the configured dictation model
  and falls back to the chat's model. A failed, slow, or malformed answer uses
  the fixed Auto rules, so the turn never depends on it. Off makes no decision
  call and behaves exactly like the fixed policy.
- **Testing** (`melink.orchestration.testing`, default On) runs the project's
  typecheck/lint and tests through the post-turn check runner described above.
  Auto runs only when code (non-documentation) files changed.
- **Reviewing** (`melink.orchestration.reviewing`, default Auto) adds the
  advisory diff-review subagent on completed Agent turns. Auto runs only for code changes; On runs on any change
  set. It falls back to `melink.review.diffReview` until saved.
- **Styling check** (`melink.orchestration.styling`, default Auto) runs only when
  the turn changed at least one frontend file (`.tsx`, `.jsx`, `.css`, `.scss`,
  `.html`, `.vue`, `.svelte`, and similar). It compares the new work with the
  brand kit (`tokens.css`, `DESIGN.md`, `design-tokens.json`, and `brand.json`
  when present), the theme tokens, and the
  existing components and reference pages using a read-only subagent on completed
  Agent turns. Explicit user style requests take precedence. It lists token, inline-style, font, and state
  inconsistencies in the same review panel as the diff review. Token rules come
  from the kit's own names and scales, so the check assumes no particular brand
  or token prefix. It is read-only,
  never blocks Keep, and says when no brand kit was found so the check's
  evidence is honest.
- **Double-check** (`melink.orchestration.doubleCheck`, default Auto) waits 1.5
  seconds for VS Code to publish diagnostics, then reads only the files the turn
  changed and posts at most one notice: a clean info line, or a warning with up to
  three file names and the error count. It never calls a model, never blocks Keep,
  and a failed diagnostics read is ignored. A background tab's completed turn gets
  the same sweep; its notice is held and shown when you switch to that tab.
- **Quick tasks** (`melink.orchestration.quickTask`, default Off) controls the
  Quick role/notice, not the bypass. Quick detection always runs and always
  forces every post-turn role off for a short single-question turn: Agent mode, a
  user send, no attachments, no active plan, at most 120 characters and 20 words,
  one line, no list or multi-step wording, no code-change/action verb, and a
  question or explanation opening (or a trailing `?`). Off is a silent bypass;
  Auto or On shows the one info notice on a quick turn that changed files. The
  notice is stored in the owning chat, so it survives a reload and a background
  tab's turn shows it when you switch to that tab. The
  detector never changes the selected mode.
- **Plan autopilot** (`melink.orchestration.planning`, default Auto) lets a built
  plan continue step by step after a clean Agent turn. Agent mode and an active
  plan are required; Off never continues. Turning it off does not stop the
  turn-end settle: a step the provider left running still returns to pending, so
  no spinner is left behind.

A value that came from an older review key shows its source in the field help
until you save the orchestration key.

### Conflicts

If a file changed **on disk after the turn** — a hand edit, a formatter, another
tool — a Reject does not clobber it. The row switches to the **Conflict: the
file changed on disk. Choose explicitly.** state with two actions and the file
is left exactly as it is until you choose:

- **Keep what is on disk** — records the rejection and writes nothing; your
  later edit survives.
- **Overwrite with pre-turn** — the only path that writes, restoring the
  pre-turn bytes over your edit.

Nothing overwrites silently, and a conflict is reported, never hidden.

### Files that cannot be reviewed inline

A **binary** file (a NUL byte in its first bytes) or a file over the inline size
cap (2 MiB) is still listed and still supports **Keep** and **Reject**, but it
has no inline diff. Its chip reads **Binary** or **Too large**, the row shows a
plain-language note in place of a diff, and the summary counts it under
*not reviewable*. From such a row you can still **Open in editor**, **Open diff**
(the left side is empty because the content is not rendered as text), or
**Reveal** it in Source Control.

### Full-fidelity review

For a long change the inline diff is for the decision, not for reading. The panel
hands a real diff view to the workbench:

- **Open changes in editor** opens every changed file in the workbench changes
  editor, file to file, the way Source Control lists them.
- **Open diff** opens one file with the recorded pre-turn content on the left and
  the working file on the right. A created file has an empty left side; a deleted
  file has an empty right side. No temp file is written into the workspace.

## Checkpoints

Every user message whose turn touched files carries a **Restore checkpoint**
action (a message whose turn touched nothing has none). The checkpoint is the
state of those files **before that message's turn**.

To restore, open the action, review the confirmation — it names the file count
and the affected paths — and confirm with **Restore files**. A restore reverts
**files only**: the transcript is untouched, so this message and the rest of the
conversation stay exactly where they are. Restoring an **earlier** message also
reverts every file changed by **later** turns, back to the state at that
checkpoint.

- **Undoable.** A restore first snapshots the current content of every file it is
  about to change, so an **Undo restore** action appears afterwards and puts them
  back. If that snapshot cannot be saved, nothing is written at all.
- **Conflicts are never clobbered.** A file edited outside the agent since the
  checkpoint is reported as a **conflict** and left alone unless you explicitly
  overwrite it, and the result is reported as **partial** rather than a full
  success.
- **Local, and not Git.** Checkpoints are recorded **on this machine, separately
  from Git**. They know nothing about branches, commits, remotes, merges, or
  history, and they are not a substitute for version control — do not rely on
  them to recover work you would expect a commit or a push to protect. Use Git
  for that.

### Where checkpoints are stored, and pruning

The journal behind the review panel and checkpoints is bounded so it cannot grow
without limit:

- The **turn index** (turn and file metadata — hashes, statuses and blob keys,
  never file content) lives in workspace state under `melink.changeJournal`.
- The recorded **before/after content** lives under the workspace-scoped
  extension storage (`context.storageUri`), and decision records live under
  `melink.changeDecisions`.
- The index keeps the most recent **50 turns** and the blob store is capped at
  **64 MiB**; older turns and their blobs are pruned. The turn currently under
  review is retained while it is on screen, but a closed turn can be pruned,
  after which **Open diff** degrades to an explanatory notice rather than
  throwing.

## Approvals vs review vs checkpoints

These three controls are easy to confuse. They act at different times and on
different things:

| Control | What it is | When it acts | What it does to disk |
|---|---|---|---|
| **Approval prompt** | A pre-execution gate on one tool call the agent wants to run. | **Before** the tool runs; the turn stays paused until you choose **Allow once**, **Allow for this conversation**, **Always allow**, or **Reject**. | Nothing yet — the tool has not run. Rejecting stops it. |
| **Changes this turn review panel** | A post-hoc decision about what a turn **already changed**. | **After** the edits have landed. | **Keep** / **Keep all** write nothing. **Reject** / **Reject all** write the pre-turn content back (or delete a created file). |
| **Checkpoint restore** | Reverting files across turns to their state before a message. | Any time, from a message's **Restore checkpoint**. | Writes the checkpoint content back over every file the affected turns touched. Files only; the conversation stays. |

The short version: an **approval prompt gates a tool before it runs**, the
**review panel decides what a finished turn changed**, and a **checkpoint restore
rewinds files across turns**.

## Current limitations (v0.1)

- **Codex app-server is experimental.** The CLI marks the command
  `[experimental]`; method names and payload shapes may change between releases.
  The bindings under `schemas/` are generated from `codex-cli 0.156.1`, and both
  the compile-time types and a runtime version check turn protocol drift into a
  visible error: a server outside the supported window is reported as
  **incompatible** with its version, not as a silent dead Codex. The adapter
  never probes `experimentalFeature/list` or an unrecognised experimental feature
  (those have crashed the app-server upstream), and if `--listen stdio://` is
  rejected it retries the bare `codex app-server` once. See the
  [README](../README.md#pinned-codex-version).


