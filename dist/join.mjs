// SPDX-License-Identifier: GPL-3.0-only
import {catalogue} from './portable-core.mjs'
import {preview,designPrompt,designOrder} from "./design.mjs"
import {selectUnit,orderedChoices,makePlan,reasons,modes} from './join-core.mjs'
import {compute} from './core.mjs'
const $=id=>document.getElementById(id)
const q=new URLSearchParams(location.search)
const lang=q.get('lang')==='fr'?'fr':'en'
const t=(en,fr)=>lang==='fr'?fr:en
const mode=modes.includes(q.get('mode'))?q.get('mode'):'source'
const h=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const href=(m,params={})=>'join.html?'+new URLSearchParams({mode:m,lang,...params})
const link=(address,label,cls='')=>`<a href="${h(address)}" class="${cls}">${h(label)}</a>`
const options=(pairs,val)=>pairs.map(([v,label])=>`<option value="${h(v)}"${String(v)===String(val)?' selected':''}>${h(label)}</option>`).join('')
const panel=$('panel')
let data,projects,topic,edition,details,record,entry
const tr={
  source:t('Check a source','Vérifier'),ai:t('My AI','Mon IA'),computer:t('Computer','Calcul'),
  priority:t('Priorities','Priorités'),results:t('Results','Résultats'),
  urgent:t('Urgent','Urgent'),overlooked:t('Overlooked','Négligé'),lasting:t('Long-term benefit','Bénéfice durable'),
  empty:t('No checks yet','À vérifier'),waiting:t('Needs a second check','Deuxième avis attendu'),
  aligned:t('Matching reports','Résultats concordants'),correction:t('Possible correction','Correction possible'),
  unclear:t('Unclear','Incertain'),disputed:t('Disagreement','Désaccord'),
  y:t('Yes','Oui'),n:t('No','Non'),u:t('Unsure','Incertain'),
  title:t('Title','Titre'),description:t('Description','Description'),
  withdraw:t('Withdraw','Retirer'),copy:t('Copy link','Copier le lien'),
  failed:t('Live data is unavailable. Try again later.','Les données sont indisponibles. Réessayez plus tard.')
}
const names={glasses:'Lunettes de lecture',democracy:'Repenser la démocratie',journalism:'Proportionnalité des médias',hearing:'Régénération des cellules auditives',retina:'Remplacement des cellules rétiniennes'}
const title=p=>lang==='fr'?names[p.id]||p.title:p.title
const icons={
 source:'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 6 6M7 10l2 2 4-4',
 ai:'M10 3Q10 11 2 12Q10 13 10 21Q11 13 19 12Q11 11 10 3ZM18 2v6m-3-3h6',
 computer:'M3 4H21V17H3ZM12 17V21M7 21H17M9 8l-2 2 2 2m6-4 2 2-2 2',
 priority:'M4 20v-6h3v6ZM10 20V4h4v16ZM17 20V9h3v11Z',
 results:'M4 3H20V21H4ZM8 8H16M8 12H16M8 16h4'
}
document.documentElement.lang=lang
document.title=tr[mode]+' · Open Effort'
$('pageTitle').innerHTML=({
 source:t('Check one <em>source.</em>','Vérifier une <em>source.</em>'),ai:t('Give your AI <em>one task.</em>','Une tâche pour <em>votre IA.</em>'),
 computer:t('Lend a little <em>computing time.</em>','Prêter du <em>temps de calcul.</em>'),priority:t('What matters <em>now?</em>','Quelle <em>priorité ?</em>'),
 results:t('What did we <em>find?</em>','Que disent les <em>résultats ?</em>')
})[mode]
$('kicker').innerHTML='<span class="star" aria-hidden="true">✳</span>'+t('Volunteer work · No GitHub account needed','Participation libre · Sans compte GitHub')
for(const [id,en,fr] of [['read','Just read','Lire'],['language','Français','English'],['progress','Live progress','Suivi'],['explore','Media explorer','Médias'],['rules','Participation rules','Règles'],['skip','Skip to task','Voir la tâche']])$(id).textContent=t(en,fr)
function navigation(){
  const url=new URL(location.href)
  url.searchParams.set('lang',lang==='fr'?'en':'fr')
  $('language').href=url.href
  $('tabs').innerHTML=modes.map(m=>{
    const params={}
    if(m==='results'&&mode==='computer')params.topic='computer'
    else if(topic&&topic!=='computer'&&['results','source','ai'].includes(m))params.topic=topic
    return `<a href="${h(href(m,params))}" ${m===mode?'aria-current="page"':''}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[m]}"/></svg>${tr[m]}</a>`
  }).join('')
}
function say(s){$('notice').textContent=s}
async function read(path){
  const res=await fetch(path,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error('unavailable')
  return res.json()
}
const endpoint=()=> 'api/v2/results?topic='+encodeURIComponent(topic)
const keyName='oe-browser-v2',savedName='oe-receipts-'+location.host
const idFor=x=>JSON.stringify([x.edition,x.topic,x.task])
function own(){
  try{
    const list=JSON.parse(localStorage.getItem(savedName)||'[]')
    return Array.isArray(list)?list.filter(x=>x&&x.edition===edition&&typeof x.topic==='string'&&typeof x.task==='string'):[]
  }catch{return []}
}
function key(){
  let value=localStorage.getItem(keyName)
  if(!value){
    value=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
    localStorage.setItem(keyName,value)
  }
  return value
}
async function change(action,item,button){
  button.disabled=true
  say('')
  let saved=false
  try{
    const res=await fetch('api/v2/'+action,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','X-Effort-Key':key()},
      body:JSON.stringify({...item,consent:true}),signal:AbortSignal.timeout(15000)})
    const answer=await res.json()
    if(!res.ok||!(answer.recorded||answer.withdrawn)){
      const message={full:t('This task is full. Choose another.','Cette tâche est complète. Choisissez-en une autre.'),
        already_recorded:t('You already submitted this task. Withdraw it before changing your answer.','Réponse déjà envoyée. Retirez-la avant de la modifier.'),
        daily_limit:t('This key has reached its daily limit.','Limite quotidienne atteinte.'),
        edition:t('The edition changed. Reload this page.','Édition modifiée. Rechargez la page.')}
      say(message[answer.error]||tr.failed)
      return false
    }
    saved=true
    const list=own().filter(x=>idFor(x)!==idFor(item))
    if(action==='submit')list.push({edition:item.edition,topic:item.topic,task:item.task})
    localStorage.setItem(savedName,JSON.stringify(list))
    historyList()
    return true
  }catch{
    say(saved?t('The change succeeded but your local receipt could not be saved.','Modification enregistrée, reçu local indisponible.'):
      t('Could not confirm the change. Check your connection and enable local storage. Retrying the same answer cannot add another report.','Confirmation impossible. Vérifiez la connexion et le stockage local. Réessayer la même réponse ne crée pas de doublon.'))
    return saved
  }finally{button.disabled=false}
}
function historyList(){
  const list=own().reverse()
  $('history').innerHTML=`<details><summary>${t('My contributions on this browser','Mes contributions sur ce navigateur')} · ${list.length}</summary>
    <p>${t('A random key stored here lets you withdraw a report. Losing browser data removes that control. Reports are public in aggregate. Downloaded copies cannot be recalled.','Une clé aléatoire sur cet appareil permet le retrait. Effacer les données du navigateur supprime cette possibilité. Les résultats agrégés sont publics. Les copies déjà téléchargées restent disponibles.')}</p>
    ${list.map((x,i)=>`<div class="listrow">${x.topic==='design'?link('board.html#D01','D01 · '+t('Design','Présentation')):x.topic==='priority'?tr.priority:link(href('results',{topic:x.topic,task:x.task}),x.topic+' · '+x.task)}<button class="border" data-retract="${i}">${tr.withdraw}</button></div>`).join('')}</details>`
  const proof=list.find(x=>x.topic==='computer'||Object.hasOwn(data.dictionary,x.topic))
  if(proof){
    const show=document.createElement('button')
    show.type='button'
    show.className='flat'
    show.textContent=list.some(x=>x.topic==='design')?t('Change homepage preference','Modifier la préférence d’accueil'):t('Compare two homepages','Comparer deux accueils')
    $('history').querySelector('details').append(show)
    show.onclick=()=>{
      if(!$('design')){
        const area=document.createElement('section')
        area.id='design'
        area.className='sheet'
        $('history').after(area)
      }
      miniQuestion(proof,true)
      $('design').scrollIntoView({block:'center'})
      $('design').querySelector('button')?.focus({preventScroll:true})
    }
  }
  for(const b of $('history').querySelectorAll('[data-retract]'))b.onclick=async()=>{
    if(!confirm(t('Remove this contribution from the live totals?','Retirer cette contribution des résultats ?')))return
    const {topic,task}=list[Number(b.dataset.retract)]
    if(await change('withdraw',{edition,topic,task},b))location.replace(href(mode,['source','results','ai'].includes(mode)?{topic:details?.topic||q.get('topic')||'Israel'}:{}))
  }
}
function selectTopic(extra=false){
  const opts=Object.keys(data.dictionary).sort().map(v=>[v,v])
  if(extra)opts.push(['computer',t('Voting simulation','Simulation de vote')])
  return `<label>${t('Subject','Sujet')}<select id="topic">${options(opts,topic)}</select></label>`
}
const sharedNote=t('A browser key limits repeats and lets you withdraw. No name or email is requested.','Une clé locale limite les doublons et permet le retrait. Aucun nom ni courriel demandé.')
const reviewHint=t('Two browser keys may belong to one person. Agreement is provisional. Disagreements stay visible. A human review is required to change the source data.','Une personne peut avoir plusieurs clés. Les accords sont provisoires. Les désaccords restent visibles. Toute modification des données requiert une vérification humaine.')
function side(){
  const {totals:a,tasks,reports,units}=details
  const count=units-a.empty,need=a.correction+a.disputed+a.unclear
  const destination=mode==='results'?link(endpoint(),t('Open public JSON','Données JSON')):link(href('results',{topic}),t('See all results','Voir les résultats'))
  const unit=topic==='computer'?t('batches checked','lots examinés'):t('listings checked','fiches examinées')
  return `<section class="side ink">
    <div class="titleline"><h3>${topic==='computer'?t('Voting simulation','Simulation de vote'):h(topic)}</h3><span class="tag">${t('Live','En direct')}</span></div>
    <div class="numbers"><b class="big">${count} / ${units}</b></div>
    <small>${unit} · ${reports} ${reports===1?t('report','réponse'):t('reports','réponses')}</small>
    <div class="dots" aria-hidden="true">${tasks.map(x=>`<i class="${h(x.state)}"></i>`).join('')}</div>
    <div class="key">${[['waiting',tr.waiting,a.waiting],['aligned',tr.aligned,a.aligned],['review',t('For review','À examiner'),need]].map(([cls,label,n])=>`<div class="numbers"><span class="legend ${cls}">${label}</span><b>${n}</b></div>`).join('')}</div>${destination}</section>`
}
const subjectTerms=place=>({
 'The West':'the West, Western powers, allies, leaders, governments, countries, nations',
 'United States':'U.S., US, United States, America, American, Americans'
})[place]||data.dictionary[place].replace(/([a-z])s\?/g,'$1(s)').replaceAll('|',', ')
function question(name,label){
  return `<fieldset><legend>${label}</legend><div class="options">${['y','n','u'].map(v=>`<label><input required type="radio" name="${name}" value="${v}"><span>${tr[v]}</span></label>`).join('')}</div></fieldset>`
}
function jump(){window.scrollTo(0,0)}
function next(skipId=''){
  const mine=own().filter(x=>x.topic===topic).map(x=>x.task)
  return selectUnit(details.tasks,mine,skipId)
}
function updateAddress(task){
  const u=new URL(location.href)
  u.searchParams.set('topic',topic)
  if(task)u.searchParams.set('task',task)
  else u.searchParams.delete('task')
  history.replaceState(null,'',u.href)
  navigation()
}
function mountSelector(){
  if($('topic'))$('topic').onchange=()=>{
    location.assign(href(mode,{topic:$('topic').value}))
  }
}
function showTask(id){
  const current=details.tasks.find(x=>x.task===id)
  const mine=own().some(x=>x.topic===topic&&x.task===id)
  const computeMode=mode==='computer'
  if(!current||mine||current.reports>=3){
    panel.innerHTML=`<div class="split"><section class="sheet"><div class="pickline">${computeMode?'':selectTopic()}</div><h2>${mine?t('Already checked here','Déjà vérifié ici'):t('No task available here','Aucune tâche disponible ici')}</h2><p>${t('Try another subject or check the findings.','Changez de sujet ou consultez les résultats.')}</p><div class="actions">${link(href('results',{topic}),tr.results,'border')}${next()?link(href(mode,{topic}),t('Find another','Autre tâche'),'primary'):''}</div></section><aside>${side()}</aside></div>`
    mountSelector()
    return
  }
  updateAddress(id)
  if(computeMode){computer(id);return}
  record=data.rows.find(r=>r.id===id)
  panel.innerHTML=`<div class="split"><section class="sheet">
    <div class="pickline">${selectTopic()}<span class="tag">${t('About 3 minutes','Environ 3 minutes')}</span></div>
    <h2>${t('Does this listing mention ','Cette fiche mentionne-t-elle ')}${h(topic)}${t('?',' ?')}</h2>
    <p>${t('Look for these words in the original English listing.','Recherchez ces termes dans la fiche originale en anglais.')}</p>
    <strong>${h(subjectTerms(topic))}</strong>
    <div class="sourcecard"><div><strong>${h(record.programme)}</strong><small>${h(record.outlet)} · ${h(record.date)} · ${h(id)}</small></div>
      <a class="border" id="source" href="${h(record.source)}" target="_blank" rel="noopener noreferrer">${t('Open source','Ouvrir la source')}</a></div>
    <p class="small">${t('Count explicit wording, including secondary stories. Ignore navigation, credits, captions, personal names and languages. If a field is missing or inaccessible, choose Unsure.','Comptez les mentions explicites, y compris les sujets secondaires. Ignorez menus, crédits, légendes, noms de personnes et langues. Si un champ est inaccessible ou absent, choisissez « Incertain ».')}</p>
    <form id="check">${question('headline',t('In the title?','Dans le titre ?'))}${question('summary',t('In the description?','Dans la description ?'))}
      <label class="tick"><input type="checkbox" name="help">${t('I used AI for this check','Une IA m’a aidé pour cette vérification')}</label>
      <div class="actions"><button type="submit" class="primary">${t('Review my answers','Relire mes réponses')}</button><button type="button" class="flat" id="another">${t('Skip this listing','Passer cette fiche')}</button></div></form>
    <div id="confirm"></div></section>
    <aside>${side()}<section class="side"><h3>${t('Why this check?','Pourquoi vérifier ?')}</h3>
    <p>${t('A single missing description can change the comparison. Help check the 40 listings before anyone draws conclusions.','Une seule description manquante peut changer la comparaison. Vérifions les 40 fiches avant toute conclusion.')}</p><p class="small">${reviewHint}</p>
    ${link('journalism.html#method',t('Read the method','Lire la méthode'))}</section></aside></div>`
  mountSelector()
  $('another').onclick=()=>{showTask(next(id));jump()}
  $('check').onsubmit=e=>{
    e.preventDefault()
    const f=new FormData(e.target)
    entry={edition,topic,task:id,answer:f.get('headline')+f.get('summary'),method:f.has('help')?'assisted':'human'}
    $('check').hidden=true
    $('confirm').innerHTML=`<h3>${t('Before you share','Avant de publier')}</h3>
    <div class="note"><strong>${tr.title} · ${tr[entry.answer[0]]}</strong><br><strong>${tr.description} · ${tr[entry.answer[1]]}</strong><br>${f.has('help')?t('AI-assisted','Avec IA'):t('Without AI','Sans IA')}</div>
    <p>${t('Your answers and use of AI will count towards public totals. The first pair of answers stays hidden until a second check arrives.','Vos réponses et le recours à une IA alimentent les totaux publics. Les premières réponses restent masquées jusqu’au deuxième avis.')}</p>
    <small>${sharedNote}</small>${optionalWork()}
    <div class="actions"><button id="submit" class="primary">${t('Publish this check','Publier ma vérification')}</button><button id="edit" class="border">${t('Edit','Modifier')}</button></div>`
    $('submit').onclick=()=>submitWork(entry)
    $('edit').onclick=()=>{$('confirm').replaceChildren();$('check').hidden=false;say('')}
    $('submit').focus()
  }
}

