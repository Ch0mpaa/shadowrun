# Shadowrun MCP Server Specifications

This document specifies the 7 MCP (Model Context Protocol) servers that power shadowrun's pentesting capabilities. Each server exposes tools that agents invoke via MCP.

---

## 1. skill-router

**Purpose:** Semantic skill discovery and retrieval. Indexes skill frontmatter into ChromaDB with sentence-transformer embeddings, enabling natural language search across the skill library.

**Transport:** stdio (started by Claude Code via `.mcp.json`)

**Dependencies:**
- ChromaDB (vector database)
- sentence-transformers (`all-MiniLM-L6-v2`, ~80MB model)
- MCP SDK

**Tools:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `search_skills` | `query` (required), `n` (default 5), `category` (optional), `min_similarity` (default 0.4) | Semantic search across indexed skills |
| `get_skill` | `name` (required) | Load full SKILL.md content by name |
| `list_skills` | `category` (optional) | List all available skills, optionally filtered |

**Configuration:**

| CLI Flag | Default | Description |
|----------|---------|-------------|
| `--skills-dir` | `../../skills` | Path to skills directory |
| `--db-dir` | `.chromadb/` | ChromaDB data directory |

**Indexing:** Run `python indexer.py` to build/update the ChromaDB index. Reads `skills/<category>/<skill-name>/SKILL.md`, extracts YAML frontmatter (name, description, keywords, tools, opsec), and upserts into ChromaDB. Re-run after skill changes.

**Data:** `tools/skill-router/.chromadb/` (gitignored)

---

## 2. nmap-server

**Purpose:** Stateless nmap scan wrapper. Runs nmap inside an isolated Docker container (Alpine + nmap only) with input validation and capability restrictions.

**Transport:** stdio

**Dependencies:**
- Docker (for nmap container)
- MCP SDK

**Docker Image:** `shadowrun-nmap:latest` (Alpine 3.21 + nmap + nmap-scripts, ~50MB)

**Tools:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `nmap_scan` | `target` (required), `options` (default `-A -p- -T4`), `save_to` (optional) | Run nmap in Docker, return parsed JSON |
| `get_scan` | `scan_id` | Retrieve previous scan results |
| `list_scans` | (none) | List all session scans |

**Configuration:**

| Env Variable | Default | Description |
|-------------|---------|-------------|
| `NMAP_TIMEOUT` | `600` | Max scan duration (seconds) |
| `NMAP_DOCKER_IMAGE` | `shadowrun-nmap:latest` | Docker image name |

**Security:**
- Container: `--network=host`, `--cap-drop=ALL --cap-add=NET_RAW --cap-add=NET_ADMIN`, `--rm`
- Input validation: blocks dangerous flags (`-iL`, `-oN`, `--datadir`), shell metacharacters, path traversal
- `save_to` must be under `engagement/evidence/`

**Output:** Structured JSON (hosts, ports, NSE results). Raw XML saved to `engagement/evidence/nmap-<target>.xml`.

---

## 3. shell-server

**Purpose:** Stateful shell and process management. Solves the persistent shell problem — manages TCP listeners, reverse shell sessions, and local interactive processes that persist across tool calls.

**Transport:** SSE on `127.0.0.1:8022` (shared instance for all teammates)

**Dependencies:**
- MCP SDK
- Docker (for privileged pentest toolbox)

**Docker Image:** `shadowrun-shell:latest` (python:3.12-slim + pentest toolkit, ~800MB)

**Tools:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `start_listener` | `port` (required), `host` (default `0.0.0.0`), `timeout` (default 300s), `label` (optional) | Start TCP listener, wait for reverse shell |
| `start_process` | `command` (required), `label` (optional), `timeout` (default 30s), `privileged` (default false) | Spawn local interactive process in PTY |
| `send_command` | `session_id` (required), `command` (required), `timeout` (default 10s), `expect` (optional regex) | Send command, return output |
| `read_output` | `session_id` (required), `timeout` (default 2s) | Read buffered output |
| `stabilize_shell` | `session_id` (required), `method` (default `auto`) | Upgrade raw shell to PTY |
| `list_sessions` | (none) | List all listeners and sessions |
| `close_session` | `session_id` (required), `save_transcript` (default true) | Close session, save transcript |

**Docker Mode (`privileged=True`):**

