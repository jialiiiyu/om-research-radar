import {mkdir,writeFile,rename} from 'node:fs/promises';
import {journals,fetchArchivePage,mergePapers} from './sources.mjs';

const output = new URL('./catalog/',import.meta.url);
await mkdir(output,{recursive:true});
const manifest = {};
const results = await Promise.allSettled(Object.keys(journals).map(async source=>{
  let scanned = 0;
  const batches = [];
  while (true) {
    const page = await fetchArchivePage(source,scanned);
    if (!batches.length) console.log(source,'scanning',page.total,'journal records');
    scanned += page.scanned;
    batches.push(page.papers);
    if (!page.scanned || scanned>=page.total) break;
    if (scanned>=10000) throw Error(source+' exceeded the historical offset limit');
  }
  const papers = mergePapers(...batches).sort((a,b)=>b.date.localeCompare(a.date));
  if (!papers.length) throw Error(source+' returned no papers');
  const file = journals[source]+'.json';
  await writeFile(new URL(file+'.tmp',output),JSON.stringify(papers));
  await rename(new URL(file+'.tmp',output),new URL(file,output));
  manifest[source] = {file,count:papers.length};
  console.log(source,papers.length,'OM records from',scanned,'journal records');
}));
const errors = results.filter(result=>result.status==='rejected');
if (errors.length) throw new AggregateError(errors.map(result=>result.reason),'Incomplete historical catalog');
const ordered = Object.fromEntries(Object.keys(journals).map(source=>[source,manifest[source]]));
await writeFile(new URL('index.json',output),JSON.stringify({sources:ordered},null,2)+'\n');
