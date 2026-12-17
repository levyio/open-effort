// SPDX-License-Identifier: GPL-3.0-only
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
export function open(file=':memory:'){
  const db=new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=5000')
  if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='contributions'").get()){
    db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
  }
  if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='room_messages'").get()){
    db.exec('BEGIN IMMEDIATE')
    try{
      db.exec(readFileSync(new URL('./community-update.sql',import.meta.url),'utf8'))
      db.exec('COMMIT')
    }catch(error){db.exec('ROLLBACK');db.close();throw error}
  }
  return {
    close:()=>db.close(),
    prepare:sql=>({bind(...params){
      const stmt=db.prepare(sql)
      return {run:async()=>({meta:stmt.run(...params)}),all:async()=>({results:stmt.all(...params)})}
    }})
  }
}
