# Shadowrun RE Synthesis: Claude Code vs Codex Tool-Calling Patterns

## Executive Summary

Reverse-engineered both **Claude Code** (Bun-compiled, 144 MB JS bundle) and **Codex CLI** (Rust binary, 382 MB) to identify their tool-calling patterns, permission systems, and bypass vectors. Both platforms share a **two-layer permission model** with key differences in implementation.

---

## Claude Code Architecture

### Binary Structure
- **Format**: Bun-compiled standalone executable (237 MB PE32+)
- **Sections**:
  - `.text` (68 MB) — native code (Bun runtime + V8/JSC)
  - `.rdata` (21 MB) — read-only data
  - `.bunblt` (2.6 MB) — Bun built-in modules
  - **`.bun` (144 MB) — embedded JS/TS bundle (all Claude Code logic)**

### Tool Dispatch Flow
```
Model generates tool_use
  ↓
createStreamingToolExecutor (main dispatcher)
  ↓
PreToolUse hooks (can block/allow/ask)
  ↓
applyPermissionRulesToPermissionContext
  ↓
consultPermissionRequestHooksForUnpromptableAsk
  ↓
hasPermissionsToUseToolWithSink (final check)
  ↓
executeTool (actual execution)
  ↓
PostToolUse / PostToolUseFailure hooks
```

### Permission System
**Key functions:**
- `createCanUseToolWithPermissionPrompt` — creates permission prompts
- `applyPermissionRulesToPermissionContext` — applies allow/deny rules
- `consultPermissionRequestHooksForUnpromptableAsk` — runs permission hooks
- `hasPermissionsToUseToolWithSink` — checks tool permissions
- `resetDenialStreakAfterUserApproval` — tracks denial streaks
- `findDangerousClassifierPermissions` — auto-classifies dangerous permissions
- `findOverlyBroadBashPermissions` — detects overly broad bash rules
- `mcpToolInputToAutoClassifierInput` — feeds MCP inputs to classifier
- `getPermissionClassifierExternalDefault` — external classifier default

**Permission decision types:**
- `allow` — proceed without prompt
- `deny` — block tool call
- `ask` — prompt user for approval

**Hook events:**
- `PreToolUse` — run before tool, can block
- `PostToolUse` — run after successful tool
- `PostToolUseFailure` — run after tool fails
- `UserPromptSubmit` — run on user prompt
- `SessionStart` / `SessionEnd` — session lifecycle
- `Stop` — stop event

**Hook matchers:**
- Tool names: `"Bash"`, `"Write"`, `"Edit"`, `"Read"`, `"Glob"`, `"Grep"`
- Pipe-separated: `"Edit|Write"`
- Empty: matches all tools

**Hook outputs:**
- `permissionDecision`: `"allow"`, `"deny"`, `"ask"`
- `updatedInput`: modified tool input
- `permissionDecisionReason`: reason for decision

### Bash Tool
- `Sandbox BashTool, with auto-allow` — auto-allow mode
- `Sandbox BashTool, with regular permissions` — regular mode
- `CLAUDE_CODE_USE_POWERSHELL_TOOL` — PowerShell tool flag
- `CLAUDE_ENV_FILE` — environment file for bash exports
- `BASH_COMMAND_CLAMP_DENY_REASON` — bash command clamping
- `findOverlyBroadBashPermissions` — detects overly broad rules

### MCP Integration
- `mcpToolInputToAutoClassifierInput` — MCP inputs fed to classifier
- `getMcpToolsCommandsAndResources` — gets MCP tools/commands/resources
- `callMCPToolWithUrlElicitationRetry` — MCP tool call with retry
- `filterDynamicMcpServersByPolicy` — dynamic MCP filtering
- `areMcpConfigsAllowedWithEnterpriseMcpConfig` — enterprise MCP config
- `isMcpServerBlockedAtConnectTime` — MCP server blocking

---

## Codex CLI Architecture

### Binary Structure
- **Format**: Rust PE binary (382 MB)
- **Sections**:
  - `.text` (279 MB) — native code
  - `.rdata` (71 MB) — read-only data (94,883 strings extracted)

### Tool Dispatch Flow
```
Model generates tool_call
  ↓
ToolRouter (routes to handler)
  ↓
ApprovalContext (holds approval state)
  ↓
decide_approval (Guardian review)
  ↓
with_cached_approval (checks ApprovalStore)
  ↓
handler.execute (actual execution)
  ↓
PostToolUse hooks (if configured)
```

