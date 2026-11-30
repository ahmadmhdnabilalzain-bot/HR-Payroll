import subprocess, os, json, sys, glob, shutil
R='/tmp/claude-0/media/refs/'
S='/tmp/claude-0/media/v3/study/'
cfg={'oracle':(30,3),'sap':(24000/1001,6),'odoo':(25,6)}  # fps, step frames
out={}
for name,(fps,step) in cfg.items():
    d=S+f'frames/{name}_ocr'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
    # select every step-th frame, upscale 2x gray, boost contrast
    sel=f"select='not(mod(n\\,{step}))',scale=2560:-1:flags=lanczos,format=gray"
    subprocess.run(['nice','-n','15','ffmpeg','-v','error','-i',R+name+'.mp4','-vf',sel,'-vsync','0',d+'/f%05d.png'],check=True)
    files=sorted(glob.glob(d+'/f*.png'))
    res=[]
    for k,f in enumerate(files):
        n=k*step
        r=subprocess.run(['nice','-n','15','tesseract',f,'-','--psm','11','-l','eng'],capture_output=True,text=True)
        txt=' '.join(r.stdout.split())
        res.append((n,round(n/fps,3),txt))
    out[name]=res
    json.dump(out,open(S+'ocr.json','w'))
    print(name,len(res),flush=True)
    shutil.rmtree(d,ignore_errors=True)
