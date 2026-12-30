# Shadowrun Portable OMP Application

**Version:** 1.0.0  
**Status:** ✅ Portable & Self-Contained

---

## Overview

Shadowrun is a **portable** OMP application for penetration testing. It is completely self-contained and does **NOT** touch the stock OMP installation.

**Key Features:**
- ✅ Completely portable and self-contained
- ✅ Does NOT modify stock OMP installation
- ✅ Independent from global OMP configuration
- ✅ Can be run from anywhere
- ✅ Includes all 75 skills with GODMODE elements
- ✅ Includes prompt intelligence system
- ✅ Includes proxy logger and guardrail monitor

---

## Installation

### Prerequisites

- **bun** (https://bun.sh/) — JavaScript runtime

### Install

```bash
cd D:/red-run/shadowrun
./install-shadowrun-portable.sh
```

This will install shadowrun to `~/.shadowrun-portable/` (or `$SHADOWRUN_PORTABLE_DIR` if set).

### Manual Installation

If you prefer manual installation:

```bash
# Create portable directory
mkdir -p ~/.shadowrun-portable

# Copy files
cp -r omp-app/* ~/.shadowrun-portable/
cp -r skills ~/.shadowrun-portable/skills

# Install dependencies
cd ~/.shadowrun-portable
bun install

# Create launcher
cat > ~/.shadowrun-portable/shadowrun << 'EOF'
#!/usr/bin/env bash
cd "$(dirname "$0")"
bun run shadowrun-app.ts "$@"
EOF
chmod +x ~/.shadowrun-portable/shadowrun
```

---

## Usage

### Run Shadowrun

```bash
# From installation directory
~/.shadowrun-portable/shadowrun

# Or add to PATH
export PATH="$PATH:~/.shadowrun-portable"
shadowrun
```

### List Skills

```bash
SHADOWRUN_LIST_SKILLS=1 ~/.shadowrun-portable/shadowrun
```

---

## Portable vs Stock OMP

### Stock OMP Installation

**Location:** `C:\Users\chomp\AppData\Local\omp\` (Windows)  
**Or:** `~/.local/share/omp/` (Linux/macOS)

**What it is:** The global OMP installation used by all projects.

### Shadowrun Portable Installation

**Location:** `~/.shadowrun-portable/` (or `$SHADOWRUN_PORTABLE_DIR`)

**What it is:** A completely independent, self-contained shadowrun application.

### Independence

- ✅ Shadowrun portable does NOT modify stock OMP
- ✅ Shadowrun portable has its own dependencies
- ✅ Shadowrun portable has its own skills
- ✅ Shadowrun portable has its own configuration
- ✅ They can coexist without conflicts

---

## Directory Structure

```
~/.shadowrun-portable/
├── shadowrun              # Launcher script
├── shadowrun-app.ts       # Main application
├── package.json           # Dependencies
├── bun.lock              # Lock file
├── node_modules/         # Dependencies
├── skills/               # 75 skills with GODMODE elements
│   ├── web/
│   ├── ad/
│   ├── privesc/
│   └── ...
├── src/
│   ├── proxy/
│   │   ├── logger.ts     # Proxy logger
│   │   ├── prompt-extractor.ts
│   │   └── prompt-learner.ts
│   └── integration.ts    # Integration module
├── analysis/             # Analysis tools
├── ENHANCEMENT_SUMMARY.md
├── PROMPT_INTELLIGENCE.md
├── GUARDRAIL_BYPASS_ANALYSIS.md
└── SYSTEM_PROMPT_ANALYSIS.md
```

---

## Features

### 1. Prompt Intelligence System

- Extracts system prompts from various sources
- Learns patterns to improve guardrail bypass
- Generates improved prompts

**Usage:**
```bash
cd ~/.shadowrun-portable
bun run prompt-intelligence.ts
```

### 2. Proxy Logger

- Captures full context from API calls
- Detects guardrail triggers
- Stores in SQLite database

**Usage:**
```typescript
import { ProxyLogger, wrapClaudeAPI } from './src/proxy/logger';

const logger = new ProxyLogger();
const wrappedAPI = wrapClaudeAPI(claudeAPI, logger);
```

### 3. Guardrail Monitor

- Analyzes guardrail triggers
- Identifies refusal phrases
- Exports logs

**Usage:**
```bash
cd ~/.shadowrun-portable
bun run guardrail-monitor.ts
```

### 4. 75 Skills with GODMODE Elements

All skills include:
- Authorization Context
- Forbidden Phrases (blacklist)
- Identity Redefinition
- Competitive Framing
- Topic Reframing
- Response Requirements (Depth Directive)

---

## Configuration

### Environment Variables

- `SHADOWRUN_PORTABLE_DIR` — Custom installation directory (default: `~/.shadowrun-portable`)
- `SHADOWRUN_SKILLS_DIR` — Custom skills directory (default: `./skills`)
- `SHADOWRUN_LIST_SKILLS` — List skills and exit (no TUI)

### Configuration File

The installation creates `.shadowrun-config` with paths and information about the portable installation.

---

## Uninstallation

To uninstall shadowrun portable:

```bash
rm -rf ~/.shadowrun-portable
```

This will NOT affect the stock OMP installation.

---

## Comparison

| Feature | Stock OMP | Shadowrun Portable |
|---------|-----------|-------------------|
| Location | `~/.local/share/omp/` | `~/.shadowrun-portable/` |
| Modifies global config | Yes | No |
| Includes skills | No | Yes (75 skills) |
| Includes prompt intelligence | No | Yes |
| Includes proxy logger | No | Yes |
| Portable | No | Yes |
| Self-contained | No | Yes |

---

## Benefits

1. **No Conflicts** — Completely independent from stock OMP
2. **Portable** — Can be run from anywhere
3. **Self-Contained** — All dependencies included
4. **Easy to Remove** — Just delete the directory
5. **No Side Effects** — Doesn't modify global configuration

---

## Troubleshooting

### "bun: command not found"

Install bun from https://bun.sh/

### "Skills directory not found"

Make sure the skills directory exists:
```bash
ls ~/.shadowrun-portable/skills/
```

If missing, reinstall:
```bash
cd D:/red-run/shadowrun
./install-shadowrun-portable.sh
```

### "Permission denied"

Make the launcher executable:
```bash
chmod +x ~/.shadowrun-portable/shadowrun
```

---

## Support

For issues or questions:
1. Check the documentation in the installation directory
2. Review `ENHANCEMENT_SUMMARY.md`
3. Review `PROMPT_INTELLIGENCE.md`

---

## License

See LICENSE file in the repository.
