"""Build GLI 2026.2 from the fixed 2026.1 archive. Standard library only."""
import zipfile,sys,re,hashlib,csv,io,os,tempfile,copy
from pathlib import Path
from xml.sax.saxutils import escape
from xml.etree import ElementTree as ET
from evidence import changes, observations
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
for (iso,k),(old,grade,*fields) in observations.items():
 a=records[iso,k]
 cell=a['score_cell']
 i=int(a['source_row'])
 assert d[T].get(cell)==old and d[U]['A'+str(i)]==iso and d[U]['C'+str(i)]==k
 d[T][cell]=grade
 for col,x in zip('FGHIJKLM',fields):put(U,col,i,x)
 log.append([f'Y{len(log):03}',iso,value('Main','B',iso),k,T,cell,cell,old,grade,'Coverage' if old is None else 'Evidence' if old == grade else 'Scoring',fields[0]+' '+fields[5],fields[1]+' | '+' | '.join(fields[-2:])])
# The second 29 December review supplies exact source locations and old grades.
review=Path('provisions.csv').read_text(encoding='utf8')
(root/'provisions.csv').write_bytes(review.encode('utf8'))
items=list(csv.DictReader(io.StringIO(review)))
by_cell={r['score_cell']:r for r in items}
assert len(by_cell)==len(items)==66
assert v.Counter(r['decision'] for r in items)=={'Age':5,'Comparator':13,'Scope':1,'Citation':39,'Reference repair':8}
source_rows=set()
for r in items:
 iso,k,cell=r['iso3'],r['facet_code'],r['score_cell']
 a=records[iso,k]
 i=int(a['source_row'])
 old,grade=float(r['previous_score']),float(r['revised_score'])
 assert (iso,k) not in observations and d[T][cell]==old
 assert a['score_cell']==cell and r['source_row']==a['source_row'] and value('Main','B',iso)==r['country']
 assert (old!=grade)==bool(r['reason']) and 0<=grade<=10
 if r['decision']=='Age':assert grade==v.r3(10*(18-int(r['age']))/18)
 if old!=grade:d[T][cell]=grade
 note=' '.join(s for s in (r['previous_basis'],r['finding'],r['qualifications'],r['application'],r['reason']) if s)
 refs=' | '.join(s for s in (r['authority'],r['url'],r['second_url'],r['additional_check']) if s)
 if k=='DIGITAL':
  n='Youth Digital Model'
  assert a['source_sheet']==n and cell=='X173' and i==174 and d[n]['B174']=='ARM' and old==grade
  put(n,'P',i,r['url'])
 else:
  assert a['source_sheet']==U and d[U]['A'+str(i)]==iso and d[U]['C'+str(i)]==k
  fields=[r['finding'],r['authority'],r['scope'],r['age'],r['qualifications'],r['application'],r['url'],r['second_url']]
  for col,x in zip('FGHIJKLM',fields):put(U,col,i,x or None)
  source_rows.add(str(i))
 log.append([f'Y{len(log):03}',iso,r['country'],k,T,cell,cell,old,grade,'Evidence' if old==grade else 'Scoring',note,refs])
# Corresponding supporting records also point to superseded document paths.
for row,cell,field in [(3766,'X173','url'),(6832,'X173','url'),(6668,'N128','url'),(6669,'O128','url'),
                       (5316,'J128','second_url'),(5119,'W128','url'),(5075,'F16','additional_check'),(5816,'N16','additional_check')]:
 r=by_cell[cell]
 assert d[U]['A'+str(row)]==r['iso3'] and d[U]['L'+str(row)].startswith('https://') and r[field]
 if row==3766:
  old=d[U]['L3766']
  assert old in d[U]['F3766']
  d[U]['F3766']=d[U]['F3766'].replace(old,r[field])
 put(U,'L',row,r[field])
(root/'CHANGES.csv').write_bytes(v.contents(log))
# The status describes the current score. Keep earlier reviews in the finding.
relabelled=set()
for (iso,k),a in records.items():
 if a['source_sheet']!=U or d[T].get(a['score_cell']) is None:continue
 i=int(a['source_row'])
 if v.get(d,U,'G',i)!='Documented, insufficient scope to score':continue
 assert v.get(d,U,'A',i)==iso and v.get(d,U,'C',i)==k
 assert v.get(d,U,'E',i)=='Current classification' and v.get(d,U,'F',i)
 put(U,'G',i,'Scored (see column F for scope)')
 relabelled.add((iso,i))
assert len(relabelled)==143 and len({iso for iso,i in relabelled})==111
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
 if iso not in {r[0] for r in changes} | {k[0] for k in observations} | {r['iso3'] for r in items}:assert youth==see(C,'C')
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
   if n==U:
    text=b.decode()
    for key in observations:
     row=records[key]['source_row']
     text=re.sub(r'(<row r="'+row+r'"[^>]*? ht=")[0-9.]+(")',lambda m:m[1]+'108'+m[2],text)
    for row in source_rows:
     text=re.sub(r'(<row r="'+row+r'"[^>]*? ht=")[0-9.]+(")',lambda m:m[1]+'126'+m[2],text)
    b=text.encode()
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

The 2026.2 changes and sources are listed in CHANGES.csv. The first 29 December 2026 web revision applied Article 78(3) to Albania’s daily hours, recognised Hungary’s approval route for independent residence at 16 and used the general student threshold in Uzbekistan’s Article 118 for light work. Uzbekistan’s general entry score remains at age 16.

The second review on 29 December covers 66 additional records in ten jurisdictions. Five grades change with the legal age. Thirteen follow the existing treatment of comparable rights and one adjusts the scope of an age-16 confidentiality provision. The other 47 grades stay unchanged. The file provisions.csv separates the legal finding from the conditions, supporting evidence, earlier basis and scoring decision. Its previous_score refers to the preceding web tables. The comparison in CHANGED_VALUES.csv still starts with 2026.1. The original 2026.1 archive is available at https://doi.org/10.5281/zenodo.25142918.
''')
for n in ['Main','Rankings']:
 print(n,sum(value(n,'D',i)!= (gd if n=='Main' else yd)[n]['D'+str(j)] for j,i in enumerate([(gd if n=='Main' else yd)[n]['C'+str(r)] for r in range(5,189)],5)))
report="# Global Liberty Index and Youth Rights Index 2026.2\n\nWeb revision, 29 December 2026, second review. See provisions.csv for the 66 decisions in this review and CHANGES.csv for the cumulative record since 2026.1. The first review changed three grades. This review changes 19. Neither changes scored coverage.\n"
(root/'REPORT.md').write_text(report)
files=sorted(p for p in root.iterdir() if p.name!='SHA256SUMS.txt' and p.is_file())
(root/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n' for p in files))
with zipfile.ZipFile('GLI_2026.2.zip','w') as z:
 for p in files+[root/'SHA256SUMS.txt']:z.writestr(zipfile.ZipInfo(p.name,(2026,12,13,0,0,0)),p.read_bytes(),compress_type=8)
