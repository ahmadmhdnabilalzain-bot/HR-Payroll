"""Single source of truth for boundaries after visual review of every strip.
Each row: (time_s, type, active_frames, scene_boundary, note, confidence)
type vocabulary: hard-cut, jump-cut, whip-pan, push-slide, scale-through, camera-zoom, curved-mask-wipe, shape-wipe,
 occluder-wipe, shared-element-morph, dissolve, dip, flash-leak, slice-reveal, ui-handover, illustration-handover, hold-dim
"""
import json
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
DUR={'oracle':55.0,'sap':69.49,'odoo':145.28}
B={}
B['oracle']=[
 (1.63,'hard-cut',1,True,'robot hall -> chip close-up, text "of AI transformation." already running','high'),
 (2.97,'hard-cut',1,True,'chip -> robot arms, rack-focus in-shot at 2.30 (not a boundary)','high'),
 (4.53,'occluder-wipe',10,True,'tan coat sweeps L->R across frame; cut hidden at full-coat frame; brand green field revealed under it','high'),
 (7.13,'hard-cut',1,True,'brand field -> split-screen footage (robot line | analyst)','high'),
 (7.90,'hard-cut',1,True,'footage -> light paper UI window floating on dark grey','high'),
 (10.77,'hard-cut',1,True,'UI -> teal particle field, text types in','high'),
 (13.33,'curved-mask-wipe',11,True,'white panel with convex leading edge sweeps L->R carrying new text; green sliver trails edge','high'),
 (14.73,'hard-cut',1,True,'white panel -> datacentre aisle','high'),
 (16.77,'hard-cut',1,True,'datacentre -> brand green field; logo fades in','high'),
 (19.33,'hard-cut',1,True,'logo lock-up -> new brand-field scene (hills change), text restarts','medium'),
 (23.93,'hard-cut',1,True,'brand field -> chip footage','high'),
 (25.23,'hard-cut',1,True,'footage -> footage','high'),
 (26.00,'hard-cut',1,True,'footage -> footage','high'),
 (27.43,'hard-cut',1,True,'footage -> flat db+magnifier illustration on grey','high'),
 (29.43,'scale-through',9,True,'magnifier lens grows to fill frame (lens width 17->319 px of 320 in ~9f); code-editor UI sits inside the lens','high'),
 (33.97,'hard-cut',1,True,'UI -> earth-at-night footage','high'),
 (35.53,'hard-cut',1,True,'footage -> brand field','high'),
 (41.27,'hard-cut',1,True,'brand field -> drone footage (start of 10-cut montage, ~0.5 s shots)','high'),
 (41.80,'hard-cut',1,True,'montage','high'),(42.30,'hard-cut',1,True,'montage','high'),(42.80,'hard-cut',1,True,'montage','high'),
 (43.33,'hard-cut',1,True,'montage','high'),(44.37,'hard-cut',1,True,'montage','high'),(45.40,'hard-cut',1,True,'montage','high'),
 (46.47,'hard-cut',1,True,'montage','high'),(47.50,'hard-cut',1,True,'montage','high'),(48.53,'hard-cut',1,True,'montage','high'),
 (50.23,'dip',17,True,'footage darkens (mean luma 114->32 over 17 f; best fit linear, last 3 steps larger) into charcoal end card; logo glyph forms over the last footage frames; card holds ~4.8 s','high'),
]
B['oracle_inshot']=[
 (2.30,'focus-pull',8,False,'rack focus blur->sharp inside one shot'),
 (9.93,'ui-handover',12,False,'spinner -> table rows populate inside floating UI'),
 (31.50,'ui-handover',4,False,'editor scrolls up, dark chat panel replaces'),
 (32.20,'ui-handover',6,False,'chat bubble enters, typing dots'),
 (32.93,'ui-handover',8,False,'chat scrolls; rounded code card appears'),
]
SAPF=24000/1001
_sap_cuts=[46,68,72,76,80,84,90,101,122,139,157,176,197,220,269,300,328,348,377,396,423,463,525,542,587,663,714,743,777,798,813,832,852,872,891,912,937,958,998,1023,1053,1080,1123,1139,1162,1191,1283,1315,1352,1367,1394,1417,1457,1469,1485,1501,1561]
_sap_note={46:'wordmark "hire" crop -> small logo on navy (hard)',68:'burst of 4-6 frame shots',84:'cut; warm flash overlay starts 1f later (f85-89)',176:'cut to LED-sign shot; warm flash overlay f178-182 on the same shot (camera tilts through it)',
 220:'B-roll (rack focus) -> interview; lower-third bar wipes in f222-231',463:'jump cut: same take, wide -> tight punch-in',663:'cut; warm flash overlay f665-669 on new shot',937:'cut to dutch-angle sign shot; flash overlay f938-943; second cut at f958',958:'cut under end of flash',
 998:'cut after slow pan',1501:'hard cut onto a full-white warm flash frame; flash overlay f1501-1505 over the new hall shot; wordmark letters enter from right at f1506',1561:'wordmark -> navy end card'}
