import numpy as np, librosa, json, subprocess, re
S='/tmp/claude-0/media/v3/study/'
R='/tmp/claude-0/media/refs/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
D=json.load(open(S+'detect.json'))
CUTS=json.load(open(S+'cuts_final.json')) if __import__('os').path.exists(S+'cuts_final.json') else None
out={}
for name in ['oracle','sap','odoo']:
    wav=S+f'{name}.wav'
    subprocess.run(['nice','-n','15','ffmpeg','-y','-v','error','-i',R+name+'.mp4','-ac','1','-ar','22050',wav],check=True)
    y,sr=librosa.load(wav,sr=22050)
    dur=len(y)/sr
    # loudness
    p=subprocess.run(['nice','-n','15','ffmpeg','-nostats','-i',R+name+'.mp4','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True)
    err=p.stderr
    I=re.findall(r'I:\s+(-?[\d.]+) LUFS',err)[-1]; LRA=re.findall(r'LRA:\s+(-?[\d.]+) LU',err)[-1]
    TP=re.findall(r'Peak:\s+(-?[\d.]+) dBFS',err)[-1]
    # short-term (3 s) loudness series from ebur128 lines (momentary M and short S every 0.1 s)
    lines=re.findall(r't:\s*([\d.]+)\s+TARGET:.*?M:\s*(-?[\d.inf-]+)\s+S:\s*(-?[\d.inf-]+)',err)
    # tempo / beats
    hop=512
    oenv=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop)
    tempo,beats=librosa.beat.beat_track(onset_envelope=oenv,sr=sr,hop_length=hop,units='time')
    tempo=float(np.atleast_1d(tempo)[0])
    # percussive tempo
    yh,yp=librosa.effects.hpss(y)
    oenv_p=librosa.onset.onset_strength(y=yp,sr=sr,hop_length=hop)
    tempo_p,beats_p=librosa.beat.beat_track(onset_envelope=oenv_p,sr=sr,hop_length=hop,units='time')
    tempo_p=float(np.atleast_1d(tempo_p)[0])
    ibi=np.diff(beats_p) if len(beats_p)>3 else np.array([0])
    onsets=librosa.onset.onset_detect(onset_envelope=oenv,sr=sr,hop_length=hop,units='time',backtrack=False)
    onsets_p=librosa.onset.onset_detect(onset_envelope=oenv_p,sr=sr,hop_length=hop,units='time',backtrack=False)
    # RMS per 0.5 s
    rms=librosa.feature.rms(y=y,frame_length=2048,hop_length=hop)[0]
    t_r=librosa.frames_to_time(np.arange(len(rms)),sr=sr,hop_length=hop)
    rdb=20*np.log10(rms+1e-6)
    w=int(0.5*sr/hop)
    rms_s=[(round(float(t_r[i]),2),round(float(rdb[i:i+w].mean()),1)) for i in range(0,len(rdb)-w,w)]
    # silence (< -55 dB for >0.3 s)
    sil=[]; cur=None
    for t,v in zip(t_r,rdb):
        if v<-55:
            if cur is None: cur=t
        else:
            if cur is not None and t-cur>0.3: sil.append((round(float(cur),2),round(float(t),2)))
            cur=None
    if cur is not None and t_r[-1]-cur>0.3: sil.append((round(float(cur),2),round(float(t_r[-1]),2)))
    # band energies: speech band 300-3400 vs low (<150) and high (>6k)
    Sg=np.abs(librosa.stft(y,n_fft=2048,hop_length=hop))**2
    fr=librosa.fft_frequencies(sr=sr,n_fft=2048)
    def band(lo,hi): return Sg[(fr>=lo)&(fr<hi)].sum(0)
    low=10*np.log10(band(30,150)+1e-9); mid=10*np.log10(band(300,3400)+1e-9); hi_=10*np.log10(band(6000,11000)+1e-9)
    band_s=[(round(float(t_r[i]),2),round(float(low[i:i+w].mean()),1),round(float(mid[i:i+w].mean()),1),round(float(hi_[i:i+w].mean()),1)) for i in range(0,len(low)-w,2*w)]
    # cut alignment
    f=FPS[name]
    CF=json.load(open(S+'cuts_final.json'))
    cut_t=np.array(sorted([r['t'] for r in CF[name] if r['scene_boundary']]))
    hard_t=np.array(sorted([r['t'] for r in CF[name] if r['scene_boundary'] and r['type'] in ('hard-cut','jump-cut')]))
    def offsets(cuts,ons,win=0.25):
        o=[]
        for c in cuts:
            if len(ons)==0: continue
            k=np.argmin(np.abs(ons-c)); d=ons[k]-c
            if abs(d)<=win: o.append(d*1000)
        return np.array(o)
    off=offsets(cut_t,onsets); off_p=offsets(cut_t,onsets_p)
    # null: random cut times of same count, 200 reps
    rng=np.random.default_rng(1)
    nulls=[]
    for _ in range(300):
        rc=np.sort(rng.uniform(0.5,dur-0.5,len(cut_t)))
        nulls.append(len(offsets(rc,onsets)))
    # fraction of cuts within +-60 ms of any onset / beat
    def frac(cuts,ons,win):
        return float(np.mean([np.min(np.abs(ons-c))<=win for c in cuts])) if len(ons) else 0
    offh=offsets(hard_t,onsets_p,0.25)
    res=dict(vstart_s={'oracle':0.0333,'sap':0.0417,'odoo':0.04}[name],hop_ms=round(hop/sr*1000,1),n_hard=int(len(hard_t)),hard_offsets_perc_ms=[round(float(x)) for x in offh],duration=round(dur,2),LUFS_I=float(I),LRA=float(LRA),true_peak_dBFS=float(TP),
        tempo_bpm=round(tempo,1),tempo_perc_bpm=round(tempo_p,1),beat_ibi_median=round(float(np.median(ibi)),3),beat_ibi_std=round(float(ibi.std()),3),
        n_onsets=int(len(onsets)),n_onsets_perc=int(len(onsets_p)),n_cuts=int(len(cut_t)),
        cuts_with_onset_within_250ms=int(len(off)),null_mean=float(np.mean(nulls)),null_p95=float(np.percentile(nulls,95)),
        offset_ms_median=float(np.median(off)) if len(off) else None, offset_ms_mean_abs=float(np.mean(np.abs(off))) if len(off) else None,
        offsets_ms=[round(float(x)) for x in off],
        frac_cuts_within_60ms_onset=frac(cut_t,onsets,.06),frac_cuts_within_60ms_perc_onset=frac(cut_t,onsets_p,.06),
        frac_cuts_within_60ms_beat=frac(cut_t,beats_p,.06), frac_cuts_within_120ms_beat=frac(cut_t,beats_p,.12),
        silences=sil,rms_half_s=rms_s,band_s=band_s,
        beats_perc=[round(float(b),2) for b in beats_p[:400]],onsets=[round(float(b),2) for b in onsets[:600]])
    out[name]=res
    print(name,{k:v for k,v in res.items() if k not in('rms_half_s','band_s','beats_perc','onsets','offsets_ms')})
json.dump(out,open(S+'audio.json','w'))
