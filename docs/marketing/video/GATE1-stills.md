# Launch film, 90-second master: Gate 1 (stills)

Status, 30 Nov 2026: all 48 stills exist. No video has been rendered. Rendering waits for the owner's
approval of `MubinFlow_Master90_Gate1_contact-sheet.png` (same folder; six shots at full size in
`MubinFlow_Master90_Gate1_key-shots.png`). Single stills: `media/launch-film-v3/stills/master90/`.

## Changed in this pass
- The eight missing stills (05, 06, 07, 42, 44, 45, 46, 47) are rendered from the Blender scenes.
- The warm accent is removed everywhere (film layer and Blender): ink, paper and grey only. The strategy
  (section 2) had kept one film-only warm accent; it comes back by setting `accent` in
  `kit/src/master90/theme.ts` and `WARM` in `blender/common.py` and `common_bc.py`.
- Finale: the 3D-D sequence is empty before frame 26, so shots 46 and 47 now use frames 26 to 95.
- The store names (shot 45) sit beside the phone, not under it, clear of the ribbon.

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
cd ../kit && node scripts/sync3d.mjs && node scripts/stills90.mjs && cd .. && python3 -I scripts/contact90.py
```

## Measured 3D cost (1280x720, this machine, no GPU)
EEVEE (scenes A, D): about 50 s a frame. Cycles (scenes B, C): about 60 s a frame with the glass pass.
The full 456 frames at 1080p are therefore several hours; they render after approval, one at a time.

## Open points for the owner at this gate
1. Accent: none (as ruled) or the single warm accent of the strategy.
2. Store shot: plain store names beside the phone until the apps are published (no badges, no listing).
3. Voice timings are from the committed `vo.json`; the voice stem is regenerated after approval.
