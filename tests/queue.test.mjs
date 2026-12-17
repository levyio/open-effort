// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readMap,projectReport,report,markdown,directory,pages} from '../dist/queue.mjs'
const catalog=JSON.parse(readFileSync(new URL('../dist/projects.json',import.meta.url)))
const project=catalog[0]
const row=(p,n,title='Check the result')=>'| [#'+n+'](https://github.com/'+p.repo+'/issues/'+n+') | evidence | 15 | '+title+' |'
const map=text=>({content:Buffer.from(text).toString('base64'),encoding:'base64',sha:'1'.repeat(40)})
const guide=p=>map(readFileSync(new URL('../dist/guides/'+p.id+'/AGENTS.md',import.meta.url),'utf8'))
const branch={commit:{sha:"2".repeat(40)}}
const issue=n=>({number:n,state:'open',assignees:[],labels:[],comments:0})
test('live maps must be valid and point to the listed repository',()=>{
  const r=row(project,9,'Vérifier')
  assert.deepEqual(readMap(r,project.repo),[[9,'evidence',15,'Vérifier']])
  for(const text of ['none',r+'\n'+r,r.replace('#9','#8'),r.replace('15','0'),row(directory,1)])assert.throws(()=>readMap(text,project.repo))
  assert.deepEqual(readMap('<!-- empty-queue -->',project.repo),[])
  const local=readFileSync(new URL('../PROGRESS.md',import.meta.url),'utf8')
  assert.deepEqual(readMap(local,directory.repo),directory.tasks)
})
test('current data supersedes cached tasks and recognises claims, open reviews and closures',async()=>{
  const md=[7,8,9,10,11,12].map(n=>row(project,n)).join('\n')
  const claim={body:'/claim\nMy test',updated_at:new Date().toISOString(),id:1,user:{id:5}}
  const response=await projectReport(project,async path=>{
    if(path.endsWith("/branches/main"))return branch
    if(path.includes('/contents/AGENTS.md'))return guide(project)
    if(path.includes('/contents/'))return map(md)
    if(path.includes('/comments'))return [claim]
    return [issue(7),{...issue(8),comments:1},issue(9),{...issue(10),state:'closed'},
      {...issue(11),labels:[{name:'blocked'}]},{number:33,pull_request:{},state:'open',title:'Refs #9'}]
  })
  assert.deepEqual(response.tasks.map(t=>t.state),['Open','Claimed','In review','Closed','On hold','Unverified'])
})
test('unavailable maps, comment failures and missing tasks do not return availability',async()=>{
  const data=await report(catalog,async()=>{throw Error('offline')})
  assert.equal(data.complete,false)
  assert.equal(data.counts.Open,0)
  assert.equal(data.counts.Unverified,[...catalog,directory].flatMap(p=>p.tasks).length)
  assert.match(markdown(data),/Partial report/)
  const comments=await projectReport(project,async path=>{
    if(path.endsWith("/branches/main"))return branch
    if(path.includes('/contents/AGENTS.md'))return guide(project)
    if(path.includes('contents/'))return map(row(project,7))
    if(path.includes('comments'))throw Error()
    return [{...issue(7),comments:1}]
  })
  assert.equal(comments.tasks[0].state,'Unverified')
})
test('parallel work stays outside the ordinary claims queue',async()=>{
  const demo=catalog.find(p=>p.id==='democracy')
  const response=await projectReport(demo,async path=>path.endsWith('/branches/main')?branch:path.includes('/contents/AGENTS.md')?guide(demo):path.includes('contents/')?
    map(row(demo,1)+'\n[Compute](https://github.com/'+demo.repo+'/issues/5)'):[issue(1),issue(5)])
  assert.deepEqual(response.tasks.map(t=>t.state),['Open','Parallel batches'])
})
test('paginated data includes later results and fails closed on overly long lists',async()=>{
  const result=await pages('test?ok=1',async path=>path.endsWith('&page=1')?Array(100).fill(1):[2])
  assert.equal(result.length,101)
  assert.equal(result[100],2)
  await assert.rejects(pages('test',async()=>Array(100).fill(1)))
})
test('the map is read at the advertised commit and a missing revision stops matching',async()=>{
  const requested=[]
  const result=await projectReport(project,async path=>{
    requested.push(path)
    if(path.endsWith('/branches/main'))return branch
    if(path.includes('/contents/AGENTS.md'))return guide(project)
    if(path.includes('/contents/'))return map(row(project,7))
    return [issue(7)]
  })
  assert.equal(requested[1],project.repo+'/contents/PROGRESS.md?ref='+branch.commit.sha)
  assert.equal(result.revision,branch.commit.sha)
  const missing=await projectReport(project,async()=>({commit:{sha:'wrong'}}))
  assert.equal(missing.revision,null)
  assert.ok(missing.tasks.every(t=>t.state==='Unverified'))
})
