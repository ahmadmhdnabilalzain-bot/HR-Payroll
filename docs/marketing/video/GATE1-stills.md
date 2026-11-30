# Launch film, 90-second master: Gate 1 (stills)

Status, 30 Nov 2026: all 50 stills exist. No video has been rendered. Rendering waits for the owner's
approval of `MubinFlow_Master90_Gate1_contact-sheet.png` (same folder; six shots at full size in
`MubinFlow_Master90_Gate1_key-shots.png`). Single stills: `media/launch-film-v3/stills/master90/`.

## Changed in this pass
- The eight missing stills are rendered from the Blender scenes; every still was then viewed at full size and
  about twenty were reframed (clipped text, stray cursors, highlights).
- The single film-only warm accent of the strategy (`#F0B65A`) is in place; the product screens are untouched.
- After an independent review two beats of the strategy were added (DEWS on its own, receipt scanning with VAT
  held), so the master has **50 stills**, and data that disagreed between screens was corrected.
- Requirement-by-requirement status and the open points for the owner: `master90-traceability.md`.

## Rebuild from a fresh machine (captures and 3D frames are not in git)
```bash
bash media/setup-render-machine.sh && pnpm install && pnpm --filter @payroll/web build
(cd apps/web && pnpm exec vite preview --port 4190 --strictPort &)
cd media/launch-film-v3 && export CAP_OUT=$PWD/kit/public/cap
node capture/capture.mjs 2 && node capture/capture-ledger.mjs 2 && node screens/tools/shoot.mjs
O=/tmp/claude-0/media/master90/3d; cd blender
python3 scene_a_structure.py --frames 61,127 --out $O/a
python3 scene_b_panel.py --variant panel --frames 53 --out $O/b --prefix b_panel
python3 scene_b_panel.py --variant phone --frames 35,65 --out $O/b --prefix b_phone
python3 scene_c_chain.py --frames 71 --out $O/c && python3 scene_d_wordmark.py --frames 45,84 --out $O/d
# then: node capture/capture.mjs 2 person-aisha is included in the capture list
cd ../kit && node scripts/sync3d.mjs && node scripts/stills90.mjs && cd .. && python3 -I scripts/contact90.py
```

## Measured 3D cost (1280x720, this machine, no GPU)
EEVEE (scenes A, D): about 50 s a frame. Cycles (scenes B, C): about 60 s a frame with the glass pass.
The full 456 frames at 1080p are therefore several hours; they render after approval, one at a time.

## Open points for the owner
See the nine numbered points at the end of `master90-traceability.md`.
