import json,sys,re
d=json.load(open('/tmp/claude-0/media/v3/study/ocr.json'))
film=sys.argv[1]; maxlen=int(sys.argv[2]) if len(sys.argv)>2 else 70
prev=None
for n,t,txt in d[film]:
    s=re.sub(r"[^A-Za-z0-9 .,?!'\-:/%$€@#&+]",'',txt).strip()
    words=[w for w in s.split() if len(w)>1 or w in 'aAI']
    good=[w for w in words if re.fullmatch(r"[A-Za-z][a-z']*[.,?!]?|[A-Z]{2,}[.,?!]?|[0-9$€%.,]+",w)]
    if len(s)==0 or len(s)>maxlen or len(good)<max(1,len(words)*0.8):
        s=''
    if s!=prev:
        print(f'{t:7.2f} f{n:<5} {s}')
        prev=s