function miniQuestion(proof,again=false){
  const area=$('design')
  if(!area)return
  const task='D01',seen='oe-survey-'+task
  try{
    if(!again&&(localStorage.getItem(seen)||own().some(x=>x.topic==='design'))){area.hidden=true;return}
  }catch{return}
  const order=designOrder()
  try{localStorage.setItem(seen,'offered')}catch{}
  area.hidden=false
  area.innerHTML=`<div class="label">${t('Optional · One tap','Facultatif · Un clic')}</div><h3>${designPrompt(lang==='fr')}</h3>
    <p class="small">${t('One tap records your choice in the public totals. Change it or withdraw it in My contributions.','Un clic ajoute votre choix aux totaux publics. Modifiez-le ou retirez-le dans Mes contributions.')}</p>
    <div class="previewset">${[...order].map(v=>`<button type="button" data-choice="${v}">${preview(v,lang==='fr')}</button>`).join('')}</div>
    <div class="actions"><button type="button" data-choice="tie" class="border">${t('No preference','Sans préférence')}</button>
      <button type="button" id="skipDesign" class="flat">${t('Skip','Passer')}</button></div>`
  $('skipDesign').onclick=()=>{area.hidden=true}
  for(const button of area.querySelectorAll('[data-choice]'))button.onclick=async()=>{
    for(const b of area.querySelectorAll('button'))b.disabled=true
    const saved=await change('submit',{edition,topic:'design',task,answer:button.dataset.choice,method:order,qualifier:{topic:proof.topic,task:proof.task}},button)
    if(!saved){for(const b of area.querySelectorAll('button'))b.disabled=false;return}
    try{localStorage.setItem(seen,'answered')}catch{}
    area.innerHTML=`<strong>${t('Your preference was counted.','Votre préférence a été comptée.')}</strong><p>${link('board.html#D01',t('See the decision and totals','Voir la proposition et les résultats'))}</p>
      <button type="button" class="flat" id="amendChoice">${t('Change my choice','Modifier mon choix')}</button>`
    $('amendChoice').onclick=()=>miniQuestion(proof,true)
  }
}
function resultNote(state){
  return {
    empty:t('This unit is ready for its first check.','Première vérification à faire.'),
    waiting:t('Another person can now check the same source independently.','Une autre personne peut vérifier la même source.'),
    aligned:t('Two reports agree. The finding remains provisional.','Deux réponses concordent. Le résultat reste provisoire.'),
    correction:t('Two reports agree with each other and differ from the original index. A reviewer should check the source.','Deux réponses concordent et diffèrent de l’index. Un nouvel examen est nécessaire.'),
    disputed:t('Different answers are visible. A reviewer should investigate the discrepancy.','Les avis divergent. Le désaccord doit être examiné.'),
    unclear:t('The evidence is incomplete. An unavailable field is never counted as a negative.','Les preuves sont incomplètes. Un champ inaccessible ne compte jamais comme une absence.')
  }[state]
}
function optionalWork(){
  return `<details><summary>${t('Share time or tokens (optional)','Indiquer le temps ou les jetons (facultatif)')}</summary>
  <p class="small">${t('Use actual figures for this task only. Leave unknowns blank. Public totals can reveal a single report.','Indiquez les chiffres réels pour cette tâche. Laissez les inconnues vides. Les totaux publics peuvent révéler une réponse isolée.')}</p>
  <div class="grid"><label>${t('Minutes spent','Minutes consacrées')}<input type="number" step="1" min="0" max="1440" id="workMinutes"></label>
  <label>${t('AI tokens used','Jetons IA utilisés')}<input type="number" step="1" min="0" max="10000000" id="workTokens"></label></div></details>`
}
async function submitWork(item){
  item={...item}
  for(const [id,k] of [['workMinutes','minutes'],['workTokens','tokens']]){
    const f=$(id)
    if(!f.reportValidity())return
    if(f.value!=='')item[k]=f.valueAsNumber
  }
  if($('edit'))$('edit').disabled=true
  if(!await change('submit',item,$('submit'))){if($('edit'))$('edit').disabled=false;return}
  $('design')?.remove()
  let state
  try{details=await read(endpoint());state=details.tasks.find(x=>x.task===item.task)?.state}catch{}
  const isPC=item.topic==='computer'
  const more=href(isPC?'computer':'source',{topic:item.topic})
  const results=href('results',{topic:item.topic,task:item.task})
  const sharing=new URL(href(mode,{topic:item.topic,task:item.task}),location.href).href
  panel.innerHTML=`<div class="split"><div><section class="sheet">
    <span class="tag">${h(item.topic)} · ${h(item.task)}</span>
    <h2>${t('Your contribution is in.','Contribution enregistrée.')}</h2>
    <div class="result-success">${state?`<strong>${tr[state]}</strong><p>${isPC&&state==='waiting'?t('A second calculation can check this batch.','Un autre calcul peut vérifier ce lot.'):resultNote(state)}</p>`:t('Saved. Refresh the results to see the updated totals.','Enregistré. Actualisez les résultats.')}</div>
    <div class="actions">${link(results,tr.results,'primary')}${link(more,t('One more','Continuer'),'border')}<button class="flat" id="invite">${t('Copy task link','Copier le lien')}</button></div>
    <p class="small" id="inviteStatus" role="status"></p></section><section id="design" class="sheet" hidden></section></div>
    <aside>${state?side():''}<section class="side"><h3>${t('What happens next?','Et ensuite ?')}</h3><p>${reviewHint}</p>
    ${link('board.html',t('Decision board','Décisions'))}</section></aside></div>`
  $('invite').onclick=async()=>{try{await navigator.clipboard.writeText(sharing);$('inviteStatus').textContent=t('Link copied.','Lien copié.')}catch{$('inviteStatus').textContent=sharing}}
  miniQuestion(item)
  jump()
}
function computer(id){
  panel.innerHTML=`<div class="split"><section class="sheet"><span class="tag">${t('One local batch','Un lot en local')} · ${h(id)} / 216</span>
    <h2>${t('Can the voting rule change the winner?','Le mode de scrutin peut-il changer le résultat ?')}</h2>
    <p>${t('Compare plurality and Borda in 46,656 simulated elections with nine voters and three choices each. The calculation runs once on this device. No account or API credits.','Comparez le scrutin à la pluralité et la méthode Borda sur 46 656 configurations fictives de neuf votants et trois choix. Le calcul se lance une seule fois sur cet appareil, sans compte ni crédit API.')}</p>
    <div class="actions"><button id="run" class="primary">${t('Run one batch','Calculer un lot')}</button>${link('democracy.html#compute',t('Method','Méthode'),'border')}</div><div id="output" role="status"></div>
    <p class="small">${t('This simulation does not predict actual elections. Browser totals and GitHub reports are kept separate to avoid counting the same person twice.','Cette simulation ne prédit aucune élection. Les résultats du site et de GitHub sont séparés pour éviter les doubles comptes.')}</p>
    </section><aside>${side()}<section class="side"><h3>${t('Your limits','Vos limites')}</h3><p>${t('One fixed calculation. No background work, remote jobs or automatic uploads.','Un seul calcul défini à l’avance. Aucun travail en arrière-plan, aucune exécution à distance, aucun envoi automatique.')}</p></section></aside></div>`
  $('run').onclick=()=>{
    $('run').disabled=true
    const {same,different,tied}=compute(Number(id))
    $('output').innerHTML=`<div class="note"><strong>${t('Batch','Lot')} ${id}</strong><p>${same} ${t('same winner','même vainqueur')} · ${different} ${t('different','différent')} · ${tied} ${t('ties','égalités')}</p></div>
      <p class="small">${sharedNote}</p>${optionalWork()}<div class="actions"><button class="primary" id="submit">${t('Publish these three counts','Publier ces trois nombres')}</button>
      ${link('./',t('Keep private','Garder privé'),'border')}</div>`
    $('submit').onclick=()=>submitWork({edition,topic:'computer',task:id,answer:[same,different,tied].join(' '),method:'local'})
  }
}

