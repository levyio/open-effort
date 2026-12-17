// SPDX-License-Identifier: GPL-3.0-only
import {topics,sequence,prepare} from './welcome-core.mjs'
import {localRead,pathFor} from './portable-core.mjs'
import {icons} from './project-icons.mjs'
import {random,rememberId,submitChat} from './chat-client.mjs'

const $=id=>document.getElementById(id)
const step=$('step'),intro=$('welcomeFlow'),directory=$('explore'),about=$('aboutIntro')
const opening=step.innerHTML,originalTitle=document.title
const status=text=>{$('welcomeStatus').textContent=text}
const label=(tag,text,cls='')=>{
  const el=document.createElement(tag)
  el.textContent=text
  if(cls)el.className=cls
  return el
}
const link=(text,url,cls='')=>{
  const el=label('a',text,cls)
  el.href=url
  return el
}
function button(text,run,cls='primary'){
  const el=label('button',text,cls)
  el.type='button'
  el.onclick=run
  return el
}
let projects=[],position=0,scene=0,back=null,loaded=false,inFlight=false
const drafts=new Map(),packets=new Map()
const current=()=>projects[position]
const topic=()=>topics[current().id]
const guideFor=p=>{
  if(!packets.has(p.id)){
    packets.set(p.id,localRead(pathFor(p.id)).then(text=>prepare(p,text)).catch(()=>{
      packets.delete(p.id)
      return null
    }))
  }
  return packets.get(p.id)
}
function focusTitle(){
  const title=step.querySelector('h1')
  title.tabIndex=-1
  title.focus({preventScroll:true})
  window.scrollTo(0,0)
}
function show(title,previous,project=current(),compact=false){
  scene++
  back=previous
  status('')
  step.replaceChildren()
  step.className=compact?'compact':'topic'
  $('previous').hidden=!previous
  if(project){
    const art=label('div','','art '+project.id)
    art.setAttribute('aria-hidden','true')
    // Paths come from our local, fixed illustration set.
    art.innerHTML='<svg viewBox="0 0 48 48">'+icons[project.id]+'</svg>'
    step.append(art,label('p',project.title,'mini-title'))
  }
  if(project&&title===topics[project.id].task)step.append(label('p',project.solution||project.area,'task-sub'))
  const heading=label('h1',title)
  const actions=label('div','','responses')
  step.append(heading,actions)
  focusTitle()
  return actions
}
function start(focus=true){
  scene++
  back=null
  status('')
  $('previous').hidden=true
  step.className=''
  step.innerHTML=opening
  $('begin').onclick=e=>{e.preventDefault();begin()}
  if(focus)focusTitle()
}
async function begin(){
  if(!projects.length){
    const token=++scene
    $('begin').textContent='Starting…'
    try{
      const data=JSON.parse(await localRead('projects.json'))
      if(token!==scene)return
      projects=sequence(data,new URLSearchParams(location.search).get('topic'))
      if(!projects.length)throw Error('empty')
      // Read the same small set for every visitor who begins, regardless of their answers.
      for(const p of projects)guideFor(p)
    }catch{
      if(token!==scene)return
      show('The questions couldn’t load.',start,null).append(
        button('Try again',begin),link('Browse projects','#explore','border'))
      return
    }
  }
  position=0
  ask()
}
function ask(){
  if(position===projects.length){
    show('Want to choose your own project?',previous,null).append(
      link('Browse projects','#explore','primary'),button('Start over',start,'border'))
    return
  }
  const actions=show(topic().interest,previous)
  actions.append(button('Yes',offer),button('No',()=>{position++;ask()},'border'))
}
function previous(){
  if(!position)return start()
  position--;ask()
}
function projectLink(p){
  return link('See the project','#project/'+p.id,'project-peek')
}
function offer(){
  const p=current()
  const actions=show(topic().task,ask)
  const n=scene
  const hint=label('p','Five minutes with any AI, or one sentence from you.','hintline')
  actions.before(hint)
  const own=button('I’ll answer',()=>compose(false),'border')
  const copy=button('Copy task for my AI',async()=>{
    copy.disabled=true
    try{
      await navigator.clipboard.writeText(copy.prompt)
      if(n===scene)handoff(copy.prompt,true)
    }catch{
      if(n===scene)handoff(copy.prompt,false)
    }
  })
  copy.disabled=true
  actions.append(copy,own)
  step.append(projectLink(p))
  guideFor(p).then(prompt=>{
    if(n!==scene)return
    if(prompt){
      copy.prompt=prompt
      copy.disabled=false
      return
    }
    hint.textContent='The AI guide couldn’t be verified. You can still answer here.'
    copy.replaceWith(button('Retry guide',offer))
  })
}
function handoff(prompt,copied){
  const actions=show(copied?'Paste the task into your AI and press send.':'Copy the text below into your AI.',offer,current(),true)
  const details=document.createElement('details')
  details.append(label('summary',copied?'Review the copied task':'Select the task'))
  const area=label('textarea','')
  area.readOnly=true
  area.value=prompt
  area.setAttribute('aria-label','Task and full AGENTS.md')
  area.onclick=()=>area.select()
  details.append(area)
  actions.before(label('p',copied?'Copied. Your AI starts only when you send it.':'Automatic copying was unavailable.','hintline'))
  if(!copied){
    actions.before(details)
    details.open=true
    area.select()
  }else step.append(details)
  actions.append(button('Bring back an answer',()=>compose(true,prompt,copied)),projectLink(current()))
  if(navigator.share&&(!navigator.canShare||navigator.canShare({text:prompt}))){
    const share=button('Choose an app',async()=>{
      try{await navigator.share({text:prompt})}catch(e){if(e.name!=='AbortError')status('Copy the task from the text field instead.')}
    },'share-link')
    details.before(share)
  }
}
function compose(fromAI,prompt,copied){
  const p=current(),item=topic()
  const returnTo=fromAI?()=>handoff(prompt,copied):offer
  const actions=show(fromAI?'Which sentence would you like to share?':item.question,returnTo,p,true)
  const field=label('textarea','')
  const prefix=item.context+' · '
  field.placeholder=fromAI?'Paste a sentence you’ve checked…':'One sentence is enough…'
  field.setAttribute('aria-label','Your answer')
  field.dir='auto'
  field.maxLength=600-prefix.length
  const draft=drafts.get(p.id)||{text:'',role:'person'}
  draft.role=fromAI?'ai':draft.role
  field.value=draft.text
  const roles=label('select','')
  roles.setAttribute('aria-label','Who wrote this?')
  for(const [id,title] of [['person','I wrote this'],['assisted','I wrote this with AI help'],['ai','AI wrote this']])roles.add(new Option(title,id))
  roles.value=draft.role
  const confirm=label('label','','consent')
  const permission=document.createElement('input')
  permission.type='checkbox'
  confirm.append(permission,document.createTextNode('I approve this AI message for public posting.'))
  const note=label('p','','hintline')
  note.append('Public in ',link(p.title+' chat','chat.html?room='+p.id),'. Leave out personal details.')
  const panel=label('div','','answer-panel')
  panel.append(field,roles,confirm,note)
  actions.before(panel)
  const publish=button('Post publicly',post)
  const keep=button('Keep private',()=>{
    const file=new Blob(['# '+p.title+'\n\n'+item.context+'\n\n'+field.value+'\n\nPrivate draft · '+roles.selectedOptions[0].textContent+'\n'],{type:'text/markdown'})
    const url=URL.createObjectURL(file)
    const a=link('',url)
    a.download=p.id+'-draft.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
    status('Private download requested. Nothing was posted.')
  },'border')
  actions.append(publish,keep)
  function check(){
    const ai=roles.value!=='person'
    confirm.hidden=!ai
    keep.disabled=inFlight||!field.value.trim()
    publish.disabled=keep.disabled||(ai&&!permission.checked)
  }
  field.oninput=roles.onchange=()=>{
    permission.checked=false
    if(!field.value.trim())delete draft.fingerprint
    draft.text=field.value
    draft.role=roles.value
    drafts.set(p.id,draft)
    status('');check()
  }
  permission.onchange=check
  check()
  async function post(){
    if(publish.disabled||inFlight)return
    const n=scene
    const message=prefix+field.value.trim(),role=roles.value
    const fingerprint=JSON.stringify([message,role])
    if(fingerprint!==draft.fingerprint){
      draft.nonce=random(16)
      draft.fingerprint=fingerprint
    }
    inFlight=true
    field.readOnly=roles.disabled=permission.disabled=$('previous').disabled=true
    check()
    status('Posting…')
    try{
      const result=await submitChat(p.id,{op:'post',role,authorised:permission.checked,kind:'idea',message,nonce:draft.nonce})
      drafts.delete(p.id)
      let saved=true
      try{rememberId(p.id,'mine',result.id)}catch{saved=false}
      if(n!==scene)return
      const next=show('Your idea is in the project chat.',null,p,true)
      next.append(link('Read the discussion','chat.html?room='+p.id,'primary'),link('Explore projects','#explore','border'))
      step.append(projectLink(p))
      if(!saved)status('Posted, but this browser could not save the withdrawal receipt.')
    }catch(error){
      if(n===scene)status(error.message==='rate'?'Wait 12 seconds between posts. Limit 30 per room a day.':'Couldn’t confirm the post. Check the room or keep a private copy.')
    }finally{
      inFlight=false
      field.readOnly=roles.disabled=permission.disabled=$('previous').disabled=false
      check()
    }
  }
}

