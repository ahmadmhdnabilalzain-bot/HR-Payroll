#!/usr/bin/env bash
# claude-setup.sh  (extracted from CLAUDE-HOW-TO-WORK-WITH-ME.md; safe to re-run)
# usage: bash claude-setup.sh [--list] [path/to/CLAUDE-HOW-TO-WORK-WITH-ME.md]
# env:   SETUP_PACKS=all (default) or e.g. core,coding,fullstack,mobile,security,design,3d,motion,marketing,seo,ads,library,media,gen,creative,research,ai-apps,ship,tools
#        SETUP_SKIP_PLUGINS=1  SETUP_SKIP_REPOS=1  SETUP_SKIP_TOOLS=1  SETUP_JOBS=8
# Manifest line types:
#   pack <name>                               entries below belong to this pack
#   marketplace <owner/repo>                  plugin marketplace
#   plugin <name>@<marketplace>               plugin from a marketplace
#   skills-repo <owner/repo> <subdir> [a,b]   copy skill folders (all, or only the named ones) to ~/.claude/skills
#   skill-dir <owner/repo> <subdir|.> <name>  one skill whose SKILL.md is at the repo root (.) or in a subdir; copied to ~/.claude/skills/<name>
#   repo <owner/repo>                         shallow clone for reference into ~/.claude/vendor
#   mcp <name> <command...>                   keyless MCP server, user scope (needs the command, e.g. uvx, npx)
#   npm <package> | pipx <package>            CLI tools (skipped if npm/pipx is missing)
#   pylib <package>                           Python library into the private env ~/.claude/pyenv
#   sys <apt-name>[=<brew-name>]              system package via apt-get (root) or brew; else printed as a manual step
#   brew <formula>                            Homebrew-only tool (no trustworthy apt/npm/pip route); skipped with a MANUAL note if brew is missing

