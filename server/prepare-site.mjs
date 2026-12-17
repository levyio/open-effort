// SPDX-License-Identifier: GPL-3.0-only
// For the hosted Worker build. Static mirrors only need dist/.
import {readFile,mkdir,writeFile,readdir,cp} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {validate} from './catalogue.mjs'
await validate()
const from=new URL('../dist/',import.meta.url),root=resolve(process.argv[2]),folder=join(root,'community')
await mkdir(folder,{recursive:true})
await cp(from,join(root,'public'),{recursive:true})
await cp(new URL('./community.mjs',import.meta.url),join(folder,'community.mjs'))
await cp(new URL('./rooms.mjs',import.meta.url),join(folder,'rooms.mjs'))
await writeFile(join(root,'public','instance.json'),JSON.stringify({github:process.argv.includes('--github'),temporary:true}))
const read=name=>readFile(new URL(name,from),'utf8')
const pages={}
for(const name of await readdir(from))if(name.endsWith('.html'))pages[name.slice(0,-5)]=await read(name)
await writeFile(join(folder,'pages.mjs'),'const pages='+JSON.stringify(pages)+'\n'+`export function page(name){
  return Object.hasOwn(pages,name)?new Response(pages[name],{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer'}}):new Response('Page not found',{status:404})
}`)
await writeFile(join(folder,'resources.mjs'),'export const data='+await read('api/v1/episodes.json')+'\nexport const projects='+await read('projects.json')+'\n')
console.log(Object.keys(pages).join(', ')+' ready')
