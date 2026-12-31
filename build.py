"""Compile the verified edition to a self-contained Pages tree. Python 3.10+, standard library."""
import csv
from html import escape
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
OUT = ROOT / '_site'
subprocess.run([sys.executable, '-B', '-X', 'utf8', str(ROOT/'update.py')], cwd=ROOT, check=True)
MASTER = ROOT/'GLI_2026.2.zip'
OUT.mkdir(exist_ok=True)
for asset in ('googled4a65fb93fe30bdd.html','9d0db86936f3d0be6119ade41431331d.txt',
              'index.html','weight-map.html','style.css','app.js','model.js','mark.svg','world.json','NOTICE.txt','sans.woff2','serif.woff2','italic.woff2'):
    if asset.endswith(('.html','.css','.js','.txt')):
        (OUT/asset).write_text((ROOT/asset).read_text(encoding='utf8'),encoding='utf8',newline='\n')
    else:
        shutil.copyfile(ROOT/asset, OUT/asset)
with ZipFile(ROOT/'flags.zip') as z:
    z.extractall(OUT/'flags')
shutil.copyfile(MASTER,OUT/MASTER.name)
prior = ROOT/'GLI_2026.2_2026-12-27_tables.zip'
assert hashlib.sha256(prior.read_bytes()).hexdigest() == '81e4e1ba823d8bdfa5b42769ada711ed6dafd77f12e95254e0642f0ff1313c37'
shutil.copyfile(prior,OUT/prior.name)
revised = ROOT/'GLI_2026.2_2026-12-29_tables.zip'
assert hashlib.sha256(revised.read_bytes()).hexdigest() == 'cae92e90a02d923c6c61274b6894c8dc73207e4bdd68bd42ad60173894e6fa74'
shutil.copyfile(revised,OUT/revised.name)
shutil.copyfile(ROOT/'GLI_2026.2_2026-12-29.bib',OUT/'GLI_2026.2_2026-12-29.bib')

def dump(path,obj):
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf8')

def value(s):
    if s=='': return None
    if re.fullmatch(r'-?\d+(\.\d+)?',s): return float(s) if '.' in s else int(s)
    return s