MANIFEST=$(cat <<'MANIFEST_END'
# ======================= core: Anthropic official =======================
pack core
marketplace anthropics/skills
marketplace anthropics/knowledge-work-plugins
marketplace anthropics/claude-plugins-official
plugin document-skills@anthropic-agent-skills
plugin example-skills@anthropic-agent-skills
plugin academy-guide@anthropic-agent-skills
plugin sales@knowledge-work-plugins
plugin finance@knowledge-work-plugins
plugin legal@knowledge-work-plugins
plugin customer-support@knowledge-work-plugins
plugin human-resources@knowledge-work-plugins
plugin operations@knowledge-work-plugins
plugin bio-research@knowledge-work-plugins
plugin enterprise-search@knowledge-work-plugins
plugin commit-commands@claude-plugins-official
plugin feature-dev@claude-plugins-official
plugin plugin-dev@claude-plugins-official
plugin hookify@claude-plugins-official
plugin pr-review-toolkit@claude-plugins-official
plugin code-simplifier@claude-plugins-official
plugin security-guidance@claude-plugins-official
plugin claude-md-management@claude-plugins-official
plugin agent-sdk-dev@claude-plugins-official
plugin context7@claude-plugins-official
plugin claude-code-setup@claude-plugins-official
plugin playwright@claude-plugins-official
skills-repo anthropics/launch-your-agent .claude/skills
repo anthropics/claude-code-playground
repo anthropics/claude-quickstarts
repo anthropics/prompt-eng-interactive-tutorial

# ======================= library: useful free skills from Claude's own marketplaces =======================
# NOTE: several of these plugins also bundle connectors (Slack, Notion, Figma, Canva, Ahrefs, ...) that need a login. Ignore/decline those; the skills work without them.
pack library
marketplace anthropics/knowledge-work-plugins
marketplace anthropics/claude-plugins-official
plugin marketing@knowledge-work-plugins
plugin design@knowledge-work-plugins
plugin engineering@knowledge-work-plugins
plugin product-management@knowledge-work-plugins
plugin data@knowledge-work-plugins
plugin productivity@knowledge-work-plugins
plugin searchfit-seo@knowledge-work-plugins
plugin pdf-viewer@knowledge-work-plugins
plugin playground@claude-plugins-official
plugin duckdb-skills@claude-plugins-official
plugin code-review@claude-plugins-official
plugin session-report@claude-plugins-official

# ======================= coding: workflow and engineering =======================
pack coding
marketplace anthropics/claude-plugins-official
plugin superpowers@claude-plugins-official
marketplace addyosmani/agent-skills
plugin agent-skills@addy-agent-skills
marketplace google/elephant-goldfish-model
plugin egm@egm
marketplace Jakeschincariol/arena-skill
plugin arena-skill@arena-skill
marketplace wshobson/agents
plugin database-design@claude-code-workflows
plugin block-no-verify@claude-code-workflows
plugin comprehensive-review@claude-code-workflows
plugin debugging-toolkit@claude-code-workflows
plugin git-pr-workflows@claude-code-workflows
plugin shell-scripting@claude-code-workflows
plugin code-documentation@claude-code-workflows
plugin unit-testing@claude-code-workflows
skills-repo mattpocock/skills skills/engineering grill-with-docs,domain-modeling,codebase-design,improve-codebase-architecture,to-spec,to-tickets,retro

# ======================= security =======================
pack security
marketplace trailofbits/skills
plugin insecure-defaults@trailofbits
plugin supply-chain-risk-auditor@trailofbits
plugin differential-review@trailofbits
plugin property-based-testing@trailofbits
plugin sharp-edges@trailofbits
plugin git-cleanup@trailofbits
plugin static-analysis@trailofbits
plugin agentic-actions-auditor@trailofbits
plugin semgrep-rule-creator@trailofbits
plugin fp-check@trailofbits
marketplace anthropics/claude-plugins-official
plugin claude-security@claude-plugins-official
marketplace agamm/claude-code-owasp
plugin owasp-security@agamm
marketplace supabase/agent-skills
plugin supabase@supabase-agent-skills
marketplace kenryu42/claude-code-safety-net
plugin cc-safety-net@cc-safety-net-dev
marketplace wshobson/agents
plugin security-scanning@claude-code-workflows
plugin dependency-management@claude-code-workflows

# ======================= design: web, app, mobile =======================
pack design
marketplace pbakaus/impeccable
plugin impeccable@impeccable
marketplace heydamir/unslop
plugin unslop@heydamir
marketplace ChromeDevTools/chrome-devtools-mcp
plugin chrome-devtools-mcp@chrome-devtools-plugins
marketplace addyosmani/web-quality-skills
plugin web-quality-skills@addy-web-quality-skills
marketplace anthropics/claude-plugins-official
plugin expo@claude-plugins-official
marketplace android/skills
plugin android-skills@android-skills
marketplace twostraws/SwiftUI-Agent-Skill
plugin swiftui-pro@swiftui-agent-skill
skills-repo emilkowalski/skills skills
skills-repo vercel-labs/agent-skills skills react-best-practices,web-design-guidelines,composition-patterns,react-native-skills,react-view-transitions
marketplace dembrandt/dembrandt-skills
plugin dembrandt@dembrandt
marketplace ckryptickunal/OpenDesigner
plugin opendesigner@opendesigner
skill-dir funboy322/avoid-ai-design . avoid-ai-design
skill-dir PyModel/css-pro-tips . css-protips
repo VoltAgent/awesome-design-md

# ======================= motion: animation and video code =======================
pack motion
marketplace greensock/gsap-skills
plugin gsap-skills@gsap-skills
marketplace Yusuke710/manim-skill
plugin manim-skill@manim-skill
marketplace anthropics/claude-plugins-official
plugin hyperframes@claude-plugins-official
skills-repo remotion-dev/skills skills

# ======================= marketing and copy =======================
pack marketing
marketplace coreyhaines31/marketingskills
plugin marketing-skills@marketingskills
marketplace blader/humanizer
plugin humanizer@humanizer
marketplace AgriciDaniel/claude-seo
plugin claude-seo@agricidaniel-claude-seo

# ======================= media: seeing, watching, hearing, reading =======================
pack media
marketplace bradautomates/claude-video
plugin watch@claude-video
mcp youtube-transcript uvx --from git+https://github.com/jkawamoto/mcp-youtube-transcript mcp-youtube-transcript
sys ffmpeg
sys imagemagick
sys tesseract-ocr=tesseract
sys ocrmypdf
sys libimage-exiftool-perl=exiftool
sys poppler-utils=poppler
pipx yt-dlp
pipx scenedetect
pylib faster-whisper
pylib librosa
pylib Pillow

# ======================= creative: social, video editing, brand, diagrams, audio =======================
pack creative
marketplace MakeMyClip/editor
plugin makemyclip-editor@makemyclip
marketplace gnawbit/tabretake
plugin tabretake@tabretake
marketplace kaankiziltug/logo-design-skill
plugin logo-design@logo-design-skill
skills-repo WH-2099/mermaid-skill .claude/skills
skill-dir tt-a1i/archify archify archify
marketplace cathrynlavery/diagram-design
plugin diagram-design@diagram-design
mcp excalidraw npx -y mcp-excalidraw-server
pipx rembg[cpu,cli]

# ======================= fullstack: frontend, backend, data and testing =======================
pack fullstack
marketplace wshobson/agents
plugin backend-development@claude-code-workflows
plugin javascript-typescript@claude-code-workflows
plugin python-development@claude-code-workflows
plugin developer-essentials@claude-code-workflows
plugin accessibility-compliance@claude-code-workflows
marketplace grafana/skills
plugin grafana-k6@grafana-skills
skills-repo vercel/next.js skills next-dev-loop,next-cache-components-optimizer,next-bundle-optimizer
skills-repo shadcn-ui/ui skills shadcn
skills-repo antfu/skills skills vitest,vite,pnpm
skills-repo prisma/skills . prisma-orm-setup,prisma-client-api,prisma-cli
skills-repo petrkindlmann/qa-skills skills playwright-automation,api-testing,visual-testing,test-reliability,mobile-testing,accessibility-testing,unit-testing,release-readiness

# ======================= mobile: Flutter, React Native, Kotlin Multiplatform, mobile testing =======================
pack mobile
marketplace flutter/agent-plugins
plugin dart-flutter@dart-flutter
marketplace Meet-Miyani/compose-skill
plugin compose-kit@compose-kit
marketplace callstackincubator/agent-skills
plugin building-react-native-apps@callstack-agent-skills
plugin testing-react-native-apps@callstack-agent-skills
skills-repo petrkindlmann/qa-skills skills mobile-testing

# ======================= 3d: Three.js, WebGPU, shaders =======================
pack 3d
skills-repo CloudAI-X/threejs-skills skills
skills-repo Moh4696/open-3d-skills skills threejs-scene,exploded-view,site-check,frame-capture
marketplace gokayfem/shader-skills
plugin shader-skills@shader-skills

# ======================= ai-apps: building LLM-powered apps =======================
pack ai-apps
marketplace wshobson/agents
plugin llm-application-dev@claude-code-workflows

# ======================= ship: going live (CI, payments, email, monitoring) =======================
pack ship
marketplace wshobson/agents
plugin cicd-automation@claude-code-workflows
plugin observability-monitoring@claude-code-workflows
plugin payment-processing@claude-code-workflows
skills-repo stripe/ai skills stripe-best-practices
skills-repo resend/resend-skills skills react-email,email-best-practices

# ======================= gen: local audio/voice tooling (CPU-friendly) =======================
pack gen
pylib pedalboard
pylib kokoro-onnx
pylib soundfile

# ======================= seo: search and AI-search (GEO) =======================
# claude-seo, marketing-skills and searchfit-seo (other packs) are the base; these add a live-site auditor, deeper GEO, a blog workflow and content monitoring.
pack seo
marketplace AgriciDaniel/claude-seo
plugin claude-seo@agricidaniel-claude-seo
marketplace anthropics/knowledge-work-plugins
plugin searchfit-seo@knowledge-work-plugins
marketplace Auriti-Labs/geo-optimizer-skill
plugin geo-optimizer@geoready
marketplace AgriciDaniel/claude-blog
plugin claude-blog@agricidaniel-blog
marketplace wshobson/agents
plugin seo-analysis-monitoring@claude-code-workflows
skills-repo umutxyp/Seo-Promt-Master .claude/skills seo-audit

# ======================= ads: Meta (Facebook/Instagram) and paid social, from exported data =======================
# No ad-account login needed. Live-account connectors (adspirer, Pipeboard, Meta's Ads MCP) are deliberately NOT here.
pack ads
marketplace AgriciDaniel/claude-ads
plugin claude-ads@ai-marketing-hub-claude-ads
skill-dir 7ussamninja/ben-heath-meta-ads . ben-heath-meta-ads
skill-dir mathiaschu/meta-ads-analyzer skill meta-ads-analyzer

# ======================= research: how agents browse and gather information =======================
pack research
mcp fetch uvx mcp-server-fetch
mcp ddg-search uvx duckduckgo-mcp-server
pipx trafilatura
pipx markitdown

# ======================= tools: CLIs the ship-it pipeline uses =======================
pack tools
npm lefthook
npm @commitlint/cli
npm @commitlint/config-conventional
npm git-cliff
npm @axe-core/cli
npm lighthouse
sys shellcheck
brew gitleaks
brew trufflehog
brew osv-scanner
brew trivy
brew syft
brew grype
brew actionlint
brew pinact
brew hadolint
npm knip
npm squawk-cli
pipx semgrep
pipx zizmor
pipx checkov
pipx pip-audit

# ======================= OPTIONAL (remove the leading "# " to enable) =======================
# marketplace Fission-AI/OpenSpec           # lighter spec-driven workflow; init per repo with: openspec init --tools claude
# npm @fission-ai/openspec
# marketplace thedotmack/claude-mem         # cross-session memory (spends model tokens; try on one project first). NOT cmem-pro
# plugin claude-mem@thedotmack
# marketplace DeusData/codebase-memory-mcp  # code knowledge graph for large repos
# plugin codebase-memory@codebase-memory
# marketplace cdmx-in/security-review       # tiny vendor; orchestrates many scanners; read before use
# plugin security-audit@cdmx-security
# marketplace mvanhorn/last30days-skill     # trend research; some sources need keys/cookies, decline those
# plugin last30days@last30days-skill
# marketplace appeeky/aso-skills            # app store listing skills; skip its paid Appeeky MCP
# plugin aso-skills@aso-skills
# marketplace Moh4696/open-3d-skills        # three.js / 3D; skip its "AI motion assets" skill (may be paid)
# plugin open-3d-skills@open-3d-skills
# marketplace Nutlope/hallmark              # alternative to impeccable; do not run both
# plugin hallmark@hallmark
# marketplace JuneYaooo/rea-video           # video reverse-engineering; needs ffmpeg + Python 3.10+
# plugin rea-video@rea-video
# marketplace sweetcornna/free-search-mcp   # keyless search + scholarly checks; young repo, read the skills first
# plugin free-search@free-search-mcp
# marketplace threerocks/article2media      # article to social cards/long images/voiceover; Chinese README; needs Node 22 + Chrome; skip its keyed illustration step
# plugin article2media@article2media
# plugin modern-web-guidance@claude-plugins-official   # license not verified
# plugin ralph-loop@claude-plugins-official            # self-iterating build loops; token-hungry
# plugin explanatory-output-style@claude-plugins-official
# marketplace qybaihe/bla                   # hardens shipped client-side build output against AI cloning; ONLY this exact repo (many copycats). Back up, then run your tests after --apply
# plugin bla@bla
# marketplace leopard627/fire-your-seo-agency  # SEO/GEO audit-and-fix plus a content publish-gate pipeline
# plugin fire-your-seo-agency@fire-your-seo-agency
# plugin seo-content-creation@claude-code-workflows    # overlaps claude-seo; needs marketplace wshobson/agents
# npm site-audit-seo                        # Lighthouse on every page of a site; AGPL-3.0, needs Chrome
# (siteone-crawler: local Screaming-Frog-style crawler, MIT; install per its README: brew install janreges/tap/siteone-crawler)
# (raea: source-available video/3D renderer; its installer pipes a script to sh and writes into ~/.claude/skills, so read it first: https://raea.io/install)
# marketplace promptfoo/promptfoo          # LLM evals + red-team scans; evals call a model so need YOUR OWN key at runtime; its --remote red-team mode sends data to promptfoo servers
# plugin promptfoo@promptfoo
# plugin frontend-mobile-security@claude-code-workflows  # XSS/CSRF/CSP/mobile secure storage; contents not read
# marketplace bitjaru/styleseed             # design workflows with a rendered-evidence gate; overlaps impeccable; try only after dembrandt/opendesigner
# plugin styleseed@styleseed
# (arvindrk/extract-design-system: lighter alternative to dembrandt's site extraction; skip if you keep dembrandt)
# marketplace LukasNiessen/kubernetes-skill # only if you run Kubernetes
# plugin kubernetes-skill@kubernetes-skill
# marketplace ollygarden/opentelemetry-agent-skills   # OpenTelemetry instrumentation; install per-language skills, e.g. plugin otel-js@opentelemetry-agent-skills
# marketplace greenstevester/fastlane-skill # iOS release automation; macOS + Xcode; uploading needs an Apple Developer account
# plugin setup-fastlane@fastlane-skill
# marketplace ahujasid/blender-mcp          # drives a local Blender (MCP); also: uvx mcp-for-blender install-addon; avoid its keyed Meshy/Tripo/Sketchfab features; set DISABLE_TELEMETRY=true
# plugin mcp-for-blender@mcp-for-blender
# marketplace viettranx/3dviz-pro-max       # 3D explainer method skill (Three.js + Blender); overlaps the 3d pack
# plugin 3dviz-pro-max@3dviz-pro-max
# npm @playwright/cli                       # token-efficient Playwright; then run: playwright-cli install --skills
# pipx agentseal                            # scans your installed skills/MCP configs for poisoning (guard); FSL licence, source-available
# pylib piper-tts                           # lighter local TTS; check each voice's licence
# (stable-diffusion.cpp: local image generation on CPU, slow; use only ungated model weights. Install per its README)
# (mjmirza/app-store-compliance: 125 store-rejection patterns; custom licence free under $20M revenue; read install.sh first)
# (RevenueCat/play-billing-skills: Android subscription guidance; clone and read scripts/install-skills.sh first)
# pipx docling                              # heavy (pulls ML libraries): PDF layout/tables/OCR to markdown
# pipx agent-voice                          # local Kokoro text-to-speech; then run: agent-voice setup (model download)
# pylib essentia                            # AGPL; key/BPM analysis; Linux wheels only
# npm ccusage                               # token/cost reports from local logs
# npm ccstatusline                          # then run it once to configure your statusline
# npm svgo                                  # SVG optimizer

# ---- add new items above this line, inside the right pack ----
MANIFEST_END
)

