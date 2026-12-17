// SPDX-License-Identifier: GPL-3.0-only
export function activity(rows,now=new Date()){
  const today=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())
  const starts=[today,today-(now.getUTCDay()+6)%7*86400000,Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)]
  const ids=new Set(),authors=new Set(),byPeriod=starts.map(()=>new Map())
  for(const row of rows){
    const t=Date.parse(row.when)
    if(!/^[a-f0-9]{40,64}$/.test(row.sha)||!Number.isFinite(t))throw Error('Missing history')
    if(row.merge||ids.has(row.sha)||t>=today+86400000)continue
    ids.add(row.sha)
    if(!row.who||!/^[a-z0-9_-]{1,60}$/i.test(row.who))continue
    const name=row.who.toLowerCase()
    authors.add(name)
    starts.forEach((start,i)=>{if(t>=start)byPeriod[i].set(name,(byPeriod[i].get(name)||0)+1)})
  }
  return {commits:ids.size,contributors:authors.size,badges:byPeriod.map(counts=>{
    const best=Math.max(0,...counts.values())
    return {commits:best,leaders:[...counts].filter(x=>x[1]===best).map(x=>x[0]).sort()}
  })}
}
export async function collect(repos,read){
  const blocks=await Promise.all(repos.map(async repo=>{
    const rows=[]
    for(let n=1;n<=10;n++){
      const path=repo+'/commits?per_page=100&page='+n
      const data=await read(path)
      if(!Array.isArray(data)||(!data.length&&n===1))throw Error('Missing history')
      rows.push(...data.map(x=>({sha:x.sha,when:x.commit?.committer?.date,merge:x.parents?.length>1,who:x.author?.type==='User'?x.author.login:null})))
      if(data.length<100)return rows
    }
    throw Error('Partial history')
  }))
  return blocks.flat()
}
