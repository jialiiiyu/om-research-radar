import {classifyResearch} from './taxonomy.mjs';

export const journals = {
  'Management Science':'0025-1909', 'M&SOM':'1523-4614', 'Marketing Science':'0732-2399',
  'POM':'1059-1478', 'JOM':'0272-6963', 'Operations Research':'0030-364X', 'ISR':'1047-7047',
  'AER':'0002-8282', 'Econometrica':'0012-9682', 'JPE':'0022-3808', 'QJE':'0033-5533', 'REStud':'0034-6527'
};
export const topics = {
  '供应链与库存': /\binventor(?:y|ies)\b|supply chain|sourcing|procurement|manufactur|stockout|newsvendor|expediting/i,
  '服务与产能': /queue|capacity|staffing|service system|service operation|congestion|pickup|wait time/i,
  '平台与渠道': /platform|marketplace|omnichannel|retail|e-commerce|gig economy|meal delivery/i,
  '定价与收益管理': /revenue management|pricing|markdown|assortment|price discrimination/i,
  '物流与可持续': /routing|fulfillment|reverse logistics|refund|returns|food waste|last.mile|recycl|deliver/i,
  'AI 与运营': /generative ai|artificial intelligence|machine learning|algorithmic|llm|pricing agent/i
};
export const methods = {
  '博弈与机制设计': /game.theor|equilibrium|mechanism design|moral hazard|strategic (customer|behavior|consumer)|incentive design/i,
  '排队模型': /queueing|queuing|m\/?m\/1/i,
  '动态优化': /dynamic program|markov decision|stochastic control|optimal control/i,
  '优化与运筹': /optimiz|linear program|regret analysis|robust optimization/i,
  '分析模型': /analytical model|stylized model|theoretical model|we develop a model|newsvendor/i
};
export const watch = [
  {name:'Ming Hu', id:1091956}, {name:'Tinglong Dai'}, {name:'Gad Allon'}, {name:'Max Shen', query:'Zuo-Jun Max Shen'}, {name:'Serguei Netessine'}, {name:'Christopher S. Tang', query:'Christopher Tang'}
];
const plain = value => (value || '').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/\s+/g,' ').trim();
const keys = (rules, input) => Object.keys(rules).filter(key => rules[key].test(input));
const dateOf = parts => parts?.map((n,i) => String(n).padStart(i ? 2 : 4,'0')).join('-') || '';
const strongOM = /\binventor(?:y|ies)\b|supply chain|revenue management|queueing|queuing|fulfillment|procurement|stockout|assortment|service system|production capacity|food delivery|last.mile|logistics|order allocation|operational decision|dispatch/i;
const omText = /inventory|supply chain|marketplace|service system|food delivery|pricing|retail|manufactur|production|operational|capacity|logistics|platform|customer|order|queue/i;
const editorial = /^(?:EXPRESS:\s*)?(editorial|in this issue|correction|erratum|retraction|letter to the editor|abstracts of|om forum|introduction to|the evolution of empirical scholarship)/i;
let pendingRequest = Promise.resolve();
async function crossref(url) {
  const request = pendingRequest.then(async () => {
    for (let attempt=0;attempt<4;attempt++) {
      try {
        const response = await fetch(url,{signal:AbortSignal.timeout(45000)});
        if (response.ok) return (await response.json()).message;
        await response.body?.cancel();
        const error = Error('Crossref HTTP '+response.status);
        if (response.status!==429 && response.status<500) throw Object.assign(error,{permanent:true});
        throw error;
      } catch (error) {
        if (error.permanent || attempt===3) throw error;
        await new Promise(resolve=>setTimeout(resolve,1500*2**attempt));
      }
    }
  });
  pendingRequest = request.catch(()=>{}).then(()=>new Promise(resolve=>setTimeout(resolve,250)));
  return request;
}
export function classify(item, source) {
  const title = plain(item.title?.[0]);
  const abstract = plain(item.abstract);
  const body = title + ' ' + abstract + ' ' + (item.subject || []).join(' ');
  const tags = keys(topics, body);
  const model = keys(methods, body);
  const research = classifyResearch(title,abstract);
  const core = ['M&SOM','POM','JOM','Operations Research'].includes(source);
  const broad = ['Management Science','Marketing Science','ISR','SSRN'].includes(source);
  const operational = core ? Boolean(tags.length || research.topics.length) :
    broad ? strongOM.test(body) || (tags.length >= 2 && omText.test(body)) || (research.topics.length > 0 && omText.test(body)) :
      strongOM.test(body) || (research.topics.length >= 2 && omText.test(body));
  const date = dateOf(item['published-online']?.['date-parts']?.[0] || item.posted?.['date-parts']?.[0] || item.published?.['date-parts']?.[0] || item.issued?.['date-parts']?.[0]);
  const doi = item.DOI?.toLowerCase();
  if (!doi || !title || !operational || !date || date < '2015' || date > new Date().toISOString().slice(0,10) ||
    editorial.test(title) ||
    ['editorial','review-article','correction','retraction'].includes(item.subtype)) return null;
  const authors = (item.author || []).map(a => [a.given,a.family].filter(Boolean).join(' ')).filter(Boolean);
  const affiliations = (item.author || []).flatMap(a=>{
    const name = [a.given,a.family].filter(Boolean).join(' ');
    const institutions = [...new Set((a.affiliation || []).map(org=>plain(org.name)).filter(Boolean))];
    return institutions.length ? [{name,institutions}] : [];
  });
  if (!authors.length) return null;
  const open = item.license?.some(l => /^https?:\/\/creativecommons\.org\/(licenses|publicdomain)\//i.test(l.URL));
  const pdf = open ? item.link?.find(l => l['content-type'] === 'application/pdf' && /^https:\/\//i.test(l.URL))?.URL : null;
  return {doi,title,source,date,authors,tags,model,...research,affiliations,abstract,citations:item['is-referenced-by-count'] ?? null,
    pdf:pdf || null, relevance: Math.min(tags.length,4) + Math.min(model.length,3)*2 + (strongOM.test(title) ? 3 : 0)};
}
export async function fetchPapers({source, author, query, from='2015-01-01', until, rows=40, offset=0, order='latest', watchOnly=false}) {
  const isSSRN = source === 'SSRN';
  const issn = source ? journals[source] : null;
  const filter = [isSSRN ? 'prefix:10.2139,type:posted-content' : 'type:journal-article', 'from-pub-date:'+from];
  if (until) filter.push('until-pub-date:'+until);
  if (!issn && !isSSRN) filter.push(...Object.values(journals).map(id => 'issn:'+id));
  const params = new URLSearchParams({filter:filter.join(','),rows,offset});
  if (!watchOnly && order !== 'relevance') params.set('sort',order === 'citations' ? 'is-referenced-by-count' : 'published');
  if (query) {
    params.set('query.bibliographic',query);
    if (order === 'relevance') params.delete('sort');
  }
  if (author) params.set('query.author',author);
  const url = 'https://api.crossref.org/'+ (issn ? 'journals/'+issn+'/' : '')+'works?'+params;
  const data = await crossref(url);
  const normalize = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z]/g,'');
  return {total:data['total-results'], papers:data.items.map(item => {
    const venue = source || Object.keys(journals).find(key => item.ISSN?.includes(journals[key]));
    if (!venue) return null;
    const result = classify(item,venue);
    if (result && (result.date.slice(0,4) < from.slice(0,4) || (until && result.date > until))) return null;
    if (!result || !watchOnly) return result;
    const names = [author,watch.find(person=>person.query===author)?.name].filter(Boolean).map(normalize);
    return result.authors.some(name => names.includes(normalize(name))) ? result : null;
  }).filter(Boolean)};
}
export async function fetchArchivePage(source,offset) {
  const params = new URLSearchParams({
    filter:'type:journal-article,from-pub-date:2015-01-01',
    rows:300,offset,select:'DOI,title,author,published,published-online,abstract,subject,is-referenced-by-count,ISSN,type'
  });
  const result = await crossref('https://api.crossref.org/journals/'+journals[source]+'/works?'+params);
  return {
    total:result['total-results'],scanned:result.items.length,
    papers:result.items.map(item=>classify(item,source)).filter(Boolean)
  };
}
export function mergePapers(...lists) {
  const found = new Map();
  for (const paper of lists.flat()) {
    if (editorial.test(paper.title)) continue;
    const old = found.get(paper.doi);
    const defined = Object.fromEntries(Object.entries(paper).filter(([,v]) => v !== null && v !== '' && (!Array.isArray(v) || v.length)));
    if (old?.date.startsWith(paper.date) && old.date.length > paper.date.length) defined.date = old.date;
    found.set(paper.doi,{...paper,...old,...defined});
  }
  const published = new Set([...found.values()].filter(p=>p.source!=='SSRN').map(p=>p.title.toLowerCase().replace(/[^a-z0-9]/g,'')));
  return [...found.values()].filter(p=>p.source!=='SSRN'||!published.has(p.title.toLowerCase().replace(/[^a-z0-9]/g,'')));
}
export async function refreshPapers(onProgress=()=>{}) {
  const jobs = [...Object.keys(journals).map(source=>({source,rows:75})),
    ...watch.map(({name,query})=>({source:'SSRN',author:query || name,watchOnly:true,rows:60,from:'2023-01-01'}))];
  const output = [];
  const failures = [];
  let finished = 0;
  for (let i=0;i<jobs.length;i+=2) {
    const batch = jobs.slice(i,i+2);
    const results = await Promise.allSettled(batch.map(job=>fetchPapers(job)));
    results.forEach((result,j)=>{
      if (result.status==='fulfilled') output.push(...result.value.papers);
      else failures.push(batch[j].author || batch[j].source);
    });
    finished += batch.length;
    onProgress(finished,jobs.length);
  }
  return {papers:mergePapers(output),failures};
}
