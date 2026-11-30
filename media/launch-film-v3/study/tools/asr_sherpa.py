import json, numpy as np, soundfile as sf, sherpa_onnx
S='/tmp/claude-0/media/v3/study/'
D="/tmp/claude-0/media/asr/sherpa-onnx-whisper-small.en"
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f"{D}/small.en-encoder.int8.onnx",decoder=f"{D}/small.en-decoder.int8.onnx",tokens=f"{D}/small.en-tokens.txt",language="en",task="transcribe",num_threads=2)
out={}
WIN,HOP=4.0,2.0
for name in ['oracle','sap','odoo']:
    y,sr=sf.read(S+f'{name}.wav',dtype='float32')
    if y.ndim>1: y=y.mean(1)
    rows=[]
    t=0.0
    while t<len(y)/sr-0.5:
        seg=y[int(t*sr):int((t+WIN)*sr)]
        rms=float(np.sqrt((seg**2).mean())+1e-9)
        s=r.create_stream(); s.accept_waveform(sr,seg); r.decode_stream(s)
        rows.append(dict(t0=round(t,2),t1=round(min(t+WIN,len(y)/sr),2),rms_db=round(20*np.log10(rms),1),text=s.result.text.strip()))
        t+=HOP
    out[name]=rows
    print(name,len(rows),flush=True)
    json.dump(out,open(S+'asr_sherpa.json','w'),indent=0)