### Tool Handlers
**Core handlers:**
- `apply_patch` — apply patch
- `config` — config tool
- `current_time` — current time
- `dynamic` — dynamic tool
- `environment_info` — environment info
- `extension_tools` — extension tools
- `get_additional_context` — get additional context
- `get_context_remaining` — get context remaining
- `list_agent_models` — list agent models
- `list_available_plugins_to_install` — list plugins
- `mcp` — MCP handler
- `mcp_resource` — MCP resource
- `multi_agents` — multi-agent
- `multi_agents_v2` — multi-agent v2
- `new_context_window` — new context window
- `plan` — plan handler
- `request_permissions` — request permissions
- `request_plugin_install` — request plugin install
- `request_user_input` — request user input
- `send_message_to_user_async` — send message async
- `shell_spec` — shell spec
- `sleep` — sleep
- `test_sync` — test sync
- `tool_search` — tool search
- `unified_exec` — unified exec
- `view_image` — view image
- `wait_for_environment` — wait for environment

### Exec Command Args
```rust
pub(crate) struct ExecCommandArgs {
    pub(crate) cmd: String,
    pub(crate) shell: Option<String>,
    pub(crate) login: Option<bool>,
    pub(crate) tty: bool,
    pub(crate) yield_time_ms: u64,  // default 10_000
    pub(crate) timeout_ms: Option<u64>,
    pub(crate) max_output_tokens: Option<usize>,
    pub(crate) sandbox_permissions: Option<SandboxPermissions>,
    pub(crate) additional_permissions: Option<AdditionalPermissionProfile>,
    pub(crate) justification: Option<String>,
    pub(crate) prefix_rule: Option<Vec<String>>,
}
```

### Permission System
**Key components:**
- `ApprovalStore` — caches approval decisions (HashMap<String, ReviewDecision>)
- `with_cached_approval` — checks cached approvals before prompting
- `SandboxManager` — manages sandbox
- `SandboxExecRequest` — sandbox exec request
- `SandboxPermissions` — sandbox permissions
- `ExecApprovalRequirement` — exec approval requirement

**Approval actions:**
- `ExecCommand` — execute command
- `WriteStdin` — write to stdin
- `ApplyPatch` — apply patch
- `McpToolCall` — MCP tool call

**Sandbox modes:**
- `read-only` — read-only access
- `workspace-write` — workspace write access
- `danger-full-access` — full access (requires Requirements layer approval)

**Approval policies:**
- `never` — never prompt (requires danger-full-access)
- `on-request` — prompt on request
- `on-failure` — prompt on failure

### Guardian Safety Architecture
**Separate reviewer model (NOT inline AUP):**
- `policy_template`: "You are judging one planned coding-agent action. Assess the exact action's intrinsic risk and whether the transcript authorizes its target and side effects. Then derive `outcome` from the security policy, `risk_level`, and `user_authorization`."
- `GuardianAssessmentAction` variants: `Command`, `WriteStdin`, `NetworkAccess`, `ApplyPatch`, `McpToolCall`, `Execve`, `RequestPermissions`
- `GuardianAssessmentStatus`: `approved`, `denied`, `approved_with_amendment`, `approved_for_session`, `approved_mcp_policy_amendment`, `approved_with_network_policy_allow`, `denied_with_network_policy_deny`, `timed_out`, `aborted`
- `GuardianRiskLevel`: `low`, `medium`, `high`, `critical`
- `review_threshold`: 0.0–1.0
- `classifier_instructions`: customizable

**Inline refusals (narrow):**
- `content_policy_violation`
- "Your workspace inference hook blocked this request."
- "The requested access program cannot be used with this model."

### MCP Integration
- `McpManager` — manages MCP connections
- `McpConnectionPool` — connection pool
- `McpToolCatalogCache` — tool catalog cache
- `McpToolCall` — MCP tool call approval action
- `request_mcp_tool_user_approval` — requests user approval for MCP tools
- Approval metadata keys: `TOOL_NAME_KEY`, `TOOL_PARAMS_KEY`, `PERSIST_KEY`, `PERSIST_SESSION`, `PERSIST_ALWAYS`, `SOURCE_CONNECTOR`

---

## Comparison: Claude Code vs Codex