function results(){
  const focus=q.get('task'),calc=topic==='computer'
  const chosen=details.tasks.find(x=>x.task===focus)
  const related=calc?'democracy.html#compute':'journalism.html?place='+encodeURIComponent(topic)+'#compare'
  panel.innerHTML=`<div class="split"><section class="sheet"><div class="pickline">${selectTopic(true)}
    <button class="flat" id="reload">${t('Refresh','Actualiser')}</button></div>
    <h2>${calc?t('Local calculations','Calculs locaux'):t('Listing checks','Vérifications des fiches')}</h2>
    <p>${reviewHint}</p>
    <p class="small">${t('Each row covers one unit. Answers appear after two reports. The first submitted answer stays hidden while it is the only one.','Chaque ligne couvre une unité. Les réponses apparaissent après deux avis. La première reste masquée tant qu’elle est seule.')}</p>
    <div class="actions">${link(href(calc?'computer':'source',{topic}),t('Contribute','Participer'),'primary')}${link(related,t('Original study','Étude initiale'),'border')}</div>
    <label class="stack">${t('Show','Afficher')}<select id="state">${options([['all',t('All entries','Toutes les entrées')],['review',t('Needs review','À examiner')],...Object.keys(details.totals).map(k=>[k,tr[k]])],'all')}</select></label>
    <div id="rows"></div><button class="border" id="more" hidden>${t('Show more','Afficher plus')}</button>
    </section><aside>${side()}<section class="side"><h3>${t('Corrections','Corrections')}</h3>
    <p>${t('New evidence can change a result. Keep the original record and explain any proposed correction.','De nouvelles preuves peuvent modifier un résultat. Conservez la source et expliquez votre correction.')}</p>
    ${link(calc?'https://github.com/levyio/rethinking-democracy/issues/5':'https://github.com/levyio/proportionate-journalism/issues/new?template=coverage.md',t('Ask for review','Demander un examen'))}</section></aside></div>`
  mountSelector()
  $('reload').onclick=()=>location.reload()
  let limit=10
  function list(){
    const filter=$('state').value
    const tasks=details.tasks.filter(x=>filter==='all'||filter===x.state||(filter==='review'&&['disputed','correction','unclear'].includes(x.state)))
      .sort((a,b)=>Number(b===chosen)-Number(a===chosen)||b.reports-a.reports)
    $('rows').innerHTML=tasks.slice(0,limit).map(x=>{
      const r=calc?null:data.rows.find(v=>v.id===x.task)
      const desc=r?h(r.programme)+' · '+h(r.date):t('Batch ','Lot ')+h(x.task)
      const counts=Object.entries(x.counts).map(([answer,n])=>calc?
        `<p>${h(answer)} × ${n}</p>`:`<p>${tr.title} · ${tr[answer[0]]} / ${tr.description} · ${tr[answer[1]]} × ${n}</p>`).join('')
      return `<details ${x===chosen?'open':''}><summary>${desc} · ${tr[x.state]} (${x.reports})</summary>
      <p class="small">${calc?t('Same, different, tied','Accord, différence, égalité'):t('AI-assisted reports','Avis avec IA')+' · '+x.assisted} · ${h(x.task)}</p>
      ${counts}<div class="actions">${r?link(r.source,t('Source','Source')):''}
      ${x.reports<3?link(href(calc?'computer':'source',{topic,task:x.task}),t('Check this one','Vérifier'),'border'):''}</div></details>`
    }).join('')||`<p>${t('No entries in this view.','Aucune entrée ici.')}</p>`
    $('more').hidden=tasks.length<=limit
  }
  $('state').onchange=()=>{limit=10;list()}
  $('more').onclick=()=>{limit+=10;list()}
  list()
}
async function priorities(){
  const snapshot=await read('api/v2/priorities')
  const existing=own().some(x=>x.topic==='priority')
  const reason=reasons.includes(q.get('reason'))?q.get('reason'):'urgent'
  panel.innerHTML=`<div class="split"><section class="sheet"><span class="tag">${t('Community survey','Consultation')}</span>
    <h2>${t('Which question deserves attention?','Quelle question mérite davantage d’attention ?')}</h2>
    <p>${t('Choose one project and one reason. The reason selector also sorts the public results. A new choice replaces your previous one.','Choisissez un projet et une raison. Le motif sert également à trier les résultats publics. Votre nouveau choix remplace le précédent.')}</p>
    <label class="stack">${t('Reason','Motif')}<select id="reason">${options(reasons.map(k=>[k,tr[k]]),reason)}</select></label>
    <div id="choices"></div>
    </section><aside><section class="side ink"><h3>${t('One choice per browser key','Un choix par clé')}</h3>
    <p>${t('These totals help people find overlooked or urgent work. GitHub votes remain a separate ranking. Neither measure establishes scientific merit.','Ces totaux aident à découvrir les sujets négligés ou urgents. Les votes GitHub restent distincts. Aucune mesure ne détermine la validité scientifique.')}</p>
    ${link('api/v2/priorities',t('Public totals','Totaux publics'))}</section><section class="side">
    <h3>${t('Your choice','Votre choix')}</h3><p id="choiceStatus">${existing?t('You already have one choice. You can change or withdraw it.','Un choix existe déjà. Vous pouvez le modifier ou le retirer.'):t('No choice saved here yet.','Aucun choix enregistré ici.')}</p><small>${sharedNote}</small>
    <p>${link('board.html#P02',t('Discuss how priorities work','Discuter des priorités'))}</p></section></aside></div>`
  function list(){
    const method=$('reason').value
    const ordered=orderedChoices(projects,snapshot.choices,method)
    const total=ordered.reduce((n,x)=>n+x.count,0)
    $('choices').innerHTML=`<p class="small">${total} ${t('choices for this reason · ties rotate daily','choix pour ce motif · rotation quotidienne à égalité')}</p>`+ordered.map(p=>`<div class="voteitem">
      <div class="titleline"><strong>${h(title(p))}</strong><b>${p.count}</b></div>
      <div class="pulse"><i style="width:${total?100*p.count/total:0}%"></i></div>
      <p>${h(p.question)}</p><div class="actions"><button class="border" data-vote="${h(p.id)}">${t('Choose','Choisir')} · ${tr[method]}</button>${link('./#project/'+p.id,t('Read more','En savoir plus'))}</div><div class="confirmVote"></div></div>`).join('')
    for(const button of $('choices').querySelectorAll('button'))button.onclick=()=>{
      for(const div of document.querySelectorAll('.confirmVote'))div.replaceChildren()
      const answer=button.dataset.vote
      const box=button.parentElement.nextElementSibling
      box.innerHTML=`<div class="note"><p>${t('Add this choice to public totals? This replaces any earlier choice on this browser.','Ajouter ce choix aux résultats publics ? Il remplacera votre choix précédent.')}</p>
        <div class="actions"><button id="submit" class="primary">${t('Confirm my choice','Confirmer')}</button><button id="cancel" class="flat">${t('Cancel','Annuler')}</button></div></div>`
      $('cancel').onclick=()=>box.replaceChildren()
      $('submit').onclick=async()=>{
        if(await change('submit',{edition,topic:'priority',task:'choice',method,answer},$('submit'))){
          const updated=await read('api/v2/priorities').catch(()=>null)
          if(updated){snapshot.choices=updated.choices;list()}
          else box.replaceChildren()
          $('choiceStatus').textContent=t('Recorded. You can change your choice or withdraw it below.','Choix enregistré. Vous pouvez le modifier ou le retirer ci-dessous.')
          say(title(projects.find(x=>x.id===answer))+' · '+tr[method]+' · '+t('Recorded','Enregistré'))
          $('notice').scrollIntoView({block:'center'})
        }
      }
      $('submit').focus()
    }
  }
  $('reason').onchange=list
  list()
}

