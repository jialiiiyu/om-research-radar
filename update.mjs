import {readFile,writeFile,rename} from 'node:fs/promises';
import {mergePapers,refreshPapers} from './sources.mjs';
import {classifyMediaTopics} from './taxonomy.mjs';

const snapshot = new URL('./snapshot.json',import.meta.url);
const temporary = new URL('./snapshot.tmp',import.meta.url);
const publishers = [
  ['Reuters','reuters.com','US','"supply disruption" OR "quick commerce" OR "data centre" OR "warehouse automation"'],
  ['BBC','bbc.com','GB','food waste OR logistics OR retail OR energy capacity'],
  ['CNBC','cnbc.com','US','shopping agent OR food retail OR supply chain OR fulfillment'],
  ['CNA','channelnewsasia.com','SG','recycling OR food waste OR logistics OR retail'],
  ['The Guardian','theguardian.com','GB','food waste OR retail OR datacentre OR logistics'],
  ['Financial Times','ft.com','GB','warehouse OR logistics OR supply chain OR retail'],
  ['Associated Press','apnews.com','US','"retail returns" OR "food waste" OR "digital price tags" OR "data centers"'],
  ['财新','caixin.com','CN','即时零售 OR 物流 OR 供应链 OR 退货'],
  ['第一财经','yicai.com','CN','即时零售 OR 物流 OR 供应链 OR 退货']
];
const decode = text => text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1')
  .replace(/&(?:amp|lt|gt|quot|apos|#39);/g,value=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[value]).trim();
async function media([source,domain,region,terms]) {
  const hl = region==='CN'?'zh-CN':region==='GB'?'en-GB':'en-US';
  const query = new URLSearchParams({q:'('+terms+') site:'+domain+' when:45d',hl,gl:region,ceid:region+':'+hl.split('-')[0]});
  const response = await fetch('https://news.google.com/rss/search?'+query,{signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw Error(source+' HTTP '+response.status);
  const xml = await response.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([,item])=>{
    const title = decode(item.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
    const url = decode(item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '');
    const date = Date.parse(item.match(/<pubDate>([^<]+)<\/pubDate>/)?.[1]);
    const origin = item.match(/<source url="https?:\/\/([^/":]+)[^"]*"/)?.[1];
    return title && /^https:\/\/news\.google\.com\//.test(url) && Number.isFinite(date) && (origin===domain || origin?.endsWith('.'+domain))
      ? [{title,source,url,date:new Date(date).toISOString().slice(0,10)}] : [];
  }).slice(0,8);
}
let previous = {papers:[],candidates:[],time:''};
try { previous = JSON.parse(await readFile(snapshot,'utf8')); } catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const [result,feeds] = await Promise.all([
  refreshPapers((n,total)=>console.log('Crossref',n,total)),
  Promise.allSettled(publishers.map(media))
]);
const fresh = feeds.flatMap((feed,i)=>{
  if (feed.status==='fulfilled') return feed.value;
  console.warn(publishers[i][0],feed.reason.message);
  return [];
});
if (result.failures.length) console.warn('Crossref unavailable:',result.failures.join(', '));
const candidates = [...new Map([...previous.candidates,...fresh].map(item=>[item.title,item])).values()]
  .filter(item=>Date.parse(item.date)>Date.now()-60*86400000)
  .map(item=>({...item,topics:classifyMediaTopics(item.title)}))
  .sort((a,b)=>Number(Boolean(b.topics.length))-Number(Boolean(a.topics.length)) || b.date.localeCompare(a.date))
  .slice(0,60).sort((a,b)=>b.date.localeCompare(a.date));
if (!result.papers.length && !fresh.length) throw Error('No upstream data received; preserving previous snapshot.');
const papers = mergePapers(previous.papers,result.papers).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,1600);
await writeFile(temporary,JSON.stringify({time:result.papers.length?new Date().toISOString():previous.time,papers,candidates})+'\n');
await rename(temporary,snapshot);
console.log(papers.length+' papers; '+candidates.length+' candidate reports');
