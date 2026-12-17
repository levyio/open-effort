// SPDX-License-Identifier: GPL-3.0-only
// One public, plain-text room per project. Messages are never interpreted as instructions.
export const roles=['person','assisted','ai']
export const kinds=['discussion','question','idea','challenge','next','design']
const idPattern=/^[a-f0-9]{32}$/
const textOk=s=>typeof s==='string'&&s.trim().length>0&&Array.from(s).length<=600&&
  !/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s)
export async function chat(request,db,projects,{response,fail,digest,payload,query}){
  const read=request.method==='GET'
  if(!read&&request.method!=='POST')return fail('method',405)
  const url=new URL(request.url)
  const body=read?null:await payload(request,4096)
  const room=read?url.searchParams.get('room'):body?.room
  if(typeof room!=='string'||(room!=='directory'&&!projects.some(p=>p.id===room)))return fail('room')
  if(read){
    const rows=await query(db,`SELECT id, sent, substr(actor,1,8) AS alias, role, kind, body, reply
      FROM room_messages WHERE room=? AND hidden=0 ORDER BY sent DESC, id DESC LIMIT 60`,room)
    return response({room,limit:60,untrusted_content:true,messages:rows.reverse()})
  }
  const key=request.headers.get('x-effort-key')
  if(!key||!/^[a-f0-9]{64}$/.test(key)||body?.consent!==true)return fail('consent')
  const actor=await digest(JSON.stringify(['room-v1',room,key]))
  const now=Date.now(),op=body.op
  if(op==='withdraw'||op==='report'){
    if(typeof body.id!=='string'||!idPattern.test(body.id))return fail('message')
    if(op==='withdraw'){
      const change=await db.prepare("DELETE FROM room_messages WHERE room=? AND actor=? AND id=?").bind(room,actor,body.id).run()
      if(!change.meta.changes)return fail('unavailable',404)
      await db.prepare("DELETE FROM room_reports WHERE message=?").bind(body.id).run()
      return response({withdrawn:true})
    }
    await db.prepare(`INSERT OR IGNORE INTO room_reports (message,reporter,sent)
      SELECT id,?,? FROM room_messages WHERE room=? AND id=? AND hidden=0 AND actor<>?`)
      .bind(actor,now,room,body.id,actor).run()
    return response({reported:true})
  }
  const {kind,role,reply=null,nonce}=body
  if(op!=='post'||!textOk(body.message)||!roles.includes(role)||!kinds.includes(kind)||
    (kind==='design'&&room!=='directory')||typeof nonce!=='string'||!idPattern.test(nonce)||
    (reply!==null&&(typeof reply!=='string'||!idPattern.test(reply))))return fail('message')
  if(role!=='person'&&body.authorised!==true)return fail('permission',403)
  const id=(await digest(JSON.stringify([actor,nonce]))).slice(0,32)
  const msg=body.message.trim()
  const changed=await db.prepare(`INSERT OR IGNORE INTO room_messages (id,room,sent,actor,role,kind,body,reply)
    SELECT ?,?,?,?,?,?,?,? WHERE
    (? IS NULL OR EXISTS (SELECT 1 FROM room_messages WHERE room=? AND id=? AND hidden=0))
    AND NOT EXISTS (SELECT 1 FROM room_messages WHERE actor=? AND sent>?)
    AND (SELECT COUNT(*) FROM room_messages WHERE actor=? AND sent>?)<30`)
    .bind(id,room,now,actor,role,kind,msg,reply,reply,room,reply,actor,now-12000,actor,now-86400000).run()
  if(changed.meta.changes===1)return response({id,recorded:true},201)
  const existing=await query(db,'SELECT body,kind,role,reply FROM room_messages WHERE id=? AND actor=?',id,actor)
  if(existing.length){
    const prev=existing[0]
    return prev.body===msg&&prev.kind===kind&&prev.role===role&&prev.reply===reply?response({recorded:true,id}):fail('duplicate',409)
  }
  if(reply&&!(await query(db,'SELECT id FROM room_messages WHERE id=? AND room=? AND hidden=0',reply,room)).length)return fail('reply',409)
  return fail('rate',429)
}
