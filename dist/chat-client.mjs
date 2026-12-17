// SPDX-License-Identifier: GPL-3.0-only
export const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
export function readIds(room,k){try{const ids=JSON.parse(localStorage.getItem('oe-chat-'+room+'-'+k)||'[]');return Array.isArray(ids)?ids:[]}catch{return []}}
export function rememberId(room,k,id){
  const list=new Set(readIds(room,k));list.add(id)
  localStorage.setItem('oe-chat-'+room+'-'+k,JSON.stringify([...list].slice(-150)))
}
function key(){
  let k=localStorage.getItem('oe-chat-key')
  if(!k){k=random(32);localStorage.setItem('oe-chat-key',k)}
  return k
}
export async function submitChat(room,data){
  const res=await fetch('api/v2/chat',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','X-Effort-Key':key()},
    body:JSON.stringify({...data,room,consent:true}),signal:AbortSignal.timeout(10000)})
  const out=await res.json()
  if(!res.ok)throw Error(out.error)
  if(data.op==='post'&&(!out.recorded||!/^[a-f0-9]{32}$/.test(out.id)))throw Error('unconfirmed')
  return out
}