JOBS="${SETUP_JOBS:-8}"; VENDOR="$HOME/.claude/vendor"; SKILLS="$HOME/.claude/skills"; PYENV="$HOME/.claude/pyenv"
mkdir -p "$HOME/.claude"; LOG="${SETUP_LOG:-$HOME/.claude/setup.log}"; FAILS="$(mktemp)"; : > "$LOG"
log()  { echo "[setup] $*"; }
fail() { echo "[setup] FAILED: $* (details: $LOG)" >&2; echo "$*" >> "$FAILS"; }
entries() { printf '%s\n' "$MANIFEST" | sed -e 's/#.*$//' -e '/^[[:space:]]*$/d' | awk -v want="${SETUP_PACKS:-all}" 'BEGIN{n=split(want,w,",");for(i=1;i<=n;i++)ok[w[i]]=1} $1=="pack"{cur=$2;next} ok["all"]||ok[cur]||cur==""{print}'; }
[ "${1:-}" = "--list" ] && { entries; exit 0; }

MD=""; for a in "$@"; do [ -f "$a" ] && MD="$a"; done
[ -z "$MD" ] && for c in ./CLAUDE-HOW-TO-WORK-WITH-ME.md "$(dirname "$0")/CLAUDE-HOW-TO-WORK-WITH-ME.md"; do [ -f "$c" ] && MD="$c" && break; done

