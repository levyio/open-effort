// SPDX-License-Identifier: GPL-3.0-only
import {instance,catalogue} from './portable-core.mjs'
import {GITHUB} from './core.mjs'
import {states,report,markdown,directory} from './queue.mjs'
const $=id=>document.getElementById(id)
function el(tag,text='',cls=''){
  const n=document.createElement(tag)
  n.textContent=text
  if(cls)n.className=cls
  return n
}
function link(text,url){
  const n=el('a',text)
  n.href=url
  return n
}
function button(text,handler,cls='text'){
  const b=el('button',text,cls)
  b.onclick=handler
  return b
}
let data,catalog,timer
async function copy(task,claim=false){
  const n=task.number
  const draft=claim?'/claim\nI plan to work on issue #'+n+'.':
    ['Refs #'+n,task.url,'','Starting revision','What I found or changed','Public evidence','Checks and failed attempts','Limitations and alternatives','AI assistance','Suggested next step'].join('\n\n')
  $('manual').hidden=true
  try{
    await navigator.clipboard.writeText(draft)
    $('copied').textContent=(claim?'Claim':'Update template')+' copied for #'+n+'. Review before posting on GitHub.'
    clearTimeout(timer)
    timer=setTimeout(()=>{$('copied').textContent=''},4400)
  }catch{
    $('manual').hidden=false
    $('draft').value=draft
    $('draft').focus()
    $('draft').select()
  }
}
function download(format){
  const blob=new Blob([format==='json'?JSON.stringify(data,null,2):markdown(data)],{type:format==='json'?'application/json':'text/markdown'})
  const url=URL.createObjectURL(blob)
  const a=link('Download',url)
  a.download='open-effort-'+data.checked_at.slice(0,10)+'.'+format
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function render(){
  const state=$('state').value,project=$('project').value
  $('totals').replaceChildren(...states.map(s=>{
    const b=button(s,()=>{$('state').value=s===state?'':s;$('project').value='';render()},'')
    b.prepend(el('b',data.counts[s]))
    b.setAttribute('aria-pressed',String(state===s))
    return b
  }))
  const board=$('queues')
  board.replaceChildren()
  for(const p of data.projects){
    if(project&&p.id!==project)continue
    const tasks=p.tasks.filter(t=>!state||t.state===state)
    if(!tasks.length&&state)continue
    const section=el('article'),head=el('div','','heading'),links=el('div','','tools')
    links.append(link('AGENTS.md','portable.html?project='+p.id),link('Chat','chat.html?room='+p.id))
    links.append(link('Progress map',p.map_url),link('Pull requests',GITHUB+p.repo+'/pulls'))
    if(p.revision)links.append(link('Revision '+p.revision.slice(0,7),GITHUB+p.repo+'/blob/'+p.revision+'/PROGRESS.md'))
    if(p.id!=='directory')links.append(link('Help out','./#match/'+p.id))
    else links.append(link('Help out',GITHUB+p.repo+'/blob/main/START.md'))
    head.append(el('h2',p.title),links)
    section.append(head)
    if(!tasks.length)section.append(el('p',p.map_sha?'No current tasks on this map.':'Map unavailable. Check GitHub.'))
    for(const t of tasks){
      const row=el('div','','task'),detail=el('div'),tools=el('div','','tools')
      detail.append(link('#'+t.number+'  '+t.title,t.url),el('small',t.area+' · '+t.minutes+' min'+(t.updated?' · updated '+t.updated.slice(0,10):'')))
      const flag=el('span',t.state,'flag')
      flag.dataset.state=t.state
      if(t.state==='Open')tools.append(button('Copy claim',()=>copy(t,true)))
      if(t.state==='Parallel batches')tools.append(link('Choose a batch','democracy.html#compute'))
      else if(['Claimed','In review','Open'].includes(t.state))tools.append(button('Copy update',()=>copy(t)))
      else tools.append(link('View issue',t.url))
      row.append(detail,flag,tools)
      section.append(row)
    }
    board.append(section)
  }
  if(!board.children.length)board.append(el('p','No tasks match this filter. Select all statuses to see the rest of the map.','note'))
}
async function pilotTotals(){
  const target=$('communityTotals')
  try{
    const res=await fetch('api/v2/status',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)})
    const summary=await res.json()
    const sources=summary.topics.filter(x=>x.topic!=='computer')
    const batches=summary.topics.find(x=>x.topic==='computer')
    const sum=fn=>sources.reduce((n,row)=>n+fn(row),0)
    target.textContent=sum(x=>x.reports)+' source reports · '+sum(x=>x.totals.aligned)+' matching listing checks · '+sum(x=>x.totals.correction+x.totals.unclear+x.totals.disputed)+' for review · '+batches.totals.aligned+' of 216 batches matched. All counts are provisional.'
  }catch{target.textContent='Pilot totals unavailable. Check the results directly.'}
}
async function refresh(){
  pilotTotals()
  for(const id of ['refresh','json','md','project','state'])$(id).disabled=true
  $('totals').replaceChildren()
  $('queues').replaceChildren()
  $('alert').hidden=true
  $('checked').textContent='Checking progress maps and GitHub issues…'
  try{
    if(!catalog){
      catalog=await catalogue()
      for(const p of [...catalog,directory])$('project').add(new Option(p.title,p.id))
      for(const s of states)$('state').add(new Option(s,s))
      const q=new URLSearchParams(location.search)
      if([...catalog,directory].some(p=>p.id===q.get('project')))$('project').value=q.get('project')
    }
    const live=(await instance()).github
    data=await report(catalog)
    $('checked').textContent=(data.complete?'Checked':'Partial check')+' · '+new Date(data.checked_at).toLocaleString()+' · '+data.projects.length+' repositories'
    if(!live){
      $('checked').textContent='Local task maps · '+data.projects.length+' repositories · online claims unverified'
      $('alert').hidden=false
      $('alert').replaceChildren(link('Take a private offline step with any assistant','portable.html'))
    }else if(!data.complete){
      $('alert').hidden=false
      $('alert').textContent='Some GitHub checks failed. Unverified tasks are shown for reference only. Recheck the issue, discussion and pull requests before starting. '
      $('alert').append(link('See the dated launch report','launch-report.json'))
    }
    render()
    for(const id of ['json','md','project','state'])$(id).disabled=false
  }catch{
    $('checked').textContent='The report could not load. Try Refresh or visit GitHub.'
    $('queues').append(link('Open Effort on GitHub','https://github.com/levyio/open-effort'))
  }finally{$('refresh').disabled=false}
}
$('json').onclick=()=>download('json')
$('md').onclick=()=>download('md')
$('refresh').onclick=refresh
$('state').onchange=$('project').onchange=render
refresh()
