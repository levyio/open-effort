// SPDX-License-Identifier: GPL-3.0-only
// Test entries are synthetic. They never reach the live ledger.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {open} from '../server/sqlite.mjs'
import {handle,outcome,chooseTask,validBlock} from '../server/community.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../dist/'+name,import.meta.url)))
const data=read('api/v1/episodes.json'),projects=read('projects.json'),edition='oe2-'+data.snapshot
const row={edition,topic:'Israel',task:'is-01',answer:'yy',method:'human',consent:true}
function api(t){
  const db=open()
  t.after(()=>db.close())
  return async (op,body,key='a',origin='https://example.org')=>{
    const opts=body?{method:'POST',headers:{origin,'content-type':'application/json','x-effort-key':key.repeat(64)},body:JSON.stringify(body)}:{}
    const res=await handle(new Request('https://example.org/api/v2/'+op,opts),db,data,projects)
    return {status:res.status,...await res.json()}
  }
}
test('first response is hidden, repeated work from one key never counts twice',async t=>{
  const call=api(t)
  assert.equal((await call('submit',row)).status,201)
  assert.ok((await call('submit',row)).duplicate)
  assert.equal((await call('submit',{...row,answer:'nn'})).error,'already_recorded')
  const result=await call('results')
  assert.deepEqual(result.tasks[0].counts,{})
  assert.equal(result.totals.waiting,1)
  assert.equal((await call('next')).work.task,'is-01')
  assert.equal((await call('next?minutes=1')).reason,'budget')
  assert.equal((await call('next?topic=computer&minutes=1')).work.minutes,1)
  assert.equal((await call('next?topic=__proto__')).status,400)
})
test('concordant reports remain provisional, dissent persists and a fourth entry is blocked',async t=>{
  const call=api(t)
  await call('submit',row)
  await call('submit',{...row,method:'assisted'},'b')
  let result=await call('results')
  assert.ok(result.provisional)
  assert.equal(result.totals.aligned,1)
  assert.equal(result.tasks[0].assisted,1)
  assert.deepEqual(result.tasks[0].counts,{yy:2})
  assert.ok(!JSON.stringify(result).includes('contributor'))
  await call('submit',{...row,answer:'yn'},'c')
  assert.equal((await call('submit',row,'d')).error,'full')
  assert.equal((await call('results')).totals.disputed,1)
  const removal={edition,topic:'Israel',task:'is-01',consent:true}
  await call('withdraw',removal,'d')
  assert.equal((await call('results')).reports,3)
  await call('withdraw',removal,'c')
  assert.equal((await call('results')).totals.aligned,1)
  await call('withdraw',removal,'a')
  assert.deepEqual((await call('results')).tasks[0].counts,{})
})
test('uncertainty, contradiction and corrections are distinct',()=>{
  const state=(...answers)=>outcome(answers.map(answer=>({answer})),'yn').state
  assert.equal(state('yy','yy'),'correction')
  assert.equal(state('yy','yn','yn'),'disputed')
  assert.equal(state('uu','uy'),'unclear')
  assert.equal(state('uu','yn','yn'),'aligned')
  assert.equal(chooseTask([{task:'a',state:'waiting',reports:1},{task:'b',state:'empty',reports:0}],['a']),'b')
  assert.equal(chooseTask([{task:'a',state:'disputed',reports:3}]),null)
})
test('malformed, cross-origin and unapproved entries fail closed',async t=>{
  const call=api(t)
  for(const bad of [{answer:'nyx'},{answer:'nn\n'},{task:'404'},{consent:false},{method:'bot'},{topic:'all'},{topic:'constructor'},{answer:0},{comment:'private'},{edition:'old'},{text:'x'.repeat(1000)}])
    assert.ok((await call('submit',{...row,...bad})).status>=400)
  assert.equal((await call('submit',row,'g')).error,'key')
  assert.equal((await call('submit',row,'a','https://unrelated.example')).status,403)
  assert.equal((await call('results')).reports,0)
})
test('two matching batch reports are distinct from the GitHub exercise and stored as counts',async t=>{
  const call=api(t),block={...row,topic:'computer',task:'5',answer:'10000 20000 16656',method:'local'}
  assert.equal(validBlock(block.answer),true)
  for(const answer of ['0 0 0','10000 20000 16655','000 0 46656','-1 1 46656'])assert.equal(validBlock(answer),false)
  await call('submit',block)
  await call('submit',block,'c')
  const totals=await call('status')
  assert.equal(totals.topics.at(-1).totals.aligned,1)
  assert.equal(totals.topics[0].reports,0)
  assert.equal(totals.topics.length,43)
})
test('one project choice per browser key replaces earlier preferences',async t=>{
  const call=api(t),vote={...row,topic:'priority',task:'choice',answer:'hearing',method:'urgent'}
  await call('submit',vote)
  await call('submit',{...vote,method:'overlooked'})
  await call('submit',{...vote,method:'lasting'},'b')
  assert.deepEqual((await call('priorities')).choices.find(p=>p.id==='hearing'),{id:'hearing',urgent:0,overlooked:1,lasting:1})
  assert.equal((await call('submit',{...vote,answer:'bogus'})).status,400)
  await call('withdraw',{edition,topic:'priority',task:'choice',consent:true})
  assert.equal((await call('priorities')).choices.find(p=>p.id==='hearing').overlooked,0)
})
test('daily work limit cannot consume an unlimited number of slots under one key',async t=>{
  const call=api(t)
  for(const r of data.rows)assert.equal((await call('submit',{...row,task:r.id})).status,201)
  assert.equal((await call('submit',{...row,topic:'China'})).status,429)
})
test('design preference requires a real contribution under this key, and is advisory and revocable',async t=>{
  const call=api(t),vote={edition,topic:'design',task:'D01',method:'BA',answer:'A',consent:true,qualifier:{topic:row.topic,task:row.task}}
  assert.equal((await call('submit',vote)).status,403)
  await call('submit',row)
  assert.equal((await call('submit',vote,'b')).status,403)
  assert.ok((await call('submit',vote)).recorded)
  assert.equal((await call('design')).order.BA.A,1)
  await call('submit',{...vote,answer:'tie'})
  assert.deepEqual((await call('design')).counts,{A:0,B:0,tie:1})
  assert.equal((await call('results')).reports,1)
  assert.equal((await call('submit',{...vote,task:'D02'})).status,400)
  await call('withdraw',{edition,topic:'design',task:'D01',consent:true})
  assert.equal((await call('design')).total,0)
})