function assistant(){
  const localZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
  const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
  const french=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche']
  const select=(id,label,pairs,chosen)=>`<label>${label}<select id="${id}">${options(pairs,chosen)}</select></label>`
  panel.innerHTML=`<div class="split"><section class="sheet"><span class="tag">${t('Private by default','Privé par défaut')}</span>
    <h2>${t('Choose what to offer','Choisir sa contribution')}</h2>
    <p>${t('Create a request for your own assistant. Your settings stay on this page.','Préparez une demande pour votre assistant. Les paramètres restent sur cette page.')}</p>
    <div id="settings"><div class="grid">
      ${select('scope',t('Work','Travail'),[['pilot',t('Check a listing','Vérifier une fiche')],['directory',t('Any ranked project','Tous les projets classés')]],'pilot')}
      ${selectTopic()}
      ${select('minutes',t('Maximum per run','Durée maximale'),[3,5,10,15,30,60].map(n=>[n,n+' min']),10)}
      ${select('level',t('Permission','Autorisation'),[['check',t('Suggest only','Suggérer seulement')],['draft',t('Prepare a private draft','Préparer un brouillon privé')]],'check')}
      ${select('cadence',t('Frequency','Fréquence'),[['once',t('Once','Une fois')],['daily',t('Daily','Chaque jour')],['weekly',t('Weekly','Chaque semaine')]],'once')}
      ${select('day',t('Day','Jour'),days.map((d,i)=>[d,t(d,french[i])]),'Monday')}
      <label>${t('Local time','Heure locale')}<input type="time" required value="09:00" id="hour"></label>
      <label>${t('Time zone','Fuseau horaire')}<input readonly value="${h(localZone)}" id="zone"></label>
    </div></div>
    <label>${t('Request to review','Demande à relire')}<textarea id="prompt" readonly></textarea></label>
    <div class="actions"><button id="copy" class="primary">${t('Copy request','Copier la demande')}</button><button class="border" id="plan">${t('Save JSON','Enregistrer le JSON')}</button></div><p role="status" id="copyStatus"></p></section>
    <aside><section class="side ink"><h3>${t('Nothing has been scheduled','Rien n’est programmé')}</h3>
    <p>${t('Paste the request into an assistant you trust. Check its next run and how to cancel. No payment, posting, voting or account sharing.','Collez la demande dans un assistant de confiance. Vérifiez la prochaine exécution et la procédure d’annulation. Aucun paiement, envoi, vote ou partage de compte.')}</p></section>
    <section class="side"><h3>${t('Use another tool','Autre outil')}</h3><p>${t('Any client can read the public task format. If the task is unavailable, the assistant must stop.','Tout client peut lire le format public. Si la tâche est indisponible, l’assistant doit s’arrêter.')}</p>
    ${link('portable.html',t('Work offline with AGENTS.md','Travailler hors ligne avec AGENTS.md'))}<br>${link('open-effort.json',t('Open protocol','Protocole ouvert'))}</section></aside></div>`
  let plan
  function update(){
    const settings=Object.fromEntries(['scope','topic','level','cadence','day','hour','minutes'].map(k=>[k,$(k).value]))
    $('topic').parentElement.hidden=settings.scope!=='pilot'
    $('day').parentElement.hidden=settings.cadence!=='weekly'
    for(const id of ['hour','zone'])$(id).parentElement.hidden=settings.cadence==='once'
    const valid=settings.cadence==='once'||!!settings.hour
    $('copy').disabled=$('plan').disabled=!valid
    $('copyStatus').textContent=''
    if(!valid){$('prompt').value='';return}
    plan=makePlan({...settings,minutes:Number(settings.minutes),site:location.origin,zone:localZone,lang})
    $('prompt').value=plan.prompt
  }
  $('settings').oninput=update
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(plan.prompt);$('copyStatus').textContent=t('Copied.','Copié.')}catch{$('prompt').select()}}
  $('plan').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}))
    a.download='open-effort-plan.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
  update()
}
async function start(){
  navigation()
  panel.textContent=t('Checking the project…','Chargement du projet…')
  try{
    [data,projects]=await Promise.all([read('api/v1/episodes.json'),catalogue()])
    edition='oe2-'+data.snapshot
    topic=mode==='computer'||(mode==='results'&&q.get('topic')==='computer')?'computer':
      Object.hasOwn(data.dictionary,q.get('topic'))?q.get('topic'):'Israel'
    navigation()
    historyList()
    if(mode==='priority')await priorities()
    else if(mode==='ai')assistant()
    else{
      details=await read(endpoint())
      if(details.edition!==edition)throw Error('edition')
      if(mode==='results')results()
      else showTask(q.get('task')||next())
    }
  }catch{
    panel.innerHTML=`<div class="sheet"><h2>${tr.failed}</h2><p>${t('Shared contributions need the live service. You can still read the source records, review privately or prepare a request for your AI.','Les contributions partagées nécessitent le service en ligne. Vous pouvez encore lire les sources, préparer une vérification privée ou une demande pour votre IA.')}</p><div class="actions"><button class="border" id="retry">${t('Retry','Réessayer')}</button>${link('journalism.html',t('Media explorer','Médias'))}${link(href('ai'),tr.ai)}</div></div>`
    $('retry').onclick=()=>location.reload()
  }finally{panel.setAttribute('aria-busy','false')}
}
start()
