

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
const flag=(c,eager=false)=>`<img class="flag" loading="${eager?'eager':'lazy'}" src="flags/${c.iso3}.svg" alt="">`
const rankOf=(c,k)=>{if(!ranks[k])ranks[k]=Object.fromEntries(rank(rows,k).map((v,i)=>[rows[i].iso3,v]));return ranks[k][c.iso3]}
const get=async url=>{const r=await fetch(url+'?v='+document.documentElement.dataset.rev);if(!r.ok)throw Error(url);return r.json()}
const option=(v,t,s)=>`<option value="${esc(v)}" ${v===s?'selected':''}>${esc(t)}</option>`
const ordered=()=>rows.slice().sort((a,b)=>a.country.localeCompare(b.country))
function selectMetric(k,id='metric'){
  return `<select id="${id}" aria-label="Choose a measure">${Object.entries(sections).map(([name,ks])=>`<optgroup label="${name}">${ks.map(x=>option(x,label(x)+(scale(x)===100?' /100':''),k)).join('')}</optgroup>`).join('')}</select>`
}
const linkParams=()=>new URLSearchParams(location.hash.split('?')[1])
function href(path,withTable=false){
  const params=new URLSearchParams()
  if(custom)params.set('w',JSON.stringify(Object.fromEntries(Object.entries(w).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(defaults[k])))))
  if(withTable){
    if(mode!=='rank')params.set('view',mode)
    if(region)params.set('region',region)
    if(q)params.set('q',q)
    if(sort!==columns()[0]||asc)params.set('sort',sort)
    if(asc)params.set('asc','1')
    if(picks.length)params.set('compare',picks.join(','))
  }
  const query=params.toString()
  return '#'+path+(query?'?'+query:'')
}
function syncTableLink(){
  // Filter edits replace one history entry. Country links still open without table filters.
  const link=href(route,true)
  if(location.hash!==link)history.replaceState(history.state,'',link)
}
function restore(){
  w=structuredClone(defaults)
  const raw=linkParams().get('w')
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
function title(s){document.title=(s==='Global Liberty Index'?'':s+' | ')+'Global Liberty Index '+db.edition}
function go(path){
  const link=href(path,path===route&&$('#rankings'))
  if(location.hash===link)render();else location.hash=link
}
function render(){
  generation++
  $('#dialog').close();$('#tip').hidden=true
  restore()
  const youthPage=location.pathname.endsWith('/youth.html')
  route=location.hash.slice(1).split('?')[0]||(youthPage?'youth':'global')
  const [view,id,key]=route.split('/')
  youth=view==='youth'||(view==='country'&&key==='youth')||(view==='compare'&&key==='youth')
  // A shared URL needs the right preview even when the crawler ignores fragments.
  if(youth!==youthPage) history.replaceState(history.state,'',(youth?'youth.html':'./')+location.search+location.hash)
  document.body.classList.toggle('youth',youth)
  $('#scenario').innerHTML=custom?`<div class="wrap row">Custom weights · Unofficial calculation <button data-act="reset">Restore published weights ×</button></div>`:''
  $('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')
  $$('#nav a').forEach(a=>a.setAttribute('aria-current',a.hash.split('?')[0]==='#'+(view==='country'?key:view)?'page':'false'))
  if(view==='country'&&by[id])profile(by[id])
  else if(view==='compare')compare((id||'').split(',').filter(x=>by[x]))
  else if(view==='method')method()
  else if(view==='data')downloads()
  else explorer(id)
  if($('#rankings')&&(mode!=='rank'||q||region||asc||sort!==metric||linkParams().has('compare'))){
    $('#rankings').scrollIntoView()
    // On narrow screens the selected sort column may be beyond the visible table.
    $('#results th[aria-sort]:not([aria-sort=none])').scrollIntoView({block:'nearest',inline:'nearest'})
  }else window.scrollTo(0,0)
  $('#main').focus({preventScroll:true})
  if(view==='method'){
    const section=['economy','scope','evidence','weights','sources'].includes(id)
    $('.methodnav a[href="#'+(section?route:'method')+'"]')?.setAttribute('aria-current','location')
    if(section)document.getElementById(id).scrollIntoView()
  }
}
const aliases={USA:'america us usa',GBR:'britain uk england',MMR:'myanmar',SWZ:'eswatini',KGZ:'kyrgyzstan',TUR:'turkiye',CIV:'ivory coast',CPV:'cape verde',KOR:'republic of korea',COD:'drc',ARE:'uae',FSM:'federated states of micronesia',CZE:'czechia',TLS:'east timor'}
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f’'\s.-]/g,'').toLowerCase().trim()
function matches(c,t){return clean(c.country+' '+c.iso3+' '+(aliases[c.iso3]||'')).includes(clean(t))}
const palette=()=>youth?['#f8dbc2','#f4b181','#ed8552','#d95230','#a72c2d','#671635']:['#d5e7fa','#a8cdf8','#70a6ea','#387de0','#194fb8','#102972']
function mapHTML(k,large=false){
  const colors=palette(),values=rows.map(c=>c[k]).filter(valid).sort((a,b)=>a-b)
  const cuts=[1,2,3,4,5].map(x=>values[Math.floor(values.length*x/6)])
  const fill=c=>valid(c?.[k])?colors[cuts.filter(t=>c[k]>=t).length]:'#d3d4d4'
  let dots=''
  const shapes=Object.entries(world[0]).map(([id,[path,pt]])=>{
    const c=by[id],a=c?`data-iso="${id}"`:''
    if(pt&&c)dots+=`<circle ${a} cx="${pt[0]}" cy="${pt[1]}" r="2.8" fill="${fill(c)}"/>`
    return `<path ${a} fill="${fill(c)}" d="${path}"/>`
  }).join('')
  return `<div class="atlas ${label(k).length>16?'long':''} ${large?'large':''}"><div class="mapbar row"><span>${esc(label(k))} <span class="range">/ ${scale(k)}</span></span>${large?'<div><button data-act="less" aria-label="Zoom out">−</button><button data-act="fit">Fit</button><button data-act="more" aria-label="Zoom in">+</button></div>':`<button data-act="expand" aria-label="Expand map">${icon('expand')}</button>`}</div>
  <div class="canvas"><svg viewBox="-4 -4 1008 449" aria-label="${esc(label(k))} map. All values are available in the ranking table." role="img"><path d="${world[1]}" fill="none" class="graticule"/>${shapes}${dots}</svg></div>
  <div class="legend row" data-caption="${esc(label(k))}"><span>Lower</span><i title="Six score groups based on rank" style="background:linear-gradient(90deg,${colors.map((x,i)=>`${x} ${i*100/6}% ${(i+1)*100/6}%`).join(',')})"></i><span>Higher</span><span class="missing">No score</span></div>${large?`<div class="cuts">Colour breaks at ${[...new Set(cuts)].filter(valid).map(x=>fmt(x)).join(' · ')||'—'}</div>`:''}</div>`
}
function explorer(id){
  metric=Object.values(sections).flat().includes(id)?id:youth?Y:G
  const params=linkParams(),view=params.get('view')
  mode=['coverage','sensitivity'].includes(view)?view:'rank'
  sort=params.get('sort')||columns()[0]
  asc=params.has('sort')&&params.get('asc')==='1'
  region=rows.some(c=>c.region===params.get('region'))?params.get('region'):''
  if(params.has('compare'))picks=[...new Set(params.get('compare').split(',').filter(id=>Object.hasOwn(by,id)))].slice(0,4)
  const heading=youth?'Youth Rights':'Global Liberty'
  document.title=heading+' Index '+db.edition.split('.')[0]+' | '+(youth?'Interactive rankings and weights':'Freedom rankings by country')
  $('#main').innerHTML=`<section class="hero"><div class="wrap heroGrid"><div>
  <div class="eyebrow"><b></b> Edition ${db.edition} <span>/</span> ${rows.length} jurisdictions</div>
  <h1>${youth?'Youth':'Global'} <br>${youth?'Rights':'Liberty'} <em>Index</em></h1>
  <p>${youth?'A global ranking of young people’s legal autonomy across 24 areas of life.':'A libertarian measure of how freely people can live, work and use their property.'}</p>
  ${youth?'<p><a href="https://mycroftroark.github.io/youth-rights-index/">Standalone Youth Rights Index ↗</a> · <a href="https://doi.org/10.5281/zenodo.25167772">Original youth archive</a> · <a href="https://mycroftroark.github.io/youth-rights-index/#evidence">Sources by activity</a></p>':''}
  <div class="row actions"><button data-act="lookup">${icon('search')} Find a country</button><a href="#${youth?'method/weights':'method'}">${youth?'How it’s scored':'Why this index?'} ${icon('next')}</a></div>
  </div><div id="map">${mapHTML(metric)}</div></div></section>
  <section class="wrap section" id="rankings">
  <div class="row heading"><h2 class="sr">Rankings</h2><div class="seg" id="tabs">${['Rankings','Coverage','Sensitivity'].map((s,i)=>`<button data-mode="${['rank','coverage','sensitivity'][i]}" aria-pressed="${!i}">${s}</button>`).join('')}</div><div class="row"><button class="quiet" data-act="copy" aria-label="Copy link to rankings">${icon('link')} <span>Copy link</span></button><button class="quiet" data-act="csv" aria-label="Download table as CSV">${icon('down')} <span>Export</span> CSV</button></div></div>
  <div class="tools"><label class="search">${icon('search')}<input id="search" type="search" placeholder="Search countries" aria-label="Search countries"></label>${selectMetric(metric)}<select id="region" aria-label="Region"><option value="">All regions</option>${[...new Set(rows.map(c=>c.region))].sort().map(t=>option(t,t)).join('')}</select><button data-act="pair" id="pair">Compare</button></div>
  <div class="row hint"><span id="count" role="status"></span><span id="units"></span></div>
  <div id="note"></div><div id="results" class="scroll"></div>
  <div class="row after"><button data-act="top">Back to top ↑</button><a href="#data">Download the full edition →</a></div></section>`
  $('#region').value=region
  $('#search').value=params.get('q')||''
  q=$('#search').value
  $('#search').oninput=e=>{q=e.target.value;table()}
  $('#region').onchange=e=>{region=e.target.value;table()}
  $('#metric').onchange=e=>{
    metric=e.target.value
    mode='rank';sort=metric;asc=false
    route=(youth?'youth':'global')+'/'+metric
    $('#map').innerHTML=mapHTML(metric)
    table()
  }
  // A selection can carry over from Compare without an explicit parameter.
  table(picks.length>0)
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
function table(updateLink=true){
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
  if(!['rank','country',...cols].includes(sort)){sort=k;asc=false}
  if(updateLink)syncTableLink()
  const filtered=data.filter(c=>(!region||region===c.region)&&matches(c,q)).sort((a,b)=>{
    const x=value(a,sort),y=value(b,sort)
    if(x==null||y==null)return (x==null)-(y==null)
    return (asc?1:-1)*(typeof x==='string'?x.localeCompare(y):x-y)||a.country.localeCompare(b.country)
  })
  shown={filtered,cols,value}
  $$('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  $('#count').textContent=`${filtered.length}${filtered.length===rows.length?'':' of '+rows.length} jurisdictions`
  $('#units').textContent=`${custom&&!isAlt?'Custom · ':''}Scores out of ${scale(k)}${scale(k)===100?' · Others /10':''}   ·   Missing (—)`
  $('#pair').textContent=picks.length?'Compare ('+picks.length+')':'Compare'
  $('#note').innerHTML=isAlt?`<p>Published ${label(k)} scores with one alternative weighting and extreme missing-data bounds. Rank bounds let other jurisdictions move in the opposite direction. <a href="#method">How it works →</a></p>`:mode==='coverage'?'<p>Percentages show observed weight within each basket. Zero scores count as observed. A missing value contributes no weight.</p>':metric!==G&&metric!==Y?`<p>Ranking by <b>${esc(label(metric))}</b>. ${db.legal.includes(metric)||db.expression.includes(metric)?'Open a country to read the corresponding evidence.':''} <button class="inline" data-act="expand">View map ↗</button></p>`:''
  const head=['rank','country',...cols].map(x=>`<th scope="col" aria-sort="${x===sort?asc?'ascending':'descending':'none'}"><button data-sort="${x}">${x==='rank'?'Rank':x==='country'?'Jurisdiction':esc(col(x))} <span>${x===sort?asc?'↑':'↓':'↕'}</span></button></th>`).join('')
  $('#results').innerHTML=`<table><caption class="sr">${esc(label(k))} rankings</caption><thead><tr>${head}<th scope="col">Compare</th></tr></thead><tbody>${filtered.map(c=>{
    const r=value(c,'rank')
    return `<tr><td class="rank">${r??'—'}</td><th scope="row"><a class="country" href="#country/${c.iso3}/${youth?'youth':'global'}/${k}">${flag(c)} ${esc(c.country)}</a></th>${cols.map((x,i)=>{
      const val=value(c,x)
      return `<td class="${i?'':'primary'}">${i?'':`<span class="meter" aria-hidden="true"><i style="width:${(val??0)*100/scale(x)}%"></i></span>`}${asText(x,val)}</td>`
    }).join('')}<td><input type="checkbox" aria-label="Compare ${esc(c.country)}" value="${c.iso3}" ${picks.includes(c.iso3)?'checked':''}></td></tr>`
  }).join('')}</tbody></table>${filtered.length?'':'<p class="empty">No matches. <button data-act="clear">Clear search and region</button></p>'}`
}



const extras={firearms_score:['firearms_legal_score','firearms_holdings_score'],immigration_score:['immigration_legal_score','immigration_ordinary_legal_baseline','visitor_access_score','foreign_hiring_score','migrant_stock_score']}
const globalKeys=[G,E,P,O,'firearms_score',I,X],youthKeys=[Y,C,'schooling_score','civil_capacity_score',L]
function children(k){return k===L?db.legal:groups[k]?.[1]||extras[k]}
function sectionsFor(cs,keys){
  const jump=`<div class="jump row"><select aria-label="Jump to a category" id="jump">${keys.map(k=>option(k,label(k),keys[0])).join('')}</select>
  <strong>${cs.map(c=>esc(c.iso3)).join(' / ')}</strong><button data-act="top" aria-label="Back to top" title="Back to top">↑</button></div>`
  return jump+keys.map(k=>`<section class="breakdown" tabindex="-1" id="part-${k}"><h3>${esc(label(k))}${k===E?' <small>Inputs /100</small>':''}</h3>
  <div class="scroll"><table><thead><tr><th>Measure</th>${cs.map(c=>`<th><a href="#country/${c.iso3}/${youth?'youth':'global'}">${esc(c.country)}</a></th>`).join('')}${cs.length===2?'<th>Gap A − B</th>':''}</tr></thead><tbody>${[k,...children(k),...(cover[k]?[cover[k]]:[])].map(x=>{
    const coverage=x===cover[k],diff=cs.length===2&&cs.every(c=>valid(c[x]))?cs[0][x]-cs[1][x]:null
    return `<tr><th scope="row">${coverage?'Weight covered':`<a href="#${youthKeys.includes(k)?'youth':'global'}/${x}">${esc(label(x))}</a>`}</th>${cs.map(c=>`<td>${!coverage&&valid(c[x])?`<span aria-hidden="true" class="track"><i style="width:${c[x]*100/scale(x)}%"></i></span>`:''}${asText(x,c[x])}${!coverage&&valid(rankOf(c,x))?` <small>#${rankOf(c,x)}</small>`:''}</td>`).join('')}${cs.length===2?`<td>${valid(diff)?(diff>0?'+':'')+asText(x,diff):'—'}</td>`:''}</tr>`
  }).join('')}</tbody></table></div></section>`).join('')
}
function heading(eyebrow,name,body=''){
  return `<div class="subhero"><div class="wrap"><div class="eyebrow">${eyebrow}</div><h1>${name}</h1>${body}</div></div>`
}
function scores(c){
  return `<div class="scoreline">${(youth?[Y,L,C,G]:[G,E,P,O]).map(k=>`<a href="#${[Y,L,C].includes(k)?'youth':'global'}/${k}"><span>${label(k)}</span><strong>${fmt(c[k])}</strong><small>${rankOf(c,k)?'#'+rankOf(c,k):'Unranked'}</small></a>`).join('')}</div>`
}
function picker(c,id){
  return `<select id="${id}" aria-label="Choose jurisdiction ${id.replace('select','')}">${option('','Select jurisdiction',c?.iso3)}${ordered().map(t=>option(t.iso3,t.country,c?.iso3)).join('')}</select>`
}
function compare(ids){
  const cs=[...new Set(ids)].slice(0,4).map(id=>by[id])
  title('Compare jurisdictions')
  picks=cs.map(c=>c.iso3)
  $('#main').innerHTML=heading('Edition '+db.edition,'Compare countries',`<p>Select up to four. Ranks are worldwide. Gaps show the first score minus the second.</p>`)+
  `<div class="wrap section"><div class="choices">${Array.from({length:Math.min(4,Math.max(2,cs.length+1))},(_,i)=>`<div class="choice">${cs[i]?flag(cs[i],true):''}${picker(cs[i],'select'+i)}${cs[i]?scores(cs[i]):''}</div>`).join('')}</div>
  <div class="row controls"><button data-act="swap" ${cs.length<2?'disabled':''}>Swap A & B ⇄</button><button data-act="copy">${icon('link')} Copy link</button><a href="#${youth?'youth':'global'}">Rankings →</a></div>
  ${cs.length?sectionsFor(cs,youth?[...youthKeys,...globalKeys]:[...globalKeys,...youthKeys]):'<p>Or try <a href="#compare/SGP,CHE">Singapore and Switzerland</a> to compare economic freedom, immigration and conscription.</p>'}</div>`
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
  if(status==='Scored (see column F for scope)')status='Scored. See the finding above for scope.'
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
  const ages=details('Core ages and schooling',`<table><thead><tr><th>Input</th><th>Age, years or category</th><th>Score</th></tr></thead><tbody>${core.map(([n,v,k])=>`<tr><th>${n}</th><td>${esc(c[v]??(v==='purchase_age'?c.purchase_regime:null)??'—')}</td><td>${fmt(c[k])}</td></tr>`).join('')}</tbody></table>`+paras([...r.core,r.home.source_note,r.home.review_finding,r.home.source_urls,r.home.evidence_status]),fmt(c.core_score),'core')
  const other=inputs(c,r)+details('Conscription',paras([c.conscription_tier,...r.draft]),fmt(c.conscription_score),'draft')+
  details('Firearm ownership',paras([`Civilian holdings per 100 residents · ${c.civilian_firearms_per_100??'—'}`,...r.gun]),fmt(c.firearms_score),'gun')+
  details('Immigration and treaty rights',paras([r.imm[0],`Eligible origin GDP share · ${percent(c.immigration_treaty_gdp_share)}`,`Visitor origins · ${r.imm[1]??'—'} / 198`,...r.imm.slice(-2)])+r.treaties.map(([id,t,src,gdp])=>`<article><b>${esc(by[id]?.country||id)}</b> · ${esc(t)} · ${esc(gdp)} billion USD ${cite(src)}</article>`).join(''),fmt(c.immigration_score),'imm')
  const general=`<h3>Economic, personal and other liberties</h3>${other}<h3>Expression & information</h3>${speech}`
  const young=`<h3>Youth rights</h3>${ages}${legal}`
  return `${youth?young+general:general+young}
  <h3>Search all ${r.y.length} youth records</h3><label class="search">${icon('search')}<input type="search" id="find" aria-label="Search youth records" placeholder="Search findings, source names or row numbers"></label><div id="found"></div>`
}
async function profile(c){
  const token=generation,id=c.iso3,key=route.split('/')[3],home=youth?'youth':'global'
  title(c.country)
  $('#main').innerHTML=heading(`<a href="#${home}">← ${youth?'Youth Rights':'Global Liberty'}</a> &nbsp; / &nbsp; ${esc(c.region)} · ${id}`,`${flag(c,true)} ${esc(c.country)}`,scores(c))+
  `<div class="wrap section"><div class="row controls">${picker(c,'selectCountry')}<a href="countries/${id.toLowerCase()}/">Published profile</a><button class="dark" data-act="vs">Compare with…</button><button data-act="copy">${icon('link')} Copy link</button></div>
  <div class="row tabs">${['Breakdown','Evidence','Sensitivity'].map((v,i)=>`<button data-tab="${i}">${v}</button>`).join('')}</div>
  <div id="break"><p>Scores out of 10 unless marked. Select a measure for rankings.</p>${sectionsFor([c],youth?[...youthKeys,...globalKeys]:[...globalKeys,...youthKeys])}</div>
  <div id="proof" hidden>Loading sources…</div><div id="bounds" hidden><p>The following tests use published weights. Bounds assign missing inputs their minimum or maximum. They are mathematical extremes.</p>${Object.entries(scenarios).map(([k,[alt,lo,hi,p,t]])=>{
    const b=base[id]
    return `<h3>${label(k)}</h3><div class="facts"><span>Published <b>${fmt(b[k])} · #${b[p+'_rank']}</b></span><span>${t} <b>${fmt(b[alt])} · #${b[alt+'_rank']}</b></span><span>Score bounds <b>${fmt(b[lo])} – ${fmt(b[hi])}</b></span><span>Rank bounds <b>${b[p+'_best_rank']} – ${b[p+'_worst_rank']}</b></span></div>`
  }).join('')}<p>Global bounds when varying only missing Personal pillars · ${fmt(c.global_low_personal)} – ${fmt(c.global_high_personal)}. <a href="#method">Read the method →</a></p></div></div>`
  $('#selectCountry').onchange=e=>go(e.target.value?`country/${e.target.value}/${home}`:home)
  const show=i=>{$$('.tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));['break','proof','bounds'].forEach((k,j)=>$('#'+k).hidden=i!==j)}
  $$('.tabs button').forEach((b,j)=>b.onclick=()=>show(j))
  const target=[...db.legal,...db.expression].includes(key)?'e-'+key:key===I?'imm':key==='conscription_score'?'draft':key==='firearms_score'?'gun':key==='homeschooling_score'?'core':key===E||groups[E][1].includes(key)?'economics':[P,'rule_of_law','movement','association_civil_society'].includes(key)?'personal':null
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




function inputs(c,r){
  const codes=['Tax burden','Government spending','1Aii · Government consumption with interest','3 · Sound money','4 · Trade','4D · Capital and people','5A · Credit markets','5B · Labour markets','Mean of 5C and 5D · Business and competition','2C · Property rights','Mean of 2A, 2B and 2H · Courts and police','Mean of 2E and 2G · Legal integrity and real property']
  const econ=details('Economic inputs and sources',`<p>Economic · row ${r.economicRow} · inputs out of 100. Of the ten measures that prefer Fraser, ${c.efw_fields_used} use Fraser data, ${c.fallback_fields_used} use a fallback and ${10-c.efw_fields_used-c.fallback_fields_used} have no score. A fallback is a value retained in the workbook when the preferred series is missing.</p>
  <div class="scroll"><table class="source-table"><thead><tr><th>Measure</th><th>Source</th><th>Score</th></tr></thead><tbody>${groups[E][1].map((k,i)=>`<tr><th><a href="#global/${k}">${esc(label(k))}</a>${i>1?`<small>Preferred · ${codes[i]}</small>`:''}</th><td>${r.origins[i]||'—'}</td><td>${fmt(c[k])}</td></tr>`).join('')}</tbody></table></div>${paras([...r.main,...r.econ])}<a href="#method/economy">Why these sources?</a>`,fmt(c[E]),'economics')
  const labels=['Civil justice (estimate)','Criminal justice (estimate)','V-Dem rule of law','Movement · V-Dem','Movement · CLD','Assembly','Civil society repression','Civil society entry and exit']
  const personal=details('Personal freedom inputs',`<p>Personal · row ${r.personalRow} · scores out of 10. The calculations use unrounded inputs.</p>
  ${[['rule_of_law',0,3,'Civil and criminal justice receive 40% and 60% of a blend worth 70%. V-Dem supplies 30%. If either justice input is missing, V-Dem stands alone. Without V-Dem this measure is blank.'],['movement',3,5,'Mean of available movement series.'],['association_civil_society',5,8,'Mean of available civil society and assembly series.']].map(([k,a,b,t])=>`<article><a href="#global/${k}"><b>${label(k)} · ${fmt(c[k])}</b></a><p>${t}</p>${labels.slice(a,b).map((name,i)=>`<div class="row weightrow">${name}<b>${fmt(r.personalInputs[a+i])}</b></div>`).join('')}</article>`).join('')}${paras(r.personal)}`,fmt(c[P]),'personal')
  return econ+personal
}
function speechCase(){
  const c=base[$('#speech-case').value]
  $('#speech-demo').innerHTML=['publication_media','general_peaceful_expression'].map(k=>`<a href="#country/${c.iso3}/global/${k}"><span>${esc(label(k))} ↗</span><b>${fmt(c[k])}</b><span class="casebar"><i style="width:${(c[k]??0)*10}%"></i></span></a>`).join('')+`<small>A dash marks missing evidence.</small>`
}

function method(){
  title('Methodology')
  const intro=heading('Methodology','What counts as liberty?',`<p>Can you keep what you earn, say what you think, move for work and refuse a demand for your labour?</p>`)
  $('#main').innerHTML=intro+`<div class="wrap reading section"><aside class="methodnav">
  <a href="#method">Why this index?</a><a href="#method/scope">Four freedoms in focus</a><a href="#method/evidence">Evidence &amp; exclusions</a><a href="#method/economy">Economic freedom</a><a href="#method/weights">Weights &amp; coverage</a><a href="#method/sources">Source comparisons</a>
  <button data-act="weights">${icon('tune')} Adjust weights</button><a href="data/METHODOLOGY.md" download>Full methodology ↓</a></aside><div>
  <h2>What the index adds</h2>
  <p>The Global Liberty Index measures <strong>negative liberty</strong>, the freedom to act peacefully with your own body and property and to associate by mutual consent.</p>
  <p>The GLI revisits measures used by Cato, Fraser and Heritage. It covers more forms of coercion and seeks more objective evidence of each restriction in law and practice.</p>
  <h3 id="scope">Four freedoms in focus</h3>

  <div class="scope">
  <a href="#global/immigration_score"><strong>Immigration &amp; travel</strong><span>Can you enter, work and settle abroad? The score combines visitor access, foreign hiring, treaty rights and migrant stock.</span></a>
  <a href="#global/firearms_score"><strong>Firearm ownership</strong><span>Legal access to ownership and carry counts for 80% and civilian holdings for 20% when both are available.</span></a>
  <a href="#global/conscription_score"><strong>Conscription</strong><span>Fraser includes conscription under labour regulation. The GLI also scores it directly, distinguishing dormant laws from routine enforcement.</span></a>
  <a href="#youth"><strong>Youth rights</strong><span>When can young people work, control earnings or sign a lease? Explore the first global ranking of youth autonomy.</span></a>
  </div>
  <h3 id="evidence">What makes a score more objective?</h3>
  <p>A newspaper can publish without prior approval while a private citizen faces punishment for an opinion. Compare the two scores and open either one to see the evidence.</p>
  <div class="example"><div class="kicker">Published scores · ${db.edition} · out of 10</div>
  <h3>Publication and speech</h3>
  <select id="speech-case" aria-label="Expression example">${ordered().map(c=>option(c.iso3,c.country,'DEU')).join('')}</select>
  <div id="speech-demo" aria-live="polite"></div></div>
  <p>The 2022 Human Freedom Index combines expert ratings with counts of journalists killed or jailed. Neither a death on assignment nor a perception score alone tells us which opinions carry a penalty.</p>
  <p>The GLI uses <a href="#global/expression_score">eight tests of speech and information access</a>. Each scored finding cites a law or documented practice. Reporters and private citizens face the same test. Unverified findings stay blank. Legal classifications and some inherited series still involve expert judgement.</p>
  <h3>Political power and equal treatment</h3>
  <p>An elected legislature can censor a critic. The GLI scores advocacy, assembly and association directly, giving no general bonus for democracy or free elections. The youth core records voting age.</p>
  <p>A universal ban can be perfectly equal. The GLI gives no separate credit for cultural acceptance or group parity. It leaves out Fraser’s gender adjustment and the HFI Relationships group, including divorce, inheritance and same-sex relationships. That also leaves some restrictions on consensual conduct without a dedicated score.</p>
  ${details('How three Personal measures are rebuilt',`<p><a href="#global/association_civil_society">Association</a> averages civil society entry and exit, assembly and repression. It omits the separate HFI political-party component.</p><p><a href="#global/rule_of_law">Rule of law</a> combines civil and criminal justice with V-Dem’s rule-of-law series. Procedural justice receives no separate weight.</p><p><a href="#global/movement">Movement</a> averages the available V-Dem and CLD series. Neither answers the separate question of entry and employment abroad.</p><p>Open any country’s Evidence tab to inspect the individual inputs.</p>`)}
  <h3 id="economy">Property, taxes and exchange</h3>
  <p>Heritage weights twelve components equally. The GLI keeps its spending and tax measures but assigns them 23% and 15% of Economic. The remaining ten measures favour selected Fraser data. Fiscal health gets 8% and uses government consumption including interest as its preferred proxy.</p>
  <p>Heritage rewards intellectual property protection. The GLI uses Fraser’s 2C for property rights where available, with 4% of Economic and no separate reward for stronger patents or copyright. Fallbacks can retain the older measure.</p>
  <a href="#country/SGP/global/economic_score">See Singapore’s twelve inputs →</a>
  <h3 id="weights">How the scores fit together</h3>
  <div class="shares">${groups[G][1].map((k,i)=>`<a href="#global/${k}" style="flex:${defaults[G][i]}"><strong>${defaults[G][i]}%</strong>${label(k)}</a>`).join('')}</div>
  <p>At full coverage, firearms and immigration each account for 5% of the GLI, youth rights for 10% and conscription for 3.5% through Personal.</p>
  ${Object.entries(groups).map(([k,[name,ks,ws]])=>details(name,ks.map((x,i)=>`<div class="row weightrow"><a href="#${youthKeys.includes(k)?'youth':'global'}/${x}">${x==='home_alone_score'?'Independent supervision (two equal activities)':esc(label(x))}</a><b>${short(ws[i])}%</b></div>`).join(''))).join('')}
  <h3>Youth Rights</h3><p>The legal model measures 24 facets. It uses age thresholds where available and distinguishes independent rights, exceptions, approval requirements and bans. Staying home alone and daytime movement each count for half a facet.</p>
  <p>With fewer than three scored facets carrying positive weight, the eight-input core supplies the whole score. It covers work, compulsory schooling, home education, civil majority, consent, driving, alcohol purchase and voting.</p>
  <h3>Reading a rank</h3><p>Zero counts. A dash marks missing data. Each group divides the weighted sum by the observed weight. Without immigration, for example, firearms and youth rights receive one third and two thirds of Other. Partial geographic evidence counts for its recorded share.</p>
  <p>Ties share a rank. Global rank requires all three categories. Headline scores round to three decimals. Immigration ranks use the underlying precision. Economic inputs use a 100-point scale.</p>
  ${details('Map colours and coverage','<p>Six bands show relative position among available scores. Ties share a colour. Dots locate small jurisdictions. Grey marks missing scores. Geography follows Natural Earth, with Kosovo keyed as XKX. Sources vary in date and scope.</p>')}
  ${details('Sensitivity and rank bounds','<p>Sensitivity compares published and alternative weights. Bounds assign missing observations zero or ten. Best rank compares one jurisdiction’s upper bound with everyone else’s lower bound. Worst rank reverses the test.</p>')}
  <h3 id="sources">Source comparisons</h3>
  <p>The workbooks identify the source year for each series.</p>
  <ul class="refs"><li><a href="https://www.cato.org/sites/cato.org/files/2023-01/human-freedom-index-2022.pdf#page=19">Cato and Fraser, Human Freedom Index 2022</a> · Personal measures A–G</li>
  <li><a href="https://www.fraserinstitute.org/sites/default/files/2025-09/economic-freedom-of-the-world-2025-annual-report_0.pdf#page=10">Fraser, Economic Freedom of the World 2025</a> · Table 1.1, 2023 data</li>
  <li><a href="https://static.heritage.org/index/pdf/2025/2025_indexofeconomicfreedom_methodology.pdf">Heritage, 2025 methodology</a> · Property rights and component weights</li></ul>
  <h3>Replication</h3><p>The complete archive includes both editable workbooks, nine CSV exports, source credits and a Python verifier. <a href="#data">Get the data and citation →</a></p>
  </div></div>`
  $('#speech-case').onchange=speechCase
  speechCase()
}
function downloads(){
  title('Data & citation')
  const doi=document.querySelector('meta[name="citation_doi"]')?.content
  const link=(n,t,size=db.files[n])=>`<a class="download row" href="${n===db.archive?'':'data/'}${n}" download>${esc(t)}<small>${n.split('.').pop().toUpperCase()} ${size?size>1e6?(size/1e6).toFixed(1)+' MB':Math.ceil(size/1000)+' KB':''}</small>${icon('down')}</a>`
  $('#main').innerHTML=heading('Edition '+db.edition,'Data & citation','<p>Published scores, workbooks and replication files.</p>')+
  `<div class="wrap section data"><div><h2>Research files</h2>${link(db.archive,'Complete edition',db.bytes)}
  ${Object.keys(db.files).filter(n=>n.endsWith('xlsx')).map(n=>link(n,n.includes('Global')?'Global Liberty workbook':'Youth Rights workbook')).join('')}
  ${Object.keys(db.graphics||{}).length?`<h3>Maps for sharing</h3><div class="prints">${Object.entries(db.graphics).map(([id,path])=>`<a download href="${esc(path)}"><img loading="lazy" width="1600" height="840" src="${esc(path)}" alt="${id==='global'?'Global Liberty':'Youth Rights'} map and top five"><span>${id==='global'?'Global Liberty':'Youth Rights'} ${icon('down')}</span></a>`).join('')}</div>`:''}
  <h3>Country tables and evidence</h3>${Object.keys(db.files).filter(n=>n.startsWith('GLI')&&n.endsWith('csv')).map(n=>link(n,n.slice(4,-9).replaceAll('_',' '))).join('')}
  <h3>Documentation and replication</h3>${Object.entries({'METHODOLOGY.md':'Full methodology','DATA_DICTIONARY.md':'Data dictionary','RIGHTS.md':'Source credits','LICENSE':'License for original material','SHA256SUMS.txt':'Individual download checksums'}).map(([n,t])=>link(n,t)).join('')}</div>
  <div><h3>Cite this edition</h3><p>The <a download href="GLI_2026.2_2026-12-27_tables.zip">27 December tables (CSV bundle)</a> added five scored youth observations to the Zenodo data. The <a href="https://mycroftroark.github.io/youth-rights-index/sources.html?status=revised">first review of 29 December</a> changed three grades. The <a href="https://mycroftroark.github.io/youth-rights-index/sources.html?status=provisions">second review</a> documents 66 more records, including <a href="https://mycroftroark.github.io/youth-rights-index/sources.html?status=adjusted">19 grade changes</a>. <a href="https://mycroftroark.github.io/youth-rights-index/#evidence">Check coverage and sources</a>.</p><p id="citation">Global Liberty Index (2026). <cite>Global Liberty Index and Youth Rights Index 2026</cite> (Version 2026.2, 29 December 2026 UTC, second review) [Dataset]. <a style="overflow-wrap:anywhere" href="https://mycroftroark.github.io/global-liberty-index/GLI_2026.2_2026-12-29_tables.zip">https://mycroftroark.github.io/global-liberty-index/GLI_2026.2_2026-12-29_tables.zip</a>. Original release: <a href="https://doi.org/${doi}">https://doi.org/${doi}</a></p><button class="dark" data-act="cite">Copy citation</button><p><a download href="GLI_2026.2_2026-12-29_tables.zip">29 December tables (CSV bundle)</a> · <a download href="GLI_2026.2_2026-12-29.bib">BibTeX</a> · <a href="https://github.com/MycroftRoark/global-liberty-index/tree/6bf2f66af81713a8fd88ed519ae4e3da843796c9">Source for this revision</a></p><a class="download row" download href="CITATION.cff">Original release citation<small>CFF</small></a>
  <h3>Verify the data</h3><p>Unzip the edition and run <code>python verify.py</code> with Python 3.10+. To recreate the nine tables in an empty directory, run <code>python verify.py --export ../gli-results</code>.</p><div class="kicker">Master archive · SHA-256</div><code class="digest">${db.hash}</code>
  <h3>Sources</h3><p>CC BY 4.0 covers original GLI material. Third-party material retains its own terms.</p><p><a href="https://github.com/MycroftRoark/global-liberty-index">Source code and edition history ↗</a></p></div></div>`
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
  a.href=URL.createObjectURL(blob);a.download=`GLI_${db.edition}_${custom&&mode!=='sensitivity'?'custom_':''}${cols[0]}_${mode}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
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
    case 'lookup':
      $('#rankings').scrollIntoView()
      $('#search').focus({preventScroll:true})
      break
    case 'top':window.scrollTo(0,0);break
    case 'explore':$('#rankings').scrollIntoView();break
    case 'weights':adjust();break
    case 'expand':expanded();break
    case 'close':$('#dialog').close();break
    case 'reset':custom=false;go(route);break
    case 'toTable':$('#dialog').close();$('#rankings').scrollIntoView();break
    case 'csv':saveCSV();break
    case 'clear':q='';region='';$('#search').value='';$('#region').value='';table();break
    case 'pair':go(`compare/${(picks.length?picks:youth?['TON','NZL']:['SGP','CHE']).join(',')}/${youth?'youth':'global'}`);break
    case 'swap':[picks[0],picks[1]]=[picks[1],picks[0]];go(`compare/${picks.join(',')}/${youth?'youth':'global'}`);break
    case 'vs':go(`compare/${route.split('/')[1]}/${youth?'youth':'global'}`);break
    case 'copy':copy(location.href.replace(/#(global|youth)$/,''));break
    case 'cite':copy($('#citation').innerText);break
    case 'fit':case 'more':case 'less':{
      const box=$('.large .canvas'),z=+box.style.getPropertyValue('--zoom')
      box.style.setProperty('--zoom',t.dataset.act==='fit'?1:Math.max(1,Math.min(6,z+(t.dataset.act==='more'?1:-1))))
    }
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='jump'){
    const area=document.getElementById('part-'+e.target.value)
    area.focus({preventScroll:true})
    area.scrollIntoView()
    return
  }
  if(!e.target.matches('input[type=checkbox]'))return
  const id=e.target.value
  if(e.target.checked&&picks.length===4){notify('Compare up to four jurisdictions.');e.target.checked=false;return}
  picks=e.target.checked?[...picks,id]:picks.filter(x=>x!==id)
  syncTableLink()
  $('#pair').textContent=picks.length?'Compare ('+picks.length+')':'Compare'
})
// Update the section name while scrolling without rebuilding the tables.
let pending=false
window.addEventListener('scroll',()=>{
  if(pending||!$('#jump'))return
  pending=true
  requestAnimationFrame(()=>{
    pending=false
    const jump=$('#jump')
    if(!jump||jump===document.activeElement||!jump.offsetWidth)return
    const areas=$$('.breakdown')
    const current=areas.filter(a=>a.getBoundingClientRect().top<=95).at(-1)||areas[0]
    if(current)jump.value=current.id.slice(5)
  })
},{passive:true})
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
$('#weightButton').innerHTML=icon('tune')+'<span><span>Adjust </span>weights</span>'
$('.skip').onclick=e=>{e.preventDefault();$('#main').focus()}
const published=$('#main .static')
if(published){
  published.hidden=true
  published.insertAdjacentHTML('beforebegin','<div class="wrap loading" role="status">Loading interactive rankings…</div>')
}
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
  $('#weightButton').onclick=adjust
  window.addEventListener('popstate',render)
  render()
}).catch(e=>{
  console.error(e)
  if(!published)return
  published.hidden=false
  published.querySelector('p').textContent='Interactive features could not load. The published rankings and downloads are available below.'
  $('#main').replaceChildren(published)
  document.body.classList.add('offline')
})
