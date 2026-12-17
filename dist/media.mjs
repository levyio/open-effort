// SPDX-License-Identifier: GPL-3.0-only
import {unique,percent,mentions,filterRows,summarise,grouped,listingCheck,reviewCodes,cleanReviews,aggregateReviews,csv} from './media-core.mjs'
const $=id=>document.getElementById(id)
const node=(tag,text='',cls='')=>{
  const n=document.createElement(tag)
  n.textContent=text
  if(cls)n.className=cls
  return n
}
const btn=(label,action,cls='link')=>{
  const n=node('button',label,cls)
  n.type='button'
  n.onclick=action
  return n
}
function link(text,url){
  const n=node('a',text)
  n.href=url
  n.target='_blank'
  n.rel='noopener noreferrer'
  return n
}
function options(select,values,empty,chosen){
  select.replaceChildren()
  if(empty)select.add(new Option(empty,''))
  for(const s of values)select.add(new Option(s,s,s===chosen,s===chosen))
}
function summary(label,value){
  const el=node('div','','summaryrow')
  el.append(node('span',label),node('b',value))
  return el
}
async function json(url){
  const res=await fetch(url,{credentials:'omit'})
  if(!res.ok)throw Error('Could not read the data.')
  return res.json()
}
function save(name,contents,type='application/json'){
  const url=URL.createObjectURL(new Blob([contents],{type}))
  const a=node('a')
  a.href=url
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
async function copy(value,output){
  try{await navigator.clipboard.writeText(value); output.textContent='Copied'}
  catch{output.textContent='Select and copy the address manually.'}
}
const sections=['compare','review','api','method']
function route(){
  const target=sections.includes(location.hash.slice(1))?location.hash.slice(1):'compare'
  for(const id of sections)$(id).hidden=target!==id
  for(const a of document.querySelectorAll('.tabs a')){
    if(a.hash==='#'+target)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
}
window.addEventListener('hashchange',route)
route()

const state=()=>Object.fromEntries(new FormData($('filters')))
let dataset,index,places=[],extras=[],visible=6,results=[],targets=[],scope
const selectorKeys=['outlet','programme','credit','medium','place','scope','group','which','from','to']
function restore(params){
  for(const id of selectorKeys){
    const el=$(id), value=params.get(id)
    if(el.tagName==='SELECT'){
      el.selectedIndex=0
      if(id==='place')el.value='Israel'
      if(value&&[...el.options].some(o=>o.value===value))el.value=value
    }else el.value=value||''
  }
  extras=unique(params.getAll('add').filter(p=>places.includes(p)))
  $('more').open=extras.length>0||['credit','medium','from','to'].some(id=>$(id).value)
  update()
}
function shareAddress(){
  const url=new URL(location.href)
  url.search=''
  for(const id of selectorKeys)if($(id).value)url.searchParams.set(id,$(id).value)
  for(const p of extras)url.searchParams.append('add',p)
  url.hash='compare'
  return url.href
}
function update(){
  visible=6
  const q=state()
  scope=q.scope
  for(const name of ['takeCheck','seeChecks']){
    const u=new URL($(name).href)
    u.searchParams.set('topic',q.place)
    $(name).href=u.href
  }
  extras=extras.filter(p=>p!==q.place)
  targets=[q.place,...extras]
  $('feedback').textContent=''
  $('chips').replaceChildren(...extras.map(p=>btn('Remove '+p+' ×',()=>{extras=extras.filter(e=>e!==p);update()})))
  const remaining=places.filter(p=>!targets.includes(p))
  options($('extra'),remaining,null,remaining.includes($('extra').value)?$('extra').value:'United States')
  $('addPlace').disabled=!remaining.length
  results=filterRows(dataset.rows,q).sort((a,b)=>b.date.localeCompare(a.date))
  const total=summarise(results,targets)
  const {n,title,summary:description}=total,hits=total[scope]
  $('csv').disabled=!n
  $('results').hidden=!n
  $('error').textContent=q.from&&q.to&&q.from>q.to?'Choose a start date before or on the end date.':n?'':'No listings fit these filters. Clear a filter or reset to see all programmes.'
  if(!n)return
  $('chosen').textContent=targets.join(' or ')
  $('shareNumber').textContent=percent(hits,n)+'%'
  $('fraction').textContent=hits+' of '+n+' listings'
  document.querySelector('.squares').replaceChildren(...results.map((r,i)=>node('span','',i<hits?'hit':'')))
  $('tallies').replaceChildren(summary('Title mentions',title+' / '+n),summary('Description mentions',description+' / '+n))
  const field=$('group').value
  const groups=grouped(results,targets,field)
  $('bars').replaceChildren(...groups.map(g=>{
    const row=node('div','','barline'),head=node('div','','bar-label')
    const pct=percent(g[scope],g.n)+'%'
    const numbers=node('span',g[scope]+' / '+g.n+' ')
    numbers.append(node('b',pct))
    head.append(node('strong',g.name),numbers)
    const track=node('div','','track'),fill=node('div')
    fill.style.width=pct
    track.append(fill)
    row.append(head,track)
    return row
  }))
  $('caution').textContent=field==='credit'?
    results.filter(r=>r.credits.length).length+' of '+n+' listings have indexed credits. Roles differ and groups can overlap. A credit does not imply authorship or agreement.':
    'Each bar shows matches divided by sampled listings in that group. Each listing counts once.'
  $('others').replaceChildren(...places.filter(p=>!targets.includes(p)).map(p=>[p,summarise(results,[p])[scope]])
    .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([p,count])=>btn(p+' · '+count+' / '+n,()=>{
      $('place').value=p;extras=[];update();$('place').focus()
    },'border')))
  showRecords()
}
function showRecords(){
  const which=$('which').value
  const rows=results.filter(r=>which==='all'||mentions(r,targets,scope)===(which==='hits'))
  $('recordTitle').textContent='Source records · '+rows.length
  $('records').replaceChildren()
  if(!rows.length)$('records').append(node('p','No records in this view. Try all sampled listings.'))
  for(const r of rows.slice(0,visible)){
    const item=node('article','','source'),head=node('div','','source-head')
    head.append(link(r.label,r.source),node('span',r.date+' · '+r.id,'meta'))
    item.append(head,node('p',r.outlet+'  /  '+r.programme+'  ·  '+r.medium))
    for(const [name,arr] of [['Title',r.title_places],['Description',r.summary_places]]){
      const p=node('p','','meta')
      p.append(node('b',name+' · '))
      if(!arr.length)p.append('No indexed place')
      arr.forEach((v,i)=>{if(i)p.append(', ');p.append(node(targets.includes(v)?'mark':'span',v))})
      item.append(p)
    }
    if(r.credits.length)item.append(node('p',r.credits.map(c=>c.name+' ('+c.role+')').join(' · '),'meta'))
    item.append(btn('Review this episode',()=>prefill(r)))
    $('records').append(item)
  }
  $('showMore').hidden=rows.length<=visible
}
function exportCSV(){
  const header=['id','date','outlet','programme','medium','label','source','places','rule','match','title_places','summary_places','credits']
  const rows=results.map(r=>[r.id,r.date,r.outlet,r.programme,r.medium,r.label,r.source,targets.join(' | '),scope,
    Number(mentions(r,targets,scope)),r.title_places.join(' | '),r.summary_places.join(' | '),r.credits.map(c=>c.name+' ('+c.role+')').join(' | ')])
  save('coverage-'+dataset.snapshot+'.csv',csv([header,...rows]),'text/csv;charset=utf-8')
}
function startExplorer(){
  places=Object.keys(dataset.dictionary).sort()
  options($('place'),places,null,'Israel')
  for(const id of ['outlet','programme','medium']){
    options($(id),unique(dataset.rows.map(r=>r[id])).sort(),'All '+(id==='medium'?'media':id+'s'))
  }
  options($('credit'),unique(dataset.rows.flatMap(r=>r.credits.map(c=>c.name))).sort(),'All listings')
  $('edition').textContent=dataset.rows.length+' listings · '+dataset.archives.length+' programmes · '+dataset.snapshot
  for(const a of dataset.archives){
    const li=node('li',a.outlet+' · ')
    li.append(link(a.programme,a.archive))
    $('archives').append(li)
  }
  $('filters').onsubmit=e=>e.preventDefault()
  $('filters').onchange=e=>{if(e.target.id!=='extra')update()}
  $('group').onchange=update
  $('which').onchange=()=>{visible=6;showRecords()}
  $('showMore').onclick=()=>{visible+=6;showRecords()}
  $('reset').onclick=()=>restore(new URLSearchParams())
  $('share').onclick=()=>copy(shareAddress(),$('feedback'))
  $('csv').onclick=exportCSV
  $('addPlace').onclick=()=>{extras=unique([...extras,$('extra').value]);update()}
  restore(new URLSearchParams(location.search))
}

// Private workbench. Nothing from this form goes into a query or a network request.
const form=$('reviewForm'),controls=form.elements
let reviews=[],dirty=false
for(const [field,values] of Object.entries(reviewCodes)){
  options(controls.namedItem(field),values,field==='medium'?'Choose a medium':null,'Unclear')
}
form.oninput=()=>{dirty=true}
form.onreset=()=>{dirty=false;$('reviewStatus').textContent=''}
function prefill(r){
  if(dirty&&!window.confirm('Replace the unfinished form? Reviews already added will stay in this tab.'))return
  form.reset()
  for(const key of ['source','date','programme','outlet'])controls.namedItem(key).value=r[key]
  controls.namedItem('medium').value=r.medium==='TV video'?'TV':r.medium
  if(targets.join(' or ').length<=140)controls.namedItem('target').value=targets.join(' or ')
  dirty=true
  location.hash='review'
  route()
  controls.namedItem('home').focus()
}
const fieldTitles={remit:'Affairs',event:'News',tone:'Tone',speaker:'Voice',culture:'Culture',voices:'Perspectives'}
function displayReviews(){
  $('export').disabled=!reviews.length
  $('myCount').textContent='My reviews · '+reviews.length
  $('mySummary').replaceChildren()
  for(const group of aggregateReviews(reviews)){
    const card=node('article','','box')
    card.append(node('h3',group.label.join(' · ')),node('p',group.n+' reviewed · '+group.timed+' timed'))
    if(group.timed)card.append(node('strong',group.airtime_percent+'% of timed material · '+group.target_seconds+' of '+group.seconds+' seconds'))
    for(const [field,counts] of Object.entries(group.counts)){
      card.append(summary(fieldTitles[field],Object.entries(counts).map(([v,n])=>v+' × '+n).join(' · ')))
    }
    $('mySummary').append(card)
  }
  $('myRows').replaceChildren(...reviews.map((r,i)=>{
    const row=node('article','','source')
    const head=node('div','','source-head')
    head.append(link(r.programme,r.source),node('span',r.date+' · '+r.target))
    row.append(head,node('p',r.evidence),btn('Remove review',()=>{
      reviews.splice(i,1)
      displayReviews()
      $('reviewStatus').textContent='Review removed.'
    }))
    return row
  }))
}
form.onsubmit=e=>{
  e.preventDefault()
  try{
    reviews=cleanReviews([...reviews,Object.fromEntries(new FormData(form))])
    form.reset()
    displayReviews()
    $('reviewStatus').textContent='Review added to this tab. Export to keep a copy.'
  }catch(err){$('reviewStatus').textContent=err.message}
}
$('export').onclick=()=>save('my-media-reviews.json',JSON.stringify(reviews,null,2))
$('import').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  try{
    if(file.size>12*1024*1024)throw Error('Choose a file up to 12 MB.')
    const imported=cleanReviews(JSON.parse(await file.text()))
    reviews=cleanReviews([...reviews,...imported])
    displayReviews()
    $('reviewStatus').textContent='Added '+imported.length+' reviews to this tab.'
  }catch(err){$('reviewStatus').textContent=err instanceof SyntaxError?'The file is not valid JSON.':err.message}
  e.target.value=''
}
displayReviews()