extract_block() {  # extract_block <NAME> <outfile>
  awk -v b="<!-- BEGIN $1 -->" -v e="<!-- END $1 -->" '$0==b{f=1;next} $0==e{f=0} f' "$MD" > "$2"; [ -s "$2" ]; }

apply_md_blocks() {
  [ -n "$MD" ] || { log "md file not found: skipping rules/guides (pass its path as an argument)"; return; }
  local tgt="$HOME/.claude/CLAUDE.md" tmp; tmp=$(mktemp)
  if extract_block RULES "$tmp.rules"; then
    mkdir -p "$HOME/.claude"; touch "$tgt"
    awk '/^<!-- BEGIN my-claude-rules -->$/{s=1} !s{print} /^<!-- END my-claude-rules -->$/{s=0}' "$tgt" > "$tmp"
    { cat "$tmp"; echo "<!-- BEGIN my-claude-rules -->"; cat "$tmp.rules"; echo "<!-- END my-claude-rules -->"; } > "$tgt"
    log "rules merged into $tgt"
  else fail "no RULES block in $MD"; fi
  mkdir -p "$HOME/.claude/my-checklists"
  extract_block CHECKLIST "$HOME/.claude/my-checklists/prelaunch-audit.md" && log "checklist saved" || fail "no CHECKLIST block"
  extract_block PIPELINE "$HOME/.claude/my-checklists/ship-it-pipeline.md" && log "pipeline saved" || fail "no PIPELINE block"
  extract_block MEDIA "$HOME/.claude/my-checklists/media-recipes.md" && log "media recipes saved" || fail "no MEDIA block"
  extract_block ADS "$HOME/.claude/my-checklists/meta-ads-workflow.md" && log "meta ads workflow saved" || fail "no ADS block"
  extract_block BUILD "$HOME/.claude/my-checklists/big-project-playbook.md" && log "big-project playbook saved" || fail "no BUILD block"
  extract_block FUNDAMENTALS "$HOME/.claude/my-checklists/engineering-fundamentals.md" && log "engineering fundamentals saved" || fail "no FUNDAMENTALS block"
  extract_block UXLAWS "$HOME/.claude/my-checklists/ux-laws.md" && log "ux laws saved" || fail "no UXLAWS block"
  rm -f "$tmp" "$tmp.rules"
}

