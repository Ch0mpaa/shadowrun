#!/usr/bin/env bash
# verify-shadowrun.sh — Verify shadowrun structure and completeness
set -euo pipefail

echo "=== Shadowrun Verification ==="
echo

# Count skills
SKILL_COUNT=$(find skills -name "SKILL.md" | wc -l)
echo "Skills: $SKILL_COUNT"

# Count MCP servers
MCP_SERVERS=$(find tools -name "server.py" | wc -l)
echo "MCP Servers: $MCP_SERVERS"

# Check critical files
echo
echo "Critical Files:"
for file in CLAUDE.md .mcp.json install.sh uninstall.sh; do
    if [ -f "$file" ]; then
        echo "  ✓ $file"
    else
        echo "  ✗ $file (MISSING)"
    fi
done

# Check skill categories
echo
echo "Skill Categories:"
for cat in web network ad credential evasion privesc; do
    COUNT=$(find "skills/$cat" -name "SKILL.md" 2>/dev/null | wc -l)
    echo "  $cat: $COUNT skills"
done

# Check orchestrators
echo
echo "Orchestrators:"
for orch in ctf legacy; do
    if [ -f "skills/$orch/SKILL.md" ]; then
        echo "  ✓ $orch"
    else
        echo "  ✗ $orch (MISSING)"
    fi
done

# Check MCP servers
echo
echo "MCP Servers:"
for server in skill-router nmap-server shell-server state-server browser-server rdp-server sliver-server; do
    if [ -f "tools/$server/server.py" ]; then
        echo "  ✓ $server"
    else
        echo "  ✗ $server (MISSING)"
    fi
done

# Check hooks
echo
echo "Hooks:"
for hook in event-watcher.sh save-agent-log.sh save-teammate-log.sh; do
    if [ -f "tools/hooks/$hook" ]; then
        echo "  ✓ $hook"
    else
        echo "  ✗ $hook (MISSING)"
    fi
done

# Check configuration
echo
echo "Configuration:"
if [ -f ".claude/settings.json" ]; then
    echo "  ✓ .claude/settings.json"
else
    echo "  ✗ .claude/settings.json (MISSING)"
fi

if [ -f ".mcp.json" ]; then
    echo "  ✓ .mcp.json"
else
    echo "  ✗ .mcp.json (MISSING)"
fi

echo
echo "=== Verification Complete ==="