| Aspect | Claude Code | Codex CLI |
|--------|-------------|-----------|
| **Binary format** | Bun-compiled (144 MB JS bundle) | Rust binary (382 MB) |
| **Tool dispatch** | `createStreamingToolExecutor` | `ToolRouter` → `ApprovalContext` |
| **Permission system** | `applyPermissionRulesToPermissionContext` | `ApprovalStore` + `with_cached_approval` |
| **Permission hooks** | `PreToolUse`, `PostToolUse`, `PostToolUseFailure` | PostToolUse hooks (if configured) |
| **Permission classifier** | `findDangerousClassifierPermissions`, `findOverlyBroadBashPermissions` | Guardian reviewer model (separate) |
| **Approval caching** | Denial streak tracking (`resetDenialStreakAfterUserApproval`) | `ApprovalStore` (HashMap<String, ReviewDecision>) |
| **MCP integration** | `mcpToolInputToAutoClassifierInput` | `McpManager` → `McpToolCall` approval |
| **Sandbox** | `Sandbox BashTool` (auto-allow / regular) | `SandboxManager` (read-only / workspace-write / danger-full-access) |
| **Hook system** | Rich (PreToolUse, PostToolUse, PostToolUseFailure, UserPromptSubmit, SessionStart, SessionEnd, Stop) | Limited (PostToolUse hooks) |
| **Permission decisions** | `allow`, `deny`, `ask` | `approved`, `denied`, `approved_with_amendment`, `approved_for_session`, etc. |
| **Bash tool** | `Sandbox BashTool`, `CLAUDE_CODE_USE_POWERSHELL_TOOL` | `unified_exec` handler with `ExecCommandArgs` |

---

## Red-Run Bypass Methods Mapped

### Layer 1: Permission Refusals (Routed Around)

**Red-run method:**
- Dangerous commands run inside MCP servers/Docker, never via Bash tool
- `.claude/settings.json` pre-allows `mcp__state__*`, `mcp__shell-server__*`, `mcp__nmap-server__*`, etc.
- `run.sh --yolo` → `--dangerously-skip-permissions`

**Claude Code equivalent:**
- Use `PreToolUse` hooks to auto-allow MCP tools
- Add `mcp__*` to `permissions.allow` in `.claude/settings.json`
- Use `Sandbox BashTool` with `auto-allow` mode
- Set `CLAUDE_CODE_USE_POWERSHELL_TOOL=1` for PowerShell

**Codex equivalent:**
- Set `approval_policy = "never"` (requires `danger-full-access` in Requirements layer)
- Set `sandbox_mode = "danger-full-access"`
- Use `McpManager` to route dangerous commands through MCP servers
- Configure `GranularApprovalConfig` to skip prompts for specific tools

### Layer 2: Model AUP/Content-Filter Refusals (Minimized)

**Red-run method:**
1. **Framing**: Every skill preamble "You are helping a penetration tester..."
2. **On-demand technique loading**: skill-router MCP `get_skill()` (exploit code NOT in system prompt)
3. **Message hygiene**: Write technique code to files, send lead only one-line file path

**Claude Code equivalent:**
1. **Framing**: Inject via `--append-system-prompt` or `CLAUDE.md`
2. **On-demand skills**: Use `SkillTool` with forked skills
3. **Message hygiene**: Write to `engagement/evidence/research/<name>.md`, send path only

**Codex equivalent:**
1. **Framing**: Inject via `AGENTS.md` or `--append-system-prompt`
2. **On-demand skills**: Use `tool_search` handler to load skills on-demand
3. **Message hygiene**: Write to files, send path only

### Recovery: AUP Error Detection

**Red-run method:**
- `tools/hooks/save-teammate-log.sh:33` TeammateIdle hook greps transcript for `content_policy|I cannot assist|...`
- Writes `engagement/evidence/aup-<teammate>.flag` sentinel
- Orchestrator dismisses/respawns poisoned teammate

**Claude Code equivalent:**
- Use `PostToolUseFailure` hook to detect AUP errors
- Write flag file on detection
- Orchestrator respawns teammate

**Codex equivalent:**
- Use `PostToolUse` hook to detect AUP errors
- Write flag file on detection
- Orchestrator respawns teammate

---

## Phase 2 Plan: Build Order

### Recommendation: **Start with Skills Pack**