clone_one() {  # clone_one <owner/repo> [subdir]  (with a subdir, only that folder is fetched: sparse clone, good for huge repos)
  local r="$1" sub="${2:-.}"; local d="$VENDOR/${r//\//__}"
  if [ -d "$d/.git" ]; then
    [ "$sub" != . ] && git -C "$d" sparse-checkout add "$sub" </dev/null >>"$LOG" 2>&1
    return 0
  fi
  if [ "$sub" = . ]; then
    git clone --depth 1 --quiet "https://github.com/$r.git" "$d" 2>>"$LOG" </dev/null || fail "clone $r"
  else
    git clone --depth 1 --filter=blob:none --sparse --quiet "https://github.com/$r.git" "$d" 2>>"$LOG" </dev/null \
      && git -C "$d" sparse-checkout set "$sub" </dev/null >>"$LOG" 2>&1 || fail "clone $r ($sub)"
  fi; }
export -f clone_one fail; export VENDOR LOG FAILS

mkdir -p "$VENDOR" "$SKILLS"
apply_md_blocks

if [ -z "${SETUP_SKIP_PLUGINS:-}" ] && command -v claude >/dev/null 2>&1; then
  entries | awk '$1=="marketplace" && !seen[$2]++' | while read -r kind a rest; do claude plugin marketplace add "$a" --scope user </dev/null >>"$LOG" 2>&1 && log "marketplace $a" || fail "marketplace $a"; done
  entries | while read -r kind a rest; do [ "$kind" = plugin ] && { claude plugin install "$a" --scope user </dev/null >>"$LOG" 2>&1 && log "plugin $a" || fail "plugin $a"; }; done
  entries | while read -r kind a rest; do [ "$kind" = mcp ] || continue; cmd=${rest%% *}
    command -v "$cmd" >/dev/null 2>&1 || { fail "mcp $a needs '$cmd' (not installed)"; continue; }
    claude mcp add --scope user "$a" -- $rest </dev/null >>"$LOG" 2>&1 && log "mcp $a" || log "mcp $a (already added or failed)"; done
