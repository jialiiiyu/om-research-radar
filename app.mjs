import {journals,mergePapers} from './sources.mjs';
import {seeds,practices} from './curated.mjs';
import {researchMethods,researchTopics,withResearch,classifyMediaTopics} from './taxonomy.mjs';
import {chinese,installChinese} from './translation.mjs';
import {el,link,doi,tags,translationLine,showPaper} from './paper-detail.mjs';

const $ = id => document.getElementById(id);
let snapshot = {papers:[],candidates:[],time:''};
const catalog = new Map();
const inFlight = new Map();
let papers = seeds.map(withResearch);
let view = 'papers';
const papersPerPage = 20;
const authorsPerPage = 30;
let paperPage = 1;
let searchRun = 0;
let latestRequest;
let activeScholar = '';
let followedOnly = false;
let authorQuery = '';
let authorSort = 'recent';
let authorPage = 1;
let authorDirectory = new Map();
let readingMode = 'favorites';
let pendingTopic = '';
const format = new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Shanghai'});
const dialog = $('paper-dialog');
function preferences(key) {
  try { return new Map(JSON.parse(localStorage.getItem('om-radar-'+key) || '[]')); } catch { return new Map(); }
}
function savePreferences(key,value) {
  try { localStorage.setItem('om-radar-'+key,JSON.stringify([...value])); }
  catch { notice('浏览器存储暂不可用，当前更改仅在本次访问期间有效。'); }
}
const favorites = preferences('favorites');
const notePapers = preferences('note-papers');
const follows = preferences('scholars');
const scholarKey = name=>name.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');

function select(id,label,values) {
  $(id).replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));
}
function grouped(id,label,groups) {
  $(id).replaceChildren(new Option(label,''));
  for (const [group,options] of Object.entries(groups)) {
    const node = el('optgroup');
    node.label = group;
    node.append(...Object.keys(options).map(name=>new Option(name,name)));
    $(id).append(node);
  }
}
select('source','全部期刊与 SSRN',[...Object.keys(journals),'SSRN']);
const uniqueLabels = values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,'zh-CN'));
select('region','全部地区',uniqueLabels(practices.map(p=>p.region)));
select('industry','全部行业 / 领域',uniqueLabels(practices.flatMap(p=>p.industries)));
const years = Array.from({length:new Date().getFullYear()-2014},(_,i)=>String(new Date().getFullYear()-i));
select('year-start','2015',years.filter(year=>year!=='2015'));
select('year-end',years[0],years.slice(1));
grouped('topic','全部主题',researchTopics);
grouped('method','全部方法',researchMethods);
try { $('auto').checked = localStorage.getItem('om-radar-auto-update') !== 'off'; } catch { $('auto').checked = true; }

