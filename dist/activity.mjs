// SPDX-License-Identifier: GPL-3.0-only
import {activity,collect} from './activity-core.mjs'
import {gh,directory} from './queue.mjs'
import {localRead} from './portable-core.mjs'
const $=id=>document.getElementById(id)
const count=(id,n)=>$(id).textContent=Number.isSafeInteger(n)?n.toLocaleString('en-GB'):'—'
const node=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a}
function show(rows,caption){
  const stats=activity(rows)
  count('commitCount',stats.commits);count('memberCount',stats.contributors)
  $('historyDate').textContent=caption
  $('badges').replaceChildren()
  stats.badges.forEach(({commits,leaders},i)=>{
    const card=node('div','')
    const medal=node('span','✦')
    medal.setAttribute('aria-hidden','true')
    card.append(medal,node('small',['Today','This week','This month'][i]))
    const who=leaders.map(name=>'@'+name).join(' · ')
    card.append(node('strong',who||'Open'),node('small',commits?commits+' commit'+(commits===1?'':'s'):'No eligible commits'))
    $('badges').append(card)
  })
  const best=stats.badges[1]
  $('leader').textContent=best.leaders.length===1?'@'+best.leaders[0]+' leads this week':best.leaders.length?'Shared lead this week':'Contributor badges'
}
async function totals(){
  try{
    const a=JSON.parse(await localRead('api/v2/activity'))
    if(!a.edition)throw Error()
    count('checksCount',a.reports);count('messageCount',a.messages)
    $('volHours').textContent=a.minutes===null?'—':a.minutes>0&&a.minutes<60?a.minutes+' min':(a.minutes/60).toLocaleString('en-GB',{maximumFractionDigits:2})+' h'
    count('volTokens',a.tokens)
    $('usageSource').textContent='Time reported on '+a.minute_reports+' contributions. Tokens reported on '+a.token_reports+'. A dash means no figures available.'
  }catch{
    for(const id of ['checksCount','messageCount','volHours','volTokens'])$(id).textContent='—'
    $('usageSource').textContent='Shared totals are unavailable. A dash means no figures available.'
  }
}
export async function startStats(projects,config){
  totals()
  setInterval(()=>{if(!document.hidden)totals()},60000)
  try{
    const snap=JSON.parse(await localRead('activity.json'))
    show(snap.rows,'Saved commit snapshot through '+snap.as_of.slice(0,10)+' UTC · '+snap.repositories+' repositories.')
  }catch{$('historyDate').textContent='No complete commit history available.'}
  if(config.github&&!projects.some(p=>p.source)){
    try{
      const data=await collect([...projects,directory].map(p=>p.repo),gh)
      show(data,'Checked '+(projects.length+1)+' public repositories at '+new Date().toISOString().slice(11,16)+' UTC.')
    }catch{ /* The dated local snapshot remains labelled. */ }
  }
}