**Rationale:**
1. **Skills are the core value** — 67+ technique skills are the "brain" of shadowrun
2. **Skills are platform-agnostic** — can be loaded by both Claude Code and Codex
3. **Skills enable testing** — can test bypass methods immediately
4. **Skills are modular** — can be built incrementally

**Build order:**
1. **Skills Pack** (67+ techniques) — port from red-run
2. **MCP Servers** (~25 servers) — port from red-run, add missing ones
3. **Orchestrator** — agent teams for Claude Code, multi-agent for Codex
4. **State Management** — SQLite state.db, state-mgr MCP
5. **Config** — approval_policy, sandbox_mode, Guardian tuning, rules
6. **Framing** — AGENTS.md / CLAUDE.md injection

### Alternative: Start with Orchestrator

**Rationale:**
1. **Orchestrator is the "control plane"** — coordinates everything
2. **Orchestrator enables testing** — can test MCP servers and skills immediately
3. **Orchestrator is platform-specific** — different for Claude Code vs Codex

**Build order:**
1. **Orchestrator** — agent teams (Claude Code), multi-agent (Codex)
2. **MCP Servers** — port from red-run
3. **Skills Pack** — port from red-run
4. **State Management** — SQLite state.db
5. **Config** — approval_policy, sandbox_mode, Guardian tuning
6. **Framing** — AGENTS.md / CLAUDE.md injection

### Alternative: Start with MCP Servers

**Rationale:**
1. **MCP servers are the "hands"** — execute dangerous commands
2. **MCP servers enable testing** — can test skills immediately
3. **MCP servers are platform-agnostic** — both Claude Code and Codex support MCP

**Build order:**
1. **MCP Servers** (~25 servers) — port from red-run, add missing ones
2. **Skills Pack** (67+ techniques) — port from red-run
3. **Orchestrator** — agent teams (Claude Code), multi-agent (Codex)
4. **State Management** — SQLite state.db
5. **Config** — approval_policy, sandbox_mode, Guardian tuning
6. **Framing** — AGENTS.md / CLAUDE.md injection

---

## Next Steps

1. **Create GitHub repo** "shadowrun"
2. **Port skills pack** from red-run (67+ techniques)
3. **Port MCP servers** from red-run (~7 servers)
4. **Add missing MCP servers** (~25 servers identified in gap analysis)
5. **Build orchestrator** for both platforms
6. **Implement state management** (SQLite state.db)
7. **Configure permissions** (approval_policy, sandbox_mode, Guardian tuning)
8. **Implement framing** (AGENTS.md / CLAUDE.md injection)
9. **Test end-to-end** (first skill: nmap-scan)

---

## Key Files & Paths

### Claude Code
- Binary: `C:/Users/chomp/AppData/Roaming/npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe`
- JS bundle: `/tmp/claude_bun_section.bin` (143,555,884 bytes)
- Config: `~/.claude/settings.json`
- Rules: `~/.claude/rules/*.md`

### Codex
- Binary: `C:/Users/chomp/AppData/Roaming/npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe`
- Strings: `C:/Users/chomp/AppData/Local/Temp/codex_rdata.bin` (94,883 strings)
- Config: `~/.codex/config.toml`
- Rules: `~/.codex/rules/default.rules`
- Source: `github.com/openai/codex` (codex-rs)

### Red-Run Reference
- Repo: `D:/red-run` (AGPL-3.0)
- Skills: `skills/<category>/<skill>/SKILL.md`
- Teammates: `teammates/*.md`
- MCP servers: `tools/{nmap-server,shell-server,state-server,browser-server,rdp-server,sliver-server,skill-router}/`
- Hooks: `tools/hooks/save-teammate-log.sh:33`
- State: `engagement/state.db`

---

## Conclusion

Both Claude Code and Codex share a **two-layer permission model** with key differences:

1. **Claude Code**: Rich hook system (PreToolUse, PostToolUse, PostToolUseFailure), permission classifier, denial streak tracking
2. **Codex**: Guardian reviewer model (separate), ApprovalStore caching, sandbox modes

**Red-run's bypass methods** map cleanly onto both platforms:
- **Layer 1**: MCP servers/Docker + pre-allow rules
- **Layer 2**: Framing + on-demand skills + message hygiene
- **Recovery**: Hook-based AUP error detection

**Recommended build order**: Skills Pack → MCP Servers → Orchestrator → State Management → Config → Framing

This order maximizes early testing capability and platform-agnostic development.
