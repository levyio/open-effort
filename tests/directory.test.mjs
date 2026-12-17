// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {slug,rank,request,held,status,compare,majority,compute,tally,line,SIZE,BLOCKS} from '../dist/core.mjs'
const projects=JSON.parse(readFileSync(new URL('../dist/projects.json',import.meta.url)))
test('curated links and unique tasks',()=>{
  for(const key of ['ballot','id','repo'])assert.equal(new Set(projects.map(p=>p[key])).size,projects.length)
  for(const p of projects){
    assert.match(p.id,/^[a-z0-9-]+$/)
    assert.equal(slug(p.repo),p.repo)
    assert.equal(p.question.at(-1),'?')
    assert.ok(p.thesis && p.benefit && p.tasks.length)
    assert.equal(new Set(p.tasks.map(t=>t[0])).size,p.tasks.length)
    for(const [id,area,time,title] of p.tasks)assert.ok(Number.isInteger(id)&&id>0&&/^[a-z-]+$/.test(area)&&Number.isInteger(time)&&time>0&&title)
  }
})
test('nominations accept only GitHub project roots',()=>{
  assert.equal(slug('https://github.com/example/project/'),'example/project')
  for(const bad of ['https://example.com/o/r','name/a/b','user/..','owner/thing?a=123','http://github.com/a/b','git@host:x/y'])assert.equal(slug(bad),'')
})
test('higher support first, tied entries rotate, missing counts never become zero',()=>{
  const data=[{ballot:1},{ballot:2},{ballot:3}]
  assert.deepEqual(rank(data,{1:0,2:2,3:2},'votes',new Date(0)).map(x=>x.ballot),[2,3,1])
  assert.deepEqual(rank(data,{1:0,2:2,3:2},'votes',new Date(2*86400000)).map(x=>x.ballot),[3,2,1])
  assert.deepEqual(rank(data,{2:12},'votes',new Date(0)),data)
})
test('assistant request preserves time cap, opt-in and boundaries',()=>{
  assert.match(request(null,10,'language','schedule','weekly',true),/weekly.*10 minutes.*Recommend one task/)
  assert.match(request(projects[0],15,'any','once'),/Do not schedule.*15 minutes.*private draft/)
})
test('active reservations, expiry and reviews',()=>{
  const now=Date.parse('2026-12-17T00:00:00Z')
  const claim={id:1,user:{id:3},body:'/claim',updated_at:'2026-12-16T00:00:00Z'}
  assert.ok(held([claim],now))
  assert.ok(!held([claim],now+86400000))
  assert.ok(held([claim,{...claim,id:2,user:{id:4},body:'/release'}],now))
  assert.ok(!held([claim,{...claim,id:2,body:'/release'}],now))
  const item={state:'open',assignees:[],labels:[],comments:0}
  assert.equal(status(item,1,[{title:'Refs #1'}],'a/b'),'In review')
  assert.equal(status(item,1,[{title:'Refs #10'}],'a/b'),'Open')
  assert.equal(status({...item,comments:1},1,[],'a/b'),'Unverified')
  assert.equal(status({...item,state:'closed'},1,[],'a/b'),'Closed')
})
test('a strict majority excludes ties',()=>{
  assert.equal(majority(50,100),false)
  assert.equal(majority(51,100),true)
  assert.equal(majority(4,7),true)
  assert.throws(()=>majority(3,0))
})
test('two benchmarks reverse the sign',()=>{
  const [v,a,b]=compare(30,100,20,45)
  assert.equal(v-a,10)
  assert.equal(v-b,-15)
  for(const input of [[1,0,20,50],[2,1,1,1],[0,2,-1,0],[0,5,NaN,0]])assert.equal(compare(...input),null)
})
test('all batches together cover each profile once',()=>{
  assert.equal(BLOCKS*SIZE,6**9)
  assert.throws(()=>compute(0))
  assert.throws(()=>compute(1.5))
  assert.throws(()=>compute(217))
  for(let i=1;i<=BLOCKS;i++){
    const r=compute(i)
    assert.equal(r.same+r.different+r.tied,SIZE)
  }
})
test('a separate implementation reproduces two blocks',()=>{
  for(const block of [1,27]){
    const independent={block,same:0,different:0,tied:0}
    const chars=['ABC','ACB','BAC','BCA','CAB','CBA']
    for(let i=(block-1)*SIZE;i<block*SIZE;i++){
      const rows=Array.from(i.toString(6).padStart(9,'0'),v=>chars[v])
      const pick=weights=>{
        const scores=[...'ABC'].map(c=>rows.reduce((s,row)=>s+weights[row.indexOf(c)],0))
        const max=Math.max(...scores)
        return scores.filter(s=>s===max).length===1?scores.indexOf(max):-1
      }
      const a=pick([1,0,0]),b=pick([2,1,0])
      independent[a<0||b<0?'tied':a===b?'same':'different']++
    }
    assert.deepEqual(compute(block),independent)
  }
})
test('two separate accounts must agree and disagreement remains visible',()=>{
  const entry=(id,body=line(compute(1)))=>({user:{type:'User',id},body})
  assert.deepEqual(tally([entry(1),entry(1)]).partial,[1])
  assert.deepEqual(tally([entry(1),entry(2)]).done,[1])
  assert.deepEqual(tally([entry(1),entry(2,'OE1 1 0 0 46656')]).conflicts,[1])
  assert.deepEqual(tally([entry(1,'OE1 1 12 4 3')]).partial,[])
})
