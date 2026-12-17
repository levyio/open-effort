// SPDX-License-Identifier: GPL-3.0-only
import {readFile} from 'node:fs/promises'
import {report,markdown} from './dist/queue.mjs'
const catalog=JSON.parse(await readFile(new URL('./dist/projects.json', import.meta.url),'utf8'))
const summary=await report(catalog)
process.stdout.write(process.argv.includes('--markdown')?markdown(summary):JSON.stringify(summary,null,2)+'\n')
if(!summary.complete)process.exitCode=2
