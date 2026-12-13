"""Build GLI 2026.2 from the fixed 2026.1 archive. Standard library only."""
import zipfile,sys,re,hashlib,csv,io,os,tempfile,copy
from pathlib import Path
from xml.sax.saxutils import escape
from xml.etree import ElementTree as ET
from evidence import changes
src=Path('GLI_2026.1.zip')
base='a5a4571772d20bd2e5891faf08272dc0981442307ab929a469a1341687938962'
assert hashlib.sha256(src.read_bytes()).hexdigest()==base
work=tempfile.TemporaryDirectory()
root=Path(work.name)
with zipfile.ZipFile(src) as z:z.extractall(root)
sys.path.insert(0,str(root))
sys.dont_write_bytecode=True
import verify as v
G=next(root.glob('*Global*.xlsx'));Y=next(root.glob('*Youth*.xlsx'))
gd=v.readbook(G,False);yd=v.readbook(Y,False)
d=copy.deepcopy(gd);d['Rankings']=copy.deepcopy(yd['Rankings'])
ix=v.index(d)
T,C,U=v.T,v.C,v.U
def put(n,c,i,val):
 key=c+str(i)
 if val is None:d[n].pop(key,None)
 else:d[n][key]=val
def value(n,c,iso):return v.get(d,n,c,ix[n][iso])
records={(a['iso3'],a['facet_code']):a for a in csv.DictReader(open(root/v.csvname('Youth_Legal'),encoding='utf-8-sig'))}
log=[v.table((root/'CHANGES.csv').read_bytes())[0]]
for iso,k,score,ref,note,urls in changes:
 a=records[iso,k];cell=a['score_cell'];i=int(a['source_row']);old=d[T].get(cell)
 assert (old is None)!=(score is None) and d[U]['A'+str(i)]==iso and d[U]['C'+str(i)]==k
 if score is None:d[T].pop(cell)
 else:d[T][cell]=score
 method={'APPRENTICE':'Direct age required. No age inferred from silence.','GUARDIAN':'Adult or court-led custody route, as in Jamaica and Belize.','BUSINESS':'Limited corporate proxy as in Tonga.','CREDIT':'Assisted credit proxy only. See the sensitivity check in the report.'}.get(k,'Micronesia maritime precedent. Multiply the age score by 0.375, then round to three decimals.')
 for col,x in zip('FGHIJKLMN',[ref+'. '+note,'Statutory proxy' if score!=None else 'Unscored',a['activity'],('15' if iso=='TON' else '16') if k in ('SERVICE','EARNINGS') else None,method,'2026.2 · '+(v.fmt(score) if score!=None else 'Blank'),urls.split(' | ')[0],' | '.join(urls.split(' | ')[1:]) or None,iso+' / '+k+' / 2026.2']):
  put(U,col,i,x)
 log.append([f'Y{len(log):03}',iso,value('Main','B',iso),k,T,cell,cell,old,score,'Coverage' if score!=None else 'Withdrawn',note+' '+method,ref+' | '+urls])
(root/'CHANGES.csv').write_bytes(v.contents(log))
# Recompute the legal basket and every dependent composite.
fac=[v.col(j) for j in [*range(3,25),27,28,29]]
w=[d[T][c+'189'] for c in fac]
classified=v.Counter(d[U]['A'+str(i)] for i in range(5,8921) if v.get(d,U,'E',i)=='Current classification' and v.get(d,U,'F',i))
for iso in ix[T]:
 def setfields(n,cols,vs):
  for c,x in zip(cols,vs):put(n,c,ix[n][iso],x)
 def see(n,c):return value(n,c,iso)
 a=[see(T,c) for c in fac]
 q=[int(x!=None) for x in a[:22]]+[see(T,c) for c in ['AF','AG','AH']]
 count=sum(x!=None for x in a[:23])+int(any(x!=None for x in a[23:]))
 mass=sum(z*y for z,y in zip(w,q))
 legal=sum((x or 0)*z*y for x,z,y in zip(a,w,q))/mass
 core=see(C,'AH');youth=v.r3(.3*core+.7*legal)
 if iso not in {r[0] for r in changes}:assert youth==see(C,'C')
 setfields(T,['Y','Z','AD','AE'],[count,classified[iso],mass,.7*legal])
 setfields(C,'CDEFG',[youth,classified[iso],count,mass,v.r3(youth-core)])
 setfields('Rankings','DEFG',[youth,count,mass,v.r3(legal)])
 other=v.r3(v.avg([see('Other','E'),see('Other','F'),youth],[.25,.25,.5]))
 setfields('Other','DG',[other,youth])
 total=v.r3(.45*see('Main','E')+.35*see('Main','F')+.2*other)
 setfields('Main','DGINV',[total,other,youth,count,mass])
