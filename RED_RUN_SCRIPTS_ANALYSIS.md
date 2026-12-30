# Red-Run Scripts Analysis

## Overview

Red-run has **10 scripts** beyond the core MCP servers and skills. These scripts handle:
- **Hooks** (3 scripts) — AUP detection, transcript logging, event watching
- **Migration tools** (2 scripts) — skill frontmatter conversion, routing reference updates
- **Indexing** (1 script) — ChromaDB semantic search indexing
- **Service startup** (2 scripts) — persistent SSE service startup
- **Installation** (2 scripts) — install/uninstall

---

## 1. Hooks (3 Scripts)

### 1.1 event-watcher.sh — State Event Polling

**Location**: `tools/hooks/event-watcher.sh`

**Purpose**: Polls `state_events` table, exits on new findings. Used by orchestrator to monitor state changes.

**Key Features**:
- **Cursor-based polling** — tracks last seen event ID
- **Debounce** — waits 60s after detecting events (batch coalescing)
- **Timeout** — 30 min max lifetime (long technique chains can take 15-25 min)
- **Python3 sqlite3** — uses stdlib, no sqlite3 CLI dependency

**Usage**:
```bash
# Spawned by orchestrator with run_in_background: true
./event-watcher.sh <cursor> <db_path>
```

**Output**:
```json
[
  {
    "id": 123,
    "event_type": "vuln_confirmed",
    "record_id": 456,
    "summary": "SQL injection found in /login",
    "agent": "web-enum",
    "created_at": "2024-01-01T12:00:00Z"
  }
]
```

**Why it matters**:
- **Real-time visibility** — orchestrator polls for state changes
- **Batch coalescing** — waits for agent to finish batch before processing
- **Timeout** — prevents infinite polling

---

### 1.2 save-agent-log.sh — Subagent Transcript Logging

**Location**: `tools/hooks/save-agent-log.sh`

**Purpose**: SubagentStop hook — copies subagent JSONL transcripts to engagement evidence.

**Key Features**:
- **Graceful degradation** — exits silently if no engagement directory
- **Always exits 0** — never blocks Claude Code
- **Sanitizes agent type** — alphanumeric, hyphens only

**Usage**:
```bash
# Called by Claude Code SubagentStop hook
echo '{"agent_transcript_path": "...", "agent_type": "..."}' | ./save-agent-log.sh
```

**Output**:
```
engagement/evidence/logs/20240101T120000Z-web-enum.jsonl
```

**Why it matters**:
- **Transcript logging** — captures subagent transcripts for debugging
- **Evidence preservation** — saves transcripts to engagement directory
- **Non-blocking** — always exits 0, never blocks Claude Code

---

### 1.3 save-teammate-log.sh — Teammate Transcript Logging + AUP Detection

**Location**: `tools/hooks/save-teammate-log.sh`

**Purpose**: TeammateIdle hook — copies teammate transcripts and detects AUP errors.

**Key Features**:
- **AUP detection** — greps last 200 lines for content filter patterns
- **Sentinel file** — writes `engagement/evidence/aup-<teammate>.flag` on detection
- **Dead-man's switch** — orchestrator knows teammate is poisoned
- **Respawn** — orchestrator dismisses/respawns poisoned teammate

**AUP Patterns**:
```bash
AUP_PATTERNS='content_policy|I cannot assist|I.m not able to help|unable to assist with this request|responsibleAI|Your request was flagged'
```

**Usage**:
```bash
# Called by Claude Code TeammateIdle hook
echo '{"transcript_path": "...", "session_id": "...", "teammate_name": "..."}' | ./save-teammate-log.sh
```

**Output**:
```
engagement/evidence/logs/20240101T120000Z-teammate-web-enum-abc123.jsonl
engagement/evidence/aup-web-enum.flag
```

**Why it matters**:
- **AUP detection** — automatically detects content filter errors
- **Dead-man's switch** — orchestrator knows teammate is poisoned
- **Respawn** — orchestrator dismisses/respawns poisoned teammate
- **Transcript logging** — captures teammate transcripts for debugging

---

## 2. Migration Tools (2 Scripts)

### 2.1 update_routing_refs.py — Skill Routing Reference Updater

**Location**: `tools/skill-router/update_routing_refs.py`

**Purpose**: Updates discovery skill routing references from Skill tool to MCP `get_skill()`.

**Key Features**:
- **Multi-line safe** — handles Markdown wrapping at ~80 chars
- **Dry-run mode** — `--dry-run` flag for testing
- **Regex-based** — replaces old-style "Invoke **X** via the Skill tool" with new-style "Route to **X** — call `get_skill("X")`"

**Discovery Skills Updated**:
- `skills/web/web-discovery/SKILL.md`
- `skills/ad/ad-discovery/SKILL.md`
- `skills/privesc/linux-discovery/SKILL.md`
- `skills/privesc/windows-discovery/SKILL.md`
- `skills/network/network-recon/SKILL.md`

