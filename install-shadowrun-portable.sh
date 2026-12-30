#!/usr/bin/env bash
set -euo pipefail

# install-shadowrun-portable.sh — Install shadowrun as a portable OMP application
#
# Creates a completely portable shadowrun application that doesn't touch the
# stock OMP installation. Everything is self-contained in the installation directory.
#
# Requires: bun (https://bun.sh/)

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"

# Determine home directory (cross-platform)
if [[ -n "${SHADOWRUN_PORTABLE_DIR:-}" ]]; then
    PORTABLE_DIR="${SHADOWRUN_PORTABLE_DIR}"
elif [[ -n "${HOME:-}" ]]; then
    PORTABLE_DIR="${HOME}/.shadowrun-portable"
elif [[ -n "${USERPROFILE:-}" ]]; then
    PORTABLE_DIR="${USERPROFILE}/.shadowrun-portable"
else
    PORTABLE_DIR="${REPO_DIR}/.shadowrun-portable"
fi

echo "=== Shadowrun Portable OMP Application Installation ==="
echo

# Check if bun is installed
if ! command -v bun &>/dev/null; then
    echo "Error: bun is not installed. Install it from https://bun.sh/"
    exit 1
fi

# Create portable directory
mkdir -p "${PORTABLE_DIR}"

echo "Installing to: ${PORTABLE_DIR}"
echo

# Copy application files (exclude dev node_modules)
echo "Installing application files..."
for f in "${REPO_DIR}"/omp-app/*; do
    base="$(basename "$f")"
    [[ "$base" == "node_modules" ]] && continue
    cp -r "$f" "${PORTABLE_DIR}/"
done

# Copy skills pack
echo "Installing skills pack..."
rm -rf "${PORTABLE_DIR}/skills"
cp -r "${REPO_DIR}/skills" "${PORTABLE_DIR}/skills"

# Copy documentation
echo "Installing documentation..."
cp "${REPO_DIR}"/ENHANCEMENT_SUMMARY.md "${PORTABLE_DIR}/" 2>/dev/null || true
cp "${REPO_DIR}"/PROMPT_INTELLIGENCE.md "${PORTABLE_DIR}/" 2>/dev/null || true
cp "${REPO_DIR}"/GUARDRAIL_BYPASS_ANALYSIS.md "${PORTABLE_DIR}/" 2>/dev/null || true
cp "${REPO_DIR}"/SYSTEM_PROMPT_ANALYSIS.md "${PORTABLE_DIR}/" 2>/dev/null || true

# Install dependencies
echo "Installing dependencies..."
cd "${PORTABLE_DIR}"
bun install

# Create launcher script
echo "Creating launcher script..."
cat > "${PORTABLE_DIR}/shadowrun" << 'EOF'
#!/usr/bin/env bash
cd "$(dirname "$0")"
bun run shadowrun-app.ts "$@"
EOF
chmod +x "${PORTABLE_DIR}/shadowrun"

# Create portable config
echo "Creating portable configuration..."
cat > "${PORTABLE_DIR}/.shadowrun-config" << EOF
# Shadowrun Portable Configuration
# This directory is completely self-contained and doesn't touch the stock OMP installation.

PORTABLE_DIR="${PORTABLE_DIR}"
SKILLS_DIR="${PORTABLE_DIR}/skills"
STOCK_OMP="${USERPROFILE:-${HOME}}/AppData/Local/omp/omp.exe"  # Windows path, adjust for other OS

# The stock OMP installation is at: ${USERPROFILE:-${HOME}}/AppData/Local/omp/
# This portable version is at: ${PORTABLE_DIR}
# They are completely independent.
EOF

echo
echo "=== Installation Complete ==="
echo
echo "Shadowrun portable OMP application installed to: ${PORTABLE_DIR}"
echo "Skills pack installed to: ${PORTABLE_DIR}/skills"
echo
echo "To start the application:"
echo "  ${PORTABLE_DIR}/shadowrun"
echo
echo "Or add to PATH and run:"
echo "  export PATH=\"\$PATH:${PORTABLE_DIR}\""
echo "  shadowrun"
echo
echo "This portable version is completely independent of the stock OMP installation."
echo "Stock OMP location: ${USERPROFILE:-${HOME}}/AppData/Local/omp/"
echo "Portable version location: ${PORTABLE_DIR}"
