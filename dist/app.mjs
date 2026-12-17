// SPDX-License-Identifier: GPL-3.0-only
import {HUB,GITHUB,slug,rank,request} from './core.mjs'
import {catalogue,instance,publicSource} from './portable-core.mjs'
import {startStats} from './activity.mjs'
import {pages,projectReport} from './queue.mjs'
const $=id=>document.getElementById(id)
const root=GITHUB+HUB, dialog=$('modal'), content=$('inside')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const url=(p,n)=>p.source||GITHUB+p.repo+'/issues/'+n
const ballot=p=>root+'/issues/'+p.ballot
const icons={
 journalism:'<path d="M7 6H35V37Q35 42 39 42H10Q5 42 5 37V6ZM35 15H43V37Q43 42 39 42" fill="#fff"/><path d="M11 13H29M11 19H17V26H11ZM22 19H29M22 25H29M11 33H29"/>',
 glasses:'<circle cx="13" cy="27" r="9"/><circle cx="35" cy="27" r="9"/><path d="M22 25Q24 22 26 25M4 26L9 12Q10 10 14 11M44 26L39 12Q38 10 34 11M10 26L14 22M32 26L36 22"/>',
 democracy:'<path d="M6 7H34Q39 7 39 12V27Q39 31 34 31H18L10 38V31H8Q4 31 4 27V11Q4 7 6 7Z" fill="#fff"/><path d="M16 19L20 23L28 14M21 36H33L40 42V36Q44 36 44 31V18"/>',
 retina:'<path d="M2 24Q24 -7 46 24Q24 55 2 24Z" fill="white"/><circle cx="24" cy="24" r="10" fill="#6bccab"/><circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M24 7V2M13 10L10 6M35 10L38 6"/>',
 hearing:'<path d="M8 19C8 2 34 -2 35 16C36 27 26 27 25 36C24 46 11 46 10 37M14 19C14 9 28 7 28 17C28 25 19 24 20 33M15 20Q22 21 18 27M40 11Q46 18 40 25"/>'
}
const thumb='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10L12 3Q16 1 15 7L14 10H20Q22 10 21 14L19 20Q19 21 16 21L7 20ZM3 10H7V21H3Z"/></svg>'
let config={}, projects=[], totals={}, live=false, category='All', lastFocus, version=0
async function loadVotes(){
  if(!config.github||projects.some(x=>x.source&&!x.ballot)){
    $('live').innerHTML='Unranked rotation · <a href="join.html?mode=priority">Community priorities</a>'
    $('order').options[0].textContent='Daily rotation'
    return
  }
  try{
    const rows=await pages(HUB+'/issues?state=open')
    const values={}
    for(const p of projects){
      const issue=rows.find(x=>x.number===p.ballot&&!x.pull_request)
      if(!Number.isSafeInteger(issue?.reactions?.['+1']))throw Error('Missing ballot')
      values[p.ballot]=issue.reactions['+1']
    }
    totals=values;live=true
    $('live').innerHTML='GitHub votes · <button class="link" data-open="guide">How ranking works</button>'
  }catch{
    live=false;totals={}
    $('live').innerHTML='Live counts unavailable · <button class="link" id="retry">Retry</button>'
    $('retry').onclick=loadVotes
  }
  render()
}
function vote(p){
  if(!config.github||!p.ballot)return '<a class="vote" href="join.html?mode=priority">Priorities</a>'
  const n=totals[p.ballot]
  return '<button class="vote" data-open="vote/'+p.id+'" aria-label="Vote for '+esc(p.title)+(live?', '+n+' votes':'')+'">'+thumb+(live?n+(n===1?' vote':' votes'):'Vote')+'</button>'
}
function render(){
  const q=$('query').value.toLowerCase().trim()
  const items=rank(projects,totals,$('order').value).filter(p=>(category==='All'||p.category===category)&&
    [p.title,p.area,p.category,p.description,p.question,p.repo,...p.tasks.flat()].join(' ').toLowerCase().includes(q))
  $('amount').textContent=items.length
  $('list').innerHTML=items.map(p=>`<article class="card">
   <div class="row"><div class="art ${p.id}"><svg aria-hidden="true" viewBox="0 0 48 48">${icons[p.id]||icons.democracy}</svg></div>
   <div><small>${esc(p.category)} · ${esc(p.stage)}</small><h3><a href="#project/${p.id}">${esc(p.title)}</a></h3></div></div>
   <p>${esc(p.description)}</p><div class="project-links"><a href="chat.html?room=${p.id}">Chat</a> · <a href="portable.html?project=${p.id}">AI task</a></div><div class="foot">${vote(p)}<small>From ${Math.min(...p.tasks.map(t=>t[2]))} min</small>
   <a class="primary" aria-label="Explore ${esc(p.title)}" href="#project/${p.id}">Explore project</a></div>
   </article>`).join('') || '<p class="empty">No matching projects. <button class="link" id="reset">Clear filters</button> or <button class="link" data-open="nominate">nominate a project</button>.</p>'
  if($('reset'))$('reset').onclick=()=>{$('query').value='';filter('All')}
}
function filter(value){
  category=value
  for(const b of $('tags').children)b.setAttribute('aria-pressed',String(b.textContent===value))
  render()
}
function show(title,html){
  version++
  if(!dialog.open)lastFocus=document.activeElement
  content.innerHTML='<h2 id="modalTitle" tabindex="-1">'+esc(title)+'</h2>'+html
  if(!dialog.open)dialog.showModal()
  $('modalTitle').focus();dialog.scrollTop=0
}
function hide(){
  if(location.hash&&location.hash!=='#projects')history.replaceState(null,'',location.pathname+location.search)
  dialog.close();version++;lastFocus?.focus()
}
$('close').onclick=hide
dialog.oncancel=e=>{e.preventDefault();hide()}
dialog.onclick=e=>{if(e.target===dialog)hide()}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-open]')
  if(button)location.hash=button.dataset.open
})
const field=(key,label,values)=>'<label>'+label+'<select id="'+key+'">'+values.map(([id,text])=>'<option value="'+id+'">'+text+'</option>').join('')+'</select></label>'
const link=(address,label)=>'<a href="'+esc(address)+'" rel="noopener noreferrer" target="_blank">'+esc(label)+'</a>'
function project(p){
  const repo=p.source||GITHUB+p.repo, civic=p.id==='democracy'
  show(p.title,`<p class="sub">${esc(p.area)} · ${esc(p.stage)}</p>
    <h3>${esc(p.question)}</h3><p><strong>Starting thesis.</strong> ${esc(p.thesis)}</p>
    <p>${esc(p.alternative)}</p>
    ${civic?'<div class="actions"><a class="primary" href="democracy.html">Explore the democracy lab</a><a class="border" href="democracy.html#compute">Lend computing time</a><a class="border" href="join.html?mode=computer">Share a calculation</a></div>':p.id==='journalism'?'<div class="actions"><a class="primary" href="journalism.html">Compare coverage</a><a class="border" href="join.html">Check one source</a><a class="border" href="journalism.html#api">Data &amp; API</a></div>':'<p class="sub">Research draft. Independent scientific review is pending.</p>'}
    <div class="actions"><button class="primary" data-open="match/${p.id}">Contribute</button>${vote(p)}<button class="text" data-open="branch/${p.id}">Propose a branch</button></div>
    <p><a href="chat.html?room=${p.id}">Project chat</a> · <a href="portable.html?project=${p.id}">AGENTS.md and AI tasks</a></p>
    <h3>Progress and open questions</h3><small id="state">Checking GitHub…</small><ul id="tasks"></ul>
    <p>${p.source?link(p.source,'Original repository'):link(repo+'/blob/main/'+p.proof,'Read the research')} · ${p.ballot?link(ballot(p),'Discuss'):''} · ${link(p.source||repo+'/blob/main/PROGRESS.md','Progress map')} · ${link(repo,'Repository')}</p>
    <details><summary>Who could benefit?</summary><p>${esc(p.benefit)}</p></details>`)
  const ticket=version
  const list=rows=>{
    if(version!==ticket)return
    $('tasks').innerHTML=rows.map(t=>'<li>'+link(url(p,t.number),t.title)+'<br><small>'+esc(t.area)+' · '+t.minutes+' min · '+esc(t.state)+'</small></li>').join('')
  }
  list(p.tasks.map(([number,area,minutes,title])=>({number,area,minutes,title,state:'Checking'})))
  if(!config.github||p.source){
    list(p.tasks.map(([number,area,minutes,title])=>({number,area,minutes,title,state:'Unverified'})))
    $('state').textContent='Local task map. Use the private draft route or recheck current status at the source.'
    return
  }
  projectReport(p).then(({tasks,map_sha})=>{
    if(ticket!==version)return
    list(tasks)
    $('state').textContent=!map_sha||tasks.some(t=>t.state==='Unverified')?'Some tasks could not be verified. Check GitHub before starting.':tasks.filter(t=>t.state==='Closed').length+' of '+tasks.length+' tracked issues closed. Recheck before starting.'
  }).catch(()=>{if(ticket===version)$('state').textContent='Use the issue links to check current status on GitHub.'})
}
function voting(p){
  show('Vote for '+p.title,`<p>${live?'<strong>'+totals[p.ballot]+' thumbs-up reactions</strong> on the opening post.':'See the current count on GitHub.'}</p>
  <p>Open the discussion, then add a <strong>thumbs-up</strong> to the first post. Click it again to withdraw. Reactions are public and require a GitHub account.</p>
  <p>Your vote helps prioritise this question. You can disagree with the thesis and still want it studied.</p>
  <div class="actions"><a class="primary" href="${ballot(p)}" rel="noopener" target="_blank">Vote on GitHub</a><button class="border" id="refresh">Refresh votes</button></div>`)
  $('refresh').onclick=async()=>{const v=version;$('refresh').textContent='Checking…';await loadVotes();if(v===version)voting(p)}
}
function nominate(p){
  const branch=!!p
  show(branch?'Propose another direction':'Nominate a project',`<p>${branch?'Start from '+esc(p.title)+'. A competing explanation, an objection or a new direction is welcome.':'Suggest any public repository with an open licence and a complete AGENTS.md. All entries need the same review, including voted and founder projects.'}</p>
  <form id="proposal" class="stack">
  ${branch?'':'<label>Public repository URL<input id="repo" required maxlength="170" placeholder="github.com/owner/project"></label>'}
  <label>What question should we explore?<input id="idea" required maxlength="120" placeholder="Start with a question"></label>
  <label>What is your starting thesis?<textarea id="thesis" required maxlength="480" placeholder="What might be true? What would change your mind?"></textarea></label>
  <label>Who could benefit, and how could someone help?<textarea id="help" required maxlength="420" placeholder="Name a community and one small step."></textarea></label>
  ${branch?'':'<label>What can someone do offline from AGENTS.md alone?<textarea required id="offline" maxlength="400" placeholder="Give the task, essential inputs and how to check the result."></textarea></label><label class="tick"><input type="checkbox" required> I checked the root AGENTS.md. No model, operator, account, key or service is required for the offline step.</label><a href="AGENTS-template.md" download="AGENTS.md">Get the guide template</a>'}
  <small>Only publish public material. Download a private draft or review it on GitHub. A nomination never activates a project.</small>
  <p role="status" id="error"></p><div class="actions"><button class="primary">Review on GitHub</button><button class="border" value="save">Save Markdown</button></div></form>
  <p>${link(root+'/issues?q=is%3Aissue+%22Nomination%22+in%3Atitle','Browse nominations')} · <button class="link" data-open="guide">Criteria</button></p>`)
  $('proposal').onsubmit=e=>{
    e.preventDefault()
    const repo=branch?p.repo:slug($('repo').value.replace(/^github\.com\//i,''))
    const source=branch?(p.source||GITHUB+repo):(repo?GITHUB+repo:publicSource($('repo').value.trim()))
    const fields=['idea','thesis','help'].map(k=>$(k).value.trim())
    if(!source||fields.some(x=>!x)||(!branch&&!$('offline').value.trim())){$('error').textContent='Use a public HTTPS repository link and fill in each field.';return}
    const found=projects.find(x=>(x.source||GITHUB+x.repo).toLowerCase()===source.toLowerCase())
    if(!branch&&found){$('error').textContent='Already listed. Open '+found.title+' and propose another direction.';return}
    const uri=new URL(GITHUB+(branch&&!p.source?repo:HUB)+'/issues/new')
    uri.searchParams.set('title',(branch?'Branch · ':'Nomination · ')+fields[0])
    uri.searchParams.set('body',(branch?'Parent question · '+p.title+'\n'+(p.source||ballot(p)):'Project · '+source)+'\n\n## Question\n\n'+fields[0]+'\n\n## Starting thesis\n\n'+fields[1]+'\n\n## Community and first step\n\n'+fields[2]+(branch?'':'\n\n## Offline step from root AGENTS.md\n\n'+$('offline').value.trim()+'\n\nIndependence declared. Verify the source, terms, offline task and handoff before listing.'))
    if(e.submitter?.value==='save'){
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob(['# '+uri.searchParams.get('title')+'\n\n'+uri.searchParams.get('body')],{type:'text/markdown'}))
      a.download=branch?'branch.md':'nomination.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
      $('error').textContent='Private draft saved. No submission was sent.'
      return
    }
    if(uri.toString().length>7200){$('error').textContent='Please shorten this draft or use the GitHub issue template directly.';return}
    location.assign(uri.toString())
  }
}
function guide(){
  show('How Open Effort works',`<h3>Begin with a question</h3><p>Every project offers a provisional thesis. Propose a challenge or a branch. You can disagree and still work together.</p>
  <h3>What belongs here?</h3><p>Public source, clear reuse rights, a specific community need, a way to challenge claims and a small task with a public record. People must be free to decline. Every entry needs a self-contained AGENTS.md, including an offline contribution and handoff. <a href="portable.html">Try a portable task.</a></p>
  <h3>Vote on priorities</h3><p>One thumbs-up per GitHub account on a project’s opening post. The default order uses the current total, highest first. Ties rotate daily at midnight UTC. If counts are unavailable, the whole list rotates without an interest ranking.</p>
  <p>Popularity cannot prove benefit. Each project explains who might benefit and what remains uncertain. No extra votes for money, AI runs or processor time.</p>
  <p><a href="join.html?mode=priority">Mark an overlooked or urgent project</a> without GitHub. Browser choices are counted separately. <a href="board.html">Review design proposals</a> and see who decides.</p><h3>Choose your contribution</h3><p>Pick a task yourself, give your assistant a time limit, or run one local batch in the <a href="democracy.html#compute">democracy lab</a>. A schedule belongs to you. You can stop it in your assistant. Browsing starts no computation or recurring tasks.</p>
  <p>The directory checks public activity through GitHub’s API. Your drafts stay in the page until you choose to share them.</p>
  <p>${link(root+'/blob/main/PROTOCOL.md','Read the full protocol')} · ${link(root+'/issues','Public discussions')}</p>`)
}
function match(p){
  const pool=p?[p]:projects
  const areas=[...new Set(pool.flatMap(x=>x.tasks.map(t=>t[1])))]
  show(p?p.title:'Find me a task',`<p>${p?'Choose how you want to take part.':'Find the highest-priority project that fits the time and skills you can offer.'}</p>
    <div class="grid">${field('minutes','Time per task',[[15,'15 minutes'],[5,'5 minutes'],[10,'10 minutes'],[30,'30 minutes'],[60,'1 hour']])}
    ${field('skill','I can help with',[['any','Any area'],...areas.map(x=>[x,({civic:'Civic design',software:'Code',language:'Translation',compute:'Computer time',accessibility:'Accessibility',evidence:'Evidence review'})[x]||x])])}</div>
    <div class="actions"><button class="primary" id="once">Contribute once</button><button class="border" id="schedule">Set up a schedule</button><button class="text" id="none">Just read</button></div>
    <div id="output" aria-live="polite"></div>${!p||p.id==='journalism'?'<p><a href="join.html">Try a 3-minute source check</a> · <a href="join.html?mode=ai">Set AI limits</a></p>':''}<small>Nothing is shared or scheduled here. You choose whether to send a request to your own AI.</small>`)
  $('output').insertAdjacentHTML('beforebegin','<p><a href="portable.html?project='+(p?.id||'directory')+'">Use any assistant with AGENTS.md</a> · <a href="portable.html?project=directory&amp;skill=design">Design tasks</a></p>')
  const target=$('output')
  $('none').onclick=()=>{if(p)location.hash='project/'+p.id;else hide()}
  const clear=()=>{version++;target.replaceChildren()}
  $('skill').onchange=$('minutes').onchange=clear
  async function pick(mode){
    clear()
    const minutes=Number($('minutes').value), skill=$('skill').value, ticket=version
    const scheduling=mode==='schedule'
    if(skill==='compute'){
      target.innerHTML='<p>One browser batch runs only when you start it. Automatic execution of downloaded work is disabled.</p><p><a href="democracy.html#compute">Choose a local batch</a></p>'
      if(scheduling)instructions(projects.find(x=>x.id==='democracy'),null,true)
      return
    }
    if(!config.github||p?.source){
      target.innerHTML='<a href="portable.html?project='+(p?.id||'directory')+'">Take an offline task</a> · <a href="join.html?mode=ai">Prepare a schedule request</a>'
      return
    }
    if(scheduling){instructions(p,null);return}
    if(!p&&!live){
      target.textContent='The public priority order is unavailable. Try again after refreshing the votes, choose a specific project or let your assistant check live priority.'
      instructions(null,null)
      return
    }
    target.textContent='Checking issues and pull requests…'
    let found=null,partial=false
    for(const item of rank(pool,totals)){
      if(ticket!==version)return
      const {tasks,map_sha}=await projectReport(item)
      if(!map_sha||tasks.some(t=>t.state==='Unverified'))partial=true
      const choice=tasks.find(t=>t.minutes<=minutes&&(skill==='any'||skill===t.area)&&['Open','Parallel batches'].includes(t.state))
      if(choice){found=[item,[choice.number,choice.area,choice.minutes,choice.title]];break}
    }
    if(ticket!==version)return
    if(found){
      const [item,t]=found
      target.innerHTML='<div class="note"><strong>'+esc(item.title)+'</strong><p>'+esc(t[3])+'</p><p>'+link(url(item,t[0]),'Check issue #'+t[0])+' · '+t[2]+' min</p>'+
         (t[1]==='compute'?'<a href="democracy.html#compute">Open the local exercise</a>':'')+
         ((!p&&!live)||partial?'<p>Some live data is missing. This suggestion may have a lower priority.</p>':'')+'</div>'
      if(t[1]!=='compute')instructions(item,t)
    }else if(partial){
      target.innerHTML='<p>Live status could not be verified. Your assistant can retry with repository access. Check the linked maps before starting.</p>'+pool.map(x=>link(GITHUB+x.repo+'/blob/main/PROGRESS.md',x.title)).join(' · ')
      instructions(p,null)
    }else target.textContent='No matching task. Try a different area or time limit.'
    function instructions(item,task,forceCheck=false){
      const panel=document.createElement('div')
      panel.innerHTML=(scheduling?'<div class="grid">'+field('cadence','Frequency',[['weekly','Weekly'],['daily','Daily'],['monthly','Monthly']])+field('level','On each run',forceCheck?[['check','Check only']]:[['draft','Private draft'],['check','Check only']])+'</div>':'')+
        '<label>Request for your AI<textarea readonly id="brief"></textarea></label><div class="actions"><button id="copy" class="border">Copy request</button><small id="copied" role="status"></small></div>'+
        (scheduling?'<p>Paste into an assistant with scheduling. Agree on the time and confirm the next run there. Pause or delete it in that service.</p>':'')
      target.append(panel)
      const update=()=>{$('brief').value=request(item,minutes,skill,mode,$('cadence')?.value,$('level')?.value==='check',task);$('copied').textContent=''}
      update()
      if(scheduling)$('cadence').onchange=$('level').onchange=update
      $('copy').onclick=async()=>{
        const field=$('brief'),result=$('copied')
        try{await navigator.clipboard.writeText(field.value);result.textContent='Request copied.'}catch{field.select();result.textContent='Text selected. Use Copy.'}
      }
    }
  }
  $('once').onclick=()=>pick('once')
  $('schedule').onclick=()=>pick('schedule')
}
function route(){
  const [name,id]=location.hash.slice(1).split('/')
  const item=projects.find(p=>p.id===id)
  if(name==='guide') guide()
  else if(name==='match')match(item)
  else if(name==='project'&&item)project(item)
  else if(name==='vote'&&item)voting(item)
  else if(name==='nominate'||(name==='branch'&&item))nominate(item)
  else if(dialog.open)hide()
}
try{
  ;[projects,config]=await Promise.all([catalogue(),instance()])
  $('hostingNote').innerHTML=(config.temporary?'Temporary host for the Open Effort beta. ':'Independent Open Effort installation. ')+'<a href="portable.html">Use any AI or work offline</a> · <a href="HOSTING.md">Host your own copy</a>'
  startStats(projects,config)
  for(const x of ['All',...new Set(projects.map(p=>p.category))]){
    const b=document.createElement('button');b.textContent=x;b.onclick=()=>filter(x);$('tags').append(b)
  }
  $('query').oninput=render;$('order').onchange=render
  window.onhashchange=route
  filter('All');route();loadVotes()
}catch{
  $('live').textContent='Directory unavailable.'
  $('list').innerHTML='<p>Read the '+link(root,'public GitHub directory')+'.</p>'
}