**Usage**:
```bash
# Dry-run
python update_routing_refs.py --dry-run

# Apply
python update_routing_refs.py
```

**Why it matters**:
- **Migration** — converts old-style Skill tool routing to MCP `get_skill()`
- **Multi-line safe** — handles Markdown wrapping
- **Dry-run** — allows testing before applying

---

### 2.2 convert_frontmatter.py — Skill Frontmatter Converter

**Location**: `tools/skill-router/convert_frontmatter.py`

**Purpose**: Converts monolithic skill frontmatter to structured format.

**Key Features**:
- **Extracts keywords** — from trigger phrases in description
- **Extracts tools** — from "Tools:" section
- **Extracts OPSEC level** — from description (low, medium, high)
- **Extracts use-when keywords** — from "Use when/Use this skill when" clauses
- **YAML wrapping** — wraps text for YAML block scalar

**Skills Skipped**:
- `_template`
- `orchestrator`

**Usage**:
```bash
# Convert all skills
python convert_frontmatter.py

# Convert specific skill
python convert_frontmatter.py skills/web/sql-injection-union/SKILL.md
```

**Why it matters**:
- **Structured frontmatter** — converts monolithic frontmatter to structured format
- **Semantic search** — enables better semantic search via skill-router
- **Migration** — converts old-style frontmatter to new-style

---

## 3. Indexing (1 Script)

### 3.1 indexer.py — ChromaDB Semantic Search Indexer

**Location**: `tools/skill-router/indexer.py`

**Purpose**: Indexes red-run SKILL.md files into ChromaDB for semantic search.

**Key Features**:
- **SentenceTransformer** — uses `all-MiniLM-L6-v2` embedding model
- **ChromaDB** — stores embeddings in ChromaDB
- **Frontmatter parsing** — extracts name, description, keywords, tools, opsec
- **Header extraction** — extracts ## and ### section headers
- **Category derivation** — derives category from directory structure

**Embedding Model**:
```python
EMBEDDING_MODEL = "all-MiniLM-L6-v2"
COLLECTION_NAME = "red-run-skills"
```

**Usage**:
```bash
# Index all skills
python indexer.py

# Index specific directory
python indexer.py --skills-dir skills --db-dir .chromadb
```

**Why it matters**:
- **Semantic search** — enables semantic search over skills
- **On-demand loading** — skill-router uses ChromaDB for `search_skills()`
- **Lazy loading** — only loads skills when needed

---

## 4. Service Startup (2 Scripts)

### 4.1 start.sh (sliver-server) — Sliver C2 Server Startup

**Location**: `tools/sliver-server/start.sh`

**Purpose**: Starts sliver-server MCP as a persistent SSE service.

**Key Features**:
- **Idempotent** — exits once the server is listening
- **Port check** — checks if port is already listening
- **Background startup** — starts server in background
- **Wait loop** — waits up to 15s for server to start

**Usage**:
```bash
# Start sliver-server
./start.sh

# Custom port
SLIVER_SSE_PORT=8024 ./start.sh
```

**Why it matters**:
- **Persistent service** — starts sliver-server as persistent SSE service
- **Idempotent** — safe to run multiple times
- **Port check** — avoids port conflicts

---

### 4.2 start.sh (shell-server) — Shell Server Startup

**Location**: `tools/shell-server/start.sh`

**Purpose**: Starts shell-server as a persistent SSE service.

**Key Features**:
- **Idempotent** — exits once the server is listening
- **Port check** — checks if port is already listening
- **Background startup** — starts server in background
- **Wait loop** — waits up to 15s for server to start

**Usage**:
```bash
# Start shell-server
./start.sh

# Custom port
SHELL_SSE_PORT=8023 ./start.sh
```

**Why it matters**:
- **Persistent service** — starts shell-server as persistent SSE service
- **Idempotent** — safe to run multiple times
- **Port check** — avoids port conflicts

---

## 5. Installation (2 Scripts)

### 5.1 install.sh — Red-Run Installation

**Location**: `install.sh`

**Purpose**: Installs red-run skill library.

**Key Features**:
- **Symlink mode** — default, edits in repo reflect immediately
- **Copy mode** — `--copy` flag, for machines without persistent repo access
- **Docker rebuild** — `--rebuild-docker` flag, rebuilds Docker images
- **Legacy mode** — `--legacy` flag, installs legacy subagents
- **Progress display** — spinner for long-running commands
- **Docker image check** — checks if Docker image needs rebuild

**Installation Steps**:
1. **Install native skills** — installs orchestrator as native Claude Code skill
2. **Validate native installs** — validates installed skills
3. **Install custom subagents** — (legacy only) installs custom subagents
4. **Set up MCP servers** — sets up skill-router, nmap-server, shell-server, state-server, browser-server, rdp-server, sliver-server
5. **Verify project config** — verifies `.mcp.json` and `.claude/settings.json`

