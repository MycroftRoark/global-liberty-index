

'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const crypto=require('node:crypto')
const {setup,recalc,rank}=require('./_site/model.js')
const db=require('./_site/index-data.json')
const [map]=require('./_site/world.json')
const fields=db.fields
assert.equal(new Set(fields).size,fields.length)
assert(db.countries.every(row=>row.length===fields.length))
const {weights,groups}=setup(db)
assert(db.countries.every(c=>Object.keys(c).length===fields.length))
const rows=db.countries
assert.equal(rows.length,184)
assert.equal(new Set(rows.map(c=>c.iso3)).size,184)
const digest=name=>crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex')
assert.equal(digest('_site/'+db.archive),db.hash)
for(const line of fs.readFileSync('_site/data/SHA256SUMS.txt','utf8').trim().split(/\r?\n/)){
  const [expected,name]=line.split('  ')
  assert.equal(digest('_site/data/'+name),expected,name)
}
for(const path of Object.values(db.graphics)){
  const file=fs.readFileSync('_site/'+path)
  assert.equal(digest(path),digest('_site/'+path))
  assert.equal(file.readUInt32BE(16),1600)
  assert.equal(file.readUInt32BE(20),840)
}
const calculated=rows.map(c=>recalc(c,weights))
let sources=0,ids=0,observed=0
for(const [i,c] of rows.entries()){
  const r=calculated[i]
  for(const k of Object.keys(groups))assert.equal(r[k],c[k],c.iso3+' '+k)
  for(const k of ['weighted_legal_coverage','expression_weighted_coverage','economic_weight_covered','personal_weight_covered','other_weight_covered'])
    assert(Math.abs(c[k]-r[k])<1e-9, c.iso3+' '+k)
  assert.equal(r.activeCount,c.legal_facets_scored)
  assert(map[c.iso3] && fs.existsSync('_site/flags/'+c.iso3+'.svg'))
  const q=require('./_site/records/'+c.iso3+'.json')
  assert.equal(q.origins.length,12)
  assert.equal(q.origins.filter(s=>s==='Fraser').length,c.efw_fields_used)
  assert.equal(q.origins.filter(s=>s==='Fallback').length,c.fallback_fields_used)
  q.origins.forEach((s,j)=>assert.equal(s===null,c.rawEconomic[j]===null))
  const [civil,criminal,vd,moveA,moveB,...association]=q.personalInputs
  const mean=xs=>{const a=xs.filter(Number.isFinite);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null}
  const near=(a,b,tol=.000501)=>assert(a===b||(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<tol),c.iso3)
  near(c.rule_of_law,[civil,criminal,vd].every(Number.isFinite)?.7*(.4*civil+.6*criminal)+.3*vd:vd)
  near(c.movement,mean([moveA,moveB]),1e-9)
  near(c.association_civil_society,mean(association))
  sources+=q.y.length
  ids+=Object.keys(q.e).length
  for(const k of db.legal)assert.equal(q.l[k].score,c[k])
  for(const k of db.expression){
    const a=q.a[k]
    assert.equal(a.score,c[k])
    if(a.score!==null){
      observed++
      for(const id of a.evidence_ids.split('|'))assert.equal(q.e[id.trim()].iso3,c.iso3)
    }
  }
}
assert.deepEqual([sources,ids,observed],[8916,1662,1279])
for(const key of ['global','economic','personal','other','youth','core','expression','immigration']){
  assert.deepEqual(rank(calculated,key+'_score'),rows.map(c=>c[key+'_rank']),key)
}
for(const [key,alt] of [['global_score','global_equal_categories'],['expression_score','expression_equal_weights'],['youth_score','youth_equal_blend']]){
  const w=structuredClone(weights)
  w[key].fill(1)
  const changed=rows.map(c=>recalc(c,w))
  assert.deepEqual(changed.map(c=>c[key]),rows.map(c=>c[alt]))
  assert.deepEqual(rank(changed,key),rows.map(c=>c[alt+'_rank']))
}
const threshold=structuredClone(weights)
threshold.minimum=24
for(const c of rows.filter(c=>c.legal_facets_scored<24)){
  const r=recalc(c,threshold)
  assert.equal(r.youth_score,c.core_score)
  assert.equal(r.weighted_legal_coverage,0)
  assert.equal(r.legal_score,null)
}
for(const c of rows){
  const r=recalc(c,{...weights,youth_score:[0,100]})
  assert.equal(r.legal_score,null)
  assert.equal(r.youth_score,c.core_score)
  assert.equal(r.missingness_lower,c.missingness_lower)
  assert.equal(r.missingness_upper,c.missingness_upper)
  const x=recalc(c,{...weights,expression_score:[1,0,0,0,0,0,0,0]})
  assert.equal(x.missingness_lower,c.government_criticism)
  assert.equal(x.missingness_upper,c.government_criticism)
}
const extreme=structuredClone(weights)
extreme.legal_score.fill(0)
extreme.legal_score[23]=1
extreme.minimum=2
for(const c of rows)assert.equal(recalc(c,extreme).youth_score,c.core_score)
assert.deepEqual(rank([0,null,2,2,1].map(x=>({x})),'x'),[4,null,1,1,3])
assert.equal(rows.filter(c=>c.immigration_score===null).length,20)
console.log('PASS: 184 profiles, 10 score groups, 8 rank series, 3 alternative models, coverage, cutoffs, ties, source joins, economic provenance, Personal inputs, geography and downloads.')



