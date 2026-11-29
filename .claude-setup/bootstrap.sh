#!/usr/bin/env bash
# bootstrap.sh: full personal Claude setup for a fresh cloud session. Safe to re-run.
# 1) apt pipx  2) the manifest installer (all packs)  3) fallbacks for the tools it cannot install here
#    (brew-only tools via the Go module proxy / PyPI; GitHub release downloads are blocked in cloud sessions).
here="$(cd "$(dirname "$0")" && pwd)"
export PATH="$PATH:/root/.local/bin:/usr/local/go/bin:/root/.cargo/bin"
if ! command -v pipx >/dev/null 2>&1 && command -v apt-get >/dev/null 2>&1; then
  apt-get update -qq >/dev/null 2>&1; apt-get install -y -qq pipx >/dev/null 2>&1 || pip install -q pipx >/dev/null 2>&1
fi
SETUP_PACKS="${SETUP_PACKS:-all}" bash "$here/claude-setup.sh" "$here/CLAUDE-HOW-TO-WORK-WITH-ME.md" || true
CHROMEDRIVER_SKIP_DOWNLOAD=true npm install -g @axe-core/cli >/dev/null 2>&1 || true
command -v hadolint >/dev/null 2>&1 || pipx install hadolint-py >/dev/null 2>&1 || true
if command -v go >/dev/null 2>&1; then
  export GOBIN=/usr/local/bin GOFLAGS=-mod=mod
  gi() { command -v "$1" >/dev/null 2>&1 || go install "$2" >/dev/null 2>&1 && echo "[bootstrap] $1" || echo "[bootstrap] FAILED $1"; }
  gi actionlint github.com/rhysd/actionlint/cmd/actionlint@latest
  gi gitleaks github.com/zricethezav/gitleaks/v8@latest
  gi pinact github.com/suzuki-shunsuke/pinact/v3/cmd/pinact@latest
  gi osv-scanner github.com/google/osv-scanner/v2/cmd/osv-scanner@latest
  gi syft github.com/anchore/syft/cmd/syft@latest
  gi grype github.com/anchore/grype/cmd/grype@latest
  gi trivy github.com/aquasecurity/trivy/cmd/trivy@latest
  if ! command -v trufflehog >/dev/null 2>&1; then   # has replace directives, so build from the module source
    t=$(mktemp -d); dir=$(go mod download -json github.com/trufflesecurity/trufflehog/v3@latest 2>/dev/null | python3 -I -c 'import json,sys;print(json.load(sys.stdin)["Dir"])')
    [ -n "$dir" ] && cp -r "$dir"/. "$t"/ && chmod -R u+w "$t" && (cd "$t" && go build -o /usr/local/bin/trufflehog . >/dev/null 2>&1) && echo "[bootstrap] trufflehog" || echo "[bootstrap] FAILED trufflehog"
    rm -rf "$t"
  fi
fi
exit 0
