

'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const word=s=>s.replace(/_score$|_100$/,'').replaceAll('_',' ').replace(/^./,a=>a.toUpperCase())
const fmt=(x,n=3)=>valid(x)?x.toFixed(n):'—'
const percent=x=>valid(x)?(100*x).toFixed(2).replace(/\.00$/,'')+'%':'—'
const short=x=>+x.toFixed(4)
const names={global_score:'Global Liberty',youth_score:'Youth Rights',legal_score:'Legal autonomy',core_score:'Core score',other_score:'Other liberties',safety_security:'Safety & security',association_civil_society:'Association & civil society',school_years_score:'Compulsory school years',majority_score:'Age of majority',consent_score:'Age of consent',purchase_score:'Alcohol purchase',firearms_score:'Firearms',immigration_score:'Immigration & travel',expression_score:'Expression & information',fiscal_health_100:'Fiscal health (interest proxy)',employment_score:'Employment autonomy',voting_score:'Voting autonomy',homeschooling_score:'Home education',driving_score:'Driving age'}
const G='global_score',Y='youth_score',X='expression_score',L='legal_score',C='core_score',E='economic_score',P='personal_score',O='other_score',I='immigration_score'
const cover={[L]:'weighted_legal_coverage',[P]:'personal_weight_covered',[O]:'other_weight_covered',[E]:'economic_weight_covered',[X]:'expression_weighted_coverage'}
const scenarios={[G]:['global_equal_categories','global_joint_low','global_joint_high','global','Equal categories'],[Y]:['youth_equal_blend','youth_low_legal','youth_high_legal','youth','50/50 blend'],[X]:['expression_equal_weights','expression_low','expression_high','expression','Equal indicators']}
const icons={tune:'M3 6h6m4 0h8M3 18h11m4 0h3M3 12h2m4 0h12M9 4h4v4H9zM5 10h4v4H5zM14 16h4v4h-4z',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',down:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',next:'M4 12h16m-6-6 6 6-6 6',link:'M10 14l4-4m-5 0-3 3a4 4 0 1 0 5 5l3-3m1-1 3-3a4 4 0 0 0-5-5l-3 3'}
function icon(k){return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
let db,world,groups,defaults,w,rows,by,sections,base,ranks,custom,route,metric,mode,region,q,sort,asc,picks=[],generation=0,youth=false
const label=k=>names[k]||db.meta[k]?.[0]||word(k)
const scale=k=>k.endsWith('_100')?100:10
const flag=c=>`<img class="flag" loading="lazy" src="flags/${c.iso3}.svg" alt="">`
const rankOf=(c,k)=>{if(!ranks[k])ranks[k]=Object.fromEntries(rank(rows,k).map((v,i)=>[rows[i].iso3,v]));return ranks[k][c.iso3]}
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url);return r.json()}
const option=(v,t,s)=>`<option value="${esc(v)}" ${v===s?'selected':''}>${esc(t)}</option>`
const ordered=()=>rows.slice().sort((a,b)=>a.country.localeCompare(b.country))
function selectMetric(k,id='metric'){
  return `<select id="${id}" aria-label="Choose a measure">${Object.entries(sections).map(([name,ks])=>`<optgroup label="${name}">${ks.map(x=>option(x,label(x)+(scale(x)===100?' /100':''),k)).join('')}</optgroup>`).join('')}</select>`
}
const href=(path)=>'#'+path+(custom?'?w='+encodeURIComponent(JSON.stringify(Object.fromEntries(Object.entries(w).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(defaults[k]))))):'')
function restore(){
  w=structuredClone(defaults)
  const raw=new URLSearchParams(location.hash.split('?')[1]).get('w')
  if(raw)try{
    const vals=JSON.parse(raw)
    for(const [k,a] of Object.entries(vals)){
      if(k==='minimum'&&Number.isInteger(a)&&a>=1&&a<=24)w.minimum=a
      else if(Array.isArray(a)&&a.length===defaults[k]?.length&&a.every(v=>valid(v)&&v>=0&&v<=10000)&&sum(a)>0)w[k]=a
      else throw Error()
    }
  }catch{w=structuredClone(defaults);notify('Invalid weights. Showing the published edition.')}
  custom=JSON.stringify(w)!==JSON.stringify(defaults)
  rows=custom?db.countries.map(c=>recalc(c,w)):db.countries
  by=Object.fromEntries(rows.map(c=>[c.iso3,c]))
  ranks={}
}
function notify(t){
  $('#toast').textContent=t
  clearTimeout(notify.timer)
  notify.timer=setTimeout(()=>$('#toast').textContent='',3000)
}
function title(s){document.title=s+' | OLEFI '+db.edition}
function go(path){if(location.hash===href(path))render();else location.hash=href(path)}
function render(){
  generation++
  $('#dialog').close();$('#tip').hidden=true
  restore()
  route=location.hash.slice(1).split('?')[0]||'global'
  const [view,id,key]=route.split('/')
  youth=view==='youth'||(view==='country'&&key==='youth')||(view==='compare'&&key==='youth')
  document.body.classList.toggle('youth',youth)
  $('#scenario').innerHTML=custom?`<div class="wrap row">Custom weights · Unofficial calculation <button data-act="reset">Restore published weights ×</button></div>`:''
  $('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')
  $$('#nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+(view==='country'?key:view)?'page':'false'))
  if(view==='country'&&by[id])profile(by[id])
  else if(view==='compare')compare((id||'').split(',').filter(x=>by[x]))
  else if(view==='method')method()
  else if(view==='data')downloads()
  else explorer(id)
  window.scrollTo(0,0)
  $('#main').focus({preventScroll:true})
}
const aliases={USA:'america us usa',GBR:'britain uk england',MMR:'myanmar',SWZ:'eswatini',KGZ:'kyrgyzstan',TUR:'turkiye',CIV:'ivory coast',CPV:'cape verde',KOR:'republic of korea',COD:'drc',ARE:'uae',FSM:'federated states of micronesia',CZE:'czechia',TLS:'east timor'}
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f’'\s.-]/g,'').toLowerCase().trim()
function matches(c,t){return clean(c.country+' '+c.iso3+' '+(aliases[c.iso3]||'')).includes(clean(t))}
const palette=()=>youth?['#5e4658','#9d6468','#c58270','#e4a676','#f3cd91','#ffefbd']:['#26535b','#337675','#53a18b','#a5c998','#e9d789','#ffac55']
function mapHTML(k,large=false){
  const colors=palette(),values=rows.map(c=>c[k]).filter(valid).sort((a,b)=>a-b)
  const cuts=[1,2,3,4,5].map(x=>values[Math.floor(values.length*x/6)])
  const fill=c=>valid(c?.[k])?colors[cuts.filter(t=>c[k]>=t).length]:'#415057'
  let dots=''
  const shapes=Object.entries(world[0]).map(([id,[path,pt]])=>{
    const c=by[id],a=c?`data-iso="${id}"`:''
    if(pt&&c)dots+=`<circle ${a} cx="${pt[0]}" cy="${pt[1]}" r="2.8" fill="${fill(c)}"/>`
    return `<path ${a} fill="${fill(c)}" d="${path}"/>`
  }).join('')
  return `<div class="atlas ${large?'large':''}"><div class="mapbar row"><span>${esc(label(k))} · 0–${scale(k)}</span>${large?'<div><button data-act="less" aria-label="Zoom out">−</button><button data-act="fit">Fit</button><button data-act="more" aria-label="Zoom in">+</button></div>':`<button data-act="expand" aria-label="Expand map">${icon('expand')}</button>`}</div>
  <div class="canvas"><svg viewBox="0 0 1000 438" aria-label="${esc(label(k))} map. All values are available in the ranking table." role="img"><path d="${world[1]}" fill="none" stroke="#ffffff16" stroke-width="1"/>${shapes}${dots}</svg></div>
  <div class="legend row"><span>Lower</span><i title="Six score groups based on rank" style="background:linear-gradient(90deg,${colors.map((x,i)=>`${x} ${i*100/6}% ${(i+1)*100/6}%`).join(',')})"></i><span>Higher</span><span class="missing">No score</span></div></div>`
}
function explorer(id){
  metric=Object.values(sections).flat().includes(id)?id:youth?Y:G
  mode='rank';sort=metric;asc=false;q='';region=''
  const heading=youth?'Youth Rights':'Global Liberty'
  title(heading+' Index')
  $('#main').innerHTML=`<section class="hero"><div class="wrap heroGrid"><div>
  <div class="eyebrow"><b></b> ${db.edition} edition &nbsp; / &nbsp; 184 jurisdictions</div>
  <h1>${heading} <br><em>Index</em></h1>
  <p>${youth?'Where can young people make their own decisions? Compare the freedom to work, manage money, travel, study and live independently.':'A libertarian measure of what people are free to do with their lives, their labour and their property.'}</p>
  <div class="row actions"><button class="gold" data-act="explore">Explore rankings <span>↓</span></button><a href="#${youth?'global':'youth'}">${youth?'Global Liberty':'Youth Rights'} Index ${icon('next')}</a></div>
  </div><div id="map">${mapHTML(metric)}</div></div></section>
  <section class="wrap section" id="rankings">
  <div class="row heading"><h2>Rankings</h2><div class="seg" id="tabs">${['Scores','Coverage','Sensitivity'].map((s,i)=>`<button data-mode="${['rank','coverage','sensitivity'][i]}" aria-pressed="${!i}">${s}</button>`).join('')}</div><button class="quiet" data-act="csv">${icon('down')} CSV</button></div>
  <div class="tools"><label class="search">${icon('search')}<input id="search" type="search" placeholder="Search countries" aria-label="Search countries"></label>${selectMetric(metric)}<select id="region" aria-label="Region"><option value="">All regions</option>${[...new Set(rows.map(c=>c.region))].sort().map(t=>option(t,t)).join('')}</select><button data-act="pair" id="pair">Compare</button></div>
  <div class="row hint"><span id="count" role="status"></span><span id="units"></span></div>
  <div id="note"></div><div id="results" class="scroll"></div>
  <div class="row after"><button data-act="explore">Back to top ↑</button><a href="#data">Download the full edition →</a></div></section>`
  $('#search').oninput=e=>{q=e.target.value;table()}
  $('#region').onchange=e=>{region=e.target.value;table()}
  $('#metric').onchange=e=>{
    metric=e.target.value
    mode='rank';sort=metric;asc=false
    history.replaceState(null,'',href((youth?'youth':'global')+'/'+metric))
    route=location.hash.slice(1).split('?')[0]
    $('#map').innerHTML=mapHTML(metric)
    table()
  }
  table()
}
function columns(){
  const main=youth?Y:G
  if(mode==='coverage')return [main,...(youth?['weighted_legal_coverage','legal_facets_scored','core_inputs_scored']:['economic_weight_covered','personal_weight_covered','other_weight_covered','weighted_legal_coverage','expression_weighted_coverage'])]
  if(mode==='sensitivity'){
    const k=scenarios[metric]?metric:main,[alt,lo,hi,p]=scenarios[k]
    return [k,alt,alt+'_rank',lo,hi,p+'_best_rank',p+'_worst_rank']
  }
  const parent=Object.keys(groups).find(k=>groups[k][1].includes(metric))
  const subs=metric===G?[E,P,O]:metric===Y?[L,C,'weighted_legal_coverage']:metric===X?['expression_weighted_coverage','missingness_lower','missingness_upper']:metric===I?['immigration_legal_score','migrant_stock_score',O]:metric==='firearms_score'?['firearms_legal_score','firearms_holdings_score',O]:[parent|| (db.legal.includes(metric)?L:main),main,main===G?Y:G]
  return [...new Set([metric,...(custom?['change']:[]),...subs])]
}
const colNames={change:'Rank Δ',weighted_legal_coverage:'Youth legal',legal_facets_scored:'Facets /24',core_inputs_scored:'Inputs /8',expression_weighted_coverage:'Expression',economic_weight_covered:'Economic',personal_weight_covered:'Personal',other_weight_covered:'Other',missingness_lower:'Lower bound',missingness_upper:'Upper bound'}
function col(k){
  for(const [alt,lo,hi,p,t] of Object.values(scenarios)){
    if(k===alt)return t
    if(k===alt+'_rank')return 'Alt. rank'
    if(k===lo||k===hi)return k===lo?'Low':'High'
    if(k===p+'_best_rank'||k===p+'_worst_rank')return k===p+'_best_rank'?'Best rank':'Worst rank'
  }
  return colNames[k]||label(k)
}
function asText(k,x){
  if(!valid(x))return '—'
  if(k==='change')return (x>0?'+':'')+x
  return /coverage|covered/.test(k)?percent(x):/rank|_scored$/.test(k)?x:fmt(x)
}
const original={}
let shown
function table(){
  const cols=columns(),k=cols[0],isAlt=mode==='sensitivity'
  const data=isAlt?db.countries:rows
  if(custom&&!original[k]) original[k]=Object.fromEntries(rank(db.countries,k).map((v,i)=>[db.countries[i].iso3,v]))
  const value=(c,x)=>{
    if(x==='rank')return isAlt?c[k.replace('_score','_rank')]:rankOf(c,k)
    if(x==='change'){
      const before=original[k][c.iso3],now=rankOf(c,k)
      return valid(before)&&valid(now)?before-now:null
    }
    return c[x]
  }
  if(!['rank','country',...cols].includes(sort))sort=k
  const filtered=data.filter(c=>(!region||region===c.region)&&matches(c,q)).sort((a,b)=>{
    const x=value(a,sort),y=value(b,sort)
    if(x==null||y==null)return (x==null)-(y==null)
    return (asc?1:-1)*(typeof x==='string'?x.localeCompare(y):x-y)||a.country.localeCompare(b.country)
  })
  shown={filtered,cols,value}
  $$('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  $('#count').textContent=`${filtered.length} of ${rows.length} jurisdictions`
  $('#units').textContent=`${custom&&!isAlt?'Custom · ':''}Scores /${scale(k)}${scale(k)===100?' · Other scores /10':''}   ·   — No score`
  $('#pair').textContent=picks.length?'Compare ('+picks.length+')':'Compare'
  $('#note').innerHTML=isAlt?`<p>Published ${label(k)} scores with one alternative weighting and extreme missing-data bounds. Rank bounds let other jurisdictions move in the opposite direction. <a href="#method">How it works →</a></p>`:mode==='coverage'?'<p>Percentages show observed weight within each basket. Zero scores count as observed. A missing value contributes no weight.</p>':metric!==G&&metric!==Y?`<p>Ranking by <b>${esc(label(metric))}</b>. ${db.legal.includes(metric)||db.expression.includes(metric)?'Open a country to read the corresponding evidence.':''} <button class="inline" data-act="expand">View map ↗</button></p>`:''
  const head=['rank','country',...cols].map(x=>`<th scope="col" aria-sort="${x===sort?asc?'ascending':'descending':'none'}"><button data-sort="${x}">${x==='rank'?'Rank':x==='country'?'Jurisdiction':esc(col(x))} <span>${x===sort?asc?'↑':'↓':'↕'}</span></button></th>`).join('')
  $('#results').innerHTML=`<table><caption class="sr">${esc(label(k))} rankings</caption><thead><tr>${head}<th scope="col">Compare</th></tr></thead><tbody>${filtered.map(c=>{
    const r=value(c,'rank')
    return `<tr><td class="rank">${r??'—'}</td><th scope="row"><a class="country" href="#country/${c.iso3}/${youth?'youth':'global'}/${k}">${flag(c)} ${esc(c.country)}</a></th>${cols.map((x,i)=>{
      const val=value(c,x)
      return `<td class="${i?'':'primary'}">${i?'':`<span class="meter"><i style="width:${(val??0)*100/scale(x)}%"></i></span>`}${asText(x,val)}</td>`
    }).join('')}<td><input type="checkbox" aria-label="Compare ${esc(c.country)}" value="${c.iso3}" ${picks.includes(c.iso3)?'checked':''}></td></tr>`
  }).join('')}</tbody></table>${filtered.length?'':'<p class="empty">No matches. <button data-act="clear">Clear search and region</button></p>'}`
}



const extras={firearms_score:['firearms_legal_score','firearms_holdings_score'],immigration_score:['immigration_legal_score','immigration_ordinary_legal_baseline','visitor_access_score','foreign_hiring_score','migrant_stock_score']}
const globalKeys=[G,E,P,O,'firearms_score',I,X],youthKeys=[Y,C,'schooling_score','civil_capacity_score',L]
function children(k){return k===L?db.legal:groups[k]?.[1]||extras[k]}
function sectionsFor(cs,keys){
  return keys.map(k=>`<section class="breakdown" id="part-${k}"><h3>${esc(label(k))}${k===E?' <small>Inputs /100</small>':''}</h3>
  <div class="scroll"><table><thead><tr><th>Measure</th>${cs.map(c=>`<th><a href="#country/${c.iso3}/${youth?'youth':'global'}">${esc(c.country)}</a></th>`).join('')}${cs.length===2?'<th>Gap A − B</th>':''}</tr></thead><tbody>${[k,...children(k),...(cover[k]?[cover[k]]:[])].map(x=>{
    const coverage=x===cover[k],diff=cs.length===2&&cs.every(c=>valid(c[x]))?cs[0][x]-cs[1][x]:null
    return `<tr><th scope="row">${coverage?'Weight covered':`<a href="#${youthKeys.includes(k)?'youth':'global'}/${x}">${esc(label(x))}</a>`}</th>${cs.map(c=>`<td>${asText(x,c[x])}${!coverage&&valid(rankOf(c,x))?` <small>#${rankOf(c,x)}</small>`:''}</td>`).join('')}${cs.length===2?`<td>${valid(diff)?(diff>0?'+':'')+asText(x,diff):'—'}</td>`:''}</tr>`
  }).join('')}</tbody></table></div></section>`).join('')
}
function heading(eyebrow,name,body=''){
  return `<div class="subhero"><div class="wrap"><div class="eyebrow">${eyebrow}</div><h1>${name}</h1>${body}</div></div>`
}
function scores(c){
  return `<div class="scoreline">${(youth?[Y,L,C,G]:[G,E,P,O,Y]).map(k=>`<a href="#${[Y,L,C].includes(k)?'youth':'global'}/${k}"><span>${label(k)}</span><strong>${fmt(c[k])}</strong><small>${rankOf(c,k)?'#'+rankOf(c,k):'Unranked'}</small></a>`).join('')}</div>`
}
function picker(c,id){
  return `<select id="${id}" aria-label="Choose jurisdiction ${id.replace('select','')}">${option('','Select jurisdiction',c?.iso3)}${ordered().map(t=>option(t.iso3,t.country,c?.iso3)).join('')}</select>`
}
function compare(ids){
  const cs=[...new Set(ids)].slice(0,4).map(id=>by[id])
  title('Compare jurisdictions')
  picks=cs.map(c=>c.iso3)
  $('#main').innerHTML=heading('Country comparison','Compare jurisdictions',`<p>Choose up to four jurisdictions. Ranks refer to the full index. A gap compares the first score with the second.</p>`)+
  `<div class="wrap section"><div class="choices">${Array.from({length:Math.min(4,Math.max(2,cs.length+1))},(_,i)=>`<div>${picker(cs[i],'select'+i)}${cs[i]?scores(cs[i]):''}</div>`).join('')}</div>
  <div class="row controls"><button data-act="swap" ${cs.length<2?'disabled':''}>Swap A & B ⇄</button><button data-act="copy">${icon('link')} Copy link</button><a href="#${youth?'youth':'global'}">Rankings →</a></div>
  ${cs.length?sectionsFor(cs,youth?[...youthKeys,...globalKeys]:[...globalKeys,...youthKeys]):'<p>Or try <a href="#compare/IRL,TON">the two index leaders</a>.</p>'}</div>`
  $$('.choices select').forEach(s=>s.onchange=()=>{
    const vals=$$('.choices select').map(t=>t.value).filter(Boolean)
    if(new Set(vals).size<vals.length){notify('Already in this comparison.');s.value=cs[+s.id.slice(6)]?.iso3||'';return}
    go('compare/'+vals.join(',')+'/'+(youth?'youth':'global'))
  })
}
function cite(s){
  if(s==null)return ''
  return String(s).split(/(https?:\/\/[^\s<>"|]+)/ig).map(t=>{
    if(!/^https?:\/\//i.test(t))return esc(t)
    t=t.replace(/[.,;]+$/,'')
    try{return `<a href="${esc(t)}" target="_blank" rel="noopener noreferrer" title="${esc(t)}">${esc(new URL(t).hostname.replace(/^www\./,''))} ↗</a>`}catch{return esc(t)}
  }).join('')
}
const paras=vals=>[...new Set(vals)].filter(v=>v!=null&&v!=='').map(v=>`<p>${cite(v)}</p>`).join('')
function record([i,code,name,type,finding,status,scope,age,terms,method,src,more]){
  return `<article><div class="kicker">${esc(type)} · Youth Sources ${i} · ${esc(name||code)}</div>
  ${paras([finding,age==null?null:'Recorded age · '+age,status,scope,terms,method,src,more])}</article>`
}
function details(name,body,score='',id=''){
  return `<details ${id?`id="${id}"`:''}><summary>${esc(name)}<strong>${score}</strong></summary><div class="detail">${body}</div></details>`
}
function evidence(c,r){
  const legal=db.legal.map(k=>{
    const l=r.l[k],code=l.facet_code
    const lines=r.y.filter(a=>a[1]===code||a[0]===l.source_row&&l.source_sheet==='Youth Sources')
    const fields=[`${l.source_sheet} ${l.source_row} · Coverage ${percent(l.coverage)} · Published weight ${percent(l.nominal_weight)} · Effective ${percent(l.effective_weight)} · Youth points ${fmt(l.points_in_youth,5)}`,...(l.scope||[]),...(r.scenario[code]||[]),...(code==='DIGITAL'?r.digital:[])]
    return details(l.activity,paras(fields)+lines.map(record).join('')+(!lines.length?paras([l.source_urls]):'')+details('Scoring rule',paras([db.meta[k][2]])),fmt(l.score),'e-'+k)
  }).join('')
  const speech=db.expression.map(k=>{
    const a=r.a[k]
    const links=(a.evidence_ids||'').split('|').map(x=>r.e[x.trim()]).filter(Boolean)
    return details(a.indicator,paras([`${a.status} · ${a.vintage||'Undated'} · Published weight ${percent(a.weight)}`,a.finding,a.reason,a.method])+links.map(e=>`<article><div class="kicker">${esc(e.evidence_id)} · ${esc(e.vintage)}</div>${paras([e.locator,e.finding,e.source_type,e.source])}</article>`).join(''),fmt(a.score),'e-'+k)
  }).join('')
  const core=[['Employment','employment_age','employment_score'],['Compulsory years','school_years','school_years_score'],['Home education','home_category','homeschooling_score'],['Majority','majority_age','majority_score'],['Consent','consent_age','consent_score'],['Driving','driving_age','driving_score'],['Alcohol purchase','purchase_age','purchase_score'],['Voting','voting_age','voting_score']]
  const other=details('Core ages and schooling',`<table><thead><tr><th>Input</th><th>Age, years or category</th><th>Score</th></tr></thead><tbody>${core.map(([n,v,k])=>`<tr><th>${n}</th><td>${esc(c[v]??(v==='purchase_age'?c.purchase_regime:null)??'—')}</td><td>${fmt(c[k])}</td></tr>`).join('')}</tbody></table>`+paras([...r.core,r.home.source_note,r.home.review_finding,r.home.source_urls,r.home.evidence_status]),fmt(c.core_score),'core')+
  details('Economic inputs and personal freedom',paras([`${c.efw_fields_used} Fraser fields · ${c.fallback_fields_used} fallback fields`,...r.main,...r.econ,...r.personal]))+
  details('Conscription',paras([c.conscription_tier,...r.draft]),fmt(c.conscription_score),'draft')+
  details('Firearm ownership',paras([`Civilian holdings per 100 residents · ${c.civilian_firearms_per_100??'—'}`,...r.gun]),fmt(c.firearms_score),'gun')+
  details('Immigration and treaty rights',paras([r.imm[0],`Eligible origin GDP share · ${percent(c.immigration_treaty_gdp_share)}`,`Visitor origins · ${r.imm[1]??'—'} / 198`,...r.imm.slice(-2)])+r.treaties.map(([id,t,src,gdp])=>`<article><b>${esc(by[id]?.country||id)}</b> · ${esc(t)} · ${esc(gdp)} billion USD ${cite(src)}</article>`).join(''),fmt(c.immigration_score),'imm')
  return `<h3>Youth rights</h3>${legal}<h3>Expression & information</h3>${speech}<h3>Further sources</h3>${other}
  <h3>Search all ${r.y.length} youth records</h3><label class="search">${icon('search')}<input type="search" id="find" aria-label="Search youth records" placeholder="Search findings, source names or row numbers"></label><div id="found"></div>`
}
async function profile(c){
  const token=generation,id=c.iso3,key=route.split('/')[3],home=youth?'youth':'global'
  title(c.country)
  $('#main').innerHTML=heading(`<a href="#${home}">← ${youth?'Youth Rights':'Global Liberty'}</a> &nbsp; / &nbsp; ${esc(c.region)} · ${id}`,`${flag(c)} ${esc(c.country)}`,scores(c))+
  `<div class="wrap section"><div class="row controls">${picker(c,'selectCountry')}<button class="dark" data-act="vs">Compare with…</button><button data-act="copy">${icon('link')} Copy link</button></div>
  <div class="row tabs">${['Breakdown','Evidence','Sensitivity'].map((v,i)=>`<button data-tab="${i}">${v}</button>`).join('')}</div>
  <div id="break"><p>Scores out of ten, except economic inputs. A dash means no score. Select a measure to see its worldwide ranking.</p>${sectionsFor([c],youth?[...youthKeys,...globalKeys]:[...globalKeys,...youthKeys])}</div>
  <div id="proof" hidden>Loading sources…</div><div id="bounds" hidden><p>The following tests use published weights. Bounds assign missing inputs their minimum or maximum. They are mathematical extremes.</p>${Object.entries(scenarios).map(([k,[alt,lo,hi,p,t]])=>{
    const b=base[id]
    return `<h3>${label(k)}</h3><div class="facts"><span>Published <b>${fmt(b[k])} · #${b[p+'_rank']}</b></span><span>${t} <b>${fmt(b[alt])} · #${b[alt+'_rank']}</b></span><span>Score bounds <b>${fmt(b[lo])} – ${fmt(b[hi])}</b></span><span>Rank bounds <b>${b[p+'_best_rank']} – ${b[p+'_worst_rank']}</b></span></div>`
  }).join('')}<p>Global bounds when varying only missing Personal pillars · ${fmt(c.global_low_personal)} – ${fmt(c.global_high_personal)}. <a href="#method">Read the method →</a></p></div></div>`
  $('#selectCountry').onchange=e=>go(e.target.value?`country/${e.target.value}/${home}`:home)
  const show=i=>{$$('.tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));['break','proof','bounds'].forEach((k,j)=>$('#'+k).hidden=i!==j)}
  $$('.tabs button').forEach((b,j)=>b.onclick=()=>show(j))
  const target=[...db.legal,...db.expression].includes(key)?'e-'+key:key===I?'imm':key==='conscription_score'?'draft':key==='firearms_score'?'gun':key==='homeschooling_score'?'core':null
  show(target?1:0)
  try{
    const r=await get(`records/${id}.json`)
    if(token!==generation)return
    $('#proof').innerHTML=evidence(c,r)
    const filter=()=>{
      const rows=r.y.filter(a=>clean(a.join(' ')).includes(clean($('#find').value)))
      $('#found').innerHTML=details(rows.length+' matching records',rows.map(record).join(''))
      $('#found details').open=!!$('#find').value
    }
    $('#find').oninput=filter;filter()
    if(target&&$('#'+target)&&!$('#proof').hidden){ $('#'+target).open=true;$('#'+target).scrollIntoView({block:'start'}) }
  }catch(e){if(token===generation)$('#proof').innerHTML='Could not load these records. <a href="#data">Open the source files</a>.';console.error(e)}
}



function method(){
  title('Methodology')
  const intro=heading('Methodology','Whose freedom counts?',`<p>Individual liberty means being free to act peacefully, use your own property and associate with others by choice. OLEFI applies that principle across borders and across ages.</p>`)
  $('#main').innerHTML=intro+`<div class="wrap reading section"><aside><a href="#global">Global rankings ↗</a><a href="#youth">Youth rankings ↗</a><button data-act="weights">${icon('tune')} Adjust weights</button><a href="data/METHODOLOGY.md" download>Full methodology ↓</a></aside><div>
  <h2>What the index adds</h2>
  <p>Imagine a country where adults can sign a lease, take a job and open a bank account, but a younger person needs someone else’s signature for all three. An index that asks only about adults misses every one of those restrictions.</p>
  <p>OLEFI builds on the Human Freedom Index, Economic Freedom of the World and the Index of Economic Freedom. It measures youth autonomy independently and includes it in the global score. It also examines conscription, firearm access, freedom to migrate and eight distinct restrictions on expression. Each test makes a particular choice visible.</p>
  <h3>How the scores fit together</h3><p>At full coverage, economic freedom accounts for 45%, personal freedom for 35% and other liberties for 20%. Youth Rights makes up half of that last category, giving it 10% of the global score. Expand a group to inspect the published weights.</p>
  ${Object.entries(groups).map(([k,[name,ks,ws]])=>details(name,ks.map((x,i)=>`<div class="row weightrow"><a href="#${youthKeys.includes(k)?'youth':'global'}/${x}">${x==='home_alone_score'?'Independent supervision (two equal activities)':esc(label(x))}</a><b>${short(ws[i])}%</b></div>`).join(''))).join('')}
  <h3>Youth Rights</h3><p>The legal model covers 24 facets. It asks when young people can make a choice themselves, which conditions apply and what the law says where they live. A fixed age anchors a grade when available. Qualitative findings distinguish an independent right from a narrow exception, approval process or outright ban. Staying home alone and moving about during the day each count for half of one facet.</p>
  <p>At least three positively weighted, scored facets are required. Otherwise the eight-input core supplies the score. The core measures work, compulsory schooling, home education, civil majority, consent, driving, alcohol purchase and voting. Open a country’s Evidence tab for ages, classifications and legal findings.</p>
  <h3>Reading a rank</h3><p>Zero is a measured result. A dash marks a missing observation. In each group the model divides the weighted sum by the observed weight. If immigration is missing, for example, Youth Rights rises from half to two thirds of Other at the standard weights. Partial geographic evidence counts only for its recorded share.</p>
  <p>Rank is one plus the number of higher eligible scores. Ties share a rank. Global rank requires all three categories. The model keeps the underlying precision for immigration and rounds the headline scores to three decimals. Individual economic inputs use a 100-point scale.</p>
  <p>Map colours divide available scores into six groups by relative position. Tied scores take the same colour. Small jurisdictions appear as dots. Geography follows Natural Earth, with Kosovo keyed as XKX. A grey area has no score for the selected measure.</p><h3>How sensitive is a result?</h3><p>The Sensitivity view compares the published scores with equal weights. It also shows what would happen if every missing observation in the specified baskets received zero or ten. Those endpoints describe extremes, not probabilities. The best rank compares one jurisdiction’s upper bound with everyone else’s lower bound. The worst rank reverses that test.</p>
  <p>Sources cover different years. A documented statute, an enforcement finding and an outcome proxy can answer different questions. The evidence panels retain the dates and scope recorded in the edition.</p>
  <h3>Replication</h3><p>The complete archive includes both editable workbooks, nine CSV exports, source credits and a Python verifier. <a href="#data">Get the data and citation →</a></p>
  </div></div>`
}
function downloads(){
  title('Data & citation')
  const link=(n,t,size=db.files[n])=>`<a class="download row" href="${n===db.archive?'':'data/'}${n}" download>${esc(t)}<small>${n.split('.').pop().toUpperCase()} ${size?size>1e6?(size/1e6).toFixed(1)+' MB':Math.ceil(size/1000)+' KB':''}</small>${icon('down')}</a>`
  $('#main').innerHTML=heading('Edition '+db.edition,'Data & citation','<p>Download the complete research edition or start with a single table. All files contain the published scores.</p>')+
  `<div class="wrap section data"><div><h2>Research files</h2>${link(db.archive,'Complete master archive')}
  ${Object.keys(db.files).filter(n=>n.endsWith('xlsx')).map(n=>link(n,n.includes('Global')?'Global Liberty workbook':'Youth Rights workbook')).join('')}
  <h3>Country tables and evidence</h3>${Object.keys(db.files).filter(n=>n.startsWith('OLEFI')&&n.endsWith('csv')).map(n=>link(n,n.slice(6,-9).replaceAll('_',' '))).join('')}
  <h3>Documentation and replication</h3>${Object.entries({'METHODOLOGY.md':'Full methodology','REPORT.md':'Edition report','DATA_DICTIONARY.md':'Data dictionary','CHANGES.csv':'Decision log','CHANGED_VALUES.csv':'Changes by value','RIGHTS.md':'Source credits','LICENSE':'License for original material','verify.py':'Numerical verifier','SHA256SUMS.txt':'File checksums'}).map(([n,t])=>link(n,t)).join('')}</div>
  <div><h3>Cite this edition</h3><p id="citation">OLEFI (${db.year}). Global Liberty Index and Youth Rights Index (Version ${db.edition}) [Data set]. https://github.com/MycroftRoark/olefi</p><button class="dark" data-act="cite">Copy citation</button>${link('CITATION.cff','Citation metadata')}
  <h3>Verify the data</h3><p>Unzip the master. Run <code>python verify.py</code> inside the extracted directory using Python 3.10 or later. The verifier checks the files, scores, ranks, evidence joins and exports without a network connection.</p><div class="kicker">Master archive · SHA-256</div><code class="digest">${db.hash}</code>
  <h3>Sources</h3><p>OLEFI draws on Fraser, Heritage, Cato, Free Existence, Pew, World Population Review, ILO, national legislation and other sources listed in the credits and workbooks. CC BY 4.0 covers OLEFI’s original material. Third-party material retains its own terms.</p><p><a href="https://github.com/MycroftRoark/olefi">Source code and edition history ↗</a></p></div></div>`
}
function dialog(t,content,cls=''){
  const d=$('#dialog');document.body.append($('#tip'));$('#tip').hidden=true
  d.className=cls;d.innerHTML=`<div class="row dialoghead"><h2 id="dt">${esc(t)}</h2><button data-act="close" aria-label="Close">×</button></div>${content}`
  d.showModal()
}
function adjust(){
  const draft=structuredClone(w)
  let key=youth?Y:G
  dialog('Adjust weights',`<div class="pad"><p>Enter relative weights. Each group is normalized separately. Changes flow through the full model and stay in your link.</p>
  <select id="group" aria-label="Weight group">${Object.keys(groups).map(k=>option(k,groups[k][0],key)).join('')}</select><div id="sliders"></div><p id="calc" role="status"></p></div><div class="row dialogfoot"><button data-act="reset">Reset all</button><button id="equal">Equal weights</button><button id="apply" class="dark">Apply</button></div>`)
  const preview=()=>{
    const good=Object.keys(groups).every(k=>draft[k].every(n=>valid(n)&&n>=0&&n<=10000)&&sum(draft[k])>0)&&Number.isInteger(draft.minimum)&&draft.minimum>=1&&draft.minimum<=24
    $('#apply').disabled=!good
    $('#group').disabled=!good
    $$('#sliders output').forEach((o,i)=>o.textContent=percent(draft[key][i]/sum(draft[key])))
    if(!good){$('#calc').textContent='Use nonnegative weights with a positive total. Minimum facets must be 1 to 24.';return}
    const data=db.countries.map(c=>recalc(c,draft))
    const leaders=[G,Y].map(k=>data.filter(c=>valid(c[k])&&(k!==G||c.eligible)).sort((a,b)=>b[k]-a[k])[0])
    $('#calc').textContent='Leaders · '+leaders.map((c,i)=>(i?'Youth ':'Global ')+(c?c.country+' '+fmt(c[i?Y:G]):'No rank')).join('  /  ')
  }
  const sliders=()=>{
    const ks=groups[key][1]
    $('#sliders').innerHTML=ks.map((x,i)=>{
      const name=x==='home_alone_score'?'Independent supervision':esc(label(x)),n=draft[key][i]
      return `<div class="slider"><label for="n${i}">${name}</label><output></output><input type="range" aria-label="${name} slider" min="0" max="100" step=".1" value="${n}" data-i="${i}"><input type="number" step="any" min="0" max="10000" value="${short(n)}" id="n${i}" data-i="${i}"></div>`
    }).join('')+(key===L?`<label>Minimum scored facets <input type="number" id="min" min="1" max="24" value="${draft.minimum}"></label>`:'')
    preview()
  }
  $('#group').onchange=e=>{key=e.target.value;sliders()}
  $('#sliders').oninput=e=>{
    const el=e.target
    if(el.id==='min')draft.minimum=el.valueAsNumber
    else{
      draft[key][el.dataset.i]=el.valueAsNumber
      el.parentElement.querySelector(el.type==='range'?'input[type=number]':'input[type=range]').value=el.value
    }
    preview()
  }
  $('#equal').onclick=()=>{draft[key].fill(1);sliders()}
  $('#apply').onclick=()=>{w=draft;custom=true;go(route)}
  sliders()
}
function expanded(){
  dialog(label(metric),mapHTML(metric,true)+`<div class="row controls">${selectMetric(metric,'mapMetric')}<button data-act="toTable">See rankings →</button></div>`,'bigmap')
  $('#mapMetric').onchange=e=>{metric=e.target.value;$('#metric').value=metric;$('#metric').onchange();$('#dialog').close();expanded()}
  $('#dialog .canvas').style.setProperty('--zoom',1)
}
function saveCSV(){
  const {filtered,cols,value}=shown
  const lines=[['iso3','country','rank',...cols],...filtered.map(c=>[c.iso3,c.country,...['rank',...cols].map(x=>value(c,x))])]
  const blob=new Blob(['\ufeff'+lines.map(l=>l.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=`OLEFI_${db.edition}_${custom&&mode!=='sensitivity'?'custom_':''}${cols[0]}_${mode}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('Copied')}catch{dialog('Copy this text',`<textarea readonly>${esc(t)}</textarea>`);$('textarea').select()}}
document.addEventListener('click',e=>{
  const t=e.target.closest('button,a,[data-iso]')
  if(!t)return
  if(t.matches('a[href^="#"]')&&!t.classList.contains('skip')){
    t.href=href(t.hash.slice(1).split('?')[0])
    if(t.hash===location.hash&&!e.ctrlKey&&!e.metaKey){e.preventDefault();render()}
    return
  }
  if(t.dataset.iso)return go(`country/${t.dataset.iso}/${youth?'youth':'global'}/${metric}`)
  if(t.dataset.sort){asc=t.dataset.sort===sort?!asc:['rank','country'].includes(t.dataset.sort);sort=t.dataset.sort;table();$(`[data-sort="${sort}"]`).focus({preventScroll:true});return}
  if(t.dataset.mode){mode=t.dataset.mode;sort='';asc=false;table();return}
  switch(t.dataset.act){
    case 'explore':$('#rankings').scrollIntoView();break
    case 'weights':adjust();break
    case 'expand':expanded();break
    case 'close':$('#dialog').close();break
    case 'reset':custom=false;go(route);break
    case 'toTable':$('#dialog').close();$('#rankings').scrollIntoView();break
    case 'csv':saveCSV();break
    case 'clear':q='';region='';$('#search').value='';$('#region').value='';table();break
    case 'pair':go(`compare/${(picks.length?picks:['IRL','TON']).join(',')}/${youth?'youth':'global'}`);break
    case 'swap':[picks[0],picks[1]]=[picks[1],picks[0]];go(`compare/${picks.join(',')}/${youth?'youth':'global'}`);break
    case 'vs':go(`compare/${route.split('/')[1]}/${youth?'youth':'global'}`);break
    case 'copy':copy(location.href);break
    case 'cite':copy($('#citation').innerText);break
    case 'fit':case 'more':case 'less':{
      const box=$('.large .canvas'),z=+box.style.getPropertyValue('--zoom')
      box.style.setProperty('--zoom',t.dataset.act==='fit'?1:Math.max(1,Math.min(6,z+(t.dataset.act==='more'?1:-1))))
    }
  }
})
document.addEventListener('change',e=>{
  if(!e.target.matches('input[type=checkbox]'))return
  const id=e.target.value
  if(e.target.checked&&picks.length===4){notify('Compare up to four jurisdictions.');e.target.checked=false;return}
  picks=e.target.checked?[...picks,id]:picks.filter(x=>x!==id)
  $('#pair').textContent=picks.length?'Compare ('+picks.length+')':'Compare'
})
function hover(e){
  const c=by?.[e.target.dataset?.iso],tip=$('#tip')
  if(!tip)return
  if(!c){tip.hidden=true;return}
  const host=$('#dialog').open?$('#dialog'):document.body
  if(tip.parentNode!==host)host.append(tip)
  tip.hidden=false;tip.textContent=c.country+'  ·  '+(valid(c[metric])?`${fmt(c[metric])}   #${rankOf(c,metric)??'—'}`:'No score')
  tip.style.left=Math.min(e.clientX+12,innerWidth-tip.offsetWidth-8)+'px'
  tip.style.top=Math.max(8,e.clientY-48)+'px'
}
document.addEventListener('pointermove',hover)
$('#dialog').addEventListener('close',()=>{const t=$('#tip');if(t){t.hidden=true;document.body.append(t)}})
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('open'))
$('#weights').innerHTML=icon('tune')+' Adjust weights'
$('.skip').onclick=e=>{e.preventDefault();$('#main').focus()}
Promise.all([get('index-data.json'),get('world.json')]).then(([data,map])=>{
  db=data;world=map
  ;({groups,weights:defaults}=setup(db))
  base=Object.fromEntries(db.countries.map(c=>[c.iso3,c]))
  sections={'Indices and components':[G,Y,E,P,O,X,I,'firearms_score',L,C],
    'Economic inputs':children(E),'Personal freedom':children(P).filter(k=>k!==X),
    'Expression & information':db.expression,'Firearms and immigration':Object.values(extras).flat(),
    'Youth core':[...children(C),...children('schooling_score'),...children('civil_capacity_score')],
    'Youth legal indicators':db.legal}
  $('#version').textContent='Edition '+db.edition
  $('#weights').onclick=adjust
  window.addEventListener('hashchange',render)
  render()
}).catch(e=>{console.error(e);$('#main').innerHTML='<div class="wrap section"><h2>Could not load the edition.</h2><p>Reload this page or <a href="https://github.com/MycroftRoark/olefi">download the master on GitHub</a>.</p></div>'})

