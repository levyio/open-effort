// SPDX-License-Identifier: GPL-3.0-only
import {DatabaseSync} from 'node:sqlite'
const [op='list',id]=process.argv.slice(2)
const db=new DatabaseSync(process.env.DATABASE||'open-effort.sqlite')
if(op==='list'){
  const items=db.prepare('SELECT m.id,m.room,m.kind,m.role,m.body,m.hidden,COUNT(*) AS reports FROM room_reports r JOIN room_messages m ON m.id=r.message GROUP BY m.id ORDER BY reports DESC LIMIT 100').all()
  console.log(JSON.stringify(items,null,2))
}else if(['hide','restore'].includes(op)&&/^[a-f0-9]{32}$/.test(id)){
  const result=db.prepare('UPDATE room_messages SET hidden=? WHERE id=?').run(Number(op==='hide'),id)
  console.log('Rows affected',result.changes)
}else{console.error('Expected list, hide ID or restore ID');process.exitCode=1}
db.close()
