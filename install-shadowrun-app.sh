#!/usr/bin/env bash
set -euo pipefail

# install-shadowrun-app.sh — Install shadowrun as a custom OMP application
#
# Creates a custom OMP application that bundles shadowrun skills, MCP servers,
# and configuration. Similar to how red-run's install script sets up Claude Code.
#
# Requires: bun (https://bun.sh/)

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="${HOME}/.local/share/shadowrun-app"

echo "=== Shadowrun Custom OMP Application Installation ==="
echo

# Check if bun is installed
if ! command -v bun &>/dev/null; then
    echo "Error: bun is not installed. Install it from https://bun.sh/"
    exit 1
fi

# Create application directory
mkdir -p "${APP_DIR}"

# Copy application files (exclude dev node_modules)
echo "Installing application files..."
for f in "${REPO_DIR}"/omp-app/*; do
    base="$(basename "$f")"
    [[ "$base" == "node_modules" ]] && continue
    cp -r "$f" "${APP_DIR}/"
done

# Copy skills pack next to the app (app resolves ./skills in installed layout)
echo "Installing skills pack..."
rm -rf "${APP_DIR}/skills"
cp -r "${REPO_DIR}/skills" "${APP_DIR}/skills"

# Install dependencies
echo "Installing dependencies..."
cd "${APP_DIR}"
bun install

# Create launcher script
echo "Creating launcher script..."
cat > "${APP_DIR}/shadowrun" << 'EOF'
#!/usr/bin/env bash
cd "$(dirname "$0")"
bun run shadowrun-app.ts "$@"
EOF
chmod +x "${APP_DIR}/shadowrun"

# Add to PATH if not already there
if [[ ":$PATH:" != *":${APP_DIR}:"* ]]; then
    echo
    echo "Add ${APP_DIR} to your PATH to use the 'shadowrun' command:"
    echo "  export PATH=\"\$PATH:${APP_DIR}\""
fi

echo
echo "=== Installation Complete ==="
echo
echo "Shadowrun custom OMP application installed to: ${APP_DIR}"
echo "Skills pack installed to: ${APP_DIR}/skills"
echo
echo "To start the application:"
echo "  ${APP_DIR}/shadowrun"
echo
echo "Or add to PATH and run:"
echo "  shadowrun"