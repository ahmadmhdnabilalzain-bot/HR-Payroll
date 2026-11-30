import re,os,glob,sys
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','..','..'))+'/'

def read(p):
    try: return open(p,encoding='utf8',errors='ignore').read()
    except Exception: return ''

def src_files(rel):
    p=R+rel
    if os.path.isfile(p): return [p]
    out=[]
    for d,_,fs in os.walk(p):
        for f in fs:
            if f.endswith(('.ts','.tsx')) and '.test.' not in f: out.append(os.path.join(d,f))
    return out

BLOCK=re.compile(r'import\s+(type\s+)?\{([^}]*)\}\s+from\s+["\'](@payroll/[a-z\-]+)["\']',re.S)

def imported_symbols(roots):
    """{symbol: first file} for value (non-type) imports from @payroll/engine and @payroll/wps"""
    res={}
    for root in roots:
        for f in src_files(root):
            t=read(f)
            for m in BLOCK.finditer(t):
                if m.group(1) or m.group(3) not in('@payroll/engine','@payroll/wps'): continue
                for s in m.group(2).split(','):
                    s=s.strip()
                    if s.startswith('type '): continue
                    s=s.split(' as ')[0].strip()
                    if s and s not in res: res[s]=os.path.relpath(f,R)
    return res

_cache={}
def tests_text(pkg):
    if pkg not in _cache:
        _cache[pkg]=[(os.path.relpath(f,R),read(f)) for f in glob.glob(R+'packages/%s/tests/**/*.ts'%pkg,recursive=True)]
    return _cache[pkg]

def tests_mention(pkg,keywords):
    return [n for n,t in tests_text(pkg) if any(k in t for k in keywords)]

def check(symbols,roots,pkg,keywords,engine_paths=()):
    for e in engine_paths:
        if not os.path.exists(R+e): return False,'engine path missing: '+e
    imp=imported_symbols(roots)
    found=[s for s in symbols if s in imp]
    if not found: return False,'no value import of %s under %s'%(symbols,roots)
    th=tests_mention(pkg,keywords)
    if not th: return False,'no %s test mentions %s'%(pkg,keywords)
    return True,'%s imported in %s; test %s'%(found[0],imp[found[0]].replace('apps/web/src/','web:').replace('packages/',''),th[0].replace('packages/','').replace('/tests',''))

if __name__=='__main__':
    WEB='apps/web/src/'
    C=[
     ('payslips',['calculatePayslip'],['packages/demo-data/src'],'engine',['calculatePayslip']),
     ('settlement',['calculateSettlement'],['packages/demo-data/src',WEB+'pay',WEB+'exitdocs'],'engine',['calculateSettlement']),
     ('gratuity',['calculateGratuity'],['packages/demo-data/src'],'engine',['calculateGratuity']),
     ('notice',['noticeServed','calculateNotice'],[WEB+'exitdocs'],'engine',['noticeServed','calculateNotice']),
     ('routes',['routeDues'],[WEB+'exitdocs'],'engine',['routeDues']),
     ('leave',['leaveBalance','leaveRule'],[WEB+'absence',WEB+'timeoff',WEB+'me'],'engine',['leaveBalance','leaveRule']),
     ('sick',['sickSteps','maternitySteps'],[WEB],'engine',['sickSteps','maternitySteps']),
     ('emirati',['evalLarge','evalMid','gccShare'],[WEB+'emirati'],'engine',['evalLarge','evalMid','gccShare']),
     ('ledger',['buildTrialBalance'],[WEB+'ledger',WEB+'gexport'],'engine',['buildTrialBalance']),
     ('expmap',['resolveExpenseMap'],[WEB+'ledger'],'engine',['resolveExpenseMap']),
     ('export',['buildExport'],[WEB+'gexport'],'engine',['buildExport']),
     ('docvat',['computeDocumentVat','checkBill','findDuplicates'],[WEB],'engine',['computeDocumentVat','checkBill','findDuplicates']),
     ('sif',['generateSif','validateSif'],['packages/demo-data/src'],'wps',['generateSif','validateSif']),
     ('explain',['explainTrace'],['packages/demo-data/src'],'engine',['explainTrace']),
     ('overtime',['computeDaySheet'],['packages/demo-data/src'],'engine',['computeDaySheet']),
     ('roster',['checkRoster'],['packages/demo-data/src'],'engine',['checkRoster']),
     ('probation',['calculateProbation'],['packages/demo-data/src'],'engine',['calculateProbation']),
     ('gpssa',['GPSSA_PACKS'],['packages/demo-data/src'],'engine',['GPSSA_PACKS']),
     ('deadlines',['DEADLINE_PACKS'],[WEB],'engine',['DEADLINE_PACKS']),
     ('payments',['demoLines','demoFunds'],[WEB],'engine',['demoLines','demoFunds']),
    ]
    for c in C:
        print(c[0],check(c[1],c[2],c[3],c[4]))
