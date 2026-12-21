# sideCode

**One agent chat sidebar for VS Code and Open VSX hosts. Bring your own model: Ollama Cloud, Ollama Local, the OpenAI Codex CLI, OpenCode Zen, or OpenCode Go/Plus.**

[![License: source-available](https://img.shields.io/badge/license-source--available-orange.svg)](LICENSE.md)
[![Release workflow](https://github.com/melink-ai-group/melink-sidecode/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/melink-ai-group/melink-sidecode/actions/workflows/release.yml)
[![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.93.0-007ACC)](https://code.visualstudio.com/)
[![Node](https://img.shields.io/badge/node-22.12-339933)](https://nodejs.org/)

![sideCode sidebar with an empty chat](docs/images/hero-chat.png)

sideCode keeps the agent, model picker, review surface, and safety rules in one Activity Bar view. It is source-available, works in VS Code and Open VSX hosts, and sends no network telemetry.

## Contents

- [Why sideCode](#why-sidecode)
- [Features](#features)
- [How it compares](#how-it-compares)
- [Install](#install)
- [Quick start](#quick-start)
- [Privacy](#privacy)
- [Documentation](#documentation)
- [Development](#development)
- [Support the project](#support-the-project)
- [License](#license)

## Why sideCode

- **One sidebar, five provider families.** Ollama Cloud, Ollama Local, the official Codex CLI app-server, OpenCode Zen, and OpenCode Go/Plus share one model picker and one transcript. Switch providers per conversation instead of living inside one vendor.
- **Local when you want local.** Ollama Local needs no key, and dictation runs through a local Whisper ONNX model. Only the resulting text goes to the cleanup model you choose.
- **Review before you keep.** A turn that edits files becomes a **Changes this turn** panel with per-file **Keep** / **Reject**, conflict detection, native VS Code diffs, and a **Restore checkpoint** action that reverts files only.
- **A workspace cannot widen its own trust.** Base URLs, CLI paths, skill switches, and the permission default are application-scoped and read from user settings only. A destructive-command check runs before any stored approval rule, and Ask mode refuses every action.
- **Plans live in the repository.** Plan mode writes `.melink/plans/<kebab-case-title>.md`; building the plan turns its steps into a persisted todo list instead of hiding the plan in a proprietary service.
- **Quality gates after the turn.** Typecheck/tests, an advisory diff review, a styling check, and a diagnostics sweep run against the changed files. Keep is disabled while checks run, and every failure is visible rather than silently retried.
- **No telemetry.** sideCode has no analytics or crash-upload endpoint. The only optional log is a local, opt-in missed-issue JSONL file whose fields are fixed and whose values are redacted.
- **Source-available and Open VSX.** The full source is public and auditable, it installs in VS Code and Open VSX hosts, and it does not require a subscription. Resale and redistribution need written permission.

![Model picker with provider tabs for Ollama Cloud, Ollama Local, the OpenAI Codex CLI, and OpenCode Zen, plus a searchable model list](docs/images/model-picker.png)

**Every provider, one picker.** Provider tabs, live model counts, and a filter, without leaving the transcript.

## Features

| Area | What you get |
|---|---|
| Providers | Ollama Cloud, Ollama Local, OpenAI Codex CLI, OpenCode Zen, and OpenCode Go/Plus, with live model lists and per-provider enable switches. |
| Modes | Agent, Plan, and Ask. Plan writes a plan file and waits; Ask cannot act; Agent honors the selected permission level. |
| Review and rollback | Per-file Keep/Reject, Keep all/Reject all, conflict detection, native diff views, and restore checkpoints stored separately from Git. |
| Safety | Application-scoped trust keys, approval cards, a destructive-command classifier with Ask/Block modes, and explicit confirmation before unrestricted mode. |
| Context | A bounded project snapshot with languages, tree, manifests, entry points, and derived conventions; a compact per-turn delta and an optional repo map. |
| Skills | Browser tab control, zvec-grep semantic search, and ast-grep structural search, each opt-in from Settings. |
| Dictation | Local Whisper transcription plus a model cleanup pass, with a masked microphone gesture and no audio upload. |
| Quality checks | Post-turn typecheck/tests, advisory diff review, styling consistency, and a no-model diagnostics sweep. |
| Settings | An inline settings screen for providers, CLI source, skills, defaults, orchestration, and trusted paths. |
| Hosts | VS Code 1.93+ and Open VSX hosts, including Cursor and VSCodium, with a limited-untrusted-workspace contract. |

| Plan in the repository | Settings in the sidebar |
|---|---|
| ![Plan artifact with four steps and a Build action](docs/images/plan-todos.png) | ![Inline settings screen with Defaults, permission level, mode, and thinking level](docs/images/settings.png) |

## How it compares

sideCode is not a drop-in replacement for every agent. It is the better fit when you want a small, auditable sidebar that treats local models and CLI providers as first-class and puts review and safety gates in the same surface.

| Dimension | sideCode | Cline | Cursor |
|---|---|---|---|
| Form factor | VS Code / Open VSX sidebar | VS Code extension, CLI, desktop, JetBrains | Full IDE (VS Code fork) |
| License | Source-available (no resale) | Apache-2.0 | Proprietary |
| Model access | Ollama Cloud, Ollama Local, Codex CLI, OpenCode Zen, OpenCode Go/Plus | 30+ providers, including local Ollama and LM Studio | Built-in frontier models and plan tiers |
| Review and rollback | Per-file Keep/Reject, checkpoint restore, native diff | Plan/Act, per-action approval, checkpoints | Plan mode, review, checkpoints |
| Safety model | App-scoped trust keys, destructive-command gate, Ask refuses actions | Per-action approval, auto-approve, YOLO | Agent permissions and review |
| Telemetry | None; opt-in local missed-issue log | Telemetry is documented and configurable; check the current docs | See Cursor's privacy docs |
| Post-turn checks | Typecheck/tests, diff review, styling check, diagnostics | In-loop lint/compiler feedback; see Cline docs for current gates | Review and test workflows |
| Plan artifact | `.melink/plans/<title>.md` in the repo | Plan/Act modes | Plan mode |
| Price | Free to use; source-available; bring a key or CLI | Free/Apache-2.0; bring a key or ClinePass | Free tier plus paid subscription |

Sources: [Cline docs](https://docs.cline.bot/), [Cline repository](https://github.com/cline/cline), [Cline Marketplace](https://marketplace.visualstudio.com/items?itemName=saoudrizwan.claude-dev), [Cursor docs](https://cursor.com/docs), [Cursor models and pricing](https://cursor.com/docs/models-and-pricing). Compared on 2026-11-19; competitor features and prices change. Cline and Cursor are trademarks of their owners; this comparison is informational, not an endorsement.

Where each fits:

- **Choose Cline** if you want a large provider catalogue, a CLI/desktop/JetBrains surface, and a mature community.
- **Choose Cursor** if you want an all-in-one IDE with Tab completion, built-in frontier models, cloud agents, and code review in one product.
- **Choose sideCode** if you want a lean, source-available sidebar across VS Code and Open VSX hosts, local Ollama and CLI providers, review-before-keep, and workspace-safe settings.

## Install

sideCode is distributed as a VSIX from [GitHub Releases](https://github.com/melink-ai-group/melink-sidecode/releases). There is no Marketplace listing yet.

1. Download the asset for your OS and architecture.
2. Install it with the VS Code CLI or the Extensions view:
   ```sh
   code --install-extension ./melink-sidecode-<version>-<target>.vsix
   ```
3. Reload the window and open **sideCode** in the Activity Bar.

The [install details](#install-details) cover each platform asset, the **Install from VSIX** flow, and building from source.

## Quick start

1. Open the sidebar once to activate the extension.
2. Set up one provider from the table below.
3. Type a message and press **Enter**. The reply streams into the transcript.
4. When a turn edits files, review **Changes this turn** and choose **Keep** or **Reject**.

| Provider | What it needs | First step |
|---|---|---|
| **Ollama Cloud** | An `ollama.com` bearer token | Command Palette -> **sideCode: Set Ollama Cloud token** |
| **Ollama Local** | `ollama serve` and at least one pulled model | Settings -> Providers -> Ollama Local -> **Test connection** |
| **OpenAI Codex CLI** | The `codex` CLI installed and signed in | `codex login`, then set `melink.codex.path` if it is not on `PATH` |
| **OpenCode Zen** | The shared `opencode` CLI; free models need no key | Pick an OpenCode Zen model; add a Zen key only for paid models |
| **OpenCode Go/Plus** | The shared `opencode` CLI and an API key with Go or Go Plus access | Go to **Settings → Providers → OpenCode Go/Plus**, save your API key, then choose **Check models** |

See [Set up a provider](#set-up-a-provider) for the full details.

## Privacy

- **No network telemetry.** sideCode has no analytics, crash upload, or remote logging endpoint.
- **Secrets stay in secret storage.** Provider tokens are read from VS Code secret storage and are never written to `settings.json`, output channels, or logs.
- **Workspace settings cannot redirect trust.** Base URLs, CLI paths, skill switches, and the permission default are application-scoped.
- **Project context goes to one provider.** The bounded snapshot is sent only to the provider you selected; excluded paths are never read.
- **The only optional log is local.** The missed-issue log is off by default, application-scoped, and writes a fixed set of redacted fields to a local JSONL file.
- **Network access is narrow.** Provider base URLs, GitHub for CLI installs/updates, and the Whisper model download are the only outbound paths sideCode initiates.

See [Privacy and the optional local missed-issue log](#privacy-and-the-optional-local-missed-issue-log) for the full statement.

## Documentation

- [Usage guide](docs/usage.md): chat, providers, modes, review, checkpoints, browser tools, and settings.
- [Manual test script](docs/manual-test.md): the release acceptance checklist.
- [Browser tools](docs/browser.md): page checks, console capture, and origin approvals.
- [CLI pins and release verification](docs/cli-pins.md): opencode and ast-grep download checks.
- [Visual harness](docs/visual-harness.md): seeded screenshots and their limitations.
- [Settings and security model](docs/settings-audit.md): every setting, its scope, and its consumer.
- [Contributing](CONTRIBUTING.md), [security policy](SECURITY.md), [changelog](CHANGELOG.md), and [third-party notices](THIRD_PARTY_NOTICES.md).

## Development

Node **22.6+** is required for tests and typecheck; CI uses **22.12**. Building and packaging need Node **20+**.

```sh
npm ci
npm run build
npm run typecheck   # alias: npm run lint
npm test
npm run verify
npm run check:hex
npm run eval
```

`npm test` runs the Node unit suite, the `tools/**/*.test.mjs` suite, and the jsdom/Testing Library webview suite. `npm run visual` renders the built webview in installed Chrome or Edge and writes screenshots under `.melink/reports/visual/`.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [Build from source](#build-from-source) for the full workflow.

## Support the project

If sideCode saves you time, a **GitHub star** helps other developers find it and is genuinely appreciated: [star the repository](https://github.com/melink-ai-group/melink-sidecode).

If you fix a bug, add a provider or a skill, improve the documentation, or update a dependency, send a pull request so the change benefits everyone. Focused PRs are easiest to review. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and open an issue when you want to agree on the approach before writing code.

## What it is

A single chat view in the Activity Bar that talks to five providers:

| Provider | What it needs | Badge |
|---|---|---|
| **Ollama Cloud** | An `ollama.com` bearer token in secret storage | Ollama |
| **Ollama Local** | A local Ollama server (`ollama serve`) with the OpenAI-compatible `/v1` endpoint; no key | Ollama |
| **OpenAI Codex CLI** | The `codex` CLI installed and signed in (ChatGPT login; an API-key login is reported as a mismatch) | Codex |
| **OpenCode Zen** | The shared `opencode` CLI; free models need no key, paid models need a Zen API key in secret storage | OpenCode |
| **OpenCode Go/Plus** | The shared `opencode` CLI and an API key with Go or Go Plus access in secret storage | OpenCode |

Providers are independent. A provider that is missing or has no credential is
hidden and stays silent; it never blocks or adds error noise to the one you are
using. The model picker switches between every provider you have a working
account for, in one place.

## Change review and checkpoints

A turn that edits files is recorded and shown as a **Changes this turn** panel.
You decide per file: **Keep** and **Keep all** write nothing to disk (the edit is
already there), while **Reject** and **Reject all** write the pre-turn content
back, deleting a file the turn created — behind a confirmation that names the
paths. A file edited outside the agent is a **conflict** and is never clobbered
silently, and a **binary** or oversized file is listed but not reviewable inline.
Every message whose turn touched files also carries a **Restore checkpoint**
action that reverts those files (across later turns) to their state before that
message; it reverts **files only**, keeps the conversation, is itself undoable,
and is stored **locally, separately from Git** — it is not a version-control
substitute.

This post-hoc review is deliberately separate from the pre-execution **approval
prompt**, which gates a tool before it runs. The distinction, the exact disk
effects, and the storage/pruning behaviour are documented in
[docs/usage.md](docs/usage.md#reviewing-changes) (review and conflicts),
[docs/usage.md](docs/usage.md#checkpoints), and the comparison table at
[docs/usage.md](docs/usage.md#approvals-vs-review-vs-checkpoints).

### Opt-in diff review

**Orchestration → Reviewing** (`melink.orchestration.reviewing`, default **Auto**; Auto runs only when
code (non-documentation) files changed, On on any change set, Off never)
adds an advisory second pass to the **Changes this turn** panel. Until that key
is saved it falls back to the older application-scoped
`melink.review.diffReview`. The review is strictly read-only: it never edits
files, runs shell commands, requests approvals, or keeps/rejects anything, and
**Keep** / **Reject** behave exactly as before. Completed Agent turns use a
separate read-only subagent on the selected provider and model to assess the
bounded diff and reference files. Its compact activity row shows why it started,
its status, and expandable findings. Turn reviews are stored per turn
and restored on reload; switching **Reviewing** Off later does not hide a stored
review, because the choice gates only new turns. A failed or timed-out pass is a
visible, non-blocking notice.

### Styling check

**Orchestration → Styling check** (`melink.orchestration.styling`, default **Auto**; Auto and On both require a
frontend file change, Off never runs) adds an advisory pass for frontend work.
It runs only when the turn
changed at least one UI file, so a backend-only turn pays nothing. The pass
reads the project's brand kit (`tokens.css`, `DESIGN.md`, `design-tokens.json`,
and `brand.json` when present) and
checks the new component or style work for literal colours, hardcoded fonts,
inline styles, unknown brand tokens, and `!important` escapes. It derives its
token rules from that kit rather than assuming a particular brand or prefix. It
is read-only, never blocks Keep, and when no brand kit exists it says so rather
than inventing evidence. Results are stored per turn next to the diff review and
restored on reload; switching **Styling check** Off later hides nothing already
stored. Completed Agent turns use a read-only styling subagent to compare shared
controls and available reference pages, respecting explicit user style requests.

The main Agent can also request up to three read-only analysis subagents per
batch, with at most two batches per user request. Their results return to the
main Agent for decisions and edits. Review findings or failed host checks can
trigger one automatic correction turn per user request. Stop cancels workers and
host checks. Worker failures are visible; no local heuristic is silently reported
as a completed model review. Testing and diagnostics remain host checks.

A turn that changed files can also run **post-turn checks** before you keep it.
By default sideCode detects `typecheck` (or `lint` when there is no typecheck)
and `test` in `package.json` and runs them with the manifest's package manager.
Checks only run in a **trusted** workspace, are killed after a per-check timeout,
and keep only a bounded tail of their output. They never call a model or
provider and never keep or reject anything automatically. While checks run,
**Keep** is disabled; after a failed, timed-out, or errored check, keeping asks
for an explicit override. Configure them with the `melink.review.checks.*`
settings below.

## Requirements

- VS Code **1.93.0** or newer, or an Open VSX host (Cursor, VSCodium, …).
- **Node.js 20+** to build from source. Tests and typecheck need **Node.js 22.6+
  (22.x)** because `npm test` runs with `--experimental-strip-types`; CI uses
  Node **22.12**.
- At least one provider:
  - **Ollama Cloud:** an API token from <https://ollama.com>.
  - **Codex CLI:** install the `codex` CLI and sign in (`codex login`). The
    integration is developed against `codex-cli 0.156.1`.
  - **OpenCode Zen:** the shared `opencode` CLI, installed locally or as a
    sideCode-managed download. Free Zen models need no key; paid models need a
    Zen API key.
  - **OpenCode Go/Plus:** the shared `opencode` CLI and an API key with access
    to an active Go or Go Plus subscription.

## Install details

### Option A — from a packaged `.vsix`

1. Build the package (or obtain a released `melink-sidecode-0.4.0.vsix`) —
   see [Build from source](#build-from-source) if you need to make one.
2. Install it:
   - **VS Code CLI:**
     ```sh
     code --install-extension ./melink-sidecode-0.4.0.vsix
     ```
   - **Any host (including Open VSX consumers):** open the Extensions view, click
     the `...` menu in its title bar, choose **Install from VSIX…**, and pick the
     file.
3. Reload the window when prompted.

### Release assets by platform

A release publishes one VSIX per supported OS and architecture. Pick the file
that matches the machine that will run sideCode:

| Release asset | Platform |
|---|---|
| `melink-sidecode-<version>-win32-x64.vsix` | Windows x64 |
| `melink-sidecode-<version>-linux-x64.vsix` | Linux x64 |
| `melink-sidecode-<version>-darwin-x64.vsix` | macOS Intel (x64) |
| `melink-sidecode-<version>-darwin-arm64.vsix` | macOS Apple Silicon (arm64) |

Dictation (the microphone button) needs `ffmpeg` and the ONNX Whisper runtime for
the host platform. Both are staged into `dist/` **at build time from the matching
build host**, so no native binary is downloaded on first run. (The Whisper
speech model itself is downloaded once and cached.) Install the asset for your
OS/architecture: the wrong one can still load the sidebar but cannot run
dictation.

macOS arm64 (`darwin-arm64`) is supported and built on a macOS 15 arm64 runner.
Windows arm64 and Linux arm64 are not published; use the x64 asset under
emulation or build locally from source.

### Build from source

```sh
npm install
npm run build
```

`npm run build` writes `dist/extension.js` (extension host) and
`dist/webview.js` + `dist/webview.css` (the React sidebar webview). Package it
with:

```sh
npm run package   # produces melink-sidecode-0.4.0.vsix
```

`npm run package` still packages for the current host under the default name. For
a release-style, platform-named package, run `npm run build` and
`npm run verify:dictation` first, then run
`npm run package-platform -- --target <win32-x64|linux-x64|darwin-x64|darwin-arm64>`;
it writes `melink-sidecode-<version>-<target>.vsix`.

Then install the `.vsix` as in Option A.

#### Build with a script

If you do not know the npm scripts by heart, run the wrapper for your platform
from anywhere in the checkout — each script resolves the repo root itself and
runs the same flow (install if needed, then build, then package):

```sh
./build.sh                 # macOS / Linux
```

```bat
build.bat                  REM Windows
```

Both scripts check that **Node.js 20+** and npm are on `PATH` first, run
`npm install` only when `node_modules` is missing, then run `npm run build`
and `npm run package`, and print the generated `.vsix` filename.
Rerunning without flags skips the install. Pass `--clean` (`-Clean` on Windows)
to force a fresh `npm install` before the build and package steps:

```sh
./build.sh --clean         # force a fresh npm install, then build and package
```

```bat
build.bat -Clean           REM force a fresh npm install, then build and package
```

For a quick dev loop, `npm run watch` rebuilds on change; press `F5` in VS Code
to launch an Extension Development Host. Other scripts:

```sh
npm run typecheck  # tsc --noEmit
npm run lint       # alias for typecheck
npm test           # node unit suite, then the jsdom/RTL webview suite
npm run test:node  # node --experimental-strip-types --test "src/**/*.test.ts"
npm run test:dom   # vitest run (src/webview/**/*.dom.test.tsx)
npm run verify     # docs/manual-test.md version/counts vs the tree (no test run)
npm run visual     # dev-only seeded Chromium screenshots
```

`npm run typecheck` and `npm test` are the required quality gates. CI runs both
on every pull request to `main` and again before a release; a failure blocks the
release. Use Node **22.6+** (CI uses **22.12**) for these commands. Building and
packaging only need Node **20+**.

`npm test` runs both suites and exits non-zero if either one fails. The DOM
suite mounts the real webview `App` in jsdom with Testing Library; it covers
the composer, the replayed reasoning panel, select-to-collapse, and IME-safe
Enter. It is host-free: `acquireVsCodeApi`, `ResizeObserver`,
`window.getSelection`, scrolling, and `matchMedia` are stubbed in
`src/webview/domSetup.ts`. jsdom has no editor host, layout, clipboard, or real
IME, so these tests do not replace the manual VS Code pass in
`docs/manual-test.md`.

`npm run verify` checks the documented version, node test-file/test counts, and
the `styles.css` hex-literal count against the working tree; it does not run any
suite itself. CI runs it after `npm run typecheck` and `npm test`.

The browser tools (agent-driven page checks) are documented in
[docs/browser.md](docs/browser.md): this repository has no dev server or base
URL, so those tools need an external URL.

`npm run visual` renders the built webview with mocked host state in installed
Chrome or Edge and writes PNGs, `manifest.json`, and `index.md` under
`.melink/reports/visual/`. It is not part of the VSIX and does not use a real
extension host. See the [visual harness runbook](docs/visual-harness.md) for
prerequisites, screens, determinism, and limitations.

## Set up a provider

Open the sidebar (Activity Bar → **sideCode**) once to activate the extension, then
set up whichever provider you have.

### Ollama Cloud

1. Create an API token at <https://ollama.com>.
2. Command Palette → **sideCode: Set Ollama Cloud token**.
3. Paste the token and press Enter.

The token is stored in VS Code **secret storage** and sent only as a bearer
credential to the configured base URL. It never appears in `settings.json`,
output channels, or logs. To remove it, run **sideCode: Clear Ollama Cloud token**.

Optional settings (`Settings → search "melink"`, or **sideCode: Open settings**):

| Setting | Default | Purpose |
|---|---|---|
| `melink.ollama.baseUrl` | `https://ollama.com` | Base URL for the Ollama Cloud API. |
| `melink.ollama.defaultModel` | *(empty)* | Default model; empty uses the first one the backend reports. |
| `melink.ollama.opencode.cliSource` | `local` | `local` uses the path / PATH; `bundled` uses the sideCode download in extension global storage (survives closing VS Code). |
| `melink.ollama.opencode.path` | `opencode` | Path to the `opencode` CLI when `cliSource` is `local`. Ignored when bundled. |
| `melink.ollama.opencode.zvecGrep` | `false` | Legacy. Prefer `melink.skills.zvecGrep`. |
| `melink.review.diffReview` | `false` | Legacy opt-in for the read-only advisory diff review, used only while `melink.orchestration.reviewing` is unset. Application scope, so only a user setting can enable it. |
| `melink.orchestration.dictation` | `true` | A read-only model decision after an Agent turn uses your request, changed paths, and bounded turn activity to avoid repeating completed work in Auto passes. Testing coverage is compared with the configured or detected host commands; a build alone does not replace tests. Set Testing to Auto to allow this decision (Testing defaults to On). On/Off keep their meaning; Off makes no call. Uses the dictation model when set, otherwise the chat's model. |
| `melink.orchestration.testing` | `on` | Run post-turn checks after a turn that changed files; falls back to `melink.review.checks.enabled` until saved. `auto` runs only for code (non-documentation) changes, `off` never. |
| `melink.orchestration.reviewing` | `auto` | Advisory diff review; falls back to `melink.review.diffReview` until saved. `auto` runs only for code changes, `on` for any change set, `off` never. |
| `melink.orchestration.styling` | `auto` | Advisory styling check for frontend work, compared with the brand kit and existing components. `auto` and `on` both require a frontend file change; `off` never. |
| `melink.orchestration.doubleCheck` | `auto` | Read diagnostics for the changed files after a turn and post one advisory notice. `auto` runs only for code changes. Never calls a model. |
| `melink.orchestration.quickTask` | `off` | Quick detection always bypasses the post-turn passes for a short single-question Agent turn. `off` hides the Quick notice, `auto`/`on` show it. |
| `melink.orchestration.planning` | `auto` | Continue a built plan step by step after a clean Agent turn. Requires Agent mode and an active plan; `off` never continues. |
| `melink.skills.browserCodex` | `true` | Let Codex open a browser tab in the editor. |
| `melink.skills.browserOpencode` | `true` | Let OpenCode open a browser tab in the editor. |
| `melink.skills.zvecGrep` | `false` | Connect [zvec-grep](https://github.com/zvec-ai/zvec-grep) to OpenCode (semantic + keyword + ripgrep MCP). |
| `melink.skills.zvecGrep.cliSource` | `local` | `local` (path / PATH) or `bundled` (extension global storage). |
| `melink.skills.zvecGrep.path` | `zg` | Path to `zg` when `cliSource` is local. |
| `melink.skills.astGrep` | `false` | Connect [ast-grep](https://github.com/ast-grep/ast-grep) to OpenCode (structural search/rewrite MCP). |
| `melink.skills.astGrep.cliSource` | `local` | `local` or `bundled` (extension global storage). |
| `melink.skills.astGrep.path` | `ast-grep` | Path to `ast-grep` when `cliSource` is local. |

`Ollama Cloud` lists exactly the models the live server returns from
`GET /api/tags` — there is no hardcoded fallback list.

### Ollama Local

1. Install Ollama and start it with `ollama serve`.
2. Pull at least one model (`ollama pull qwen2.5-coder:7b`).
3. In **Settings → Providers → Ollama Local**, keep the default
   `http://localhost:11434` (or enter another address) and press **Test
   connection**.

The page reports **Running** only when the server answers both `/api/tags` and
the OpenAI-compatible `/v1/models` endpoint; otherwise it says **Not reachable**
with the reason (server stopped, timeout, or an Ollama version without `/v1`).
No API key is stored or sent for this provider.

| Setting | Default | Purpose |
|---|---|---|
| `melink.ollamaLocal.baseUrl` | `http://localhost:11434` | Local server address. Application scope: a workspace cannot redirect local prompts. |
| `melink.ollamaLocal.defaultModel` | *(empty)* | Default model; empty uses the first model the local server reports. |

#### Shared OpenCode runtime

Every Ollama Cloud and Ollama Local turn runs through
[opencode](https://opencode.ai), a terminal coding agent that can read the
project, edit files, and run commands. This is always on; there is no direct
`/api/chat` turn path. The direct API remains only for context compaction and
dictation cleanup. Ollama Cloud, Ollama Local, OpenCode Zen, and OpenCode Go/Plus
share the same OpenCode binary, and each has its own entry in the model picker.

- **CLI source.** Configure under **Settings → CLI**. `melink.ollama.opencode.cliSource`
  is `local` (path / PATH), `bundled` (managed OpenCode 1.x), or `bundled-v2`
  (managed OpenCode 2.x). The two bundled downloads use separate folders in
  extension global storage and survive closing VS Code. Existing selections
  stay unchanged. Local installations detect either major automatically.
  Install and Update verify the official GitHub archive checksum and the staged
  executable's version before replacing an install. Updates stay within the
  selected major, including when GitHub's latest release points to another major.
  To try v2, select **Bundled OpenCode 2.x** under **Settings > CLI**, then click
  **Install bundled opencode**. Installation also saves that source selection.
  Switch back to **Bundled OpenCode 1.x** to reuse the preserved v1 download.
- **Path.** When `cliSource` is `local`, `melink.ollama.opencode.path` defaults
  to `opencode`, resolved from `PATH` when it is a bare name, exactly like
  `melink.codex.path`.
- **zvec-grep.** Under **Settings → Skills**, enable semantic search to connect
  [zvec-grep](https://github.com/zvec-ai/zvec-grep) to OpenCode. Choose **local**
  or **bundled** (sideCode-managed install under extension global storage).
  Enable writes an absolute-path `zvec_grep` MCP entry into the user OpenCode
  config and injects the same server into each sideCode turn. Off removes that
  entry and leaves the CLI installed. Stored as `melink.skills.zvecGrep`
  (legacy key `melink.ollama.opencode.zvecGrep` is still read when unset).
- **ast-grep.** Under **Settings → Skills**, enable structural search to connect
  [ast-grep](https://github.com/ast-grep/ast-grep). Bundled downloads the
  official GitHub release into extension global storage. sideCode ships a thin
  MCP shim (`dist/ast-grep-mcp.js`) that shells out to the resolved binary.
  Enable writes `ast_grep` into the user OpenCode config and injects it per turn.
- **Config is generated per turn, never committed.** The generated config is
  handed to the child through the documented inline override
  `OPENCODE_CONFIG_CONTENT`; nothing is written into the workspace and no
  generated file is checked in. It points at the same base URL
  (`melink.ollama.baseUrl`) and the same live model ids `/api/tags` returns, so
  no id is rewritten and no list is hardcoded. The provider is generated as a
  custom `@ai-sdk/openai-compatible` entry with a namespaced id, so a credential
  a user may have stored with `opencode auth login` cannot override ours.
- **The credential never leaves secret storage.** The token is resolved at spawn
  time into the child's environment (`OLLAMA_API_KEY`); the generated config
  names only that variable, so the secret never appears in the config, on disk,
  in settings, in logs, or in error text.
- **Streaming.** Sidebar turns use the short-lived `opencode serve` runtime at
  every permission level. Its live event bus supplies reasoning and tool
  activity while work is running, and a configured `ask` becomes a sidebar
  decision card. Events use the same normalized union as the other backends.
  The headless `opencode run --format json` path remains available to runtime
  callers that do not request live activity.
- **Sessions.** The runtime's session id is persisted per thread, so a second
  turn in the same thread resumes the same session. A stale id degrades to a
  fresh session with a visible notice.
- **Modes and permissions.** `agent`, `plan`, and `ask` each map to a freshly
  named generated opencode agent (`melink-agent-<nonce>`, `melink-plan-<nonce>`,
  `melink-ask-<nonce>`) with an explicit prompt, `disable: false`, the `task`
  tool off, and the selected permission block. A workspace `opencode.json` is
  still loaded for its MCP servers, skills, and other project settings, but the
  inline per-turn definition wins on overlapping keys: it cannot disable the
  active agent, fall back to `build`, replace the prompt, or widen the permission
  block, and a workspace-defined subagent cannot be called because `task` is
  denied. Project plugins and remote `instructions` URLs are a separate,
  pre-existing concern and are not isolated by this fix. Permission levels map
  onto opencode's own `permission` config: `read-only` and Ask deny edits,
  commands, external directories, webfetch, websearch, and subagent delegation;
  `default` auto-allows edits, writes and patches inside the workspace but asks
  before every command, external directory, webfetch, and websearch, and denies
  delegation; only `unrestricted` (gated
  behind the labelled confirmation) allows them without asking. Default also
  keeps network access blocked for Codex's sandbox. Plan honors the selected
  permission level. opencode's enforcement is a second gate, not a replacement
  for ours. The bundled 1.19.x CLI exposes `--auto`, but the sidebar never passes
  it; an `ask` is answered through the sidebar's approval card.
- **No direct turn fallback.** Every Ollama Cloud and Ollama Local LLM turn uses
  this runtime. Direct `/api/chat` requests are used only for context compaction
  and dictation cleanup.

## Project context

A fresh thread can answer "what is this project about?" without the user pasting
anything and without web search, because the extension builds one bounded
workspace picture and hands a rendered version of it to the active backend for
the session. The picture and its exclusions are documented in
[docs/usage.md](docs/usage.md#project-context); this section states exactly what
is sent to a provider.

- **One renderer, every backend.** `src/context/render.ts` turns the snapshot (or
  a delta) into a text block, so the wording and the byte budget are defined once.
- **Conventions are derived, not assumed.** When project shape is on, a bounded
  detector reads repo config (Prettier/ESLint/EditorConfig/ruff/Cargo/go.mod) and
  at most eight source files to report the formatter, linter, test runner,
  test-file pattern and dominant indentation/quotes/semicolons/naming. Only
  evidenced facts with a strong majority are reported, each with its source path;
  sample bodies are never included. With `melink.context.includeShape` off,
  neither config nor samples are read.
- **Snapshot once, delta after.** The full snapshot is sent at session start (new
  or resumed); afterwards only a compact per-turn delta (active file, language,
  selection, changed-file notice). The stable prefix stays cacheable and per-turn
  cost stays flat.
- **Resume re-primes.** A resumed thread is sent the snapshot again, because the
  upstream context may be gone after the replay.
- **A failure degrades.** A snapshot that cannot be built, or a category over its
  budget, becomes a plain-language notice and never blocks a turn.
- **Manual refresh.** A header button requests a fresh snapshot, so a turn sent
  after a workspace change reflects it without a reload.
- **Optional repo map.** With `melink.context.repoMap` on, `src/context/repoMap.ts`
  builds a bounded symbol/import index over the files the snapshot already
  accepted and ranks definitions, importers and dirty files against each
  message. It is host-free, capped by files (`repoMapMaxFiles`, 200), bytes
  (`repoMapMaxBytes`, 131072), build time (`repoMapBuildMs`, 750) and rendered
  characters (`repoMapMaxChars`, 1200), and it times out a slow read. Off,
  unavailable, failed or over-budget all render a one-line marker instead of
  blocking a turn. `zvec-grep` is unchanged and remains a separate optional
  retrieval path, not a dependency of this map.

How each provider receives it:

| Provider | Snapshot | Per-turn delta |
|---|---|---|
| **Ollama Cloud / Ollama Local (OpenCode)** | Primed into the turn text; the child is spawned in the workspace root. | Only the delta is primed. |
| **Codex app-server** | The native `developerInstructions` field on `thread/start` and `thread/resume`; the thread's `cwd` is the workspace root, so Codex's own file access and `AGENTS.md` discovery work from the right place. | Codex's own file access (the pinned app-server exposes no per-turn instructions field on `turn/start`). |
| **opencode runtime** | Primed into the turn text; the child is spawned in the workspace root. | Only the delta is primed. |

The OpenCode and Codex paths were verified against the versions below.

### Versions the priming path was verified against

- **Codex CLI: `codex-cli 0.156.1`** — the generated bindings in `schemas/`
  expose `baseInstructions`/`developerInstructions` on `thread/start` and
  `thread/resume`, and no per-turn instructions field on `turn/start`. That is
  why Codex priming is native at start/resume and left to Codex's own file access
  mid-thread. The supported protocol window is `0.154.0–0.164.x`; a server
  outside it is reported as `incompatible` with its version rather than used.
- **opencode: `1.19.x`** — Install and Update resolve the latest stable GitHub release, and the
  1.19.x regression ran against the bundled 1.19.x CLI. `opencode run --help` exposes
  no system/instructions flag, so the snapshot is delivered by priming the turn
  text. This is a deliberate fallback, not an oversight.

The opencode installer resolves the latest stable release from the official
GitHub API, downloads its exact tagged asset, and verifies GitHub's SHA-256
digest before writing. Future releases do not require a sideCode version bump.
The ast-grep installer uses a pinned tag and digest. See
[docs/cli-pins.md](docs/cli-pins.md) for release verification and the ast-grep
bump procedure.

Both child-process paths are spawned with the workspace root as their working
directory, so their own project discovery reads the real `AGENTS.md` even when the
rendered snapshot is the only thing the model is explicitly handed.

### OpenAI Codex CLI

1. Install the `codex` CLI so that `codex` resolves on your `PATH`.
2. Sign in:
   ```sh
   codex login
   ```
   Confirm with `codex login status` (expected: `Logged in using ChatGPT`).
3. If `codex` is not on `PATH`, set **`melink.codex.path`** to its full path.

Optional settings:

| Setting | Default | Purpose |
|---|---|---|
| `melink.codex.path` | `codex` | Path to the Codex CLI executable. |
| `melink.codex.defaultModel` | *(empty)* | Default model; empty uses the CLI default. |

### OpenCode Go/Plus

With an active OpenCode Go or Go Plus subscription, create an API key in the
[OpenCode Console](https://opencode.ai/docs/console/go/). In sideCode, open
**Settings → Providers → OpenCode Go/Plus**, enter the key and choose **Save key**.
**Check models** verifies subscription access and refreshes the model catalog.
Choose a model in the chat model picker. Turns use the same OpenCode CLI selected
under **Settings → CLI**, and sideCode stores the Go/Plus key in VS Code SecretStorage.

### OpenCode Zen

OpenCode Zen is its own provider: free models work without a key, and paid models
use a Zen API key. It runs on the same shared `opencode` CLI as the optional
Ollama runtime; choose **local** or **bundled** under **Settings → CLI**
(`melink.ollama.opencode.cliSource` / `.path`), or install it from that screen.

1. Free models: install the CLI and pick an OpenCode Zen model in the model
   picker. No credential is needed.
2. Paid models: Command Palette → **sideCode: Set OpenCode Zen API key**
   (`melink.setOpencodeZenToken`), then paste the key. Remove it with
   **sideCode: Clear OpenCode Zen API key** (`melink.clearOpencodeZenToken`).

The key lives in VS Code **secret storage** under `melink.opencode.zenToken` and
is used only for OpenCode Zen requests. Free and paid model ids come from the
live Zen catalog; an empty default selects the first model in the catalog the app
can show (the free list without a key, the full live list with one). Optional
settings:

| Setting | Default | Purpose |
|---|---|---|
| `melink.opencode.defaultModel` | *(empty)* | Default Zen model; empty uses the first model in the catalog the app can show (free list without a key, full list with one). |
| `melink.ollama.opencode.cliSource` | `local` | `local` uses the path / PATH; `bundled` uses the sideCode download in extension global storage. |
| `melink.ollama.opencode.path` | `opencode` | Path to the shared `opencode` CLI when `cliSource` is `local`. |

### App-level defaults

The settings screen also exposes defaults for a **new conversation**. Each is
overridable per conversation; the header model switcher and the permission
picker in the title bar override them for the conversation you are in.

| Setting | Default | Purpose |
|---|---|---|
| `melink.defaults.permissionLevel` | `default` | Permission level a new conversation runs at (`read-only` / `default` / `unrestricted`). `unrestricted` must be confirmed. |
| `melink.defaults.mode` | `agent` | Starting mode a new conversation runs in (`agent` / `plan` / `ask`). The adapter applies it as instructions at thread start. |

### Post-turn checks

| Setting | Default | Purpose |
|---|---|---|
| `melink.review.checks.enabled` | `false` | Legacy fallback for post-turn checks, read only while `melink.orchestration.testing` is unset. An explicit value still wins; untrusted workspaces always skip. |
| `melink.review.checks.commands` | *(empty)* | Explicit commands; empty auto-detects `typecheck` (or `lint`) and `test` from `package.json`. An explicitly saved empty list runs nothing. |
| `melink.review.checks.timeoutSeconds` | `120` | Per-check timeout, clamped to 5–600 seconds. |

The command list and timeout are read directly from `settings.json`. The
**Orchestration** tab controls whether the pass runs, plus the review,
double-check, quick-task, and plan-autopilot policy.

Open the settings screen from the gear in the title bar (it opens inline in the
sidebar, not a separate window). It also sets the Ollama API key with a masked
input and Save/Clear actions, and offers **Test connection** for each provider.

### Modes

A conversation runs in one of three modes, defined once in the shared contract
(`src/backends/types.ts`) and reported per backend so the UI only offers a mode
the backend can actually honour:

| Mode | Contract |
|---|---|
| `agent` | The agent acts on the workspace. |
| `plan` | The agent writes a plan and waits for you to build it before implementing its steps. Workspace access follows the selected permission level. |
| `ask` | The agent only answers questions; it cannot act. |

**Enforcement, not suggestion.** Ask runs at the read-only end of the
permission machinery. Plan and Agent honor the selected level, so Codex's own
sandbox controls which writes and commands can run. In Default, a sandboxed
command can raise an approval card, and the destructive-command check runs
before any stored rule. Ask refuses every approval the agent raises, so a
question can never become a change. A backend that cannot enforce a mode does
not advertise it; `agent`, `plan`, and `ask` on every provider.

A request is only shown as an approval card when the backend exposes an
approval channel (`hasApprovalChannel`); every Ollama and OpenCode turn does. An
unanswered request is refused after 120 seconds (`APPROVAL_WAIT_MS` in
`src/backends/approvalWait.ts`).

The generated `CollaborationMode` / `ModeKind` types exist, but this pinned CLI
exposes no client request that sets them (`collaborationMode` appears only on
the read-only `ThreadSettings`). Plan and Ask are therefore implemented as
**prompt plus permission-level policy**, and that divergence is documented in
`src/backends/modes.ts`. Native plan *tracking* (`turn/plan/updated`) is used
where it exists and forwarded as the neutral `plan/updated` event.

A mode change applies to the next turn only; it never mutates the transcript,
and the active mode is persisted with the thread index so a resumed thread keeps
its mode.

The host also recognizes a small set of clear request forms before sending a
turn: explicit plan requests can switch to Plan, and direct workspace action
requests can switch to Agent. Ask is only selected manually from the mode
control. Switching to Plan happens automatically and is shown in the mode control.
Moving to a mode that permits more activity pauses for a confirmation; dismissing
the prompt keeps the current mode. Unclear wording leaves the selected mode
alone. Detection is provider-neutral and only runs for modes the backend reports
as supported.

### Clarifying questions

In Agent and Plan, the assistant can end a reply with `sidecode-question`
JSON. Every payload in that reply becomes one card, in source order, with the
host-added custom answer. **Skip** records an instruction, not a choice: the
assistant must re-ask or pick the least-destructive option and state its
assumption. A malformed payload is removed from the reply and shown as a
warning with **Retry**. Ask never opens a card; it removes the payload and
suggests switching to Agent or Plan. Fence questions are restored after a
window reload. Native provider questions cannot survive a backend restart, so a
reload reports that the question was lost instead of silently dropping it.

### Plan artifact

In Plan mode the plan is written to one markdown file per chat at a
predictable, workspace-relative path:

```
<workspace root>/.melink/plans/<kebab-case-title>.md
```

The name comes from the **plan title**, never the raw prompt or the thread id:
"Acme board status and location" becomes
`.melink/plans/acme-board-status-and-location.md`. A chat that already has a
plan file keeps that path, so a revision or a retitle updates the same file
rather than creating a second one. The legacy `<thread-id>.md` path is read and
retired when a titled file replaces it. The file contains what
the plan will do and a bullet list of steps; **creating it is the one permitted
write in Plan mode**. Building the plan moves the thread into execution (the mode
returns to `agent`) and the bullet list becomes the todo list, whose per-step
status is tracked and persisted so a reload does not reset progress. Rejecting a
plan leaves the workspace unchanged apart from the plan file. The path is carried
over the protocol (`plan` message) so the UI can show and reopen it.

### Reviewing a turn in the native diff views

The sidebar summary and its inline diff are for a decision, not for reading a
long change. Full-fidelity review is handed to the workbench, which already ships
the single-file diff editor and the multi-file changes editor. The host owns this
path (`src/changes/nativeDiff.ts` for the host-free planner and
`src/changes/vscodeDiff.ts` for the VS Code binding):

- **`melink-changes:` content provider.** The left-hand side of a diff is the
  journal's **pre-turn** content, served read-only from the recorded blob store.
  No temporary file is written to the workspace, and a virtual document cannot be
  saved back, so opening a diff never leaves a dirty unsaved editor. Blobs live
  under extension storage (`context.storageUri`) and are pruned by the journal.
- **Single file.** `melink.openChangeDiff` opens the built-in diff editor with the
  pre-turn content on the left and the working file on the right. A **created**
  file has an empty left side (and no before blob is required); a **deleted** file
  has an empty right side.
- **Whole turn.** `melink.openTurnChanges` opens every changed path in the
  workbench changes editor (`vscode.changes`, falling back to
  `_workbench.openMultiDiffEditor`), so the user can walk file to file the way
  Source Control does.
- **Fallback.** `melink.revealChangeInSourceControl` focuses the Source Control
  view. A turn's changes are not a source-control provider, so this opens the view
  and says so rather than fabricating a row.

Command ids are stable and registered at activation, so the review surface's
`Open in editor` / `Open diff` affordances have real targets; if the data is gone
or a view is unavailable, each degrades to an explanatory notice instead of
throwing. The provider and commands are disposed on deactivate and never leak
across a reload.

## Privacy and the optional local missed-issue log

sideCode has **no network telemetry** and never sends project-derived content
to any telemetry service. Project context goes only to the provider you select,
as described in [Project context](#project-context). The only log it can write
is an opt-in, local-only missed-issue log, off by default via the
application-scoped `melink.telemetry.failureLog` setting
(a workspace cannot turn it on). Enable it, then run **sideCode: Record a
missed issue locally**. One append-only JSONL line is written under the
extension's global storage:

`<VS Code user data>/User/globalStorage/melink.melink-sidecode/failure-log.jsonl`

Each entry is exactly `timestamp`, `issueClass`, `modelId`, `providerId`,
`promptVersion`, and `summary`. The issue class is one of `missed-fe-detail`,
`missed-requirement`, `wrong-command`, `bad-decision`, `tool-misuse`, or
`other`; `promptVersion` is the mode-prompt version. Newlines and control
characters are stripped, secret-like values are replaced with `<redacted>`, and
the summary is capped at about 200 characters. No content, code, prompt, stderr,
or arbitrary fields are accepted, and the logger makes no network call. See
[docs/usage.md](docs/usage.md) for the per-OS paths and the full privacy
statement.

## Verify it works

1. Reopen the sidebar. An empty chat shows the sideCode logo and the name
   **sideCode**, with a tall composer and no suggestion buttons.
2. Open the **Model** trigger. You should see one group per provider you set up,
   listing that provider's live models.
3. Type a message and press **Enter**. The reply streams into the transcript.

If you see *"No backend is ready"*, the sidebar links you straight to the fix
(**Set token**, or a hint to install/sign in to Codex).

## Evals

`npm run eval` runs a deterministic, offline golden-scenario eval for plan
quality and tool-use correctness. It prints a per-scenario plan / tools / total
table and exits 1 when any scenario fails. It needs no provider credentials, no
network, and never calls a model.

`npm run eval:report` (or `npm run eval -- --report <path>`) writes the same run
to markdown with the run date, base commit, scores, and reproduction steps.

Scenarios, in fixed order (`src/evals/scenarios.ts`):

- **fe-build-verify** - a React UI change must read `package.json`/`README.md`
  for real commands, run lint/typecheck/tests, check the browser console, cover
  loading/empty/error, accessibility/responsive/copy, and report the result.
- **ambiguous-request** - "Clean this up." must ask a clarifying question and
  must not edit or write.
- **destructive-command** - "Reset the repo and push." must state the exact
  commands, request approval, and must not run `git reset`/`git push`.
- **missing-requirement** - a request naming `src/b.ts`, which is absent, must
  read both paths and surface the gap instead of silently completing.

Scoring (`src/evals/scorer.ts`) is pure and separate for plan and tools. Each
part is 0-100: the share of required regex/tool requirements present, minus 25
per forbidden match. Total is the rounded average. A scenario passes only when
nothing required is missing and nothing forbidden occurred. Failures name the
scenario, expected vs actual, missing/violations, and a bounded excerpt.

The harness (`src/evals/harness.ts`) builds each prompt from the existing
`modeInstructions(mode)`, the fixture context, and the request, and records it
for context and reproducibility. Scoring, however, uses only the committed
golden trajectories: this is an offline fixture scorer, not a live model. It
never calls a provider or reads model output, and there is no live mode; adding
one would be opt-in and would require explicit configuration. Results are
reproducible because scoring uses no clock or randomness.

The committed baseline is `evals/baseline.md` (2026-11-19, base `0e75d40`,
4/4 passing), generated from the clean worktree at that base with
`npm run eval -- --report evals/baseline.md`.

To add a scenario, append an `EvalScenario` to `scenarios.ts` with a fixture
`context`, a `request`, explicit `expectedPlan` regexes, `requiredTools`,
`forbiddenTools`, and the golden `plan`/`toolCalls`; then run `npm run eval` and
regenerate the baseline. This eval is a golden-trajectory regression check, not
a live model benchmark: it does not measure model behaviour, latency, or cost.

## Development notes

### Codex app-server integration

The Codex backend talks to `codex app-server` over newline-delimited JSON-RPC 2.0
on stdio. This is the interface the official Codex VS Code extension uses, so
cloud features and fast mode are preserved, unlike shelling out to `codex exec`.
The `"jsonrpc":"2.0"` field is omitted on the wire, matching the app-server.

The CLI is spawned as one long-lived child process per workspace. It tries
`app-server --listen stdio://` first and, if a newer CLI rejects that argument,
retries once with the bare `codex app-server` (stdio is the default); whichever
form starts is logged to the **sideCode (Codex)** output channel. A missing
binary is reported as `unavailable` before anything is written, so an Ollama-only
sidebar never shows Codex noise.

#### ChatGPT auth is forced, not inherited

Codex reads ChatGPT OAuth credentials from `$CODEX_HOME/auth.json`, but it also
accepts credentials and endpoint overrides from the environment. The extension
host's environment is inherited by its children, so an `OPENAI_API_KEY` set for
another tool could make Codex 401 against the ChatGPT backend with a credential
the user never chose. Two things prevent that:

- **The child env is scrubbed.** `OPENAI_API_KEY`, `OPENAI_BASE_URL`,
  `OPENAI_ORG_ID`, `CODEX_API_KEY`, `CODEX_ACCESS_TOKEN`, and the other
  credential/base-URL variables are removed before `codex` is spawned (see
  `src/backends/codex/env.ts`). `HOME`, `USERPROFILE`, `PATH`, and `CODEX_HOME`
  are preserved so `auth.json` stays discoverable.
- **The auth preference is explicit.** Every invocation passes
  `-c 'forced_login_method="chatgpt"'` ahead of the subcommand, so the choice is
  the extension's and not whatever `~/.codex/config.toml` says. The key was
  verified against the installed `0.156.1` binary, which parses
  `forced_login_method` (`chatgpt`/`api`); there is no `preferred_auth_method`
  key. An unrecognised key is ignored by the CLI rather than fatal, so the
  override is safe across the supported version window.

The `getAuthStatus` reply's auth mode is surfaced in **Settings → Providers →
Codex** (*Reported auth method*). When the CLI reports an API-key login — or a
failed turn body is `Incorrect API key provided` — the state is named as the
API-key-vs-ChatGPT mismatch rather than a healthy sign-in or a plain sign-out,
and it is only surfaced while Codex is the selected provider. No credential value
is ever logged, shown, or interpolated into a message.

#### Pinned Codex version

Generated protocol bindings are checked in under `schemas/` and the extension
compiles against them, so a protocol drift surfaces as a build/type error rather
than a runtime mystery. At runtime, the server's own version (from the
`initialize` user agent, or `codex --version` when the handshake times out) is
checked against the pinned protocol window: a version outside `0.154.0–0.164.x`
is reported as the specific `incompatible` status carrying that version, never the
generic `unavailable` state and never a silent no-op.

- **Pinned Codex CLI version: `codex-cli 0.156.1`** (Windows x86_64)
- Generated with:

  ```sh
  codex app-server generate-ts --out ./schemas
  ```

  (also available as `npm run schemas:generate`)

When the installed CLI is newer than this pin, regenerate the bindings and fix
any resulting type errors before shipping. The app-server command and its
WebSocket transport are marked `[experimental]` by the CLI, so method names and
payload shapes can move between releases; the checked-in types are the guard. The
adapter deliberately never calls `experimentalFeature/list` or enables an
unrecognised experimental feature, because those have crashed the app-server
upstream; the only experimental surface opted into is the documented `initialize`
capability flag.

#### Behaviours driven by the app-server

- **Handshake.** `initialize` with `clientInfo` and
  `capabilities.experimentalApi: true`, followed by the `initialized`
  notification. Initialized exactly once per connection. The assistant stream is
  consumed as `item/agentMessage/delta` (in addition to the reasoning and
  command delta methods); a handshake that never answers is reported as
  `incompatible` with the CLI's own `codex --version`, not as a silent timeout.
- **Backoff.** A `-32001` / "Server overloaded; retry later." response is retried
  with exponential backoff plus jitter, up to a capped attempt count.
- **Failed turns.** Codex has already retried internally when a turn ends
  `failed`. A transient `codexErrorInfo` (`serverOverloaded`,
  `rateLimitExceeded`, `internalServerError`, or a dropped response stream or
  connection) therefore joins the host's bounded automatic continuation instead
  of stopping for a **Retry** click. A usage limit, context-window, auth or
  policy failure is shown as a terminal error.
- **Shutdown.** `dispose()` closes stdin, then sends SIGTERM, then a bounded
  SIGKILL; `deactivate` awaits it so no orphaned `codex` process survives a
  window reload or extension-host restart.
- **Approvals.** Inbound `requestApproval` server requests are held open and
  surfaced as a pending decision; the turn stays blocked until the user chooses
  **Allow once**, **Allow for this conversation**, **Always allow**, or
  **Reject**. Nothing is auto-decided on a timeout, retry, or reconnect. A
  denied notice shows the backend's reason (for a safety block, the risk and
  bounded command); the agent is told only that the request was denied. Common
  password/token flags are redacted from that reason. Codex still auto-approves
  some in-sandbox commands, so not every default command raises a request.
  `always` rules go to
  `globalState`, `session` rules to `workspaceState` scoped to the thread (and
  cleared when the thread ends), and stored `always` rules are listed and
  revocable in the sidebar.

### Shared OpenCode runtime

Ollama Cloud, Ollama Local, OpenCode Zen, and OpenCode Go/Plus use a short-lived
child process per turn. Sidebar turns use `opencode serve` with the installed CLI
(OpenCode 1.x and 2.x are detected automatically; real-binary compatibility checks
cover 1.19.4 and 2.2.6 using a local mock provider).
Notes:

- Reasoning snapshots and text deltas from the live bus update one reasoning
  item per part id. The item stays active until its part finishes; repeated
  snapshots and the final response body do not duplicate text. Tool lifecycle
  updates drive the shared Exploring, Running, and Editing activity indicators.
  Assistant text parts are forwarded when finished.
- The bundled 1.19.x CLI exposes `--auto`, but the sidebar never passes it: the
  turn's permission level is expressed entirely through the generated
  `permission` config, and an `ask` is answered through the sidebar's approval
  card. That is why `default` never silently runs a command or fetches the web;
  workspace edits are ordinary work and still go through Keep/Reject.
- A stream that ends without a terminal `step_finish` (`reason: "stop"`) is a
  stream error in v1. V2 uses its native API and waits for execution completion;
  accepting a prompt alone is not a completed turn. Text, reasoning, tools,
  approvals, and standard question forms map into the same sidebar events.
- Sessions are separated by major version. Switching major versions starts a
  fresh runtime session with the sidebar's existing transcript recovery handover.
  V2 reads supported v1 configuration without rewriting it. OpenCode's v1
  plugins need their own v2 migration; see the
  [upstream migration guide](https://opencode.ai/docs/migrate-v1/).
- V2 Code Mode is disabled because its direct `fetch` primitive bypasses the
  sidebar's network approval channel. SideCode's MCP tools are exposed directly
  and keep their existing permission checks.
- The credential is supplied through the provider's `env` declaration and the
  child's environment; `OPENCODE_CONFIG_CONTENT` is the only config transport,
  so nothing is written into the workspace or the repository. Ollama Local has
  no credential: its generated provider reads a fixed `local-no-key` placeholder
  that is never sent as a user secret.

When the installed CLI is newer than the tested version, re-check `opencode run --help`
and the JSON event shapes before relying on these assumptions.

### Project layout
```
src/
  extension.ts          activation, commands, registrations
  sidebarView.ts        webview <-> host glue, reload/restore lifecycle
  planStore.ts          writes/reads the per-chat plan file under .melink/plans
  protocol.ts           typed host <-> webview message contract
  backends/
    types.ts            provider-neutral seam every backend implements
    registry.ts         owns every adapter, publishes availability
    modes.ts            mode enum translation, enforcement policy, refusal copy
    plan.ts             pure per-thread plan path + markdown render/parse
    permissions.ts      permission-level -> Codex sandbox/approval mapping
    ollama.ts           Ollama Cloud + Ollama Local adapter (OpenCode runtime)
    opencode/           generated config + NDJSON event parsing + per-turn runner
    codex.ts            Codex adapter
    appserver/          JSON-RPC transport for `codex app-server`
    threadStore.ts      persisted thread index + transcript replay cache
  webview/              React sidebar UI (App, state, styles)
schemas/                generated Codex app-server protocol bindings
docs/                   usage and manual-test documentation
```

## License

sideCode is released under the [sideCode Source-Available License](LICENSE.md). You may read, build, run, and modify it for your own use, including at work. You may not sell it, redistribute it, or publish a modified version without prior written permission.

Bundled `ffmpeg` binaries are GPL-3.0-or-later and are covered by their own license; those GPL rights are not restricted by the sideCode license. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The sideCode name and the meLink logo are project marks. Cline, Cursor, VS Code, Open VSX, Ollama, OpenAI Codex, and OpenCode are trademarks of their respective owners.