**Usage**:
```bash
# Default (symlink mode)
./install.sh

# Copy mode
./install.sh --copy

# Rebuild Docker images
./install.sh --rebuild-docker

# Legacy mode
./install.sh --legacy
```

**Why it matters**:
- **Automated installation** — installs all components automatically
- **Symlink mode** — edits in repo reflect immediately
- **Docker rebuild** — rebuilds Docker images if needed
- **Legacy mode** — installs legacy subagents

---

### 5.2 uninstall.sh — Red-Run Uninstallation

**Location**: `uninstall.sh`

**Purpose**: Removes red-run skills, agents, and MCP server data.

**Key Features**:
- **Removes native skills** — removes all red-run native skills from `~/.claude/skills/`
- **Removes custom subagents** — removes custom subagents from `~/.claude/agents/`
- **Cleans up MCP servers** — removes ChromaDB index, Python venvs, Docker images
- **Removes Playwright browsers** — removes Playwright Chromium
- **Removes viewer auth token** — removes `~/.config/red-run/`

**Cleanup Steps**:
1. **Remove native skills** — removes all red-run native skills
2. **Remove custom subagents** — removes custom subagents
3. **Clean up MCP servers** — removes ChromaDB index, Python venvs, Docker images
4. **Remove Playwright browsers** — removes Playwright Chromium
5. **Remove viewer auth token** — removes `~/.config/red-run/`

**Usage**:
```bash
./uninstall.sh
```

**Why it matters**:
- **Clean uninstallation** — removes all components
- **Cleans up MCP servers** — removes ChromaDB index, Python venvs, Docker images
- **Removes Playwright browsers** — removes Playwright Chromium
- **Removes viewer auth token** — removes `~/.config/red-run/`

---

## Summary

Red-run has **10 scripts** beyond the core MCP servers and skills:

| Script | Purpose | Category |
|--------|---------|----------|
| `event-watcher.sh` | Polls state_events, exits on new findings | Hook |
| `save-agent-log.sh` | Subagent transcript logging | Hook |
| `save-teammate-log.sh` | Teammate transcript logging + AUP detection | Hook |
| `update_routing_refs.py` | Skill routing reference updater | Migration |
| `convert_frontmatter.py` | Skill frontmatter converter | Migration |
| `indexer.py` | ChromaDB semantic search indexer | Indexing |
| `start.sh` (sliver-server) | Sliver C2 server startup | Service |
| `start.sh` (shell-server) | Shell server startup | Service |
| `install.sh` | Red-run installation | Installation |
| `uninstall.sh` | Red-run uninstallation | Installation |

---

## Key Insights for Shadowrun

### 1. **Hooks are Critical**
- **AUP detection** — `save-teammate-log.sh` detects content filter errors
- **Transcript logging** — `save-agent-log.sh` and `save-teammate-log.sh` capture transcripts
- **Event watching** — `event-watcher.sh` polls for state changes

### 2. **Migration Tools are Essential**
- **Frontmatter conversion** — `convert_frontmatter.py` converts monolithic frontmatter to structured format
- **Routing reference updates** — `update_routing_refs.py` converts old-style Skill tool routing to MCP `get_skill()`

### 3. **Indexing Enables Semantic Search**
- **ChromaDB** — `indexer.py` indexes skills into ChromaDB for semantic search
- **On-demand loading** — skill-router uses ChromaDB for `search_skills()`

### 4. **Service Startup is Idempotent**
- **Persistent services** — `start.sh` scripts start MCP servers as persistent SSE services
- **Port checks** — avoid port conflicts
- **Background startup** — start servers in background

### 5. **Installation is Automated**
- **Symlink mode** — edits in repo reflect immediately
- **Docker rebuild** — rebuilds Docker images if needed
- **Legacy mode** — installs legacy subagents

---

## Recommendations for Shadowrun

### 1. **Port All Hooks**
- **AUP detection** — port `save-teammate-log.sh`
- **Transcript logging** — port `save-agent-log.sh` and `save-teammate-log.sh`
- **Event watching** — port `event-watcher.sh`

### 2. **Port Migration Tools**
- **Frontmatter conversion** — port `convert_frontmatter.py`
- **Routing reference updates** — port `update_routing_refs.py`

### 3. **Port Indexing**
- **ChromaDB** — port `indexer.py`
- **Semantic search** — enable semantic search over skills

### 4. **Port Service Startup**
- **Persistent services** — port `start.sh` scripts
- **Port checks** — avoid port conflicts
- **Background startup** — start servers in background

### 5. **Port Installation**
- **Automated installation** — port `install.sh`
- **Symlink mode** — edits in repo reflect immediately
- **Docker rebuild** — rebuilds Docker images if needed
- **Legacy mode** — installs legacy subagents
