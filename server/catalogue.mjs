// SPDX-License-Identifier: GPL-3.0-only
import {readFile,lstat,readdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {checkGuide,verify,catalogue,checksum} from '../dist/portable-core.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=async file=>{if(!(await lstat(file)).isFile())throw Error('Expected regular file · '+file);return readFile(file,'utf8')}
export async function candidate(folder){
  const text=await read(join(folder,'AGENTS.md'))
  checkGuide(text)
  const files=await readdir(folder)
  for(const name of ['.github','.cursor','.claude','.gemini']){
    if(files.includes(name)){
      const sub=join(folder,name)
      if((await lstat(sub)).isDirectory())files.push(...(await readdir(sub)).map(x=>name+'/'+x))
    }
  }
  if(files.some(x=>/^(?:claude\.md|gemini\.md|ai\.md|\.cursorrules|\.github\/copilot-instructions\.md|\.cursor\/rules|\.claude\/claude\.md|\.gemini\/gemini\.md)$/i.test(x)))throw Error('Consolidate assistant rules in AGENTS.md')
  return text
}
export async function validate(siblings){
  const md=await candidate(root)
  const get=path=>read(join(root,'dist',path))
  if(md!==await get('AGENTS.md'))throw Error('Directory guide copy is stale')
  const projects=await catalogue(get)
  for(const p of projects){
    if(!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(p.repo))throw Error('Invalid source id')
    if(siblings)await verify(p,await candidate(join(siblings,p.repo.split('/')[1])))
  }
  return projects
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  if(process.argv[2]==='--candidate'){
    const text=await candidate(resolve(process.argv[3]))
    console.log('Structural checks passed. Human review still required.\nSHA-256 '+await checksum(text))
  }else{
    const projects=await validate(process.argv[2]==='--siblings'?resolve(process.argv[3]):undefined)
    console.log('Portable guides checked · '+(projects.length+1))
  }
}