function notice(message='') {
  $('notice').hidden = !message;
  $('notice').textContent = message;
}
async function json(path) {
  const url = new URL(path,import.meta.url);
  const release = new URL(import.meta.url).searchParams.get('v');
  if (release) url.searchParams.set('v',release);
  const response = await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(25000)});
  if (!response.ok) throw Error('HTTP '+response.status);
  return response.json();
}
function rebuild() {
  papers = mergePapers(...catalog.values(),seeds,snapshot.papers).map(withResearch);
  const current = new Date();
  const firstMonth = monthAt(current,-11);
  authorDirectory = new Map();
  for (const paper of papers) {
    const once = new Set();
    const affiliations = new Map((paper.affiliations || []).map(row=>[scholarKey(row.name),row.institutions]));
    for (const name of paper.authors.filter(Boolean)) {
      const key = scholarKey(name);
      if (!key || once.has(key)) continue;
      once.add(key);
      const author = authorDirectory.get(key) || {key,name,total:0,recent:0,latest:'',topics:new Map()};
      author.total++;
      if (paper.date.slice(0,7)>=firstMonth || paper.date===String(current.getFullYear())) author.recent++;
      if (paper.date>author.latest) author.latest = paper.date;
      const institutions = affiliations.get(key);
      if (institutions?.length && (!author.affiliationDate || paper.date>author.affiliationDate)) {
        author.institutions = institutions;
        author.affiliationDate = paper.date;
      }
      for (const topic of paper.topics) author.topics.set(topic,(author.topics.get(topic)||0)+1);
      authorDirectory.set(key,author);
    }
  }
}
async function loadChinese(shard) {
  installChinese(await json('./zh/'+shard+'.json'));
}
async function refresh() {
  if (latestRequest) return latestRequest;
  $('read-latest').disabled = true;
  latestRequest = (async()=>{
    try {
      const [next] = await Promise.all([json('./snapshot.json'),loadChinese('recent').catch(()=>{})]);
      snapshot = {...next,candidates:(next.candidates || []).map(item=>({
        ...item,topics:item.topics || classifyMediaTopics(item.title)
      }))};
      rebuild();
      $('status').textContent = snapshot.time ? '最近更新 '+format.format(new Date(snapshot.time)) : '近期索引已载入';
      render();
    } catch {
      $('status').textContent = '近期快照暂未连通，历史索引仍可检索。';
    } finally {
      latestRequest = null;
      $('read-latest').disabled = false;
    }
  })();
  return latestRequest;
}
function loadSource(source) {
  if (catalog.has(source)) return Promise.resolve();
  if (inFlight.has(source)) return inFlight.get(source);
  const id = journals[source];
  const request = Promise.all([json('./catalog/'+id+'.json'),loadChinese(id).catch(()=>{})])
    .then(([rows])=>catalog.set(source,rows))
    .finally(()=>inFlight.delete(source));
  inFlight.set(source,request);
  return request;
}
async function search() {
  const token = ++searchRun;
  if (view==='practice') return;
  const source = $('source').value;
  if (source==='SSRN') {
    $('search-button').removeAttribute('aria-busy');
    notice('SSRN 显示追踪作者的近期工作论文。');
    return;
  }
  const saved = readingMode==='notes'?notePapers:favorites;
  const venues = source?[source]:view==='favorites'?[...new Set(saved.values())].filter(venue=>journals[venue]):Object.keys(journals);
  const missing = venues.filter(venue=>!catalog.has(venue));
  if (!missing.length) {
    $('search-button').removeAttribute('aria-busy');
    return notice();
  }
  notice('正在载入期刊历史索引…');
  $('search-button').setAttribute('aria-busy','true');
  const results = await Promise.allSettled(missing.map(loadSource));
  rebuild();
  render();
  if (token!==searchRun) return;
  $('search-button').removeAttribute('aria-busy');
  const failed = results.filter(result=>result.status==='rejected').length;
  notice(failed ? failed+' 本期刊的历史索引暂未载入，可再次检索重试。' : '');
}
function heading(p) {
  const card = el('article',null,'card');
  const meta = el('div',null,'meta');
  meta.append(el('strong',p.source),el('time',p.date));
  card.append(meta);
  return card;
}
function pageCount(total,size) {
  return Math.max(1,Math.ceil(total/size));
}
function pagination(label,total,size,page,go) {
  const pages = pageCount(total,size);
  if (pages===1) return null;
  const nav = el('nav',null,'pagination');
  nav.setAttribute('aria-label',label+'分页');
  const button = (text,target,disabled=false)=>{
    const node = el('button',text,'button secondary');
    node.type = 'button';
    node.disabled = disabled;
    node.addEventListener('click',()=>go(target));
    return node;
  };
  const numbers = el('div',null,'page-numbers');
  const shown = [...new Set([1,page-1,page,page+1,pages])].filter(n=>n>=1 && n<=pages).sort((a,b)=>a-b);
  shown.forEach((number,index)=>{
    if (index && number-shown[index-1]>1) numbers.append(el('span','…','muted'));
    const item = button(String(number),number);
    item.setAttribute('aria-label','第 '+number+' 页');
    if (number===page) item.setAttribute('aria-current','page');
    numbers.append(item);
  });
  const jump = el('form',null,'page-jump');
  const input = el('input');
  input.type = 'number';
  input.min = '1';
  input.max = String(pages);
  input.step = '1';
  input.required = true;
  input.placeholder = String(page);
  input.setAttribute('aria-label',label+'目标页码');
  jump.append(input,el('button','跳转','button secondary'));
  jump.addEventListener('submit',event=>{
    event.preventDefault();
    if (jump.reportValidity()) go(input.valueAsNumber);
  });
  const summary = el('span','第 '+page+' / '+pages+' 页 · '+total.toLocaleString('zh-CN')+' 条','page-summary');
  summary.setAttribute('role','status');
  nav.append(button('上一页',page-1,page===1),numbers,button('下一页',page+1,page===pages),summary,jump);
  return nav;
}
function focusPage(target) {
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
function filterBy(kind,value) {
  const select = $(kind);
  select.value = select.value===value?'':value;
  if (dialog.open) dialog.close();
  filterChanged();
}
function favoriteButton(p) {
  const button = el('button',null,'button secondary');
  button.type = 'button';
  function update() {
    const kept = favorites.has(p.doi);
    button.textContent = kept?'已收藏':'收藏';
    button.setAttribute('aria-pressed',String(kept));
  }
  button.addEventListener('click',()=>{
    if (favorites.has(p.doi)) favorites.delete(p.doi); else favorites.set(p.doi,p.source);
    savePreferences('favorites',favorites);
    update();
    render();
  });
  update();
  return button;
}
function viewScholar(name) {
  activeScholar = name;
  for (const key of ['query','source','year-start','year-end','method','topic']) $(key).value = '';
  if (dialog.open) dialog.close();
  if (location.hash!=='#scholars') location.hash = 'scholars';
  else {
    paperPage = 1;
    render();
    $('results').scrollIntoView({block:'start'});
    void search();
  }
}
function scholarLink(name) {
  const button = el('button',name,'title-button');
  button.type = 'button';
  button.addEventListener('click',()=>viewScholar(name));
  return button;
}
function followButton(name) {
  const key = scholarKey(name);
  const button = el('button',null,'button secondary');
  button.type = 'button';
  function update() {
    const followed = follows.has(key);
    button.textContent = followed?'已关注':'关注';
    button.setAttribute('aria-pressed',String(followed));
  }
  update();
  button.addEventListener('click',()=>{
    if (follows.has(key)) follows.delete(key); else follows.set(key,name);
    savePreferences('scholars',follows);
    update();
    render();
  });
  return button;
}
function authorAction(name) {
  const row = el('div',null,'actions');
  row.append(scholarLink(name),followButton(name));
  return row;
}
function renderScholars() {
  const panel = $('scholar-panel');
  panel.hidden = view!=='scholars';
  if (panel.hidden) return;
  const add = el('form',null,'scholar-add');
  const input = el('input');
  input.type = 'search';
  input.placeholder = '搜索作者姓名';
  input.value = authorQuery;
  input.setAttribute('aria-label','搜索学者');
  const submit = el('button','搜索','button secondary');
  add.append(input,submit);
  add.addEventListener('submit',event=>{
    event.preventDefault();
    authorQuery = input.value.trim();
    authorPage = 1;
    activeScholar = '';
    render();
  });
  const sort = el('select');
  sort.setAttribute('aria-label','学者排序');
  sort.append(...[['recent','近 12 个月发文'],['total','收录论文总数'],['latest','最近发表时间'],['name','姓名 A–Z']]
    .map(([value,label])=>new Option(label,value)));
  sort.value = authorSort;
  sort.addEventListener('change',()=>{authorSort=sort.value;authorPage=1;render();});
  const list = el('div',null,'scholar-directory');
  list.id = 'scholar-directory';
  list.tabIndex = -1;
  const entries = new Map(authorDirectory);
  for (const [key,name] of follows) {
    if (!entries.has(key)) entries.set(key,{key,name,total:0,recent:0,latest:'',topics:new Map()});
  }
  const query = scholarKey(authorQuery);
  const matching = [...entries.values()].filter(author=>
    (!followedOnly || follows.has(author.key)) && (!query || author.key.includes(query)));
  matching.sort((a,b)=>{
    if (query && (a.key===query)!==(b.key===query)) return a.key===query?-1:1;
    if (authorSort==='name') return a.name.localeCompare(b.name);
    if (authorSort==='latest') return b.latest.localeCompare(a.latest) || a.name.localeCompare(b.name);
    if (authorSort==='total') return b.total-a.total || b.recent-a.recent || a.name.localeCompare(b.name);
    return b.recent-a.recent || b.total-a.total || a.name.localeCompare(b.name);
  });
  $('count').textContent = matching.length+' 位作者 · 全库 '+authorDirectory.size+' 个作者署名';
  authorPage = Math.min(authorPage,pageCount(matching.length,authorsPerPage));
  const start = (authorPage-1)*authorsPerPage;
  for (const {name,recent,total,topics,institutions} of matching.slice(start,start+authorsPerPage)) {
    const card = el('div',null,'scholar-row');
    const fields = [...topics].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([field])=>field);
    const count = el('p',recent+' 篇','scholar-count');
    count.append(el('span','近 12 个月 · 库内 '+total+' 篇','muted'));
    const identity = el('div');
    identity.append(scholarLink(name),
      el('p',institutions?.join(' · ') || '机构未收录','scholar-institutions'),
      el('p',fields.join(' · ') || '暂无研究领域标签','topic-count'));
    card.append(identity,count,authorActionForCard(name));
    list.append(card);
  }
  const feed = el('button',followedOnly?'显示全部学者':'只看已关注学者','button secondary');
  feed.type = 'button';
  feed.setAttribute('aria-pressed',String(followedOnly));
  feed.addEventListener('click',()=>{
    followedOnly = !followedOnly;
    activeScholar = '';
    authorPage = 1;
    render();
  });
  const order = el('label',null,'sort');
  order.append(el('span','学者排序'),sort);
  const actions = el('div',null,'scholar-controls');
  actions.append(add,order,feed);
  panel.replaceChildren(actions,list);
  if (!matching.length) panel.append(el('p','没有匹配的学者。','empty'));
  const pager = pagination('学者',matching.length,authorsPerPage,authorPage,target=>{
    authorPage = target;
    render();
    focusPage($('scholar-directory'));
  });
  if (pager) panel.append(pager);
}
function authorActionForCard(name) {
  const actions = el('div',null,'actions');
  const browse = el('button','查看论文','button secondary');
  browse.type = 'button';
  browse.setAttribute('aria-label','查看 '+name+' 的论文');
  browse.addEventListener('click',()=>viewScholar(name));
  actions.append(followButton(name),browse);
  return actions;
}
function openPaper(p) {
  const practiceTopics = p.topics.flatMap(topic=>{
    const {cases,news} = practiceCounts(topic);
    return cases || news?[{label:topic+' · '+practiceLabel(cases,news),open:()=>browseTopic(topic,'practice')}]:[];
  });
  const options = {onRelated:openPaper,onFilter:filterBy,favorite:favoriteButton,scholar:authorAction,
    onNote:(paper,hasNote)=>{
      if (notePapers.has(paper.doi)===hasNote) return;
      if (hasNote) notePapers.set(paper.doi,paper.source); else notePapers.delete(paper.doi);
      savePreferences('note-papers',notePapers);
      if (view==='favorites') render();
    },
    practiceTopics};
  showPaper(p,papers,options);
  if (journals[p.source] && !catalog.has(p.source)) {
    void loadSource(p.source).then(()=>{
      rebuild();
      const richer = papers.find(candidate=>candidate.doi===p.doi);
      if (richer && dialog.open && $('paper-title').textContent===p.title &&
          document.activeElement?.tagName!=='TEXTAREA') showPaper(richer,papers,options);
    }).catch(()=>{});
  }
}
function paperCard(p) {
  const card = heading(p);
  const h = el('h3');
  const title = el('button',p.title,'title-button');
  title.type = 'button';
  title.addEventListener('click',()=>openPaper(p));
  h.append(title);
  const byline = el('div',null,'byline');
  p.authors.filter(Boolean).forEach(name=>byline.append(scholarLink(name)));
  if (p.citations != null) byline.append(el('span','引用 '+p.citations));
  const actions = el('div',null,'actions');
  actions.append(link(p.source==='SSRN'?'SSRN 原文':'期刊原文',doi(p)),favoriteButton(p));
  card.append(h,translationLine(p,'title'),byline);
  if (p.topics.length || p.methods.length) card.append(tags(p.topics,p.methods,filterBy));
  card.append(actions);
  return card;
}
function practiceCard(p) {
  const card = heading(p);
  const fields = el('div',null,'tags practice-fields');
  for (const [id,values] of [['region',[p.region]],['industry',p.industries]]) {
    for (const value of values) {
      const button = el('button',value,'tag');
      button.type = 'button';
      button.setAttribute('aria-pressed',String($(id).value===value));
      button.addEventListener('click',()=>filterBy(id,value));
      fields.append(button);
    }
  }
  card.append(el('h3',p.title),fields,el('p',p.evidence,'evidence'),tags(p.tags,[],filterBy));
  const actions = el('div',null,'actions');
  actions.append(link('来源原文',p.url),el('span','初筛文献 '+p.checked));
  const details = el('details');
  details.append(el('summary','建模切入点与相邻文献'),el('h4','决策与模型'),el('p',p.model),
    el('h4','与现有研究的距离'),el('p',p.gap));
  if (p.observe) details.append(el('h4','可观察数据'),el('p',p.observe));
  const refs = el('ul',null,'aligned-list');
  for (const [label,url] of p.related) {
    const item = el('li');
    item.append(link(label,url));
    refs.append(item);
  }
  details.append(refs,el('p','检索词 · '+p.keywords));
  const paperSearch = el('button','查找同主题论文','button secondary');
  paperSearch.type = 'button';
  paperSearch.addEventListener('click',()=>browseTopic(p.tags[0],'papers'));
  actions.append(paperSearch);
  card.append(actions,details);
  return card;
}
function matches(query,text) {
  const words = query.toLowerCase().trim().replace(/^https?:\/\/doi\.org\//,'').split(/\s+/);
  const normalized = text.toLowerCase().replace(/[‐‑–—]/g,'-');
  return words.every(word=>normalized.includes(word));
}
function browseTopic(topic,route) {
  if (dialog.open) dialog.close();
  for (const id of ['query','source','year-start','year-end','method','region','industry']) $(id).value = '';
  pendingTopic = topic;
  if (location.hash==='#'+route) {
    $('topic').value = pendingTopic;
    pendingTopic = '';
    filterChanged();
  } else location.hash = route;
}
function monthAt(date,offset) {
  const index = date.getFullYear()*12+date.getMonth()+offset;
  return Math.floor(index/12)+'-'+String(index%12+1).padStart(2,'0');
}
function ranked(values) {
  const counts = new Map();
  for (const value of values) counts.set(value,(counts.get(value)||0)+1);
  return [...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
}
function practiceCounts(topic) {
  return {
    cases:practices.filter(practice=>practice.tags.includes(topic)).length,
    news:snapshot.candidates.filter(item=>item.topics.includes(topic)).length
  };
}
function practiceLabel(cases,news) {
  return [cases?cases+' 个实践':'',news?news+' 条媒体线索':''].filter(Boolean).join(' · ');
}
function renderTopics() {
  const now = new Date();
  const months = Array.from({length:12},(_,i)=>monthAt(now,i-11));
  const first = months[0];
  const today = new Date().toISOString().slice(0,10);
  const groups = Object.values(researchTopics).flatMap(Object.keys);
  const statistics = groups.map(topic=>{
    const matching = papers.filter(p=>p.topics.includes(topic));
    const recent = matching.filter(p=>p.date.length>=7 && p.date<=today && p.date.slice(0,7)>=first);
    return {topic,total:matching.length,recent,...practiceCounts(topic)};
  }).filter(row=>row.total || row.cases || row.news).sort((a,b)=>b.recent.length-a.recent.length || b.cases-a.cases);
  const cards = statistics.map(row=>{
    const card = el('article',null,'topic-card');
    const topic = el('button',row.topic,'title-button');
    topic.type = 'button';
    topic.addEventListener('click',()=>browseTopic(row.topic,'papers'));
    const count = el('div',null,'trend-total');
    count.append(el('strong',row.total.toLocaleString('zh-CN')),
      el('span','篇 · 近一年 '+row.recent.length.toLocaleString('zh-CN')+' 篇','muted'));
    const byMonth = months.map(month=>row.recent.filter(p=>p.date.startsWith(month)).length);
    const peak = Math.max(1,...byMonth);
    const plot = el('div',null,'month-bars');
    plot.setAttribute('role','img');
    plot.setAttribute('aria-label',months.map((month,i)=>month+' '+byMonth[i]+' 篇').join('，'));
    months.forEach((month,i)=>{
      const bar = el('span');
      bar.style.height = Math.max(3,100*byMonth[i]/peak)+'%';
      bar.title = month+' · '+byMonth[i]+' 篇';
      plot.append(bar);
    });
    const axis = el('div',null,'month-axis');
    axis.append(el('span',months[0]),el('span',months.at(-1)));
    const people = el('div',null,'topic-authors');
    for (const [name,total] of ranked(row.recent.flatMap(p=>[...new Set(p.authors)])).slice(0,3)) {
      const button = scholarLink(name);
      button.textContent = name+' · '+total;
      people.append(button);
    }
    const latest = row.recent.toSorted((a,b)=>b.date.localeCompare(a.date)).slice(0,2);
    const examples = el('ul',null,'aligned-list topic-papers');
    for (const paper of latest) {
      const item = el('li');
      const button = el('button',chinese(paper.doi,'title') || paper.title,'title-button');
      button.type = 'button';
      button.addEventListener('click',()=>openPaper(paper));
      item.append(button);
      examples.append(item);
    }
    card.append(topic,count,plot,axis);
    if (people.children.length) card.append(el('p','近期活跃学者','topic-count'),people);
    if (examples.children.length) card.append(examples);
    if (row.cases || row.news) {
      const practice = el('button','查看 '+practiceLabel(row.cases,row.news),'translation-action');
      practice.type = 'button';
      practice.addEventListener('click',()=>browseTopic(row.topic,'practice'));
      card.append(practice);
    }
    return card;
  });
  const list = el('div',null,'topic-grid');
  list.append(...cards);
  $('count').textContent = '总量按库内收录统计 · 近一年为含当月的 12 个自然月'+
    (catalog.size<Object.keys(journals).length?' · 已载入 '+catalog.size+' 本期刊的历史索引':'');
  $('results').replaceChildren(list);
  $('active-filters').hidden = true;
  $('paper-pagination').replaceChildren();
}
function renderReading() {
  const panel = $('reading-panel');
  panel.hidden = view!=='favorites';
  if (panel.hidden) return;
  panel.replaceChildren(...[['favorites','已收藏 '+favorites.size],['notes','有笔记 '+notePapers.size]].map(([mode,label])=>{
    const button = el('button',label,'button secondary');
    button.type = 'button';
    button.setAttribute('aria-pressed',String(readingMode===mode));
    button.addEventListener('click',()=>{readingMode=mode;paperPage=1;render();void search();});
    return button;
  }));
}
function render() {
  const query = $('query').value.trim();
  const topic = $('topic').value;
  const source = $('source').value;
  const start = $('year-start').value;
  const end = $('year-end').value;
  const method = $('method').value;
  const sort = view==='scholars'?'latest':$('sort').value;
  const isPapers = view!=='practice';
  const solo = scholarKey(activeScholar);
  renderScholars();
  renderReading();
  if (view==='topics') return renderTopics();
  if (view==='scholars' && !activeScholar) {
    $('results').replaceChildren();
    $('active-filters').hidden = true;
    $('paper-pagination').replaceChildren();
    return;
  }
  const saved = readingMode==='notes'?notePapers:favorites;
  const region = $('region').value;
  const industry = $('industry').value;
  const filtered = view==='practice'
    ? practices.filter(p=>(!region || p.region===region) && (!industry || p.industries.includes(industry)) &&
      (!topic || p.tags.includes(topic)) &&
      matches(query,[p.title,p.source,p.region,p.evidence,p.model,p.gap,p.keywords,...p.industries,...p.tags].join(' ')))
    : papers.filter(p=>(view!=='favorites' || saved.has(p.doi)) &&
      (view!=='scholars' || (!solo && !followedOnly) || p.authors.some(name=>solo?scholarKey(name)===solo:follows.has(scholarKey(name)))) &&
      (!source || p.source===source) &&
      (!start || p.date.slice(0,4)>=start) && (!end || p.date.slice(0,4)<=end) &&
      (!method || p.methods.includes(method)) && (!topic || p.topics.includes(topic)) &&
      (!query || matches(query,[p.title,p.doi,p.source,p.abstract,...p.authors,...p.topics,...p.methods,
        /\p{Script=Han}/u.test(query)?chinese(p.doi,'title'):''].join(' '))));
  filtered.sort((a,b)=>{
    if (isPapers && sort==='citations') return (b.citations ?? -1)-(a.citations ?? -1) || b.date.localeCompare(a.date);
    if (isPapers && sort==='relevance') return (Number(matches(query,b.title))-Number(matches(query,a.title))) ||
      (b.relevance ?? 0)-(a.relevance ?? 0) || b.date.localeCompare(a.date);
    return b.date.localeCompare(a.date);
  });
  if (view!=='scholars') $('count').textContent = isPapers ? filtered.length+' 篇论文 · 已载入 '+papers.length+' 篇题录' :
    filtered.length+' 个研究问题 · 文献缺口待进一步核查';
  paperPage = Math.min(paperPage,pageCount(filtered.length,papersPerPage));
  const first = (paperPage-1)*papersPerPage;
  const shown = isPapers?filtered.slice(first,first+papersPerPage).map(paperCard):filtered.map(practiceCard);
  if (!shown.length) shown.push(el('p',!isPapers?'暂无匹配的商业实践。':view==='favorites' && !saved.size?
    (readingMode==='notes'?'在详情中做过笔记的论文会显示在这里。':'收藏的论文会显示在这里。'):'当前索引暂无匹配。可以调整筛选条件。','empty'));
  const chips = $('active-filters');
  const remove = [];
  for (const [id,value] of [['source',source],['year-start',start],['year-end',end],['topic',topic],['method',method]]) {
    const label = id==='year-start'?value+' 年起':id==='year-end'?'截至 '+value+' 年':value;
    if (value && (isPapers || id==='topic')) remove.push([label,()=>filterBy(id,value)]);
  }
  if (view==='practice') {
    if (region) remove.push([region,()=>filterBy('region',region)]);
    if (industry) remove.push([industry,()=>filterBy('industry',industry)]);
  }
  if (view==='scholars' && activeScholar) remove.push([activeScholar,()=>{activeScholar='';render();}]);
  chips.replaceChildren(...remove.map(([label,clear])=>{
    const chip = el('button',label+' ×','tag');
    chip.type = 'button';
    chip.setAttribute('aria-label','清除筛选 '+label);
    chip.addEventListener('click',clear);
    return chip;
  }));
  chips.hidden = !remove.length;
  if (view==='practice' && !region && !industry && snapshot.candidates.length) {
    const details = el('details',null,'coverage');
    details.open = Boolean(topic);
    details.append(el('summary','近期媒体线索 · 待筛查'));
    const list = el('ul');
    snapshot.candidates.filter(c=>(!topic || c.topics.includes(topic)) &&
      matches(query,[c.title,c.source,...c.topics].join(' '))).slice(0,18).forEach(c=>{
      const item = el('li');
      item.append(link(c.title,c.url),' · '+c.source+' · '+c.date);
      const related = el('div',null,'tags');
      for (const name of c.topics) {
        const button = el('button','查找论文 · '+name,'tag');
        button.type = 'button';
        button.addEventListener('click',()=>browseTopic(name,'papers'));
        related.append(button);
      }
      if (related.children.length) item.append(related);
      list.append(item);
    });
    if (list.children.length) {
      details.append(el('p','以下报道为自动发现的线索，尚未核查建模价值或文献重合。'),list);
      shown.push(details);
    }
  }
  if (view==='scholars') shown.unshift(el('h3',activeScholar+' 的论文 · '+filtered.length+' 篇','author-works'));
  $('results').replaceChildren(...shown);
  const pager = isPapers && pagination('论文',filtered.length,papersPerPage,paperPage,target=>{
    paperPage = target;
    render();
    focusPage($('results'));
  });
  $('paper-pagination').replaceChildren(...(pager?[pager]:[]));
}
function route() {
  const names = {papers:'论文索引',scholars:'学者追踪',topics:'研究热点',favorites:'我的收藏',practice:'商业实践',ssrn:'SSRN 前沿'};
  const route = location.hash.slice(1);
  clearTimeout(inputTimer);
  searchRun++;
  view = Object.hasOwn(names,route)?route:'papers';
  const practice = view==='practice';
  for (const name of Object.keys(names).filter(name=>name!=='ssrn')) {
    const tab = $('nav-'+name);
    if (name===view || (view==='ssrn' && name==='papers')) tab.setAttribute('aria-current','page'); else tab.removeAttribute('aria-current');
  }
  $('section-title').textContent = names[view];
  $('search-form').hidden = view==='topics' || view==='scholars';
  document.querySelector('.filters').hidden = view==='scholars';
  $('paper-filters').hidden = $('sort-label').hidden = $('coverage').hidden = practice || view==='topics' || view==='scholars';
  $('search-button').textContent = practice?'筛选实践':'检索论文';
  $('practice-filters').hidden = !practice;
  $('query').placeholder = practice?'实践、媒体或机制':'标题、作者或 DOI';
  for (const id of ['query','source','year-start','year-end','method','region','industry']) $(id).value = '';
  $('topic').value = pendingTopic;
  pendingTopic = '';
  if (view==='ssrn') $('source').value = 'SSRN';
  $('search-button').removeAttribute('aria-busy');
  paperPage = 1;
  authorPage = 1;
  notice();
  render();
  if (view==='scholars' && activeScholar) $('results').scrollIntoView({block:'start'});
  if (['papers','favorites','scholars','topics'].includes(view)) void search();
}
function filterChanged() {
  paperPage = 1;
  render();
  if (view!=='practice' && ($('source').value || $('year-start').value || $('year-end').value ||
      $('topic').value || $('method').value || $('sort').value!=='latest')) void search();
}
let inputTimer;
$('query').addEventListener('input',()=>{
  clearTimeout(inputTimer);
  filterChanged();
  if (view!=='practice' && $('query').value.trim()) inputTimer = setTimeout(search,350);
});
for (const id of ['source','year-start','year-end','sort','topic','method','region','industry']) $(id).addEventListener('change',()=>{
  const start = $('year-start').value || '2015';
  const end = $('year-end').value || years[0];
  if (start>end) {
    if (id==='year-start') $('year-end').value = start===years[0]?'':start;
    if (id==='year-end') $('year-start').value = end==='2015'?'':end;
  }
  filterChanged();
});
$('search-form').addEventListener('reset',()=>setTimeout(()=>{paperPage=1;$('sort').value='latest';notice();render();},0));
$('search-form').addEventListener('submit',event=>{event.preventDefault();clearTimeout(inputTimer);void search();});
$('refresh').addEventListener('click',()=>{
  $('refresh-result').textContent = $('status').textContent;
  $('refresh-dialog').showModal();
});
$('read-latest').addEventListener('click',async()=>{
  await checkForUpdates();
  $('refresh-result').textContent = $('status').textContent;
});
window.addEventListener('focus',()=>{
  if ($('refresh-dialog').open) $('read-latest').click();
});
$('auto').addEventListener('change',()=>{
  try { localStorage.setItem('om-radar-auto-update',$('auto').checked?'on':'off'); } catch {}
  if ($('auto').checked) void checkForUpdates();
});
$('close-paper').addEventListener('click',()=>dialog.close());
window.addEventListener('hashchange',route);
let lastCheck = Date.now();
function checkForUpdates() {
  lastCheck = Date.now();
  window.dispatchEvent(new Event('radar-check-release'));
  return refresh();
}
function checkWhileVisible() {
  if ($('auto').checked && !document.hidden && Date.now()-lastCheck>=60000) void checkForUpdates();
}
document.addEventListener('visibilitychange',checkWhileVisible);
setInterval(checkWhileVisible,5*60*1000);
route();
$('status').textContent = '正在加载近期论文…';
void refresh();
