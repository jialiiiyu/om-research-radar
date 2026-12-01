import {journals,topics,methods,watch,refreshPapers,fetchPapers,mergePapers} from './sources.mjs';
import {seeds,practices} from './curated.mjs';

const $ = id => document.getElementById(id);
const read = key => {
  try { return JSON.parse(localStorage.getItem('om-radar-'+key)); } catch { return null; }
};
const save = (key,value) => {
  try { localStorage.setItem('om-radar-'+key,JSON.stringify(value)); } catch {}
};
const cache = read('papers');
let papers = mergePapers(seeds,cache?.papers || []);
let candidates = [];
let lastSync = cache?.time || '';
let view = 'papers';
let limit = 20;
let page = 0;
let remoteMore = false;
let searchKey = '';
let busy = false;

function el(tag,content,className) {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (className) node.className = className;
  return node;
}
function link(text,url) {
  const node = el('a',text);
  node.href = url;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}
function select(id,label,values) {
  $(id).replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));
}
select('source','全部期刊与 SSRN',[...Object.keys(journals),'SSRN']);
select('topic','全部主题',Object.keys(topics));
select('method','全部方法',Object.keys(methods));
const inferredMethod = new Option('已有建模方法标签','inferred',true,true);
$('method').add(inferredMethod,1);
$('method').value = 'inferred';
select('year','2015 年起',Array.from({length:new Date().getFullYear()-2014},(_,i)=>String(new Date().getFullYear()-i)));
if (new URLSearchParams(location.search).get('evidence') === 'fulltext') $('evidence').value = 'fulltext';
$('auto').checked = read('auto') ?? true;
const format = new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
function status(message) {
  $('status').textContent = message || (lastSync ? '数据更新 '+format.format(new Date(lastSync)) : '正在使用初始论文库');
}
function notice(message='') {
  $('notice').hidden = !message;
  $('notice').textContent = message;
}
function doi(p) {return 'https://doi.org/'+p.doi.split('/').map(encodeURIComponent).join('/');}
function tags(topics,model=[]) {
  const wrap = el('div',null,'tags');
  topics.forEach(t=>wrap.append(el('span',t,'tag')));
  model.forEach(t=>wrap.append(el('span',t,'tag method')));
  return wrap;
}
function heading(p,titleLink) {
  const card = el('article',null,'card');
  const meta = el('div',null,'meta');
  meta.append(el('strong',p.source),el('time',p.date));
  const h = el('h3');
  h.append(titleLink ? link(p.title,titleLink) : p.title);
  card.append(meta,h);
  return card;
}
function paperCard(p) {
  const card = heading(p,doi(p));
  const byline = el('div',null,'byline');
  const names = p.authors.filter(Boolean);
  if (names.length) byline.append(el('span',names.join(' · ')));
  byline.append(el('span',p.citations == null ? '引用暂缺' : '引用 '+p.citations));
  if (!p.model.length) byline.append(el('span','方法待核查'));
  card.append(byline,tags(p.tags,p.model));
  const actions = el('div',null,'actions');
  actions.append(link(p.source==='SSRN'?'SSRN 论文页':'期刊原文',doi(p)));
  if (p.pdf) actions.append(link('公开全文 PDF',p.pdf));
  card.append(actions);
  if (p.abstract) {
    const details = el('details');
    details.append(el('summary','站内摘要'),el('p',p.abstract));
    card.append(details);
  }
  if (p.pdf) {
    const details = el('details');
    const pdf = el('iframe');
    pdf.title = p.title+' · 公开全文';
    pdf.className = 'pdf';
    pdf.referrerPolicy = 'no-referrer';
    details.append(el('summary','站内预览 PDF'),link('在新标签页打开全文',p.pdf));
    details.addEventListener('toggle',()=>{
      if (details.open && !pdf.isConnected) {
        pdf.src = p.pdf;
        details.append(pdf);
      }
    });
    card.append(details);
  }
  return card;
}
function practiceCard(p) {
  const card = heading(p);
  card.append(el('p',p.evidence,'evidence'),tags(p.tags));
  const actions = el('div',null,'actions');
  actions.append(link('媒体原文',p.url),el('span',p.region),el('span','初筛文献 '+p.checked));
  const details = el('details');
  details.append(el('summary','建模切入点与相邻文献'),el('p',p.model),el('p',p.gap));
  const refs = el('ul');
  for (const [label,url] of p.related) {
    const item = el('li');
    item.append(link(label,url));
    refs.append(item);
  }
  details.append(refs,el('p','检索词 · '+p.keywords));
  card.append(actions,details);
  return card;
}
function matchQuery(query,text) {
  const words = query.toLowerCase().trim().replace(/^https?:\/\/doi\.org\//,'').split(/\s+/);
  return words.every(word=>text.toLowerCase().includes(word));
}
function render() {
  const query = $('query').value;
  const topic = $('topic').value;
  const source = $('source').value;
  const year = $('year').value;
  const method = $('method').value;
  const sort = $('sort').value;
  const filtered = view==='practice'
    ? practices.filter(p=>(!$('region').value || p.region===$('region').value) && (!topic || p.tags.includes(topic)) &&
      matchQuery(query,[p.title,p.source,p.evidence,p.model,p.gap,p.keywords,...p.tags].join(' ')))
    : papers.filter(p=>(!source || p.source===source) && (!year || p.date.startsWith(year)) &&
      (!method || (method==='inferred' ? p.model.length : p.model.includes(method))) && (!topic || p.tags.includes(topic)) && (!$('evidence').value || p.pdf) &&
      (remoteMatches.has(p.doi) || matchQuery(query,[p.title,p.doi,p.source,p.abstract,...p.authors,...p.tags,...p.model].join(' '))));
  filtered.sort((a,b)=>{
    if (view==='papers' && sort==='citations') return (b.citations ?? -1)-(a.citations ?? -1) || b.date.localeCompare(a.date);
    if (view==='papers' && sort==='relevance') return (Number(matchQuery(query,b.title))-Number(matchQuery(query,a.title))) || b.relevance-a.relevance || b.date.localeCompare(a.date);
    return b.date.localeCompare(a.date);
  });
  $('count').textContent = view==='papers' ? filtered.length+' 篇符合筛选 · 已载入 '+papers.length+' 篇' : filtered.length+' 个研究问题 · 文献缺口待进一步核查';
  const shown = filtered.slice(0,limit).map(view==='papers'?paperCard:practiceCard);
  if (!shown.length) shown.push(el('p',view==='papers'?'暂无匹配结果。可调整筛选或使用在线检索。':'暂无匹配的商业实践。','empty'));
  if (view==='practice' && candidates.length) {
    const details = el('details',null,'coverage');
    details.append(el('summary','近期媒体线索 · 待筛查'));
    const list = el('ul');
    candidates.filter(c=>matchQuery(query,c.title+' '+c.source)).slice(0,18).forEach(c=>{
      const item = el('li');
      item.append(link(c.title,c.url),' · '+c.source+' · '+c.date);
      list.append(item);
    });
    if (list.children.length) {
      details.append(el('p','以下报道为自动发现的线索，尚未核查建模价值或文献重合。'),list);
      shown.push(details);
    }
  }
  $('results').replaceChildren(...shown);
  $('more').hidden = view==='practice' || !(filtered.length>limit || remoteMore);
  $('more').textContent = filtered.length>limit ? '显示更多论文' : '检索下一批';
  $('more').dataset.remote = String(filtered.length<=limit);
}
function currentSearchKey() {
  return [$('query').value.trim(),$('source').value,$('year').value,$('sort').value].join('\u0000');
}
let searchRun = 0;
let remoteMatches = new Set();
function resetSearch() {
  searchRun++;
  remoteMore = false;
  page = 0;
  limit = 20;
  remoteMatches = new Set();
  $('search-button').disabled = false;
  $('more').disabled = false;
}
async function search(append=false) {
  if (view!=='papers') return render();
  const key = currentSearchKey();
  if (!append || key!==searchKey) resetSearch();
  searchKey = key;
  const token = ++searchRun;
  const source = $('source').value;
  const options = {query:$('query').value.trim().replace(/^https?:\/\/doi\.org\//i,''),source,
    from:($('year').value || '2015')+'-01-01',until:$('year').value && $('year').value+'-12-31',offset:page*40,rows:40,order:$('sort').value};
  const ssrn = watch.map(person=>({...options,source:'SSRN',author:person.query || person.name,watchOnly:true,
    from:options.from<'2023-01-01'?'2023-01-01':options.from}));
  const jobs = source==='SSRN' ? ssrn : [options,...(!source && options.query?ssrn:[])];
  $('search-button').disabled = true;
  $('more').disabled = true;
  notice('正在检索 Crossref…');
  const results = [];
  for (let i=0;i<jobs.length && token===searchRun;i+=3) results.push(...await Promise.allSettled(jobs.slice(i,i+3).map(fetchPapers)));
  if (token!==searchRun) return;
  const success = results.filter(result=>result.status==='fulfilled');
  const received = success.flatMap(result=>result.value.papers);
  received.forEach(p=>remoteMatches.add(p.doi));
  papers = mergePapers(papers,received);
  remoteMore = success.some(result=>result.value.total>(page+1)*40) && page<24;
  if (success.length) page++;
  notice(!success.length ? '在线检索失败，当前显示本地论文库。' :
    '本批找到 '+received.length+' 篇候选论文。'+(success.length<jobs.length?'部分来源暂不可用。':''));
  $('search-button').disabled = false;
  $('more').disabled = false;
  render();
}
async function refresh() {
  if (busy) return;
  busy = true;
  $('refresh').disabled = true;
  try {
    const result = await refreshPapers((n,total)=>status('正在检索 '+n+' / '+total+' 个来源'));
    papers = mergePapers(papers,result.papers);
    if (result.papers.length) {
      lastSync = new Date().toISOString();
      save('papers',{time:lastSync,papers:papers.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,1500)});
    }
    status(result.failures.length ? (result.papers.length?'部分来源更新 · ':'在线更新失败 · ') + result.failures.length+' 个来源不可用' : '');
  } finally {
    busy = false;
    $('refresh').disabled = false;
    render();
  }
}
function route() {
  view = location.hash==='#practice'?'practice':'papers';
  const practice = view==='practice';
  for (const name of ['papers','practice']) {
    const tab = $('nav-'+name);
    if (name===view) tab.setAttribute('aria-current','page'); else tab.removeAttribute('aria-current');
  }
  $('section-title').textContent = practice?'商业实践':'论文索引';
  $('paper-filters').hidden = $('sort-label').hidden = $('coverage').hidden = $('search-button').hidden = practice;
  $('practice-filters').hidden = !practice;
  $('query').placeholder = practice?'实践、媒体或机制':'标题、作者或 DOI';
  resetSearch();
  $('more').disabled = false;
  notice();
  render();
}
$('query').addEventListener('input',()=>{resetSearch();notice();render();});
for (const id of ['source','year','sort']) $(id).addEventListener('change',()=>{resetSearch();notice();render();});
for (const id of ['topic','evidence','method','region']) $(id).addEventListener('change',()=>{limit=20;render();});
$('search-form').addEventListener('reset',()=>setTimeout(()=>{resetSearch();$('sort').value='latest';notice();render();},0));
$('search-form').addEventListener('submit',event=>{event.preventDefault();void search();});
$('more').addEventListener('click',()=>{if ($('more').dataset.remote==='true') void search(true); else {limit+=20;render();}});
$('refresh').addEventListener('click',refresh);
$('auto').addEventListener('change',()=>{save('auto',$('auto').checked);if ($('auto').checked) void refresh();});
window.addEventListener('hashchange',route);
status();
route();
try {
  const response = await fetch('./snapshot.json',{cache:'no-cache'});
  if (response.ok) {
    const snapshot = await response.json();
    papers = mergePapers(seeds,snapshot.papers || [],papers);
    candidates = snapshot.candidates || [];
    if (snapshot.time > lastSync) lastSync = snapshot.time;
    status();
    render();
  }
} catch {}
if ($('auto').checked && (!cache?.time || Date.now()-Date.parse(cache.time)>1800000)) void refresh();
