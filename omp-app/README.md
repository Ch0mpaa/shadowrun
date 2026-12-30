# Shadowrun Custom OMP Application

A custom OMP application that bundles the shadowrun skills pack into a standalone
pentesting platform built on the OMP SDK (`@earendil-works/pi-coding-agent`).

## What It Does

- **Dynamic skill discovery** — scans `../skills/` at startup and loads every
  `SKILL.md` it finds (70 skills as of this writing). No hardcoded list: the app
  never drifts from the repo.
- **Load verification** — counts `SKILL.md` files on disk, compares against the
  skills the SDK actually loaded, and exits non-zero listing any that failed.
- **Interactive TUI** — full `InteractiveMode` session (model cycling, `/` commands,
  bash mode, session persistence via `SessionManager`).
- **Skill listing mode** — `SHADOWRUN_LIST_SKILLS=1` loads and prints every skill
  name/description without starting the TUI (useful for CI or quick audits).

## Usage

```bash
cd omp-app
bun install          # or link the global SDK (see Development)

# Interactive session with all shadowrun skills
bun run shadowrun-app.ts

# Audit mode: load skills, print them, exit
SHADOWRUN_LIST_SKILLS=1 bun run shadowrun-app.ts
```

## Architecture

```
shadowrun-app.ts
  ├── printBanner()            # logo.txt + header
  ├── createAgentSessionServices({
  │     resourceLoaderOptions: {
  │       additionalSkillPaths: [<repo>/skills]   # recursive SKILL.md scan
  │     }
  │   })
  ├── verifySkills()           # disk count vs loaded count, per-file diff
  ├── createAgentSessionRuntime(factory, …)   # factory reused by /new /resume /fork
  └── new InteractiveMode(runtime).run()      # TUI
```

Skills flow through the SDK's `DefaultResourceLoader` via `additionalSkillPaths`,
so they merge with (and can collide-check against) the user's global skills in
`~/.agents/skills/`. Collisions are reported as diagnostics, first-wins.

## Development

The SDK is installed globally (`npm i -g @earendil-works/pi-coding-agent`).
To run from this directory without a local install, link it:

```bash
# Windows (no admin needed)
powershell -NoProfile -Command "New-Item -ItemType Junction -Path 'node_modules\@earendil-works\pi-coding-agent' -Target '<global>\node_modules\@earendil-works\pi-coding-agent'"

# Linux/macOS
mkdir -p node_modules/@earendil-works
ln -s "$(npm root -g)/@earendil-works/pi-coding-agent" node_modules/@earendil-works/pi-coding-agent
```

Then `bun run shadowrun-app.ts`.

## Requirements

- **bun** ≥ 1.3 (https://bun.sh/)
- **@earendil-works/pi-coding-agent** ≥ 0.85.1 (global or local install)
- A configured model provider (OMP `auth.json` / `models.json` in the agent dir)

## Not Yet Implemented

- MCP server wiring (skill-router, nmap-server, state-server, …) — the app
  currently relies on the user's global MCP config (`~/.omp/agent/mcp.json`).
- Custom system prompt injection (shadowrun framing) — skills carry their own
  preamble framing instead.
- Engagement directory bootstrap (`engagement/state.db`, `scope.md`).