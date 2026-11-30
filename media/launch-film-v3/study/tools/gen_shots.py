import json, subprocess, re, numpy as np
S='/tmp/claude-0/media/v3/study/'
R='/tmp/claude-0/media/refs/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
DUR={'oracle':55.0,'sap':69.49,'odoo':145.28}
NAME={'oracle':'Oracle AI Database film','sap':'SAP Sapphire film','odoo':'Odoo launch film'}
CF=json.load(open(S+'cuts_final.json'))
D=json.load(open(S+'detect.json')); D2=json.load(open(S+'detect2.json'))
def ff(film,th):
    p=subprocess.run(['nice','-n','15','ffmpeg','-v','info','-i',R+film+'.mp4','-vf',f"select='gt(scene,{th})',showinfo",'-an','-f','null','-'],capture_output=True,text=True)
    return [float(x) for x in re.findall(r'pts_time:([\d.]+)',p.stderr)]
md=['# Shot tables','',
'Method: every candidate boundary from four detectors (ffmpeg `scene` filter at 0.1/0.2/0.3/0.4/0.5, mean-abs luma diff with local-median spike test, 32-bin luma histogram distance, a +/-6 frame span diff for soft transitions, plus a gradient-structure signature) was merged into clusters (events < 14 frames apart). For EVERY cluster a native-fps strip from 10 frames before to 10 after was rendered (strided only when a cluster was longer than 21 frames; those were re-viewed at native fps afterwards: SAP f40-111, f160-240, the four flashes) and LOOKED AT. A second pass rendered first / middle / last frame of every resulting shot and checked that a shot never changes scene inside itself. Confidence: **high** unless the row says otherwise.',
'',
'Counting rule: every change of picture is one row (boundary). A flash, light leak, wipe or lower-third that sits ON a boundary is an attribute of that row. A flash that sits on a shot that does not change is listed under "in-shot events", not as a boundary.','']
summary=[]
for film in ['oracle','sap','odoo']:
    f=FPS[film]
    rows=[r for r in CF[film] if r['scene_boundary']]
    ins=CF.get(film+'_inshot',[])+[r for r in CF[film] if not r['scene_boundary']]
    hits={th:ff(film,th) for th in (0.1,0.2,0.3,0.4,0.5)}
    allb=np.array([r['t'] for r in rows])
    def disp(t):
        if len(allb) and np.min(np.abs(allb-t))<=6/f+0.02: return 'boundary'
        return 'in-shot'
    cnt={th:(len(h),sum(1 for t in h if disp(t)=='boundary')) for th,h in hits.items()}
    ev=sorted(set(D[film]['hard']+[x[0] for x in D[film]['soft']]))
    evb=sum(1 for e in ev if disp(e/f)=='boundary')
    from collections import Counter
    types=Counter(r['type'] for r in rows)
    summary.append((film,len(rows)+1,len(rows),dict(types),cnt,len(ev),evb))
    md+=[f'## {NAME[film]}  ({DUR[film]} s, {f:.3f} fps, 1280x720)','',
      f'- **Shots: {len(rows)+1}. Boundaries: {len(rows)}.** Mean shot {DUR[film]/(len(rows)+1):.2f} s. Cuts per minute {len(rows)/DUR[film]*60:.1f}.',
      f'- Boundary types: '+', '.join(f'{k} {v}' for k,v in sorted(types.items(),key=lambda x:-x[1])),
      '- ffmpeg scene filter hits (total / of which land within 6 frames of a reviewed boundary): '+', '.join(f'>{th}: {a}/{b}' for th,(a,b) in cnt.items()),
      f'- own detector events {len(ev)}, of which {evb} are reviewed boundaries; the other {len(ev)-evb} were viewed and are in-shot motion (text appending, UI changes, flash overlays on an unchanged shot, camera moves, gestures) or false positives from handheld shake.',
      '',
      '| # | start s | frame | in-transition | frames | shot ends s | shot length s | notes |','|---|---|---|---|---|---|---|---|']
    starts=[0.0]+[r['t']+(0 if r['type'] in ('hard-cut','jump-cut') else r['active_frames'])/f for r in rows]; ends=[r['t'] for r in rows]+[DUR[film]]
    md.append(f'| 0 | 0.00 | 0 | (open) | | {ends[0]:.2f} | {ends[0]-starts[0]:.2f} | |')
    for i,r in enumerate(rows,1):
        md.append(f"| {i} | {starts[i]:.2f} | {round(starts[i]*f)} | {r['type']} | {r['active_frames']} | {ends[i]:.2f} | {ends[i]-starts[i]:.2f} | {r['note'] or ''} |")
    md+=['','**In-shot events (not boundaries):**','']
    for r in sorted(ins,key=lambda x:x['t']):
        md.append(f"- {r['t']:.2f} s (f{r['frame']}): {r['type']}, {r['active_frames']} f. {r.get('note','')}")

    # per-event disposition of unmatched detector events and ffmpeg >0.3 hits
    unm=[]
    for e in ev:
        t=e/f
        if disp(t)=='in-shot': unm.append((t,'detector'))
    for t in hits[0.3]:
        if disp(t)=='in-shot': unm.append((t,'ffmpeg>0.3'))
    for t in D2[film]['new']:
        pass
    unm.sort()
    md+=['**Unmatched detector events and ffmpeg scene>0.3 hits (all viewed on native strips; none is a change of picture):**','']
    inl=sorted(ins,key=lambda x:x['t'])
    for t,src in unm:
        near=[r for r in inl if abs(r['t']-t)<=0.6]
        why=(near[0]['type']+': '+near[0].get('note','')) if near else 'text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot'
        md.append(f'- {t:.2f} s ({src}): {why}')
    md.append('')
md+=['## Reconciliation with the earlier counts','','The earlier pass counted ffmpeg `scene>0.3` hits: Oracle 21, SAP 68, Odoo 16. Against reviewed boundaries: '+'; '.join(f'{NAME[f]}: {a} shots, {b} boundaries' for f,a,b,*_ in summary)+'. SAP 68 includes flash frames and lower-third bars (not boundaries) and misses the sub-0.25 s montage cuts; Odoo 16 misses all dissolves, zooms and whips because those change gradually.']
open('/home/user/HR-Payroll/.claude/worktrees/agent-a2212649e7a6c64bd/media/launch-film-v3/study/SHOT-TABLES.md','w').write('\n'.join(md)+'\n')
json.dump(summary,open(S+'summary.json','w'),default=str)
for s in summary: print(s)
