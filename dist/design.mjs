// SPDX-License-Identifier: GPL-3.0-only
// Keep the previews identical for the optional test and the public board.
export function preview(id,fr=false){
  const t=(en,f)=>fr?f:en
  const label=id==='A'?t('Start with a task','Une tâche'):t('Start with questions','Les questions')
  const inside=id==='A'?`<span class="minihead">${t('Have 3 minutes?','Vous avez 3 min ?')}</span><span class="miniline">${t('Does this programme mention a country?','Ce programme cite-t-il un pays ?')}</span><span class="minicta">${t('Check a source','Vérifier')}</span>`:
    `<span class="minihead">${t('What matters to you?','Quelle priorité ?')}</span><span class="minirow">${t('Who gets heard?','Qui a la parole ?')}</span><span class="minirow">${t('How do we vote?','Comment voter ?')}</span>`
  return `<span class="mini" aria-hidden="true"><span class="minibar"><img src="mark.svg" width="17" height="17" alt="">Open Effort</span><span class="minibody">${inside}</span></span><span class="optionname">${label}</span>`
}
export const designPrompt=(fr=false)=>fr?'Quel accueil préférez-vous ?':'Which homepage would you prefer?'
export const designOrder=()=>crypto.getRandomValues(new Uint8Array(1))[0]%2?'AB':'BA'
