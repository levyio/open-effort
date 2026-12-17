// SPDX-License-Identifier: GPL-3.0-only
import {preview,designPrompt} from './design.mjs'
const $=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const publicRepo='https://github.com/levyio/open-effort'
const newProposal=publicRepo+'/issues/new?template=proposal.md'
const main=$('decisions')
let board
const drafts={}
async function load(path){
  const res=await fetch(path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(9000)})
  if(!res.ok)throw Error('offline')
  return res.json()
}
function totals(){
  const target=$('designTotals')
  if(!target||target.dataset.pending)return
  target.dataset.pending='true'
  if(!target.textContent)target.textContent='Checking community responses…'
  load('api/v2/design').then(({decision,counts,order,total})=>{
    if(decision!=='D01'||!Number.isSafeInteger(total))throw Error()
    const snapshot=JSON.stringify(order)
    if(target.dataset.current===snapshot)return
    const expanded=target.querySelector('details')?.open
    const focus=target.contains(document.activeElement)?document.activeElement.tagName:null
    target.dataset.current=snapshot
    target.innerHTML=`<h3>${total} ${total===1?'preference':'preferences'} from participating browsers</h3>
      ${[['A','Start with a task'],['B','Start with questions'],['tie','No preference']].map(([key,label])=>`<div class="numbers"><span>${label}</span><b>${Number(counts[key])}</b></div><div class="pulse"><i style="width:${total?100*counts[key]/total:0}%"></i></div>`).join('')}
      <p class="small">${total?'Only volunteers who chose to answer are represented.':'No participating browser has answered yet.'} The order of the two layouts is random. A browser key can record one choice. These are advisory signals.</p>
      <details><summary>Check for an order effect</summary><p>When the task came first, ${Number(order.AB.A)} chose the task, ${Number(order.AB.B)} chose questions and ${Number(order.AB.tie)} had no preference.</p>
      <p>When questions came first, ${Number(order.BA.A)} chose the task, ${Number(order.BA.B)} chose questions and ${Number(order.BA.tie)} had no preference.</p><a href="api/v2/design">Public counts</a></details>`
    target.querySelector('details').open=!!expanded
    if(focus)target.querySelector(focus)?.focus({preventScroll:true})
  }).catch(()=>{
    delete target.dataset.current
    target.textContent='Feedback totals are unavailable. No estimate has been substituted.'
  }).finally(()=>{delete target.dataset.pending})
}
function draw(){
  const hash=location.hash.slice(1)
  const tab=['team','record'].includes(hash)?hash:'decisions'
  for(const a of document.querySelectorAll('#tabs a'))a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')
  if(tab==='team'){
    main.innerHTML=`<div class="split"><article class="sheet"><span class="tag">Proposal · G03</span>
      <h2>How could a rotating team work?</h2>
      <p>For now, the founder makes platform decisions on request. No board members have been appointed. One possible trial would invite three willing contributors to rotate these roles at each of three sessions.</p>
      <div class="choices"><div><strong>Facilitator</strong><p>Choose the agenda with the participants. Publish the options, including keeping the current approach.</p></div>
      <div><strong>Evidence reviewer</strong><p>Verify sources, costs and risks. Step aside when reviewing your own work or a conflict of interest.</p></div>
      <div><strong>Community advocate</strong><p>Invite objections, check for accessibility barriers and preserve minority views.</p></div></div>
      <p>After the trial, publish what worked and ask contributors which responsibilities should rotate. A separate charter would set appointments, terms, appeals and limits on authority.</p>
      <a href="#G03">Compare the governance options</a></article>
      <aside class="side ink"><h3>AI’s role</h3><p>Collect options, summarise evidence, flag objections and suggest tests. Only authorised humans can adopt a policy, delegate power or approve a release.</p>
      <a href="${publicRepo}/blob/main/GOVERNANCE.md">Pilot rules</a></aside></div>`
    return
  }
  if(tab==='record'){
    main.innerHTML=`<article class="sheet"><h2>Decision record</h2>${board.history.length?board.history.map(item=>`<section class="listrow"><div><strong>${esc(item.id)} · ${esc(item.outcome)}</strong><p>${esc(item.reason)}</p><small>${esc(item.date)} · ${esc(item.reviewer)}</small></div></section>`).join(''):'<p>No proposals have been decided through this board yet. Existing website updates are in the release history.</p>'}
      <p>A decision should record the choice, responsible reviewer, reasons, unresolved objections, test and reversal plan. Implementation and release are tracked separately.</p>
      <a href="${publicRepo}/commits/main/">Release history on GitHub</a></article>`
    return
  }
  const items=board.items.filter(x=>x.status==='proposed')
  main.innerHTML=`<div class="split"><div>${items.map(item=>`<article id="${item.id}" class="sheet">
    <div class="titleline"><span class="label">${item.id} · ${esc(item.theme)}</span><span class="tag">Open proposal</span></div>
    <h2>${esc(item.title)}</h2><p>${esc(item.why)}</p><p class="small">${esc(item.basis)}</p>
    ${item.id==='D01'?`<h3>${designPrompt()}</h3><div class="previewset"><div>${preview('A')}</div><div>${preview('B')}</div></div>
      <div class="ballots"><div id="designTotals" aria-live="polite"></div><button class="flat" id="refreshCounts">Refresh feedback</button><small>Updates every 30 seconds while in view.</small></div>
      <p class="small">An optional question appears after a <a href="join.html">source check</a> or <a href="join.html?mode=computer">calculation</a>. Skipping has no effect on a contribution.</p>`:''}
    <div class="choices">${item.choices.map(([id,label,desc])=>`<div><span class="choice">${id}</span><strong>${esc(label)}</strong>${id===item.recommend?'<span class="flag">AI recommendation</span>':''}<p>${esc(desc)}</p></div>`).join('')}</div>
    <details><summary>How to test this</summary><p>${esc(item.test)}</p><a href="${esc(item.source)}">${esc(item.sourceLabel)}</a></details>
    <label class="stack">My draft response<select data-id="${item.id}"><option value="">No selection</option>${item.choices.map(([id,label])=>`<option value="${id}">${id} · ${esc(label)}</option>`).join('')}<option>Revise</option><option>Defer</option><option>Reject</option></select></label>
    <div class="titleline"><a href="${newProposal}&title=${encodeURIComponent('[Proposal] '+item.id+' · ')}">Offer a different option</a><a href="#brief">View private draft</a></div>
  </article>`).join('')||'<p>No pending proposals.</p>'}</div>
    <aside><section class="side ink"><h3>${items.length} open proposals</h3><p>${items.map(p=>`<a href="#${p.id}">${p.id} · ${esc(p.theme)}</a>`).join('<br>')}</p>
      <p>Updates need an explicit decision. Popularity and AI recommendations have no automatic authority.</p><a href="#team">Explore rotating roles</a></section>
    <section class="side" id="brief"><h3>Private review</h3><p>Choose an option for each proposal you want to discuss. Nothing is submitted. The choices last until you reload or leave.</p>
      <label>Draft for discussion<textarea id="response" class="receipt" readonly></textarea></label>
      <div class="actions"><button id="copy" class="primary">Copy draft</button><button id="clear" class="flat">Clear</button></div><small id="copied" role="status"></small></section>
    <section class="side"><h3>On request</h3><p>Ask for a board review to compare up to three recommendations. Anyone can propose a change. The founder records the decision.</p><a href="${publicRepo}/issues?q=is%3Aissue+%22%5BProposal%5D%22+in%3Atitle">Read submitted ideas</a></section></aside>
    </div>`
  const update=()=>{
    const selected=items.filter(x=>drafts[x.id])
    $('response').value=selected.length?'For discussion only. '+selected.map(x=>x.id+' · '+drafts[x.id]).join(' / '):''
    $('copy').disabled=!selected.length
    $('copied').textContent=''
  }
  for(const sel of main.querySelectorAll('select')){
    sel.value=drafts[sel.dataset.id]||''
    sel.onchange=()=>{drafts[sel.dataset.id]=sel.value;update()}
  }
  $('clear').onclick=()=>{for(const e of main.querySelectorAll('select')){e.value='';e.onchange()}}
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText($('response').value);$('copied').textContent='Draft copied.'}catch{$('response').select()}
  }
  update()
  totals()
  if($('refreshCounts'))$('refreshCounts').onclick=totals
  if(hash&&hash!=='decisions'&&$(hash))$(hash).scrollIntoView()
}
try{
  board=await load('decisions.json')
  draw()
  window.onhashchange=draw
  const refreshVisible=()=>{
    const rect=$('designTotals')?.getBoundingClientRect()
    if(!document.hidden&&rect&&rect.bottom>0&&rect.top<innerHeight)totals()
  }
  setInterval(refreshVisible,30000)
  document.addEventListener('visibilitychange',refreshVisible)
}catch{main.innerHTML='<a href="decisions.json">Open the proposal list</a>'}
