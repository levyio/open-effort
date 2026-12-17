// SPDX-License-Identifier: GPL-3.0-only
// Web-standard request handler shared by the D1 site and the SQLite mirror.
import {chat} from './rooms.mjs'
export const SIZE=46656, BLOCKS=216
const code=/^[ynu]{2}$/
const methods=['human','assisted']
export const designTest='D01'
const reasons=['urgent','overlooked','lasting']
const states=['empty','waiting','aligned','correction','disputed','unclear']
const response=(body,status=200)=>Response.json(body,{status,headers:{
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
}})
const fail=(error,status=400)=>response({error},status)
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('')

export function validBlock(answer){
  if(typeof answer!=='string'||!/^(0|[1-9]\d{0,4})( (0|[1-9]\d{0,4})){2}$/.test(answer))return false
  return answer.split(' ').map(Number).reduce((a,b)=>a+b,0)===SIZE
}
function expected(record,topic){
  return [record.title_places,record.summary_places].map(x=>x.includes(topic)?'y':'n').join('')
}
export function outcome(rows,original=null){
  const n=rows.length
  const known=rows.filter(x=>!x.answer.includes('u'))
  let state
  if(n===0)state='empty'
  else if(n===1)state='waiting'
  else if(new Set(known.map(x=>x.answer)).size>1)state='disputed'
  else if(known.length<2)state='unclear'
  else if(original&&known[0].answer!==original)state='correction'
  else state='aligned'
  const counts={}
  // Withhold the first entry until at least two reports are present.
  if(n>1)for(const {answer} of rows)counts[answer]=(counts[answer]||0)+1
  const assisted=rows.filter(r=>r.method==='assisted').length
  return {state,reports:n,assisted,counts,latest:rows.map(r=>r.day).sort().at(-1)||null}
}
function records(topic,data){
  if(topic==='computer')return Array.from({length:BLOCKS},(_,i)=>({id:String(i+1)}))
  return data.rows
}
function compile(topic,data,rows){
  const byId=new Map(),totals=Object.fromEntries(states.map(s=>[s,0]))
  for(const entry of rows){
    if(!byId.has(entry.task))byId.set(entry.task,[])
    byId.get(entry.task).push(entry)
  }
  const tasks=records(topic,data).map(record=>{
    const report=outcome(byId.get(record.id)||[],topic==='computer'?null:expected(record,topic))
    totals[report.state]++
    return {task:record.id,...report}
  })
  return {topic,units:tasks.length,reports:rows.length,totals,tasks}
}
function taskSpec(topic,task,data){
  if(topic==='computer')return {
    project:'democracy',task,topic,minutes:1,source:'https://github.com/levyio/rethinking-democracy/issues/5',
    question:'Do plurality and Borda select the same winner on this block of invented ballots?',
    method:'OE1',output:'Three nonnegative integers for same winner, different winner and tie, adding to 46656.',
    review:'/join.html?mode=computer&task='+task
  }
  const record=data.rows.find(r=>r.id===task)
  return {project:'journalism',task,topic,minutes:3,source:record.source,programme:record.programme,outlet:record.outlet,date:record.date,
    question:'Is this place named explicitly in the title and in the editorial description?',
    pattern:data.dictionary[topic],method:'https://github.com/levyio/proportionate-journalism/blob/main/METHODS.md',
    output:'Two codes in order, title then description. y means present, n means absent, u means uncertain or unavailable. Include the source and uncertainty in your private draft.',
    review:'/join.html?topic='+encodeURIComponent(topic)+'&task='+task}
}
export function chooseTask(tasks,skip=[],random=Math.random){
  for(const state of ['waiting','empty','unclear','disputed']){
    const pool=tasks.filter(t=>t.state===state&&t.reports<3&&!skip.includes(t.task))
    if(pool.length)return pool[Math.floor(random()*pool.length)].task
  }
  return null
}
const query=async(db,sql,...params)=>(await db.prepare(sql).bind(...params).all()).results
const validKey=/^[a-f0-9]{64}$/
async function payload(req,limit=768){
  if(!req.body||Number(req.headers.get('content-length'))>limit)return null
  const stream=req.body.getReader(),bytes=new Uint8Array(limit)
  let n=0
  while(true){
    const part=await stream.read()
    if(part.done)break
    if(n+part.value.byteLength>limit){await stream.cancel();return null}
    bytes.set(part.value,n);n+=part.value.byteLength
  }
  try{return JSON.parse(new TextDecoder().decode(bytes.slice(0,n)))}catch{return null}
}
function validEntry(body,topic,projects){
  const {answer,method}=body
  if(typeof answer!=='string')return false
  if(topic==='design')return ['AB','BA'].includes(method)&&['A','B','tie'].includes(answer)
  if(topic==='priority')return reasons.includes(method)&&projects.some(p=>p.id===answer)
  if(topic==='computer')return method==='local'&&validBlock(answer)
  return methods.includes(method)&&code.test(answer)&&answer.length===2
}
// Write operations are limited to fixed codes for existing public work.
// No free text, URLs, names, credentials or uploaded files are accepted.
async function write(request,db,action,data,projects,edition,day){
  const origin=request.headers.get('origin')
  if((origin&&origin!==new URL(request.url).origin)||request.headers.get('sec-fetch-site')==='cross-site')return fail('origin',403)
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail('json',415)
  const key=request.headers.get('x-effort-key')
  if(!key||!validKey.test(key))return fail('key')
  const body=await payload(request)
  if(!body||typeof body!=='object'||Array.isArray(body)||body.consent!==true)return fail('consent')
  if(body.edition!==edition)return fail('edition',409)
  const fields=['edition','topic','task','consent']
  if(action==='submit')fields.push('answer','method')
  if(action==='submit'&&body.topic==='design')fields.push('qualifier')
  if(action==='submit'&&!['design','priority'].includes(body.topic))fields.push('minutes','tokens')
  if(Object.keys(body).some(k=>!fields.includes(k)))return fail('fields')
  const {topic,task,answer,method,minutes=null,tokens=null}=body
  if(typeof topic!=='string'||typeof task!=='string')return fail('task')
  if(topic==='design'){
    if(task!==designTest)return fail('task')
  }else if(topic==='priority'){
    if(task!=='choice')return fail('task')
  }else if((topic!=='computer'&&!Object.hasOwn(data.dictionary,topic))||!records(topic,data).some(x=>x.id===task))return fail('task')
  const participant=await digest(JSON.stringify([edition,topic,task,key]))
  if(action==='withdraw'){
    await db.prepare('DELETE FROM contributions WHERE edition=? AND topic=? AND task=? AND contributor=?')
      .bind(edition,topic,task,participant).run()
    return response({withdrawn:true,edition,topic,task})
  }
  if(!validEntry(body,topic,projects))return fail('answer')
  const usage=await digest(JSON.stringify([edition,day,key]))
  const base='INSERT INTO contributions (edition,topic,task,contributor,answer,method,day,daily_key) '
  if(topic==='design'){
    // Participation is checked at the time of the choice. Never store the qualifying task with it.
    const proof=body.qualifier
    if(!proof||typeof proof.topic!=='string'||typeof proof.task!=='string'||
      (proof.topic!=='computer'&&!Object.hasOwn(data.dictionary,proof.topic)))return fail('participation',403)
    const owner=await digest(JSON.stringify([edition,proof.topic,proof.task,key]))
    const result=await db.prepare(base+`SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (
      SELECT 1 FROM contributions WHERE edition=? AND topic=? AND task=? AND contributor=?
    ) ON CONFLICT(edition,topic,task,contributor) DO UPDATE SET answer=excluded.answer,method=excluded.method,day=excluded.day,daily_key=excluded.daily_key`)
      .bind(edition,topic,task,participant,answer,method,day,usage,edition,proof.topic,proof.task,owner).run()
    if(result.meta.changes!==1)return fail('participation',403)
    return response({recorded:true,edition,topic,task})
  }
  if(topic==='priority'){
    await db.prepare(base+'VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(edition,topic,task,contributor) DO UPDATE SET answer=excluded.answer,method=excluded.method,day=excluded.day,daily_key=excluded.daily_key')
      .bind(edition,topic,task,participant,answer,method,day,usage).run()
    return response({recorded:true,edition,topic,task})
  }
  for(const [value,max] of [[minutes,1440],[tokens,10000000]]){
    if(value!==null&&(!Number.isSafeInteger(value)||value<0||value>max))return fail('usage')
  }
  // One SQLite statement checks capacity and inserts atomically, including concurrent readers.
  const result=await db.prepare(`INSERT INTO contributions (edition,topic,task,contributor,answer,method,day,daily_key,minutes,tokens)
    SELECT ?,?,?,?,?,?,?,?,?,?
    WHERE (SELECT COUNT(*) FROM contributions WHERE edition=? AND topic=? AND task=?) < 3
    AND (SELECT COUNT(*) FROM contributions WHERE day=? AND daily_key=? AND topic NOT IN ('priority','design')) < 40
    ON CONFLICT(edition,topic,task,contributor) DO NOTHING`)
    .bind(edition,topic,task,participant,answer,method,day,usage,minutes,tokens,edition,topic,task,day,usage).run()
  if(result.meta.changes!==1){
    const own=await query(db,'SELECT answer,method,minutes,tokens FROM contributions WHERE edition=? AND topic=? AND task=? AND contributor=?',edition,topic,task,participant)
    if(own.length){
      if(own[0].answer===answer&&own[0].method===method&&own[0].minutes===minutes&&own[0].tokens===tokens)return response({recorded:true,duplicate:true,edition,topic,task})
      return fail('already_recorded',409)
    }
    const rows=await query(db,'SELECT count(*) AS n FROM contributions WHERE edition=? AND topic=? AND task=?',edition,topic,task)
    return rows[0].n>=3?fail('full',409):fail('daily_limit',429)
  }
  return response({recorded:true,edition,topic,task},201)
}
export async function handle(request,db,data,projects){
  const url=new URL(request.url),action=url.pathname.split('/').pop()
  const day=new Date().toISOString().slice(0,10),edition='oe2-'+data.snapshot
  try{
    if(!db)return fail('offline',503)
    if(action==='chat'){
      if(request.method==='POST'){
        const origin=request.headers.get('origin')
        if((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')return fail('origin',403)
        if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail('json',415)
      }
      return await chat(request,db,projects,{response,fail,digest,payload,query})
    }
    if(action==='activity'&&request.method==='GET'){
      const [work]=await query(db,`SELECT count(*) AS reports, count(minutes) AS minute_reports, SUM(minutes) AS minutes,
        count(tokens) AS token_reports, SUM(tokens) AS tokens FROM contributions WHERE edition=? AND topic NOT IN ('design','priority')`,edition)
      const [chatStats]=await query(db,'SELECT COUNT(*) AS messages FROM room_messages WHERE hidden=?',0)
      return response({edition,...work,...chatStats,self_reported:['minutes','tokens']})
    }
    if(request.method==='POST'&&['submit','withdraw'].includes(action))return await write(request,db,action,data,projects,edition,day)
    if(request.method!=='GET')return fail('method',405)
    if(action==='design'){
      const rows=await query(db,"SELECT answer,method,count(*) AS n FROM contributions WHERE edition=? AND topic='design' AND task=? GROUP BY answer,method",edition,designTest)
      const counts={A:0,B:0,tie:0},order={AB:{...counts},BA:{...counts}}
      for(const row of rows){counts[row.answer]+=row.n;order[row.method][row.answer]+=row.n}
      return response({edition,decision:designTest,counts,order,total:counts.A+counts.B+counts.tie,unit:'participating browser keys',advisory:true})
    }
    if(action==='priorities'){
      const rows=await query(db,"SELECT answer,method,count(*) AS n FROM contributions WHERE edition=? AND topic='priority' GROUP BY answer,method",edition)
      const choices=projects.map(p=>({id:p.id,...Object.fromEntries(reasons.map(reason=>[reason,rows.find(r=>r.answer===p.id&&r.method===reason)?.n||0]))}))
      return response({edition,unit:'browser choice',choices})
    }
    if(action==='status'){
      const rows=await query(db,"SELECT topic,task,answer,method,day FROM contributions WHERE edition=? AND topic NOT IN ('priority','design')",edition)
      const groups=new Map()
      for(const row of rows){
        if(!groups.has(row.topic))groups.set(row.topic,[])
        groups.get(row.topic).push(row)
      }
      const topics=[...Object.keys(data.dictionary),'computer'].map(topic=>{
        const {tasks,...summary}=compile(topic,data,groups.get(topic)||[])
        return summary
      })
      return response({edition,topics,unit:'browser reports',provisional:true})
    }
    if(!['next','results'].includes(action))return fail('missing',404)
    const topic=url.searchParams.get('topic')??'Israel'
    if(topic!=='computer'&&!Object.hasOwn(data.dictionary,topic))return fail('topic')
    const rows=await query(db,'SELECT task,answer,method,day FROM contributions WHERE edition=? AND topic=?',edition,topic)
    const details=compile(topic,data,rows)
    if(action==='results')return response({edition,...details,provisional:true})
    const minutes=Number(url.searchParams.get('minutes')??3),needed=topic==='computer'?1:3
    if(!Number.isInteger(minutes)||minutes<1||minutes>60)return fail('minutes')
    const task=minutes>=needed?chooseTask(details.tasks):null
    return response({edition,mode:'private draft only',cost:0,run_limit:1,
      reason:task?null:minutes<needed?'budget':'no_open_work',work:task?taskSpec(topic,task,data):null})
  }catch{return fail('offline',503)}
}
