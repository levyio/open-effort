// SPDX-License-Identifier: GPL-3.0-only
export const sections=['Question','Starting thesis','Independence','Participation','One offline step','Work map','Coordination','Handoff','Review','Discussion and credit','Optional tools']
export const pathFor=id=>id==='directory'?'AGENTS.md':'guides/'+id+'/AGENTS.md'
export const section=(text,name)=>text.split('## '+name+'\n')[1]?.split('\n## ')[0]?.trim()
export async function checksum(text){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,'0')).join('')
}
export function checkGuide(text){
  if(typeof text!=='string'||text.length>64000||text.includes('\0'))throw Error('Use a short UTF-8 guide')
  text=text.replaceAll('\r\n','\n')
  for(const name of sections){
    if(!section(text,name)||text.split('## '+name+'\n').length!==2)throw Error('Missing or repeated section · '+name)
  }
  if(!section(text,'Question').endsWith('?')||!section(text,'Independence').includes('**none**')||
    !/offline/i.test(section(text,'Independence'))||!['just read','once','schedule'].every(x=>section(text,'Participation').toLowerCase().includes(x))||
    !/next step/i.test(section(text,'Handoff'))||!/\d+ min/.test(section(text,'One offline step'))||
    /https?:\/\/|www\./i.test(section(text,'One offline step'))||/\[(?:Project title|A provisional|Include all inputs|One question|Task ID|Specify open|List optional|Add safeguards)/.test(text))
    throw Error('Complete the offline task, consent, independence and handoff requirements')
  return text
}
export async function verify(project,guide){
  if(project.source!==undefined&&(!project.source||publicSource(project.source)!==project.source))throw Error('Use a canonical HTTPS project source')
  if(!/^[a-z0-9][a-z0-9-]*$/.test(project.id)||project.id==='directory')throw Error('Invalid project id')
  if(!/^[a-f0-9]{64}$/.test(project.guide_sha256)||await checksum(guide)!==project.guide_sha256)
    throw Error('Guide changed · review required')
  const md=checkGuide(guide)
  if(section(md,'Question')!==project.question||section(md,'Starting thesis')!==project.thesis)
    throw Error('Guide and catalogue disagree · '+project.id)
  return md
}
export async function localRead(path){
  const res=await fetch(path,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)})
  if(!res.ok)throw Error('Missing '+path)
  return res.text()
}
export async function catalogue(read=localRead){
  const jobs=JSON.parse(await read('projects.json'))
  if(!Array.isArray(jobs)||!jobs.length||new Set(jobs.map(x=>x.id)).size!==jobs.length)throw Error('Invalid catalogue')
  return Promise.all(jobs.map(async p=>{
    if(!/^[a-z0-9][a-z0-9-]*$/.test(p.id))throw Error('Invalid id')
    await verify(p,await read(pathFor(p.id)))
    return p
  }))
}
export async function instance(){
  try{return JSON.parse(await localRead('instance.json'))}catch{return {github:false,temporary:false}}
}
export function publicSource(value){
  try{
    const url=new URL(value)
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname==='/')return ''
    return url.href.replace(/\/$/,'')
  }catch{return ''}
}
