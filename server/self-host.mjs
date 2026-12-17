// SPDX-License-Identifier: GPL-3.0-only
// Node >=22.13. Put a TLS reverse proxy in front for a public installation.
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'
import {open} from './sqlite.mjs'
import {handle} from './community.mjs'
import {validate} from './catalogue.mjs'
const folder=new URL('../dist/',import.meta.url)
const files=new Set(readdirSync(folder,{recursive:true}).map(s=>s.replaceAll('\\','/')).filter(n=>/\.(html|css|mjs|json|svg|md)$/.test(n)))
const get=name=>readFileSync(new URL(name,folder))
const data=JSON.parse(get('api/v1/episodes.json')),projects=await validate()
const types={'.md':'text/markdown','.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml'}
const port=Number(process.env.PORT||8000),base=new URL(process.env.ORIGIN||'http://127.0.0.1:'+port)
const db=open(process.env.DATABASE||'open-effort.sqlite')
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,base)
    if(url.origin!==base.origin){res.writeHead(400);res.end();return}
    if(url.pathname.startsWith('/api/v2/')){
      const options={method:req.method,headers:req.headers}
      if(req.method==='POST'){options.body=req;options.duplex='half'}
      const reply=await handle(new Request(url,options),db,data,projects)
      res.writeHead(reply.status,Object.fromEntries(reply.headers))
      res.end(Buffer.from(await reply.arrayBuffer()))
      return
    }
    const name=url.pathname.slice(1)||'index.html'
    const file=files.has(name)?name:name+'.html'
    if(!['GET','HEAD'].includes(req.method)||!files.has(file)){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':types[extname(file)]+'; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
    res.end(req.method==='HEAD'?undefined:get(file))
  }catch{res.writeHead(400);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Open Effort · '+base.origin))