function route(){
  const welcome=!location.hash||location.hash==='#start'
  if(about.open)about.close()
  intro.hidden=!welcome
  directory.hidden=welcome
  if(welcome){
    document.title='Open Effort · Got a minute for the world?'
    start(loaded||!!location.hash)
  }else{
    scene++
    document.title=originalTitle
    if(!loaded){
      loaded=true
      import('./app.mjs').catch(()=>{$('live').textContent='The directory could not load. Use the source link below.'})
    }
    if(location.hash==='#projects'||location.hash==='#progress'){
      const target=document.getElementById(location.hash.slice(1))
      if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView()}
    }
    else if(location.hash==='#explore'){
      const heading=directory.querySelector('h1')
      heading.tabIndex=-1
      heading.focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  }
}
$('explain').hidden=false
$('explain').onclick=()=>about.showModal()
if($('watchIntro')&&$('filmPanel'))$('watchIntro').onclick=e=>{
  e.preventDefault()
  about.close()
  $('filmPanel').showModal()
  $('filmPanel').scrollTop=0
  $('film')?.play().catch(()=>{})
}
intro.querySelector('.brand').onclick=()=>{if(location.hash==='#start')start()}
$('previous').onclick=()=>back?.()
window.addEventListener('hashchange',route)
route()