function checkDataset(html, root) {
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  const datasets = []
  function visit(item) {
    if (!item || typeof item !== 'object') return
    if ([item['@type']].flat().includes('Dataset')) datasets.push(item)
    Object.values(item).forEach(visit)
  }
  blocks.forEach(m => visit(JSON.parse(m[1])))
  assert.equal(datasets.length, 1, 'Expected one complete Dataset. Reference related archives by DOI URL.')
  const [d] = datasets
  for (const key of ['name','description','identifier','version']) {
    assert.equal(typeof d[key], 'string', 'Missing dataset '+key)
    assert(d[key].trim(), 'Empty dataset '+key)
  }
  assert(d.creator?.name?.trim(), 'Missing creator name')
  assert.match(d.license, /^https:\/\/\S+$/, 'Missing license URL')
  assert.match(d.identifier, /^https:\/\/doi\.org\/10\./)
  assert(d.distribution?.length, 'No downloads declared')
  for (const {contentUrl, encodingFormat} of d.distribution) {
    assert(contentUrl.startsWith(d.url) && encodingFormat, 'Invalid distribution '+contentUrl)
    const file = decodeURIComponent(contentUrl.slice(d.url.length))
    assert(file && !file.includes('..') && fs.statSync(root+'/'+file).size > 0, 'Missing download '+file)
  }
  return d
}

// Social crawlers and readers without scripting receive a complete, edition-specific table.
const cff=fs.readFileSync('CITATION.cff','utf8')
assert.equal(digest('CITATION.cff'),digest('_site/CITATION.cff'))
const doi=cff.match(/^doi: "(.+)"$/m)?.[1]
for(const [slug,file,key] of [['global','index.html','global'],['youth','youth.html','youth_rights']]){
  const html=fs.readFileSync('_site/'+file,'utf8')
  const schema=checkDataset(html, '_site')
  if(doi){
    assert.equal(schema.identifier,'https://doi.org/'+doi)
    assert(html.includes(`name="citation_doi" content="${doi}"`))
  }
  const canonical=schema.url+(slug==='global'?'':file)
  assert(html.includes(`rel="canonical" href="${canonical}"`))
  assert(html.includes(`property="og:url" content="${canonical}"`))
  if(db.graphics[slug]){
    for(const prefix of ['og','twitter'])assert(html.includes(`"${prefix}:image" content="${schema.url+db.graphics[slug]}"`))
    assert(html.includes('name="twitter:card" content="summary_large_image"'))
  }
  const cells=[...html.matchAll(/<tr><td>([^<]+)<\/td><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><\/tr>/g)]
  assert.equal(cells.length,184)
  const expected=new Map(rows.map(c=>[c.country,c]))
  let previous=0
  for(const [,rank,name,score] of cells){
    const country=name.replaceAll('&amp;','&').replaceAll('&#x27;',"'")
    const c=expected.get(country)
    assert(c,country)
    expected.delete(country)
    assert.equal(rank,String(c[key+'_rank']??'—'))
    assert.equal(score,c[key+'_score']?.toFixed(3)??'—')
    if(rank!=='—'){assert(+rank>=previous);previous=+rank}
  }
}
console.log('PASS: citation, canonical URLs, preview images and 368 static rankings.')