def compile_edition(folder):
    subprocess.run([sys.executable,'-B',str(folder/'verify.py')],check=True)
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(folder))
    import verify as v
    book, = folder.glob('*Global*.xlsx')
    year=book.stem.split('_')[-1]
    edition=MASTER.stem.removeprefix('GLI_')
    assert edition.startswith(year+'.')
    # Check the revised citation against the sealed edition except for its version and publication fields.
    publication_version = edition+'-20261229'
    original=(folder/'CITATION.cff').read_text(encoding='utf8').rstrip()
    citation=(ROOT/'CITATION.cff').read_text(encoding='utf8').rstrip()
    original=original.replace(f'\nversion: "{edition}"', f'\nversion: "{publication_version}"')
    assert citation.startswith(original)
    extra=citation[len(original):]
    match=re.fullmatch(r'\ndoi: "(10\.5281/zenodo\.\d+)"\ndate-released: "(\d{4}-\d{2}-\d{2})"',extra)
    assert match, 'Unexpected deviation from the archived citation'
    doi,published=match.groups()
    shutil.copyfile(ROOT/'CITATION.cff',OUT/'CITATION.cff')
    assert (folder/'LICENSE').read_bytes()==(ROOT/'LICENSE').read_bytes()
    d=v.readbook(book,False)
    ix={s:{v.get(d,s,col,i):i for i in range(start,start+184)} for s,(col,start) in v.SPAN.items() if s in d}
    def read(name):
        with (folder/f'GLI_{name}_{year}.csv').open(encoding='utf-8-sig',newline='') as f:
            for row in csv.DictReader(f):
                yield {k:value(s) for k,s in row.items()}
    def cells(sheet,i,cols):
        return [v.get(d,sheet,c,i) for c in cols]
    def rows(sheet):
        return sorted(int(k[1:]) for k in d[sheet] if re.fullmatch('A[0-9]+',k))
    data={r['iso3']:r for r in read('Global_Liberty')}
    assert len(data)==184
    keys={}
    for n in ('Youth_Rights','Youth_Core','Expression','Sensitivity'):
        records=list(read(n))
        assert len(records)==184 and {r['iso3'] for r in records}==set(data)
        keys[n]=list(records[0])
        for r in records:
            c=data[r['iso3']]
            for k in r.keys() & c.keys():
                assert c[k]==r[k], (k,r['iso3'])
            c.update(r)
    legal=keys['Youth_Rights'][15:40]
    expression=keys['Expression'][8:]
    assert len(legal)==25 and len(expression)==8 and legal[-1]=='daytime_movement_score'
    meta={}
    info={}
    efw={v.get(d,'EFW_2023','A',r):r for r in range(2,167)}
    for iso,c in data.items():
        def by(sheet,cols):
            return cells(sheet,ix[sheet][iso],cols)
        c['region']=by('Economic','C')[0]
        # Preserve full internal precision for the adjustable model.
        c['rawEconomic']=by('Economic','DEFGHIJKLMNO')
        c['rawPersonal']=by('Personal',['C','D','G','H','I','J','AG'])
        c['rawLegal']=by('Youth Scores',[v.col(i) for i in [*range(3,25),27,28,29]])
        c['rawCoverage']=[int(x is not None) for x in c['rawLegal'][:22]]+by('Youth Rights',['AW','AX','AY'])
        c['rawImm']=by('Immigration','D')[0]
        c['rawExpression']=by('Expression','JKLMNOPQ')
        # Expose the workbook's source choices without assigning names to unknown fallbacks.
        fraser=cells('EFW_2023',efw[iso],'DEFGHIJKLM') if iso in efw else [None]*10
        origins=['Heritage' if v.num(x) else None for x in c['rawEconomic'][:2]]
        origins.extend('Fraser' if v.num(f) else 'Fallback' if v.num(x) else None
                       for f,x in zip(fraser,c['rawEconomic'][2:]))
        assert origins.count('Fraser')==c['efw_fields_used']
        assert origins.count('Fallback')==c['fallback_fields_used']
        info[iso]=dict(origins=origins,personalInputs=by('Personal','AB AC AD E F X Y Z'.split()),
                       personalRow=ix['Personal'][iso],economicRow=ix['Economic'][iso],y=[],a={},e={},l={},treaties=[],scenario={},main=by('Main','Q'),econ=by('Economic','ST'),
                       personal=by('Personal',['W','AJ']),draft=by('Conscription','EFGHIJ'),
                       gun=by('Firearms','CIKLNOP'),imm=by('Immigration','KLMPQRS'),
                       core=by('Youth Rights',['AR','AU']),digital=by('Youth Digital Model','NOPQRS'))
    for h in read('Homeschooling'):
        info[h['iso3']]['home']=h
    for i in rows('Youth Sources'):
        if i<5: continue
        iso=v.get(d,'Youth Sources','A',i)
        assert iso in data,(iso,i)
        info[iso]['y'].append([i,*cells('Youth Sources',i,'CDEFGHIJKLM')])
    for i in rows('IM Treaty Rights'):
        iso=v.get(d,'IM Treaty Rights','A',i)
        if iso in data: info[iso]['treaties'].append(cells('IM Treaty Rights',i,'BCDE'))
    for i in rows('Youth Scenarios'):
        iso,_,code=v.get(d,'Youth Scenarios','A',i).partition('|')
        if iso in data: info[iso]['scenario'][code]=cells('Youth Scenarios',i,'GH')
    for a in read('Expression_Assessments'):
        c=data[a['iso3']]
        rec=info[a['iso3']]['a']
        k=expression[len(rec)]
        assert a['score']==c[k]
        a['finding'],a['reason']=cells('Expression Assessments',a['assessment_row'],'KL')
        rec[k]=a
        meta[k]=[a['indicator'],a['weight']*100]
    for e in read('Expression_Evidence'):
        e['test'],e['finding']=cells('Expression Evidence',e['evidence_row'],'EJ')
        info[e['iso3']]['e'][e['evidence_id']]=e
    for r in read('Youth_Legal'):
        c=data[r['iso3']]
        rec=info[r['iso3']]['l']
        j=len(rec)
        k=legal[j]
        assert r['score']==c[k] and abs((c['rawCoverage'][j] or 0)-r['coverage'])<1e-8
        if r['source_sheet']=='Attendance and Care':
            r['scope']=cells('Attendance and Care',r['source_row'],'HIJO' if j==24 else 'GIJN')
        rec[k]=r
        code,weight=cells('Settings',93+min(j,23),'AC')
        assert code==r['facet_code']
        meta[k]=[r['activity'],weight/(2 if j>=23 else 1),v.get(d,'Youth Method','D',22+min(j,23))]
    for iso,rec in info.items():
        assert len(rec['a'])==8 and len(rec['l'])==25
        dump(OUT/'records'/f'{iso}.json',rec)
    graphics={}
    for slug in ('global','youth'):
        figure=ROOT/'figures'/f'{slug}-{edition}.png'
        if figure.is_file():
            (OUT/'figures').mkdir(exist_ok=True)
            shutil.copyfile(figure,OUT/'figures'/figure.name)
            graphics[slug]='figures/'+figure.name
    # Keep the signed-off ZIP intact. The reader presents the current data only.
    for name in ('REPORT.md','CHANGES.csv','CHANGED_VALUES.csv','README.md','verify.py'):
        (folder/name).unlink(missing_ok=True)
        (OUT/'data'/name).unlink(missing_ok=True)
    method=folder/'METHODOLOGY.md'
    body, revision = method.read_text(encoding='utf8').split('The 2026.2 changes and sources are listed in CHANGES.csv. ')
    body += '## 9. Web revision, 29 December 2026 UTC\n\n' + revision.split(' The original 2026.1 archive')[0]
    body += '\n\nSee the [first four decisions](https://mycroftroark.github.io/youth-rights-index/sources.html?status=revised), the [66 additional records](https://mycroftroark.github.io/youth-rights-index/sources.html?status=provisions) or CHANGES.csv in the complete edition.\n'
    body=body.replace('Publication update, 13 December 2026','Scoring narrow legal provisions').replace('The 2026.2 legal observations use existing scoring precedents. ','').replace(', following the Micronesia entries for service agreements and earnings in 2026.1','')
    method.write_text(''.join(line for line in body.splitlines(True) if '--baseline' not in line).rstrip()+'\n',encoding='utf8')
    sums=folder/'SHA256SUMS.txt'
    sums.write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n'
                            for p in sorted(folder.iterdir()) if p.is_file() and p!=sums),encoding='utf8')
    files={p.name:p.stat().st_size for p in sorted(folder.iterdir()) if p.is_file()}
    # Transmit field names once. Rehydrate before scoring, with no precision change.
    fields=list(next(iter(data.values())))
    assert all(list(c)==fields for c in data.values())
    dump(OUT/'index-data.json',dict(fields=fields,countries=[list(c.values()) for c in data.values()],meta=meta,legal=legal,expression=expression,
         graphics=graphics,files=files,edition=edition,year=year,archive=MASTER.name,bytes=MASTER.stat().st_size,hash=hashlib.sha256(MASTER.read_bytes()).hexdigest(),
         youthRecords=sum(len(i['y']) for i in info.values())))
    # Expose a machine-readable dataset record without a second edition manifest.
    url='https://mycroftroark.github.io/global-liberty-index/'
    formats={'.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
             '.csv':'text/csv','.zip':'application/zip'}
    metadata={'@context':'https://schema.org','@type':'Dataset',
              'name':'Global Liberty Index and Youth Rights Index',
              'version':publication_version,'dateModified':'2026-12-29','url':url,'license':url+'data/LICENSE',
              'creator':{'@type':'Organization','name':'Global Liberty Index'},
              'description':'A libertarian measure of individual liberty, covering property, exchange, expression, migration, firearms, conscription and youth rights across 184 jurisdictions.',
              'keywords':['individual liberty','economic freedom','freedom of expression','immigration','firearms','conscription','youth rights'],
              'isAccessibleForFree':True,'distribution':[
                  {'@type':'DataDownload','name':name,'encodingFormat':formats[Path(name).suffix],
                   'contentUrl':url+('' if name==MASTER.name else 'data/')+name}
                  for name in [MASTER.name,*files] if Path(name).suffix in formats]}
    if doi:
        metadata.update(identifier='https://doi.org/'+doi,datePublished=published)
    page=OUT/'index.html'
    html=page.read_text(encoding='utf8')
    # Key evidence requests to the data schema as well as the edition.
    html=html.replace('<html lang="en">','<html lang="en" data-rev="'+hashlib.sha256((ROOT/'build.py').read_bytes()+MASTER.read_bytes()).hexdigest()[:12]+'">')
    for asset in ('model.js','app.js','style.css','mark.svg'):
        fingerprint=hashlib.sha256((OUT/asset).read_bytes()).hexdigest()[:12]
        html=html.replace('"'+asset+'"','"'+asset+'?v='+fingerprint+'"')
    pages=[
        ('global','Global Liberty Index','global','Compare economic and personal freedom in 184 jurisdictions, from taxes and property rights to speech, immigration, firearm ownership, conscription and youth rights.'),
        ('youth','Youth Rights Index','youth_rights','When can young people work, keep their earnings or sign a lease independently? Compare legal autonomy across 24 areas of life in 184 jurisdictions.')]
    for slug,name,key,description in pages:
        path='' if slug=='global' else 'youth.html'
        title=f'{name} {year} | '+('Freedom rankings by country' if slug=='global' else 'Interactive rankings and weights')
        tags=[f'<title>{title}</title>',f'<link rel="canonical" href="{url}{path}">',
              f'<meta name="description" content="{description}">',
              f'<meta property="og:url" content="{url}{path}">',
              '<meta property="og:type" content="website">',
              '<meta property="og:site_name" content="Global Liberty Index">',
              '<script type="application/ld+json">'+json.dumps(metadata).replace('<',r'\u003c')+'</script>']
        if doi: tags.append(f'<meta name="citation_doi" content="{doi}">')
        for attr,prefix in [('property','og'),('name','twitter')]:
            props={'title':title,'description':description}
            if slug in graphics:
                props.update(image=url+graphics[slug])
                props['image:alt']=f'{name} {edition} world map and five highest scores'
                if prefix=='og':
                    props.update({'image:width':'1600','image:height':'840','image:type':'image/png'})
                else: props['card']='summary_large_image'
            tags.extend(f'<meta {attr}="{prefix}:{k}" content="{escape(v)}">' for k,v in props.items())
        ordered=sorted(data.values(),key=lambda c:(c[key+'_rank'] or 999,c['country']))
        def row(c):
            rank=c[key+'_rank'] or '—'
            value=c[key+'_score']
            score='—' if value is None else f'{value:.3f}'
            return f'<tr><td>{rank}</td><th scope="row">{escape(c["country"])}</th><td>{score}</td></tr>'
        fallback=f"""
        <div class="wrap section static">
        <h1>{name} {edition}</h1><p>{description}</p>
        <p><a href="./">Global rankings</a> · <a href="youth.html">Youth rankings</a> ·
        <a href="{MASTER.name}">Download edition</a> · <a href="data/METHODOLOGY.md">Methodology</a></p>
        <p>Global Liberty Index (2026). <cite>Global Liberty Index and Youth Rights Index 2026</cite> (Version {publication_version}, 29 December 2026 UTC, second review) [Dataset]. Zenodo. <a href="https://doi.org/{doi}">{doi}</a>.
        <a href="{revised.name}">Dated CSV bundle</a> · <a href="GLI_2026.2_2026-12-29.bib" download>BibTeX</a> · <a href="https://doi.org/10.5281/zenodo.25167710">Original release</a></p>
        <table><thead><tr><th>Rank</th><th>Jurisdiction</th><th>Score / 10</th></tr></thead>
        <tbody>{''.join(map(row,ordered))}</tbody></table></div>"""
        content=html.replace('<!-- edition metadata -->','\n'.join(tags))
        content=content.replace('<!-- published rankings -->',fallback)
        (OUT/(path or 'index.html')).write_text(content,encoding='utf8',newline='\n')
    import explore
    explore.build(OUT,url,data,meta,legal,expression,edition,year,
                  {iso: rec['home'] for iso,rec in info.items()})
    for name in files:
        shutil.copyfile(folder/name,OUT/'data'/name)
    print('Built',edition,len(data),'profiles and',sum(len(i['y']) for i in info.values()),'youth source records')

(OUT/'data').mkdir(exist_ok=True)
with TemporaryDirectory() as tmp:
    with ZipFile(MASTER) as z:
        assert all(Path(n).name==n for n in z.namelist())
        z.extractall(tmp)
    compile_edition(Path(tmp))

