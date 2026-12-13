

'use strict'
// The arrays follow the order in the edition. Values are relative weight points.
function setup(d) {
  if(d.fields){
    const fields=d.fields
    d.countries=d.countries.map(values=>Object.fromEntries(fields.map((k,i)=>[k,values[i]])))
    delete d.fields
  }
  const economic=Object.keys(d.countries[0]).filter(k=>k.endsWith('_100')&&k!=='civilian_firearms_per_100')
  const groups={
    global_score:['Global Liberty',['economic_score','personal_score','other_score'],[45,35,20]],
    youth_score:['Youth Rights',['legal_score','core_score'],[70,30]],
    economic_score:['Economic freedom',economic,[15,23,8,8,8,8,8,7,5,4,3,3]],
    personal_score:['Personal freedom',['rule_of_law','safety_security','movement','religion','association_civil_society','expression_score','conscription_score'],[14.4,21.6,19.8,5.4,13.5,15.3,10]],
    other_score:['Other liberties',['firearms_score','immigration_score','youth_score'],[25,25,50]],
    expression_score:['Expression & information',d.expression,d.expression.map(k=>d.meta[k][1])],
    core_score:['Youth core',['employment_score','schooling_score','civil_capacity_score','voting_score'],[15,25,58,2]],
    schooling_score:['Schooling',['school_years_score','homeschooling_score'],[85,15]],
    civil_capacity_score:['Civil capacity',['majority_score','consent_score','driving_score','purchase_score'],[45,35,12,8]],
    legal_score:['Youth legal model',d.legal.slice(0,-1),d.legal.slice(0,-1).map((k,i)=>d.meta[k][1]*(i===23?2:1))]
  }
  const weights=Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,g[2].slice()]))
  weights.minimum=3
  return {groups,weights}
}
const valid=Number.isFinite
function round(x){
  if(!valid(x)) return null
  return Math.round(Number((x*1000).toPrecision(15)))/1000
}
const sum=xs=>xs.reduce((a,b)=>a+b,0)
function mean(xs,ws,scope){
  let den=0,total=0
  xs.forEach((x,i)=>{
    if(!valid(x))return
    const weight=ws[i]*(scope?scope[i]:1)
    den+=weight
    total+=x*weight
  })
  return [den>0?total/den:null,den/sum(ws)]
}
function recalc(row,w){
  const c={...row}
  function group(key,xs,weights=w[key],scope){
    const [level,cover]=mean(xs,weights,scope)
    c[key]=round(level)
    return cover
  }
  c.economic_weight_covered=group('economic_score',c.rawEconomic)
  if(valid(c.economic_score))c.economic_score=round(c.economic_score/10)
  c.expression_weighted_coverage=group('expression_score',c.rawExpression)
  const used=sum(w.expression_score.map((v,i)=>v*(c.rawExpression[i]??0)))/sum(w.expression_score)
  c.missingness_lower=round(used)
  c.missingness_upper=round(used+10*(1-c.expression_weighted_coverage))
  const p=c.rawPersonal.slice()
  p[5]=c.expression_score
  c.personal_weight_covered=group('personal_score',p)
  group('schooling_score',[c.school_years_score,c.homeschooling_score])
  group('civil_capacity_score',[c.majority_score,c.consent_score,c.driving_score,c.purchase_score])
  group('core_score',[c.employment_score,c.schooling_score,c.civil_capacity_score,c.voting_score])
  const a=w.legal_score
  const lw=[...a.slice(0,-1),a[23]/2,a[23]/2]
  c.activeCount=a.filter((x,i)=>x>0&&(valid(c.rawLegal[i])||(i===23&&valid(c.rawLegal[24])))).length
  const [legal,coverage]=mean(c.rawLegal,lw,c.rawCoverage)
  c.weighted_legal_coverage=c.activeCount>=w.minimum?coverage:0
  c.legal_score=c.weighted_legal_coverage>0&&w.youth_score[0]>0?round(legal):null
  c.youth_score=!valid(c.core_score)?null:!valid(c.legal_score)?c.core_score:round(mean([legal,c.core_score],w.youth_score)[0])
  c.other_weight_covered=group('other_score',[c.firearms_score,c.rawImm,c.youth_score])
  c.globalCoverage=group('global_score',[c.economic_score,c.personal_score,c.other_score])
  c.eligible=[c.economic_score,c.personal_score,c.other_score].every(valid)
  return c
}
function rank(rows,k){
  const xs=rows.map(c=>valid(c[k])&&(k!=='global_score'||c.eligible!==false)?(k==='immigration_score'?c.rawImm:c[k]):null)
  return xs.map(x=>valid(x)?1+xs.filter(y=>valid(y)&&y>x+1e-10).length:null)
}
if(typeof module!=='undefined')module.exports={setup,recalc,rank}