let requestNumber=0
async function preview(){
  const id=++requestNumber,key=$('resource').value
  const path=key==='index'?'index.json':typeof index[key]==='string'?index[key]:index[key][$('arg').value]
  const url=new URL('api/v1/'+path,location.href)
  $('endpoint').textContent=url.href
  $('openAPI').href=url.href
  $('apiState').textContent=''
  $('preview').textContent='Loading…'
  try{
    const obj=await json(url)
    if(id===requestNumber)$('preview').textContent=JSON.stringify(obj,null,2)
  }catch{if(id===requestNumber)$('preview').textContent='Resource unavailable. Try opening the JSON directly.'}
}
function selectResource(){
  const key=$('resource').value
  const multiple=['subjects','outlets','programmes'].includes(key)
  $('argLabel').hidden=!multiple
  if(multiple)options($('arg'),Object.keys(index[key]).sort(),null,key==='subjects'?'Israel':'')
  preview()
}
$('copyAPI').onclick=()=>copy($('openAPI').href,$('apiState'))
async function init(){
  try{
    [dataset,index]=await Promise.all([json('api/v1/episodes.json'),json('api/v1/index.json')])
    listingCheck(dataset)
    if(dataset.snapshot!==index.snapshot)throw Error('Edition mismatch')
    startExplorer()
    $('arg').onchange=preview
    $('resource').onchange=selectResource
    selectResource()
  }catch{
    $('edition').textContent='Data unavailable'
    $('error').textContent='Could not read the sample. Reload this page over HTTP or use the source data on GitHub.'
    $('filters').hidden=true
    $('preview').textContent='Data unavailable. Try the index below.'
    $('copyAPI').disabled=true
  }
}
init()