for n in ['Other','Main','Rankings']:
 for i in ix[n]:
  rank=1+sum(value(n,'D',j)>value(n,'D',i) for j in ix[n])
  put(n,'A',ix[n][i],rank)
  if n=='Other':put('Main','L',ix['Main'][i],rank)
 if n=='Other':continue
 # Country and ISO are the only constant inputs. Keep Excel's row-relative formulas in place.
 rows=sorted(ix[n],key=lambda j:(value(n,'A',j),value(n,'B',j)))
 before=d[n].copy()
 for idx,i in enumerate(rows,5):
  for c in 'ABCDEFGHIJKLMNOPQRSTUV' if n=='Main' else 'ABCDEFGHI':put(n,c,idx,before.get(c+str(ix[n][i])))
ix=v.index(d)
count=sum(value(T,'Y',i) for i in ix[T]);mean=sum(value(T,'AD',i) for i in ix[T])/184
full=sum(value(T,'AD',i)>.99999999 for i in ix[T])
for j,c in enumerate(fac[:22],22):put('Youth Method','F',j,sum(value(T,c,i)!=None for i in ix[T]))
d['Youth Method'].update(B6=sum(classified.values()),B7=sum(d['Youth Method']['F'+str(j)] for j in range(22,44)),B8=count/4416)
d['Settings'].update(F18=count/4416,F19=mean,G18=f'{count:,} of 4,416 legal facets scored.')
print('Coverage',count,mean,full)
print([(i,value('Rankings','A',i),value(C,'C',i),value(C,'E',i),round(value(C,'F',i),4)) for i in ix['Rankings'] if value('Rankings','A',i)<6 or i in {r[0] for r in changes}])
sen=v.verify(d)
assert not v.issues,v.issues[:6]
old={p.name:p.read_bytes() for p in root.glob('*.csv')}
out=v.extracts(d,sen)
for n,b in out.items():(root/n).write_bytes(b)
(root/'CHANGED_VALUES.csv').write_bytes(v.diffs(old,out))
def patchbook(p,original):
 new={n:d[n] for n in original if n not in ['Compare','Start Here','Settings']}
 new['Settings']=original['Settings'].copy()
 for a in ('F18','F19','G18'):new['Settings'][a]=d['Settings'][a]
 new['Start Here']=original['Start Here'].copy()
 new['Start Here']['A2']=new['Start Here']['A2'].replace('2026.1','2026.2')
 if p==Y:new['Start Here']['A16']=f'{count/4416:.2%} of the legal facets have a score. Mean weighted coverage is {mean:.2%}. Partial geographic coverage reduces the weight used.'
 cmp=new['Compare']=original['Compare'].copy()
 fields={8:('Rankings','D'),9:('Rankings','A'),10:('Rankings','G'),12:('Rankings','F'),13:('Rankings','E'),31:(T,'G'),35:(T,'K')} if p==Y else {8:('Main','D'),9:('Main','A'),12:('Main','G'),18:('Main','V'),30:('Main','I')}
 for j,(n,c) in fields.items():
  b,g=[value(n,c,cmp[k+'5']) for k in 'BC']
  cmp['B'+str(j)]=b;cmp['C'+str(j)]=g;cmp['D'+str(j)]=v.r3((b-g)*(100 if c in ('F','V') else 1))
 changeset={n:{a:new[n].get(a) for a in new[n].keys()|tab.keys() if not v.equal(new[n].get(a),tab.get(a))} for n,tab in original.items()}
 with zipfile.ZipFile(p) as z,zipfile.ZipFile(p.with_suffix('.tmp'),'w',8) as dest:
  rel={x.get('Id'):x.get('Target') for x in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
  files={'xl/'+rel[e.get(v.R+'id')]:e.get('name') for e in ET.fromstring(z.read('xl/workbook.xml')).find(v.M+'sheets')}
  for f in z.namelist():
   b=z.read(f);n=files.get(f);delta=changeset.get(n)
   if delta:
    def replace(m):
     a=m[2]
     if a not in delta:return m[0]
     x=delta.pop(a);start=re.sub(r' t="[^"]+"','',m[1]);body=m[3] or ''
     fm=re.sub(r'<v(?:/>|>.*?</v>)','',body,flags=re.S)
     assert not fm or fm.startswith('<f'),(n,a,fm[:100])
     if x==None and not fm:return start+'/>'
     if isinstance(x,str) and not fm:return start+' t="inlineStr"><is><t>'+escape(x)+'</t></is></c>'
     return start+(' t="str"' if isinstance(x,str) or x is None else '')+'>'+fm+'<v>'+escape('' if x is None else str(x))+'</v></c>'
    b=re.sub(r'(<c r="([A-Z]+[0-9]+)"[^>]*?)(?:/>|>(.*?)</c>)',replace,b.decode(),flags=re.S).encode()
    assert not delta,(n,list(delta)[:10])
   dest.writestr(zipfile.ZipInfo(f,(2026,12,13,0,0,0)),b,compress_type=8)
 p.with_suffix('.tmp').replace(p)
patchbook(G,gd);patchbook(Y,yd)
def change(p,*pairs):
 path=root/p
 t=path.read_text()
 for a,b in pairs:
  assert a in t,a
  t=t.replace(a,b)
 path.write_text(t)
change('verify.py',('2026.1','2026.2'),(v.BASE,base),(".replace('GLI_', 'OLEFI_')",''),('OLEFI_', 'GLI_'))
for fn in ['README.md','CITATION.cff','RIGHTS.md']:change(fn,('2026.1','2026.2'))
for fn in ['README.md','METHODOLOGY.md']:change(fn,('4,185',f'{count:,}'),('94.20%',f'{mean:.2%}'))
change('README.md',('85 jurisdictions cover',f'{full} jurisdictions cover'),('Micronesia and New Zealand are separated by 0.001 Youth points, with 64.78% and 100% legal coverage respectively.',f'Micronesia has {value(C,"F","FSM"):.2%} legal coverage versus 100% for New Zealand.'))
change('METHODOLOGY.md',('GLI_Public_Release_2026_Final.zip',src.name))
with (root/'METHODOLOGY.md').open('a') as fp:fp.write('''

## 8. Publication update, 13 December 2026

The 2026.2 legal observations use existing scoring precedents. A narrow maritime route uses 0.375 times the ordinary age score, following the Micronesia entries for service agreements and earnings in 2026.1. Wage allocation means directing pay to a nominated recipient. Receiving pay alone does not qualify. Corporate entry alone uses 0.5, a court or party-led change of custody uses 2, and assisted borrowing uses 1. The source notes identify the scope of each proxy. The proxy grade describes the documented route only. Measured coverage counts a graded facet at its scheduled weight even when the underlying route is narrow.

The 2026.2 changes and sources are listed in CHANGES.csv. The original 2026.1 archive is available at https://doi.org/10.5281/zenodo.25142918.
''')
for n in ['Main','Rankings']:
 print(n,sum(value(n,'D',i)!= (gd if n=='Main' else yd)[n]['D'+str(j)] for j,i in enumerate([(gd if n=='Main' else yd)[n]['C'+str(r)] for r in range(5,189)],5)))
def alt(iso,remove):
 rows=[x for x in v.table(out[v.csvname('Youth_Legal')])[1:] if x[0]==iso and x[1] not in remove and x[3]]
 weights=[float(x[4])*float(x[5]) for x in rows]
 return v.r3(.3*value(C,'AH',iso)+.7*v.avg([float(x[3]) for x in rows],weights))
def nr(n,col):
 prev=gd if n=='Main' else yd
 return sum(value(n,col,prev[n]['C'+str(j)])!=prev[n][col+str(j)] for j in range(5,189))
report=f"""# Global Liberty Index and Youth Rights Index 2026.2

13 December 2026 · Changes from 2026.1 · 184 jurisdictions

New Zealand leads the Youth Rights Index at 5.059. Papua New Guinea ranks second at 4.903. Micronesia and Tonga now rank third and fourth. The changes reflect new evidence and corrections to the same edition. They do not measure a change in national laws over time.

| Index | Scores changed | Ranks changed | Leader | Score |
|---|---:|---:|---|---:|
"""
for n in ['Main','Rankings']:
 report+=f"| {'Global Liberty' if n=='Main' else 'Youth Rights'} | {nr(n,'D')} | {nr(n,'A')} | {d[n]['B5']} | {d[n]['D5']:.3f} |\n"
report+=f"""
## Coverage and comparisons

Fourteen additions and three withdrawals bring scored facets from 4,185 to {count:,} of 4,416. Mean legal weight covered rises from 94.20% to {mean:.2%}. The full basket is observed in {full} jurisdictions. All weights, the 70% legal and 30% core blend, and the rules for incomplete data are unchanged.

| Jurisdiction | Facets before → after | Weight covered | Score before → after | Rank before → after |
|---|---:|---:|---:|---:|
"""
for i in ix['Rankings']:
 a=next(j for j in range(5,189) if yd['Rankings']['C'+str(j)]==i)
 prev=lambda c:yd['Rankings'][c+str(a)]
 if prev('D')==value(C,'C',i):continue
 report+=f"| {prev('B')} | {prev('E')} → {value(C,'E',i)} | {value(C,'F',i):.2%} | {prev('D'):.3f} → {value(C,'C',i):.3f} | {prev('A')} → {value('Rankings','A',i)} |\n"
report+=f"""
## What the evidence establishes

- In Tonga, a crew member signs ordinary shipping articles and may agree to allot wages. Apprentices have a separate guardian requirement. The wage findings for seven other jurisdictions also concern specific maritime work. They establish no general power over family assets.
- Micronesia's custody grade uses a party-led route under inherited law and state provisions. Its credit proxy is limited to endorsed student borrowing. Leaving that loan route unscored gives {alt('FSM',['CREDIT']):.3f}. Leaving both new grades out gives {alt('FSM',['CREDIT','GUARDIAN']):.3f}. These scope decisions matter for the ordering.
- Somalia's company law sets a founder threshold. The custody findings in Somalia and Sudan establish judicial remedies with limited scope. Formal law can differ sharply from practical access.
- The apprenticeship scores of 8 in Bolivia, 10 in Brunei and 6 in Pakistan lacked the distinct entry ages required by Youth Method. An exception, a signature rule or an unspecified minimum cannot supply the missing age.

## Checks and limits

The review compared the full set of 184 country rows and targeted legal outliers. It did not re-research every statute. Afghanistan, Sudan, Chad and Somalia still have large gaps. No national curfew score was inferred by extrapolating local rules. Papua New Guinea and Ghana have maritime wage rules but additional under-18 restrictions. The Bangladesh ordinance and later minimum-age material do not give a sufficiently clear ordinary threshold for this pass. Missing grades remain outside the calculation.

[Decisions and sources](CHANGES.csv) · [All revised values in the rankings tables](CHANGED_VALUES.csv) · [Sensitivity](GLI_Sensitivity_2026.csv)

The verifier independently recomputes the released scores, coverage, ranks and sensitivity results from workbook inputs. The update preserves the original Excel formulas and refreshes their dependent cached results. Desktop Excel was not used for this update.
"""
(root/'REPORT.md').write_text(report)
files=sorted(p for p in root.iterdir() if p.name!='SHA256SUMS.txt' and p.is_file())
(root/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n' for p in files))
with zipfile.ZipFile('GLI_2026.2.zip','w') as z:
 for p in files+[root/'SHA256SUMS.txt']:z.writestr(zipfile.ZipInfo(p.name,(2026,12,13,0,0,0)),p.read_bytes(),compress_type=8)