else log "skipping marketplaces/plugins/mcp (claude CLI missing or SETUP_SKIP_PLUGINS set)"; fi

if [ -z "${SETUP_SKIP_REPOS:-}" ] && command -v git >/dev/null 2>&1; then
  entries | while read -r kind a rest; do [ "$kind" = skills-repo ] || continue
    sub=${rest%% *}; only=""; [ "$rest" != "$sub" ] && only=${rest#* }; clone_one "$a" "$sub"
    for s in "$VENDOR/${a//\//__}/$sub"/*/; do n=$(basename "$s"); [ -f "$s/SKILL.md" ] || continue
      if [ -n "$only" ]; then case ",$only," in *",$n,"*) ;; *) continue;; esac; fi
      if [ -e "$SKILLS/$n" ]; then log "skill $n (already present, kept)"; else cp -r "$s" "$SKILLS/" && log "skill $n"; fi
    done; done
  entries | while read -r kind a rest; do [ "$kind" = skill-dir ] || continue
    sub=${rest%% *}; name=${rest#* }; clone_one "$a" "$sub"; src="$VENDOR/${a//\//__}"; [ "$sub" != . ] && src="$src/$sub"
    [ -f "$src/SKILL.md" ] || { fail "skill-dir $a: no SKILL.md in '$sub'"; continue; }
    if [ -e "$SKILLS/$name" ]; then log "skill $name (already present, kept)"; else mkdir -p "$SKILLS/$name" && cp -r "$src/." "$SKILLS/$name/" && rm -rf "$SKILLS/$name/.git" && log "skill $name"; fi
  done
  entries | awk '$1=="repo"{print $2}' | xargs -r -P "$JOBS" -I{} bash -c 'clone_one {}'
  for d in "$VENDOR"/*/; do [ -d "$d/.git" ] && echo "$(basename "$d") $(git -C "$d" rev-parse HEAD 2>/dev/null)"; done > "$VENDOR/INSTALLED-SHAS.txt"
  log "cloned commit SHAs recorded in $VENDOR/INSTALLED-SHAS.txt"
fi

if [ -z "${SETUP_SKIP_TOOLS:-}" ]; then
  SUDO=""; [ "$(id -u)" != 0 ] && command -v sudo >/dev/null 2>&1 && SUDO="sudo"
  if command -v apt-get >/dev/null 2>&1 && { [ "$(id -u)" = 0 ] || [ -n "$SUDO" ]; }; then $SUDO apt-get update -qq </dev/null >>"$LOG" 2>&1 || fail "apt-get update"; fi
  entries | while read -r kind a rest; do case "$kind" in
    sys) apt=${a%%=*}; brew=${a#*=}
      if command -v apt-get >/dev/null 2>&1 && { [ "$(id -u)" = 0 ] || [ -n "$SUDO" ]; }; then $SUDO apt-get install -y -qq "$apt" </dev/null >>"$LOG" 2>&1 && log "sys $apt" || fail "sys $apt (apt)"
      elif command -v brew >/dev/null 2>&1; then brew install "$brew" </dev/null >>"$LOG" 2>&1 && log "sys $brew" || fail "sys $brew (brew)"
      else log "MANUAL: install system package '$apt' (apt) / '$brew' (brew)"; fi ;;
    brew) command -v brew >/dev/null 2>&1 && { brew install "$a" </dev/null >>"$LOG" 2>&1 && log "brew $a" || fail "brew $a"; } || log "MANUAL: no Homebrew; install '$a' from its official release page (https://formulae.brew.sh/formula/$a)" ;;
    npm)  command -v npm  >/dev/null 2>&1 && { npm install -g "$a" </dev/null >>"$LOG" 2>&1 && log "npm $a" || fail "npm $a"; } || log "npm missing: skipped $a" ;;
    pipx) command -v pipx >/dev/null 2>&1 && { pipx install "$a" </dev/null >>"$LOG" 2>&1 && log "pipx $a" || log "pipx $a (already installed or failed)"; } || log "pipx missing: skipped $a" ;;
    pylib) command -v python3 >/dev/null 2>&1 || { log "python3 missing: skipped $a"; continue; }
      [ -x "$PYENV/bin/pip" ] || python3 -m venv "$PYENV" </dev/null >>"$LOG" 2>&1 || { fail "python venv (install python3-venv)"; continue; }
      "$PYENV/bin/pip" install -q "$a" </dev/null >>"$LOG" 2>&1 && log "pylib $a" || fail "pylib $a" ;;
  esac; done
fi
n=$(wc -l < "$FAILS" | tr -d " "); [ "$n" -gt 0 ] && { echo "[setup] failed items:"; sed "s/^/[setup]   - /" "$FAILS"; }; rm -f "$FAILS"
log "done: $n failure(s); full error text in $LOG"; exit 0
