import os,re,sys,json
root="apps/web/src"; KIT=re.compile(r"\b(Card|StatTile|SectionHeader|IconChip|StatusChip|ProgressBar|Avatar|Timeline|Delta|EmptyArt)\b"); 
OLDCSS=re.compile(r"box-shadow|--card-line|--elev-|var\(--color-surface\)")
res={}
for d in sorted(os.listdir(root)):
    p=os.path.join(root,d)
    if not os.path.isdir(p) or d in("ui","i18n","nav","demo","shell"): continue
    kit=tpl=False; oldcss=[]; tsx=0
    for dp,_,fs in os.walk(p):
        for f in fs:
            fp=os.path.join(dp,f)
            try: s=open(fp,encoding="utf8").read()
            except: continue
            if f.endswith(".tsx"):
                tsx+=1
                if re.search(r"from \"[./]+/ui/kit|ui/kit\"",s) and KIT.search(s): kit=True
                if "ui/templates" in s: tpl=True
            if f.endswith(".css") and OLDCSS.search(s): oldcss.append(os.path.relpath(fp,p))
    if tsx==0: continue
    cls="OLD" if not kit else ("NEW" if tpl and not oldcss else "MIXED")
    res[d]=(cls,len(oldcss),tpl,oldcss[:40])
json.dump(res,open(sys.argv[1],"w"))
from collections import Counter
print(Counter(v[0] for v in res.values()), len(res))
