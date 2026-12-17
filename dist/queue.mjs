// SPDX-License-Identifier: GPL-3.0-only
// One public, read-only protocol for the directory, dashboard and command line.
import {verify,instance} from './portable-core.mjs'
import {API,GITHUB,HUB,status} from './core.mjs'
export const directory={repo:HUB,id:'directory',title:'Open Effort directory',tasks:[
  [17, "design", 5, "Test the beta name in one or two languages"],
  [18, "design", 10, "Check the beta logo at small sizes and in one colour"],
  [19, "design", 5, "Report one confusing step or improvement in the beta"],
  [4,'accessibility',10,'Check the mobile contribution form'],
  [5,'software',25,'Test a tied vote and a missing vote count'],
  [6,'language',15,'Make the nomination instructions easier to translate']
]}
export function readMap(markdown,repo){
  const found=new Set(),tasks=[]
  const lines=markdown.split(/\r?\n/)
  for(const line of lines){
    if(!line.startsWith('| [#'))continue
    const match=line.match(/^\| \[#([1-9]\d*)\]\(([^)]+)\) \| ([a-z-]+) \| ([1-9]\d*) \| ([^|\p{C}]+) \|$/u)
    if(!match)throw Error('Malformed row')
    const [,id,url,area,minutes,title]=match
    if(!Number.isSafeInteger(+id)||!Number.isSafeInteger(+minutes)||url!==GITHUB+repo+'/issues/'+id||found.has(id)||!title.trim())throw Error('Invalid issue')
    found.add(id)
    tasks.push([+id,area,+minutes,title])
  }
  if(!tasks.length&&!lines.includes('<!-- empty-queue -->'))throw Error('Missing map')
  return tasks
}
let settings
export async function gh(path){
  if(typeof window!=='undefined'&&(await (settings??=instance())).github!==true)throw Error('Local mode')
  const res=await fetch(API+path,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)})
  if(!res.ok)throw Error('GitHub unavailable')
  return res.json()
}
export async function pages(path,fetcher=gh){
  const items=[]
  for(let page=1;page<=10;page++){
    const batch=await fetcher(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page)
    if(!Array.isArray(batch))throw Error('Incomplete response')
    items.push(...batch)
    if(batch.length<100)return items
  }
  throw Error('Review long queues on GitHub')
}
function taskRow(repo,[number,area,minutes,title],state='Unverified',updated=null){
  return {number,area,minutes,title,state,updated,url:GITHUB+repo+'/issues/'+number}
}
export async function projectReport(project,fetcher=gh){
  const {id,title,repo}=project
  let tasks=project.tasks, map_sha=null, revision=null
  const map_url=GITHUB+repo+'/blob/main/PROGRESS.md'
  try{
    if(project.source)throw Error('Local catalogue entry')
    const branch=await fetcher(repo+'/branches/main')
    const sha=branch.commit?.sha
    if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Missing revision')
    revision=sha
    const payload=await fetcher(repo+'/contents/PROGRESS.md?ref='+revision)
    if(payload.encoding!=='base64'||!/^[a-f0-9]{40}$/.test(payload.sha))throw Error('Missing map')
    const md=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(payload.content),ch=>ch.charCodeAt(0)))
    if(id!=='directory'){
      const source=await fetcher(repo+'/contents/AGENTS.md?ref='+revision)
      if(source.encoding!=='base64')throw Error('Missing guide')
      await verify(project,new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(source.content),c=>c.charCodeAt(0))))
    }
    const rows=readMap(md,repo)
    // The open parallel exercise has a separate block queue, never a project-wide lease.
    for(const t of project.tasks.filter(t=>t[1]==='compute')){
      if(!rows.some(r=>r[0]===t[0])&&md.includes(GITHUB+repo+'/issues/'+t[0]+')'))rows.push(t)
    }
    tasks=rows
    map_sha=payload.sha
    const items=await pages(repo+'/issues?state=all&sort=updated&direction=desc',fetcher)
    const prs=items.filter(x=>x.pull_request&&x.state==='open')
    const results=await Promise.all(tasks.map(async t=>{
      const [n,area]=t
      const issue=items.find(x=>x.number===n&&!x.pull_request)
      try{
        const parallel=area==='compute'&&issue?.state==='open'
        const comments=!parallel&&issue?.state==='open'&&issue.comments?await pages(repo+'/issues/'+n+'/comments',fetcher):[]
        const state=parallel?'Parallel batches':status(issue,n,prs,repo,comments)
        return taskRow(repo,t,state,issue?.updated_at||null)
      }catch{return taskRow(repo,t)}
    }))
    return {id,title,repo,map_url,map_sha,revision,tasks:results}
  }catch{
    return {id,title,repo,map_url,map_sha,revision,tasks:tasks.map(t=>taskRow(repo,t))}
  }
}
export const states=['Open','Claimed','In review','On hold','Closed','Parallel batches','Unverified']
export async function report(catalog,fetcher=gh){
  const projects=await Promise.all([...catalog,directory].map(p=>projectReport(p,fetcher)))
  const tasks=projects.flatMap(p=>p.tasks)
  const counts=Object.fromEntries(states.map(s=>[s,tasks.filter(t=>t.state===s).length]))
  const complete=counts.Unverified===0&&projects.every(p=>p.map_sha)
  return {version:1,checked_at:new Date().toISOString(),complete,counts,projects}
}
export function markdown(data){
  const lines=['# Open Effort progress','',data.checked_at+' · '+(data.complete?'Checked on GitHub':'Partial report. Recheck unverified tasks on GitHub.'),'',
    Object.entries(data.counts).map(([label,n])=>n+' '+label.toLowerCase()).join(' · '),'',
    'Issue states refer to the tracked work. A closure alone does not establish a research outcome.']
  for(const p of data.projects){
    lines.push('','## ['+p.title+']('+p.map_url+')','')
    if(p.revision)lines.push('Map revision · '+p.revision,'')
    for(const t of p.tasks){
      const title=t.title.replace(/[\\\[\]<>*_`~]/g,'\\$&')
      lines.push('- '+t.state+' · [#'+t.number+']('+t.url+') · '+title+' ('+t.minutes+' min)')
    }
  }
  return lines.join('\n')+'\n'
}
