import numpy as np, librosa, json
S='/tmp/claude-0/media/v3/study/'
CF=json.load(open(S+'cuts_final.json'))
out={}
rng=np.random.default_rng(7)
for name in ['oracle','sap','odoo']:
    y,sr=librosa.load(S+f'{name}.wav',sr=22050); hop=256
    dur=len(y)/sr
    oenv=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop)
    ons=librosa.onset.onset_detect(onset_envelope=oenv,sr=sr,hop_length=hop,units='time',delta=0.2,wait=int(0.08*sr/hop))
    yh,yp=librosa.effects.hpss(y)
    oe_p=librosa.onset.onset_strength(y=yp,sr=sr,hop_length=hop)
    ons_p=librosa.onset.onset_detect(onset_envelope=oe_p,sr=sr,hop_length=hop,units='time',delta=0.25,wait=int(0.08*sr/hop))
    tempo,beats=librosa.beat.beat_track(onset_envelope=oe_p,sr=sr,hop_length=hop,units='time',tightness=200)
    cuts=np.array(sorted([r['t'] for r in CF[name] if r['scene_boundary'] and r['type'] in ('hard-cut','jump-cut')]))
    # cuts in true pts: video frame time = frame/fps (+start offset ~ +0.04): picture appears at t_frame; audio sample time 0-based. Both offset conventions printed.
    def stats(cuts,pts,win):
        if len(pts)==0: return None
        d=np.array([pts[np.argmin(np.abs(pts-c))]-c for c in cuts])
        return dict(frac_within=float(np.mean(np.abs(d)<=win)),med_ms=float(np.median(d)*1000),mad_ms=float(np.median(np.abs(d-np.median(d)))*1000),n=int(len(d)))
    res={'dur':dur,'tempo_bpm':float(np.atleast_1d(tempo)[0]),'n_onsets':int(len(ons)),'n_onsets_perc':int(len(ons_p)),'n_beats':int(len(beats)),'hop_ms':round(hop/sr*1000,1),'n_cuts_hard':int(len(cuts))}
    for lab,pts in [('onset',ons),('perc_onset',ons_p),('beat',beats)]:
        for win in (0.04,0.08):
            s=stats(cuts,pts,win)
            nulls=[]
            for _ in range(400):
                rc=rng.uniform(0.3,dur-0.3,len(cuts))
                dd=np.array([pts[np.argmin(np.abs(pts-c))]-c for c in rc]); nulls.append(np.mean(np.abs(dd)<=win))
            s['null_mean']=float(np.mean(nulls)); s['null_p95']=float(np.percentile(nulls,95)); s['p_value_ge']=float(np.mean(np.array(nulls)>=s['frac_within']))
            res[f'{lab}_{int(win*1000)}ms']=s
    # signed offset distribution vs nearest percussive onset
    d=np.array([ons_p[np.argmin(np.abs(ons_p-c))]-c for c in cuts])*1000
    res['signed_offsets_ms_perc']=[round(float(x)) for x in d]
    res['beats']=[round(float(b),3) for b in beats]
    res['ons_perc']=[round(float(b),3) for b in ons_p]
    out[name]=res
    print(name,{k:v for k,v in res.items() if k not in('beats','ons_perc','signed_offsets_ms_perc')},flush=True)
json.dump(out,open(S+'audio2.json','w'))
