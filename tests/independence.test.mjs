// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,rm,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {candidate,validate} from '../server/catalogue.mjs'
import {checkGuide,verify,pathFor} from '../dist/portable-core.mjs'
import {activity,collect} from '../dist/activity-core.mjs'
const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8')
test('the site bundles the root guide and reviewed text of every listed project',async()=>{
  const projects=await validate()
  assert.ok(projects.length>=5)
  for(const p of projects){
    const text=await read(pathFor(p.id))
    assert.ok(await verify(p,text))
    await assert.rejects(verify(p,text+' '),/review required/)
    await assert.rejects(verify({...p,source:'javascript:void(0)'},text),/canonical/)
    await assert.rejects(verify({...p,question:'Replacement?'},text),/disagree/)
  }
})
test('new entries need a filled-in self-contained guide with one rule set',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'admission-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const md=await read('AGENTS.md'),path=join(dir,'AGENTS.md')
  const template=await read('AGENTS-template.md')
  assert.throws(()=>checkGuide(template))
  assert.throws(()=>checkGuide(md.replace('## Handoff','## Resume')))
  assert.throws(()=>checkGuide(md.replace('**5 minutes.**','5 minutes. Visit https://example.org')))
  assert.throws(()=>checkGuide(md.replace('**none**','account')))
  await writeFile(path,md)
  assert.equal(await candidate(dir),md)
  await writeFile(join(dir,'AI.md'),'Another rule set')
  await assert.rejects(candidate(dir),/Consolidate/)
  await rm(path)
  await symlink(join(dir,'AI.md'),path)
  await assert.rejects(candidate(dir),/regular file/)
})
test('UTC badges preserve ties, use Monday, deduplicate commits and skip merges',async()=>{
  const one=(id,who,when='2026-12-17T00:00:00Z')=>({sha:id.repeat(40),who,when})
  const rows=[one('1','Alex'),one('1','Alex'),one('2','sam'),one('3','alex','2026-12-14T00:00:00Z'),
    one('4','Sam','2026-12-13T23:59:59Z'),one('5',null),{...one('6','bot'),merge:true},
    one('7','other','2026-12-18T00:00:00Z')]
  const result=activity(rows,new Date('2026-12-17T15:00:00Z'))
  assert.equal(result.commits,5)
  assert.equal(result.contributors,2)
  assert.deepEqual(result.badges.map(x=>x.leaders),[['alex','sam'],['alex'],['alex','sam']])
  await assert.rejects(collect(['local'],async()=>[]),/Missing history/)
  assert.equal((await collect(['local'],async()=>[{sha:'1'.repeat(40),parents:[{}],commit:{committer:{date:'2026-12-17'}},author:{type:'Bot',login:'bot'}}]))[0].who,null)
})
