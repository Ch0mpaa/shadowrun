#!/usr/bin/env bash
set -euo pipefail

# install-omp.sh — Install shadowrun as an OMP plugin
#
# Installs the shadowrun skill library as an OMP plugin with MCP servers
# for on-demand skill loading, privileged scanning, reverse shell management,
# and SQLite engagement state.
#
# Requires: uv (https://docs.astral.sh/uv/)

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
OMP_PLUGIN_DIR="${HOME}/.omp/plugins/cache/marketplaces/shadowrun"

echo "=== Shadowrun OMP Plugin Installation ==="
echo

# Check if uv is installed
if ! command -v uv &>/dev/null; then
    echo "Error: uv is not installed. Install it from https://docs.astral.sh/uv/"
    exit 1
fi

# Create OMP plugin directory
mkdir -p "${OMP_PLUGIN_DIR}"

# Copy plugin files
echo "Installing OMP plugin files..."
cp -r "${REPO_DIR}/omp-plugin/"* "${OMP_PLUGIN_DIR}/"

# Copy skills and tools
echo "Installing skills and tools..."
cp -r "${REPO_DIR}/skills" "${OMP_PLUGIN_DIR}/"
cp -r "${REPO_DIR}/tools" "${OMP_PLUGIN_DIR}/"

# Install MCP server dependencies
echo "Installing MCP server dependencies..."
for server in skill-router nmap-server shell-server state-server browser-server rdp-server; do
    if [ -d "${OMP_PLUGIN_DIR}/tools/${server}" ]; then
        echo "  Installing ${server}..."
        uv sync --directory "${OMP_PLUGIN_DIR}/tools/${server}" 2>/dev/null || true
    fi
done

# Index skills
echo "Indexing skills..."
if [ -f "${OMP_PLUGIN_DIR}/tools/skill-router/indexer.py" ]; then
    uv run --directory "${OMP_PLUGIN_DIR}/tools/skill-router" python indexer.py 2>/dev/null || true
fi

# Build Docker images
if command -v docker &>/dev/null && docker info &>/dev/null 2>&1; then
    echo "Building Docker images..."
    if [ -f "${OMP_PLUGIN_DIR}/tools/nmap-server/Dockerfile" ]; then
        docker build -t shadowrun-nmap:latest "${OMP_PLUGIN_DIR}/tools/nmap-server/" 2>/dev/null || true
    fi
    if [ -f "${OMP_PLUGIN_DIR}/tools/shell-server/Dockerfile" ]; then
        docker build -t shadowrun-shell:latest "${OMP_PLUGIN_DIR}/tools/shell-server/" 2>/dev/null || true
    fi
fi

# Install Playwright for browser-server
echo "Installing Playwright..."
uv run --directory "${OMP_PLUGIN_DIR}/tools/browser-server" playwright install chromium 2>/dev/null || true

echo
echo "=== Installation Complete ==="
echo
echo "Shadowrun OMP plugin installed to: ${OMP_PLUGIN_DIR}"
echo
echo "To use shadowrun in OMP:"
echo "1. Add the plugin to your marketplaces.json"
echo "2. Restart OMP"
echo "3. Invoke /shadowrun-ctf to start an engagement"
echo
echo "Or load individual skills via the skill-router:"
echo "mcp__skill-router__get_skill(name=\"network-recon\")"