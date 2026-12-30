# Shadowrun OMP Plugin

Penetration testing and CTF skill library for OMP and Claude Code.

## Installation

### For OMP

1. Copy this plugin to your OMP plugins directory:
```bash
cp -r omp-plugin ~/.omp/plugins/cache/marketplaces/shadowrun/
```

2. Add to your marketplaces.json:
```json
{
  "name": "shadowrun",
  "sourceType": "local",
  "sourceUri": "path/to/shadowrun/omp-plugin",
  "catalogPath": "~/.omp/plugins/cache/marketplaces/shadowrun/marketplace.json",
  "addedAt": "2026-12-29T00:00:00.000Z",
  "updatedAt": "2026-12-29T00:00:00.000Z"
}
```

### For Claude Code

Use the install.sh script:
```bash
./install.sh
```

## Features

- 70+ penetration testing skills
- 7 MCP servers for scanning, shell management, state tracking
- Orchestrator for agent teams and subagents
- SQLite-based engagement state management

## Skills

Skills are served on-demand via the skill-router MCP server. Categories:
- Web application security (31 skills)
- Network reconnaissance (9 skills)
- Active Directory (15 skills)
- Credential attacks (1 skill)
- Evasion techniques (1 skill)
- Privilege escalation (11 skills)

## MCP Servers

- **skill-router**: Semantic skill discovery and loading
- **nmap-server**: Dockerized nmap scanning
- **shell-server**: TCP listener, reverse shell, local interactive process manager
- **state**: SQLite engagement state management
- **browser-server**: Headless browser automation
- **rdp-server**: Headless RDP automation
- **sliver-server**: Sliver C2 gRPC wrapper (optional)

## Usage

Invoke the orchestrator:
```
/shadowrun-ctf
```

Or load individual skills via the skill-router:
```
mcp__skill-router__get_skill(name="network-recon")
```

## Requirements

- [uv](https://docs.astral.sh/uv/) for Python dependency management
- Docker (for nmap-server and shell-server privileged mode)
- Playwright (for browser-server — Chromium installed automatically)

## License

AGPL-3.0