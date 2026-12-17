// SPDX-License-Identifier: GPL-3.0-only
import {compute, line, tally, API, HUB, majority, compare} from './core.mjs'
const $=id=>document.getElementById(id)
if($('noneCount')){
  const entries=[...document.querySelectorAll('#priorities input')]
  const view=()=>{
    const n=$('noneCount').valueAsNumber
    const reset=majority(n,100)
    $('count').textContent=n+'% choose none. '+(reset?'The questionnaire opens.':'No reset. Try more than 50%.')
    $('agenda').hidden=!reset
    $('reviewResult').hidden=true
  }
  $('noneCount').oninput=view
  $('erase').onclick=()=>{
    entries.forEach(e=>e.value='')
    $('reviewResult').replaceChildren()
    $('reviewResult').hidden=true
    $('rule').selectedIndex=0
  }
  for(const field of [...entries,$('rule')])field.oninput=()=>{$('reviewResult').hidden=true}
  window.addEventListener('pagehide',()=>$('erase').click())
  $('review').onclick=()=>{
    const area=$('reviewResult')
    const choices=entries.map(e=>e.value.trim()).filter(Boolean)
    area.hidden=false
    area.textContent=''
    if(!choices.length){area.textContent='Try one fictional priority to see the next stage.';return}
    const title=document.createElement('strong')
    title.textContent='Your proposed agenda for discussion'
    area.append(title)
    const ol=document.createElement('ol')
    for(const choice of choices){const li=document.createElement('li');li.textContent=choice;ol.append(li)}
    area.append(ol)
    const rule={
      renew:'Previous candidates and incumbents sit out one rerun. Who oversees the transition, and is temporary exclusion fair?',
      retain:'Each incumbent can face an individual retention decision alongside a route for new candidates. How would a challenger get an equal hearing?',
      other:'Anyone eligible may run again. How would voters decide whether candidates genuinely changed their proposals?'
    }[$('rule').value]
    for(const s of ['Citizens compare agendas, preserve minority proposals and correct any summaries. Candidates then publish their responses before a new vote.',rule,'Which priority would you compromise on, and which right must stay protected?']){
      const p=document.createElement('p');p.textContent=s;area.append(p)
    }
  }
  view()
  const clear=()=>{$('report').hidden=true;$('result').textContent=''}
  $('block').oninput=clear
  $('run').onclick=()=>{
    clear()
    try{
      const data=compute($('block').valueAsNumber)
      $('result').textContent='Batch '+data.block+' · '+data.same+' same winners, '+data.different+' different winners, '+data.tied+' with a tie.'
      $('reportLine').value=line(data)
      $('report').hidden=false
    }catch{$('result').textContent='Enter a whole number between 1 and 216.'}
  }
  const {instance}=await import('./portable-core.mjs')
  if(!(await instance()).github){
    $('next').hidden=true
    $('community').textContent='Choose a batch here or use the local contribution page for shared checks.'
  }
  $('next').onclick=async()=>{
    $('community').textContent='Checking public reports…'
    $('checked').hidden=true
    $('next').disabled=true
    try{
      const all=[]
      for(let i=1;i<=10;i++){
        const res=await fetch(API+'levyio/rethinking-democracy/issues/5/comments?per_page=100&page='+i,{credentials:'omit',signal:AbortSignal.timeout(9000)})
        if(!res.ok)throw Error()
        const comments=await res.json()
        if(!Array.isArray(comments))throw Error()
        all.push(...comments)
        if(comments.length<100)break
        if(i===10)throw Error()
      }
      const {done,partial,conflicts,empty}=tally(all)
      const choices=partial.length?partial:empty
      $('checked').hidden=false
      $('checked').value=done.length
      let info=done.length+' of 216 batches have matching reports. '+partial.length+' await a second account. '+conflicts.length+' disagree.'
      if(choices.length){
        clear()
        const pick=choices[Math.floor(Math.random()*choices.length)]
        $('block').value=pick
        info+=' Suggested batch '+pick+'. Check the discussion if you have already reported it.'
      }
      $('community').textContent=info
    }catch{$('community').textContent='Could not check the full GitHub discussion. Choose a batch manually.'}
    finally{$('next').disabled=false}
  }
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