Runs commands inside `shadowrun-shell` container with:
- `--network=host` (shares host network namespace including tun0/VPN)
- `--cap-drop=ALL --cap-add=NET_RAW --cap-add=NET_ADMIN --cap-add=NET_BIND_SERVICE`
- `engagement/stage/` bind-mounted at absolute path

**Tools in Docker image:**
- evil-winrm (Ruby gem)
- impacket (psexec.py, wmiexec.py, smbexec.py, smbclient.py, mssqlclient.py, dpapi.py)
- dpapick3 (DPAPI/CAPI/EFS decryption)
- chisel (TCP/UDP tunnel)
- ligolo-ng proxy (TUN-based pivot)
- socat (port forwarding)
- proxychains-ng (SOCKS proxy wrapper)
- Responder (LLMNR/NBT-NS/mDNS poisoner)
- mitm6 (IPv6 DHCP poisoning)
- tcpdump (packet capture)
- openssh-client

**Configuration:**

| Env Variable | Default | Description |
|-------------|---------|-------------|
| `SHELL_SSE_PORT` | `8022` | SSE port |
| `SHELL_DOCKER_IMAGE` | `shadowrun-shell:latest` | Docker image name |
| `SHELL_STAGE_DIR` | `engagement/stage/` | Staging directory (bind-mounted) |

**Transcripts:** Live log at `engagement/evidence/shell-{id}-{label}.log` (created on session start, appended on every send/recv).

**Shell Stabilization:** Tries python3 → python2 → script. Sets `TERM=xterm-256color`, `stty rows 50 columns 200`.

---

## 4. state-server

**Purpose:** SQLite-backed engagement state management. Single instance with full read/write access for all agents and the orchestrator. Tracks targets, ports, credentials, access, vulnerabilities, pivots, tunnels, and blocked techniques.

**Transport:** stdio

**Dependencies:**
- MCP SDK
- SQLite (WAL mode, `busy_timeout=30000`)

**Tools:**

**Read:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `get_state_summary` | `max_lines` (default 200) | Compact markdown summary |
| `get_targets` | `ip` (optional) | Targets with ports/services |
| `get_credentials` | `untested_only` (default false) | Credentials with tested-against info |
| `get_access` | `target` (optional), `active_only` (default true) | Current footholds/sessions |
| `get_vulns` | `status` (optional), `target` (optional) | Confirmed vulnerabilities |
| `get_pivot_map` | `status` (optional) | Pivot path edges |
| `get_blocked` | `target` (optional) | Failed technique attempts |
| `get_chain` | (none) | Walk provenance links |
| `get_tunnels` | `status` (optional), `pivot_host` (optional) | Active tunnels |
| `poll_events` | `since_id` (default 0), `limit` (default 50) | Poll for state events |

**Write:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `init_engagement` | `name` (optional), `mode` (optional, default 'ctf') | Create state.db |
| `close_engagement` | (none) | Mark engagement closed |
| `add_target` | `ip` (required), `hostname`, `os`, `role`, `notes`, `ports` (JSON) | Add/update target (upsert) |
| `update_target` | `ip` (required), `hostname`, `os`, `role`, `notes` | Update target fields |
| `add_port` | `ip` (required), `port` (required), `protocol`, `service`, `banner` | Add port (upsert) |
| `add_credential` | `username`, `secret`, `secret_type`, `domain`, `source`, `via_access_id`, `via_vuln_id`, `discovered_by` | Record credential (dedup on username+type+secret) |
| `update_credential` | `id` (required), `cracked`, `secret`, `notes`, `via_access_id`, `via_vuln_id`, `in_graph`, `chain_order` | Update credential |
| `test_credential` | `credential_id`, `ip`, `service`, `works` (all required) | Record credential test result |
| `add_access` | `ip` (required), `access_type`, `username`, `privilege`, `method`, `session_ref`, `via_credential_id`, `via_access_id`, `via_vuln_id`, `technique_id`, `chain_order`, `discovered_by` | Record foothold |
| `update_access` | `id` (required), `active`, `username`, `access_type`, `privilege`, `notes`, `via_credential_id`, `via_access_id`, `via_vuln_id`, `technique_id`, `in_graph`, `chain_order` | Update access (restores pruned siblings on revoke) |
| `add_vuln` | `title` (required), `ip` (required), `vuln_type`, `severity`, `status`, `details`, `evidence_path`, `via_access_id`, `via_credential_id`, `via_vuln_id`, `technique_id`, `chain_order`, `discovered_by` | Record vulnerability (dedup on target+title) |
| `update_vuln` | `id` (required), `status`, `severity`, `details`, `in_graph`, `via_access_id`, `via_credential_id`, `via_vuln_id`, `technique_id`, `chain_order` | Update vuln (auto-prunes siblings on action) |
| `add_pivot` | `source`, `destination` (required), `method`, `status` | Record pivot path |
| `update_pivot` | `id` (required), `status`, `notes` | Update pivot |
| `add_blocked` | `technique`, `reason` (required), `ip`, `retry`, `notes` | Record blocked technique |
| `add_tunnel` | `tunnel_type`, `pivot_host`, `target_subnet`, `local_endpoint`, `remote_endpoint`, `requires_proxychains` | Record tunnel |
| `update_tunnel` | `id` (required), `status`, `notes` | Update tunnel |