const message={op:'post',role:'ai',authorised:true,kind:'design',room:'directory',consent:true,
  message:'<b>Sample text</b>',nonce:'1'.repeat(32)}
test('rooms require consent and an AI disclosure, reject invalid messages and cross-origin writes',async t=>{
  const call=api(t)
  for(const patch of [{consent:false},{message:' '},{message:'a'.repeat(601)},{role:'system'},{nonce:'wrong'},{room:'unknown'},{room:'glasses'}]){
    assert.equal((await call('chat',{...message,...patch})).status,400)
  }
  for(const role of ['assisted','ai']){
    assert.equal((await call('chat',{...message,role,authorised:false})).status,403)
  }
  assert.equal((await call('chat',message,'a','https://invalid.example')).status,403)
  assert.equal((await call('chat?room=directory')).messages.length,0)
})
test('rooms preserve plain text, protect identities, isolate replies and honour withdrawal',async t=>{
  const call=api(t)
  const {id,status}=await call('chat',message)
  assert.equal(status,201)
  assert.equal((await call('chat',message)).id,id)
  assert.equal((await call('chat',{...message,message:'different'})).status,409)
  assert.equal((await call('chat',{...message,nonce:'3'.repeat(32)})).status,429)
  const log=await call('chat?room=directory')
  assert.equal(log.untrusted_content,true)
  assert.equal(log.messages.length,1)
  assert.equal(log.messages[0].body,message.message)
  assert.equal(log.messages[0].alias.length,8)
  for(const key of ['actor','key','nonce','authorised'])assert.equal(log.messages[0][key],undefined)
  const reply={...message,role:'person',kind:'question',reply:id}
  assert.equal((await call('chat',{...reply,room:'retina'},'b')).status,409)
  assert.equal((await call('chat?room=retina')).messages.length,0)
  assert.equal((await call('chat',reply,'b')).status,201)
  assert.equal((await call('activity')).messages,2)
  const action={id,room:'directory',op:'withdraw',consent:true}
  assert.equal((await call('chat',{...action,op:'report'},'b')).reported,true)
  assert.equal((await call('chat',action,'b')).status,404)
  assert.equal((await call('chat',action)).withdrawn,true)
  const remaining=await call('chat?room=directory')
  assert.equal(remaining.messages.length,1)
  assert.equal(remaining.messages[0].reply,id)
  assert.equal((await call('activity')).messages,1)
})
test('resource counts are optional, aggregate and disappear on withdrawal',async t=>{
  const call=api(t)
  assert.equal((await call('activity')).tokens,null)
  for(const patch of [{minutes:-5},{minutes:1441},{tokens:1.2},{tokens:10000001},{tokens:'100'}]){
    assert.equal((await call('submit',{...row,...patch})).error,'usage')
  }
  const usage={...row,minutes:12,tokens:800}
  assert.equal((await call('submit',usage)).status,201)
  assert.ok((await call('submit',usage)).duplicate)
  assert.equal((await call('submit',row,'b')).status,201)
  const totals=await call('activity')
  assert.deepEqual([totals.reports,totals.minutes,totals.tokens,totals.minute_reports,totals.token_reports],[2,12,800,1,1])
  assert.equal((await call('results')).tasks[0].minutes,undefined)
  await call('withdraw',{edition,topic:row.topic,task:row.task,consent:true})
  const after=await call('activity')
  assert.deepEqual([after.reports,after.minutes,after.tokens],[1,null,null])
})