B['sap']=[(round(54/SAPF,2),'shape-wipe',3,True,'new shot revealed through a skewed-parallelogram mask opening from the logo position (f54-56)','high')]
for f in _sap_cuts:
    B['sap'].append((round(f/SAPF,2),'jump-cut' if f==463 else 'hard-cut',1,True,_sap_note.get(f,''),'high'))
B['sap'].sort(key=lambda r:r[0])
B['sap_flash']=[(round(f/SAPF,2),'flash-leak',n,False,nt) for f,n,nt in [(85,5,'after cut f84; double peak (luma 107->235->91)'),(178,5,'on LED sign shot'),(665,5,'on diamond-balloon shot'),(938,6,'on dutch-angle sign shot'),(1501,5,'full-white frame at the cut, orange band, clears by f1505')]]
B['sap_inshot']=[(r[0],r[1],r[2],r[3],r[4]) for r in B['sap_flash']]+[
 (9.38,'lower-third-in',9,False,'navy bar from 1px line to full width'),(24.48,'lower-third-in',9,False,''),(49.67,'lower-third-in',9,False,''),(34.70,'lower-third-in',5,False,''),
 (0.50,'brand-shape-reveal',25,False,'parallelogram slides in; wordmark Sapphire enters from right, cropped; sparkle glints'),
 (68.61,'fade-out',10,False,'end card fades to black'),
]
B['odoo']=[
 (0.80,'shared-element-morph',12,True,'grey "oo" letters slide left behind the purple "o" ring (letter collapse with blur); ring becomes ring of tiny app icons','high'),
 (1.40,'scale-through',5,True,'icon ring bursts outward with radial motion blur (4-5f) and lands in the app grid','medium'),
 (5.92,'camera-zoom',12,True,'push into app grid ~x2.2 (log-space) then cursor enters','high'),
 (6.92,'dissolve',7,True,'click ripple (8 spokes), icons fade through white, kanban UI fades in (cross-dissolve ~6f)','high'),
 (8.20,'camera-zoom',10,True,'board scales ~x2 into a card, layout reflows','medium'),
 (10.80,'camera-zoom',7,True,'click ripple then zoom into the lead form (x~2.3)','medium'),
 (12.60,'dissolve',8,True,'lead form -> product catalogue: new screen rises with blur, crossfade','medium'),
 (14.20,'whip-pan',11,True,'catalogue -> quotation form, horizontal streak blur, ~440 ms','high'),
 (17.64,'illustration-handover',10,True,'envelope line-art on white; grey curved wave rises from bottom as next scene','medium'),
 (18.92,'push-slide',22,True,'quotation document slides UP from below, 22f, near-linear with soft ends','high'),
 (23.04,'hard-cut',1,True,'document -> phone portal with customer avatar sticker','high'),
 (27.76,'hard-cut',1,True,'phone -> desktop quotation form (after ripple on button)','high'),
 (32.04,'hard-cut',1,True,'quotation -> planning gantt (cursor clicks tab just before)','high'),
 (40.64,'whip-pan',6,True,'chat+gantt -> blank with horizontal streaks -> Documents UI, dark panel slides in from right','medium'),
 (45.32,'scale-through',4,True,'document list -> full-screen invoice, document zooms up','medium'),
 (48.00,'dissolve',10,True,'invoice -> vendor bill, crossfade with zoom blur','medium'),
 (51.64,'hard-cut',1,True,'bill UI -> pale circle chat scene','high'),
 (55.68,'hard-cut',1,True,'chat -> rounded inventory window pops in','high'),
 (62.04,'dissolve',7,True,'window fades to pale grey, chat scene','high'),
 (65.64,'illustration-handover',6,True,'chat bubble slides up and out, line-art box + phone appear','medium'),
 (66.80,'ui-handover',5,False,'coffee-bag illustration drops in from right; phone UI swaps','high'),
 (68.56,'ui-handover',3,False,'second bag falls in from top (duplicate stack)','high'),
 (71.00,'ui-handover',8,False,'bag drops into box, flaps close','high'),
 (72.16,'push-slide',5,True,'phone swipes left with blur, map UI slides in; box exits','medium'),
 (77.04,'hard-cut',1,True,'phone -> chat scene','high'),
 (81.04,'hard-cut',1,True,'chat -> POS UI','high'),
 (85.04,'hard-cut',1,True,'POS -> website builder','high'),
 (87.80,'hard-cut',1,False,'website hero swaps (same page)','medium'),
 (93.20,'ui-handover',2,False,'AI popover opens; modal at 94.04','high'),
 (99.32,'ui-handover',3,False,'modal closes, generated text lands, toast','high'),
 (101.48,'push-slide',8,False,'vertical scroll: tiles rise from bottom','medium'),
 (103.00,'scale-through',4,True,'click ripple, product tile expands into product page','medium'),
 (104.40,'ui-handover',6,False,'click ripple on ADD TO CART, toast, page scroll','high'),
 (107.00,'hard-cut',1,True,'product page -> chat scene','high'),
 (110.44,'hard-cut',1,True,'chat -> email builder UI','high'),
 (117.08,'whip-pan',6,True,'builder -> chat panel, strong horizontal blur','high'),
 (120.24,'hold-dim',1,False,'frame drops to ~24% brightness in one frame; key-chip callout "cmd+K / ctrl+K" appears','high'),
 (120.88,'ui-handover',1,False,'command palette pops in over the dim, typed query','high'),
 (122.88,'hard-cut',1,True,'palette -> dashboard; counters count up over ~12f','high'),
 (124.48,'hard-cut',1,True,'click ripple, sales dashboard -> expenses dashboard, count-up + bars grow','high'),
 (126.40,'scale-through',6,True,'click ripple, a panel expands to full chart, bars animate up','medium'),
 (128.36,'hard-cut',1,True,'chart -> chat scene','high'),
 (131.04,'hard-cut',1,True,'chat -> perspective wall of tilted screens','high'),
 (134.12,'whip-pan',4,True,'wall -> single calendar, zoom-streak blur 4f','medium'),
 (135.12,'hard-cut',1,True,'calendar -> dark video-learning UI','high'),
 (136.12,'hard-cut',1,True,'-> org chart','high'),
 (137.24,'push-slide',10,True,'org chart -> form builder slides in from right, strong ease-out','high'),
 (138.08,'hard-cut',1,True,'form builder -> knowledge doc (cut at f3452, after the cursor move at 137.84)','high'),
 (139.16,'shared-element-morph',8,True,'doc -> module circle ("Sales") with orbiting app icons','medium'),
 (139.88,'ui-handover',1,False,'word in the circle swaps: Sales -> Supply chain (hard word swap)','high'),
 (141.84,'shared-element-morph',12,True,'icon ring contracts to a point, becomes the "o" ring of the logo','high'),
 (142.88,'slice-reveal',8,True,'"doo" letters slide out from behind the ring, end card holds ~2.3 s','high'),
]
B['sap_inshot'].append((63.52,'slice-reveal',7,False,'diagonal navy slice sweeps bottom-right over the Sapphire wordmark, cropping it to phire'))
def export():
    out={}
    for film in ['oracle','sap','odoo']:
        f=FPS[film]; rows=[]
        for r in B[film]:
            rows.append(dict(t=r[0],frame=round(r[0]*f),type=r[1],active_frames=r[2],scene_boundary=r[3],note=r[4],conf=r[5] if len(r)>5 else ''))
        out[film]=rows
        ins=B.get(film+'_inshot',[])
        out[film+'_inshot']=[dict(t=r[0],frame=round(r[0]*f),type=r[1],active_frames=r[2],note=r[4]) for r in ins]
    json.dump(out,open('/tmp/claude-0/media/v3/study/cuts_final.json','w'),indent=1)
    return out
if __name__=='__main__':
    o=export()
    from collections import Counter
    for film in ['oracle','sap','odoo']:
        rows=[r for r in o[film] if r['scene_boundary']]
        c=Counter(r['type'] for r in rows)
        print(film,'scene boundaries',len(rows),'shots/scenes',len(rows)+1,dict(c))
        allc=Counter(r['type'] for r in o[film]); print('  all events incl non-boundary:',dict(allc))
