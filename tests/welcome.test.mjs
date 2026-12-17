// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {topics,sequence,prepare} from '../dist/welcome-core.mjs'
import {pathFor} from '../dist/portable-core.mjs'

const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8')
const projects=JSON.parse(await read('projects.json'))
const ids=items=>items.map(p=>p.id)
const today=new Date('2026-12-17T00:00:00Z')

test('every starter includes its own task and the complete reviewed guide',async()=>{
  assert.ok(projects.length>=5)
  for(const p of projects){
    const topic=topics[p.id]
    for(const key of ['interest','task','question'])assert.ok(topic[key].trim(),p.id+' '+key)
    const guide=await read(pathFor(p.id))
    const prompt=await prepare(p,guide)
    assert.equal(typeof prompt,'string')
    assert.ok(prompt.includes(guide),p.id)
    const request=prompt.replace(guide,'')
    assert.ok(request.includes(topic.task),p.id)
    assert.match(request,/private/i)
  }
})

test('a stale guide, another project’s guide or a changed question blocks the handoff',async()=>{
  const [first,second]=projects
  const guide=await read(pathFor(first.id))
  await assert.rejects(prepare(first,guide+' '))
  await assert.rejects(prepare(second,guide))
  await assert.rejects(prepare({...first,question:'Different?'},guide))
})

test('questions rotate once at midnight UTC without changing the catalogue',()=>{
  const before=structuredClone(projects)
  const first=sequence(projects,null,today)
  assert.notEqual(first,projects)
  assert.deepEqual(ids(first).sort(),ids(before).sort())
  assert.deepEqual(sequence(projects,null,new Date('2026-12-17T23:59:59Z')),first)
  assert.deepEqual(sequence(projects,null,new Date('2026-12-18T00:00:00Z')),[...first.slice(1),first[0]])
  assert.deepEqual(projects,before)
})

test('a preferred topic starts the sequence once and unrecognised topics are skipped',()=>{
  const input=[...projects,{id:'unknown'}]
  const before=structuredClone(input)
  for(const p of projects){
    const order=ids(sequence(input,p.id,today))
    assert.equal(order[0],p.id)
    assert.deepEqual(order.sort(),ids(projects).sort())
  }
  assert.deepEqual(sequence(input,'unknown',today),sequence(projects,null,today))
  assert.deepEqual(input,before)
})
