// SPDX-License-Identifier: GPL-3.0-only
// All sample preferences and tasks in these tests are fictional and local.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {selectUnit,orderedChoices,makePlan} from '../dist/join-core.mjs'
import {preview,designPrompt,designOrder} from '../dist/design.mjs'
import {chooseTask,designTest} from '../server/community.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../dist/'+name,import.meta.url)))
const plan={site:'https://example.org',scope:'pilot',topic:'The West',minutes:5,cadence:'once',day:'Monday',hour:'08:15',zone:'Europe/Paris',level:'check',lang:'en'}
test('the browser and task API favour second checks and skip busy or finished work',()=>{
  const units=[
    {task:'1',state:'aligned',reports:2},{task:'2',state:'empty',reports:0},
    {task:'3',state:'waiting',reports:1},{task:'4',state:'unclear',reports:2},
    {task:'5',state:'disputed',reports:3},{task:'6',state:'correction',reports:2}]
  for(const [known,expected] of [[[],'3'],[['3'],'2'],[['3','2'],'4'],[['3','2','4'],null]]){
    assert.equal(selectUnit(units,known),expected)
    assert.equal(chooseTask(units,known),expected)
  }
  assert.equal(selectUnit(units,['3'],'2'),'4')
})
test('priority views preserve separate dimensions and rotate equal counts',()=>{
  const projects=[{id:'a'},{id:'b'},{id:'c'}]
  const choices=[{id:'a',urgent:1,overlooked:2},{id:'b',urgent:1,overlooked:1},{id:'c',urgent:2,overlooked:0}]
  const order=(key,day)=>orderedChoices(projects,choices,key,new Date(day*86400000)).map(p=>p.id)
  assert.deepEqual(order('urgent',0),['c','a','b'])
  assert.deepEqual(order('urgent',1),['c','b','a'])
  assert.deepEqual(order('overlooked',1),['a','b','c'])
  assert.throws(()=>order('lasting',0))
  assert.throws(()=>order('made-up',0))
})
test('a one-off plan is read-only and carries no schedule or payment',()=>{
  const p=makePlan(plan)
  assert.equal(new URL(p.discovery).searchParams.get('topic'),plan.topic)
  assert.equal(p.minutes_per_run,5)
  assert.equal(p.public_write,false)
  assert.equal(p.spend,0)
  assert.equal(p.max_tasks,1)
  assert.equal(p.time_zone,null)
  assert.equal(p.local_time,null)
  assert.match(p.prompt,/Do not schedule anything/)
  assert.match(p.prompt,/Only recommend/)
  for(const invalid of [{minutes:0},{minutes:90},{level:'publish'},{cadence:'hourly'}])
    assert.throws(()=>makePlan({...plan,...invalid}))
})
test('a proposed recurring contribution carries a local time and requires confirmation',()=>{
  const p=makePlan({...plan,cadence:'weekly',scope:'directory',level:'draft',lang:'fr'})
  assert.equal(p.discovery,plan.site+'/open-effort.json')
  assert.equal(p.day,plan.day)
  assert.equal(p.time_zone,plan.zone)
  assert.match(p.prompt,/Confirm my choices/)
  assert.match(p.prompt,/private draft/)
  assert.match(p.prompt,/French/)
  assert.equal(p.public_write,false)
})
test('the live design comparison maps to an open proposal with no automatic authority',()=>{
  const board=read('decisions.json'),rules=read('open-effort.json')
  assert.equal(board.review,'On request')
  assert.match(board.authority,/Founder/)
  assert.equal(rules.default,'read')
  assert.equal(rules.scheduling.enabled_by_default,false)
  assert.equal(rules.limits.no_automated_votes,true)
  const item=board.items.find(d=>d.id===designTest)
  assert.equal(item.status,'proposed')
  assert.ok(!board.history.some(r=>r.id===item.id))
  assert.deepEqual(item.choices.slice(0,2).map(([key])=>key),['A','B'])
  for(const lang of [false,true]){
    assert.ok(designPrompt(lang).includes('?'))
    assert.notEqual(preview('A',lang),preview('B',lang))
    assert.ok(['AB','BA'].includes(designOrder()))
  }
})