**Schema:** 10 tables (engagement, targets, ports, credentials, credential_access, access, vulns, pivot_map, blocked, tunnels, state_events). Schema version: 18.

**Data:** `engagement/state.db` (relative to project root, gitignored)

**Deduplication:**
- Credentials: exact match on `(username, secret_type, secret)` → `duplicate_skipped`
- Vulnerabilities: exact match on `(target_id, title)` → `duplicate_skipped`; same `vuln_type` → `possible_duplicate` warning

**Flow Graph Pruning:**
- `update_vuln(status="actioned")` sets `in_graph=0` on sibling `found` vulns
- `update_vuln(status="blocked")` or `update_access(active=false)` restores pruned siblings

---

## 5. browser-server

**Purpose:** Headless browser automation for web interaction. Solves the problem of CSRF tokens, session rotation, JavaScript-rendered forms, and multi-step authentication flows that curl can't handle.

**Transport:** stdio

**Dependencies:**
- MCP SDK
- Playwright (async API, headless Chromium)
- markdownify (HTML → markdown conversion)

**Tools:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `browser_open` | `url` (required), `ignore_tls` (default true), `proxy` (optional) | Create session + navigate, optionally through proxy |
| `browser_navigate` | `session_id` (required), `url` (required) | Navigate within session, preserve cookies |
| `browser_get_page` | `session_id` (required), `selector` (optional) | Re-read page content, optionally scoped to CSS selector |
| `browser_click` | `session_id` (required), `selector` (required), `wait_until` (default `load`) | Click element, wait for navigation |
| `browser_fill` | `session_id` (required), `selector` (required), `value` (required) | Fill form field (clears first) |
| `browser_select` | `session_id` (required), `selector` (required), `value` (required) | Select dropdown option |
| `browser_screenshot` | `session_id` (required), `save_to` (optional) | Full-page PNG screenshot |
| `browser_cookies` | `session_id` (required) | Get all cookies as JSON |
| `browser_evaluate` | `session_id` (required), `expression` (required) | Run JavaScript in page context |
| `close_browser` | `session_id` (required) | Close session, free resources |
| `list_browser_sessions` | (none) | List active sessions |

**Session Isolation:** Each `browser_open` creates a new Chromium context with isolated cookie jar, localStorage, cache. Sessions are independent.

**Proxy Support:**
- `proxy` parameter: explicit proxy URL (e.g., `http://127.0.0.1:8080` for Burp)
- Fallback: checks `engagement/web-proxy.json` for orchestrator-set proxy
- Different proxy values get separate browser instances

**Content Handling:**
- HTML → markdown via `markdownify`
- `<script>` and `<style>` stripped
- Output capped at 50KB

**Screenshots:** Default path `engagement/evidence/browser-<timestamp>.png`. Override via `save_to`.

**Architecture:** Playwright async API, headless Chromium. Lazy startup on first use. Chromium instances per proxy configuration. Cleanup via `atexit`.

---

## 6. rdp-server

**Purpose:** Headless RDP automation for Windows targets. Pure Python RDP client using aardwolf — no X11, Xvfb, xfreerdp, xdotool, or scrot needed.

**Transport:** stdio

**Dependencies:**
- MCP SDK
- aardwolf (Python RDP client, handles NLA/NTLM auth)

**Tools:**

