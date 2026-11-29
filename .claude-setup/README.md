# .claude-setup

Personal Claude Code configuration, applied by the cloud environment's setup script on every new session:

    bash .claude-setup/bootstrap.sh

`bootstrap.sh` installs pipx, runs `claude-setup.sh` with all packs, then installs the tools the cloud image cannot get
from Homebrew or GitHub releases (via the Go module proxy and PyPI). Safe to re-run. Not part of the payroll application.
