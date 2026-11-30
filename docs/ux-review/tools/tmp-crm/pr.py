import json,sys
d=json.load(open(f'measure-{sys.argv[1]}.json'))
keys=sys.argv[2].split(',') if len(sys.argv)>2 else d.keys()
sec=sys.argv[3].split(',') if len(sys.argv)>3 else ['h1','head','crumbs','wrap','grid','navs','boxes','heads','table','btns','pills','empties','links']
def short(o):
    if isinstance(o,dict):
        return ' '.join(f"{k}={short(v)}" for k,v in o.items() if v not in ('0px','none','auto','rgba(0, 0, 0, 0)','normal'))
    if isinstance(o,list): return '['+' ; '.join(short(x) for x in o)+']'
    return str(o)
for k in keys:
    r=d[k]; print('=====',k,'pageH',r['pageH'])
    for s in sec:
        v=r.get(s)
        if v is None: continue
        if isinstance(v,list):
            for i,x in enumerate(v[:int(sys.argv[4]) if len(sys.argv)>4 else 8]):
                if s=='boxes':
                    kids=x.pop('kids'); print(' BOX',short(x))
                    for kk in kids: print('     kid',short(kk))
                else: print(' ',s.upper(),short(x))
        else: print(' ',s,short(v))
