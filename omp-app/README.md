# Shadowrun Custom OMP Application

A custom OMP application that bundles shadowrun skills, MCP servers, and configuration into a standalone pentesting platform.

## Overview

Similar to how red-run's install script sets up Claude Code with pentesting capabilities, this custom OMP application bundles shadowrun into a standalone application using the OMP SDK (`@earendil-works/pi-coding-agent`).

## What It Does

The custom OMP application:
- **Bundles shadowrun skills** — All 70+ pentesting skills are loaded into the session
- **Configures MCP servers** — skill-router, nmap-server, shell-server, state-server, browser-server, rdp-server
- **Custom system prompt** — Pre-configured with shadowrun framing and authorization context
- **Standalone application** — Runs independently of the main OMP installation

## Installation

```bash
./install-shadowrun-app.sh
```

This script:
1. Creates `~/.local/share/shadowrun-app/`
2. Copies application files
3. Installs dependencies with `bun install`
4. Creates a launcher script at `~/.local/share/shadowrun-app/shadowrun`

## Usage

```bash
# Add to PATH
export PATH="$PATH:~/.local/share/shadowrun-app"

# Start the application
shadowrun
```

Or run directly:
```bash
~/.local/share/shadowrun-app/shadowrun
```

## Architecture

```
shadowrun-app/
├── shadowrun-app.ts      # Main application entry point
├── package.json          # Dependencies
└── shadowrun            # Launcher script
```

The application uses the OMP SDK to:
1. Create a custom session with shadowrun skills loaded
2. Configure MCP servers for on-demand skill loading
3. Set up the engagement state database
4. Provide a custom system prompt with shadowrun framing

## Comparison to Red-Run

| Feature | Red-Run | Shadowrun OMP App |
|---------|---------|-------------------|
| Platform | Claude Code | OMP |
| Installation | `./install.sh` | `./install-shadowrun-app.sh` |
| Skills | `~/.claude/skills/` | Bundled in app |
| MCP Servers | `~/.claude/settings.json` | Configured in app |
| Launch | `claude` command | `shadowrun` command |
| Customization | Plugin system | OMP SDK |

## Development

To modify the application:

```bash
cd ~/.local/share/shadowrun-app
# Edit shadowrun-app.ts
# Restart the application
```

## Requirements

- **bun** — JavaScript runtime (https://bun.sh/)
- **uv** — Python package manager (for MCP servers)
- **Docker** — For nmap and shell servers (optional)

## Files

- `shadowrun-app.ts` — Main application entry point
- `package.json` — Dependencies and scripts
- `install-shadowrun-app.sh` — Installation script
- `shadowrun` — Launcher script (created by install)