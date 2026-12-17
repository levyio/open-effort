// SPDX-License-Identifier: GPL-3.0-only
// Shared by the browser and the public JSON publisher. Counts are by listing.
export const unique = values => [...new Set(values)]
export const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
export const percent = (hits,n) => n ? Number((100*hits/n).toFixed(2)) : null
export const intersects = (tags,places) => places.some(p=>tags.includes(p))
export function mentions(row,places,scope='both'){
  return (scope!=='summary'&&intersects(row.title_places,places))||
    (scope!=='title'&&intersects(row.summary_places,places))
}
export function filterRows(rows,q={}){
  return rows.filter(r=>(!q.from||r.date>=q.from)&&(!q.to||r.date<=q.to)&&
    (!q.outlet||r.outlet===q.outlet)&&(!q.programme||r.programme===q.programme)&&
    (!q.medium||r.medium===q.medium)&&(!q.credit||r.credits.some(c=>c.name===q.credit)))
}
export function summarise(rows,places){
  let title=0,summary=0,both=0
  for(const row of rows){
    const t=intersects(row.title_places,places),s=intersects(row.summary_places,places)
    if(t)title++
    if(s)summary++
    if(t||s)both++
  }
  return {n:rows.length,title,summary,both}
}
export function grouped(rows,places,field='outlet'){
  const groups=new Map()
  for(const row of rows){
    const keys=field==='credit'?unique(row.credits.map(c=>c.name)):[row[field]]
    for(const key of keys){
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(row)
    }
  }
  return [...groups].map(([name,group])=>({name,...summarise(group,places)}))
}
export function canonicalDay(s){
  if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s))return false
  const d=new Date(s+'T00:00:00Z')
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s
}
export function listingCheck(data){
  if(data.version!==1||!canonicalDay(data.snapshot)||!data.rows?.length)throw Error('Missing or unsupported edition')
  const ids=new Set(), sources=new Set()
  for(const r of data.rows){
    if(!/^[a-z0-9-]+$/.test(r.id)||ids.has(r.id)||sources.has(r.source))throw Error('Duplicate or invalid listing')
    ids.add(r.id);sources.add(r.source)
    if(!canonicalDay(r.date)||r.date>data.snapshot||new URL(r.source).protocol!=='https:')throw Error('Check listing date or source')
    for(const f of ['label','outlet','programme','medium'])if(!r[f]?.trim())throw Error('Missing '+f)
    for(const tags of [r.title_places,r.summary_places]){
      if(!Array.isArray(tags)||tags.length!==unique(tags).length||!tags.every(t=>Object.hasOwn(data.dictionary,t)))throw Error('Invalid place tags')
    }
    if(!Array.isArray(r.credits)||r.credits.some(c=>!c.name?.trim()||!c.role?.trim()))throw Error('Invalid credits')
  }
}
export const reviewCodes={
  medium:['TV','YouTube','Podcast','News site','Print','Radio','Fiction','Other'],
  remit:['Local or domestic','International','Mixed','Unclear'],
  event:['Positive development','Adverse development','Mixed','Descriptive','Unclear'],
  tone:['Supportive','Critical','Mixed','Descriptive','Unclear'],
  speaker:['Reporter or presenter','Quoted speaker','Fictional character','Mixed','Unclear'],
  culture:['Celebrates local culture','Discusses local culture','No clear example','Unclear'],
  voices:['No stated position','One position','Two or more positions','Unclear']
}
export function validateReview(record){
  if(!record||typeof record!=='object')throw Error('Expected a review object.')
  const r={}
  for(const key of ['source','outlet','programme','target','home','evidence']){
    if(typeof record[key]!=='string'||!record[key].trim()||record[key].length>(key==='evidence'?600:key==='source'?1500:140))throw Error('Check the '+key+' field.')
    r[key]=record[key].trim()
  }
  let u
  try{u=new URL(r.source)}catch{throw Error('Add the public source link.')}
  if(u.protocol!=='https:'||u.username||u.password)throw Error('Use a public HTTPS source without credentials.')
  r.source=u.href
  if(!canonicalDay(record.date))throw Error('Check the publication date.')
  r.date=record.date
  for(const [key,allowed] of Object.entries(reviewCodes)){
    if(!allowed.includes(record[key]))throw Error('Check the '+key+' choice.')
    r[key]=record[key]
  }
  const timed=[record.seconds,record.target_seconds]
  if(timed.every(s=>s===null||s===''))r.seconds=r.target_seconds=null
  else{
    if(!timed.every(x=>typeof x==='number'?Number.isSafeInteger(x):typeof x==='string'&&/^\d{1,8}$/.test(x))||
      +timed[0]<=0||+timed[1]<0||+timed[1]>+timed[0]||+timed[0]>86400)
      throw Error('Use whole seconds for both times. Topic time must fit inside the reviewed time, up to 24 hours.')
    r.seconds=Number(timed[0]);r.target_seconds=Number(timed[1])
  }
  return r
}
export const reviewKey=r=>JSON.stringify([r.outlet,r.programme,r.source.split('#')[0],r.date,r.target,r.home].map(x=>x.toLowerCase()))
export function cleanReviews(records){
  if(!Array.isArray(records)||records.length>1000)throw Error('Choose a JSON file of up to 1,000 reviews.')
  const clean=records.map(validateReview)
  if(unique(clean.map(reviewKey)).length!==clean.length)throw Error('This item and target already have a review. Remove the earlier review to replace it.')
  return clean
}
export function aggregateReviews(records){
  const groups=new Map()
  for(const r of records){
    const label=[r.outlet,r.medium,r.target,r.home]
    const key=JSON.stringify(label.map(t=>t.toLowerCase()))
    if(!groups.has(key))groups.set(key,{label,n:0,seconds:0,target_seconds:0,timed:0,counts:{}})
    const g=groups.get(key)
    g.n++
    if(r.seconds!==null){g.timed++;g.seconds+=r.seconds;g.target_seconds+=r.target_seconds}
    for(const name of Object.keys(reviewCodes)){
      if(name==='medium')continue
      const counts=g.counts[name]??={}
      counts[r[name]]=(counts[r[name]]||0)+1
    }
  }
  return [...groups.values()].map(g=>({...g,airtime_percent:percent(g.target_seconds,g.seconds)}))
}
export function csv(rows){
  const quote=x=>'"'+String(x??'').replace(/^[=+@\-\\\t\r]/,"'$&").replaceAll('"','""')+'"'
  return rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}
