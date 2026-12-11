import { WF_ITEMS } from '../src/content/wordFormation'
import { writeFileSync } from 'node:fs'
writeFileSync(process.argv[2], JSON.stringify(WF_ITEMS.filter(i=>i.sentence.split('___').length===2).map(i=>({id:i.id, sentence:i.sentence}))))