// Baseline exercise from Open Effort (GPL-3.0-only). The default numbers are illustrative.
export function compare(part,total,peer,events){
  if(![part,total,peer,events].every(Number.isFinite)||part<0||total<=0||part>total||peer<0||peer>100||events<0||events>100)return null
  return [part/total*100,peer,events]
}
if($('comparison')){
  const inputs=['part','whole','peer','events'].map($)
  const update=()=>{
    const values=compare(...inputs.map(el=>el.valueAsNumber))
    $('chart').hidden=!values
    if(!values){$('comparison').textContent='Enter a positive total, minutes within that total and percentages between 0 and 100.';return}
    const bars=document.querySelectorAll('.measure span')
    const names=['Channel airtime','Peer airtime','Recorded events']
    values.forEach((v,i)=>{bars[i].style.width=v+'%';$('label'+i).textContent=names[i]+' · '+v.toFixed(1)+'%'})
    const delta=v=>Math.abs(v)<.05?'within 0.05 points of':Math.abs(v).toFixed(1)+' percentage points '+(v>0?'above':'below')
    $('comparison').textContent='The coverage share is '+delta(values[0]-values[1])+' the peer share and '+delta(values[0]-values[2])+' the event share.'
  }
  inputs.forEach(el=>el.oninput=update)
  $('default').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);update()}
  update()
}

// The explorer can be served without the directory on any static host.
fetch('open-effort.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).catch(()=>null).then(info=>{
  if(info?.name==='Open Effort')return
  for(const entry of document.querySelectorAll('[data-hub]'))entry.hidden=true
  for(const brand of document.querySelectorAll('a.brand'))brand.href='journalism.html'
})