| Tool | Parameters | Description |
|------|-----------|-------------|
| `rdp_connect` | `host`, `user`, `password`, `domain`, `port`, `resolution` | Connect via RDP, return session_id + screenshot |
| `rdp_screenshot` | `session_id`, `save_to` (optional) | Capture desktop as PNG |
| `rdp_click` | `session_id`, `x`, `y`, `button` | Click at coordinates |
| `rdp_double_click` | `session_id`, `x`, `y` | Double-click at coordinates |
| `rdp_type` | `session_id`, `text`, `delay_ms` (optional) | Type text (configurable inter-key delay) |
| `rdp_key` | `session_id`, `keys` | Send special keys (e.g., `super+r`, `Return`, `ctrl+c`) |
| `rdp_execute` | `session_id`, `command`, `wait_seconds` | Win+R → type command → Enter → wait → screenshot |
| `rdp_scroll` | `session_id`, `direction`, `clicks` | Scroll up/down |
| `rdp_close` | `session_id` | Disconnect RDP session |
| `list_rdp_sessions` | (none) | Show active sessions |

**Usage Pattern:**
1. `rdp_connect(host, user, password)` — establish session
2. `rdp_execute(session_id, "cmd /k whoami")` — run command via Win+R
3. Read screenshot to see output
4. `rdp_execute(session_id, "powershell -e <base64>")` — establish reverse shell
5. `rdp_close(session_id)` — cleanup

**GUI Interaction:** Use `rdp_screenshot` → `rdp_click`/`rdp_double_click` → `rdp_type` → `rdp_key` → `rdp_screenshot` to verify.

---

## 7. sliver-server

**Purpose:** Sliver C2 gRPC API wrapper. Provides session management, implant generation, command execution, file transfer, and pivot operations.

**Transport:** SSE on `127.0.0.1:8023`

**Dependencies:**
- MCP SDK
- sliver-py (Python Sliver client)
- Sliver server (daemon mode)

**Configuration:**

| Env Variable | Default | Description |
|-------------|---------|-------------|
| `SLIVER_SSE_PORT` | `8023` | SSE port |

**Operator Config:** `engagement/sliver.cfg` (generated via `sliver-server operator --name shadowrun --lhost 127.0.0.1 --save engagement/sliver.cfg`)

**Tools:**

**Listener Management:**

| Tool | Description |
|------|-------------|
| `start_mtls_listener(host, port)` | Start mTLS listener |
| `start_https_listener(host, port, domain)` | Start HTTPS listener |
| `list_jobs()` | List active listener jobs |
| `kill_job(job_id)` | Stop listener |

**Implant Generation:**

| Tool | Description |
|------|-------------|
| `generate_implant(os, arch, mtls_host, mtls_port, format, name)` | Build session-mode implant (obfuscated) |
| `generate_stager(os, arch, protocol, host, port)` | Build first-stage stager |

**Session Operations:**

| Tool | Description |
|------|-------------|
| `list_sessions()` | List active sessions |
| `execute(session_id, exe, args, shell_cmd, output)` | Run command on target |
| `upload(session_id, local_path, remote_path)` | Upload file |
| `download(session_id, remote_path, local_path)` | Download file |
| `ifconfig(session_id)` | List target interfaces |
| `kill_session(session_id)` | Terminate session |

**SOCKS5 Proxy:**

| Tool | Description |
|------|-------------|
| `start_socks_proxy(session_id)` | Start SOCKS5 proxy through session |
| `stop_socks_proxy(session_id)` | Stop proxy |
| `list_socks_proxies()` | List active proxies |

**Pivot Management:**

| Tool | Description |
|------|-------------|
| `start_pivot_listener(session_id, pivot_type, bind_address, bind_port)` | Start TCP pivot |
| `list_pivots()` | List active pivots |

**Graceful Degradation:** If no operator config exists, all tools return error directing operator to run `config.sh`. Server starts and binds SSE port regardless.

**HTTP Endpoints:**

| Endpoint | Description |
|----------|-------------|
| `GET /status` | Health check — connection status, session count |

---

## Summary

| Server | Transport | Port | Docker | Purpose |
|--------|-----------|------|--------|---------|
| skill-router | stdio | — | No | Semantic skill search |
| nmap-server | stdio | — | Yes (Alpine) | Isolated nmap scans |
| shell-server | SSE | 8022 | Yes (python:slim) | Persistent shells + pentest toolkit |
| state-server | stdio | — | No | Engagement state (SQLite) |
| browser-server | stdio | — | No | Headless browser automation |
| rdp-server | stdio | — | No | Headless RDP automation |
| sliver-server | SSE | 8023 | No | Sliver C2 wrapper |
