import {journals,mergePapers,watch} from './sources.mjs';
import {seeds,practices} from './curated.mjs';
import {researchMethods,researchTopics,withResearch} from './taxonomy.mjs';
import {chinese,translatePaper} from './translation.mjs';
import {el,link,doi,tags,translationLine,showPaper} from './paper-detail.mjs';

const $ = id => document.getElementById(id);
let snapshot = {papers:[],candidates:[],time:''};
const catalog = new Map();
const inFlight = new Map();
let papers = seeds.map(withResearch);
let view = 'papers';
let limit = 20;
let searchRun = 0;
let latestRequest;
let visiblePapers = [];
let activeScholar = '';
let followedOnly = false;
let readingMode = 'favorites';
let pendingTopic = '';
const format = new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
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
const recommended = [...watch.map(x=>x.query || x.name),'Jing-Sheng Song','Luyi Yang','Yunan Liu','Gerard P. Cachon','Itai Ashlagi','Marshall L. Fisher'];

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
const years = Array.from({length:new Date().getFullYear()-2014},(_,i)=>String(new Date().getFullYear()-i));
select('year','2015 年起',years);
select('year-start','不限起始年',years);
select('year-end','不限结束年',years);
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
}
async function refresh() {
  if (latestRequest) return latestRequest;
  $('refresh').disabled = true;
  latestRequest = (async()=>{
    try {
      snapshot = await json('./snapshot.json');
      rebuild();
      $('status').textContent = snapshot.time ? '最近更新 '+format.format(new Date(snapshot.time)) : '近期索引已载入';
      render();
    } catch {
      $('status').textContent = '近期快照暂未连通，历史索引仍可检索。';
    } finally {
      latestRequest = null;
      $('refresh').disabled = false;
    }
  })();
  return latestRequest;
}
function loadSource(source) {
  if (catalog.has(source)) return Promise.resolve();
  if (inFlight.has(source)) return inFlight.get(source);
  const request = json('./catalog/'+journals[source]+'.json')
    .then(rows=>catalog.set(source,rows))
    .finally(()=>inFlight.delete(source));
  inFlight.set(source,request);
  return request;
}
async function search() {
  const token = ++searchRun;
  if (view==='practice' || view==='topics') return;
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
  followedOnly = false;
  for (const key of ['query','source','year','year-start','year-end','method','topic']) $(key).value = '';
  if (dialog.open) dialog.close();
  if (location.hash!=='#scholars') location.hash = 'scholars';
  else {
    limit = 20;
    render();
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
  input.placeholder = '输入作者署名';
  input.setAttribute('aria-label','关注指定作者');
  const submit = el('button','添加关注','button secondary');
  add.append(input,submit);
  add.addEventListener('submit',event=>{
    event.preventDefault();
    const name = input.value.trim();
    const key = scholarKey(name);
    if (!key) return;
    follows.set(key,name);
    savePreferences('scholars',follows);
    viewScholar(name);
  });
  const list = el('div',null,'scholar-list');
  const names = new Map([...follows,...recommended.filter(name=>!follows.has(scholarKey(name))).map(name=>[scholarKey(name),name])]);
  for (const name of names.values()) {
    const card = el('div',null,'scholar');
    const key = scholarKey(name);
    const portfolio = papers.filter(p=>p.authors.some(author=>scholarKey(author)===key));
    const latest = portfolio.reduce((date,p)=>p.date>date?p.date:date,'');
    card.append(el('strong',name),el('p',portfolio.length?'已载入 '+portfolio.length+' 篇 · 最新 '+latest:'查看索引中的论文','topic-count'),
      authorActionForCard(name));
    list.append(card);
  }
  const feed = el('button',followedOnly?'显示全部论文':'只看已关注学者','button secondary');
  feed.type = 'button';
  feed.setAttribute('aria-pressed',String(followedOnly));
  feed.addEventListener('click',()=>{
    followedOnly = !followedOnly;
    activeScholar = '';
    limit = 20;
    render();
    void search();
  });
  panel.replaceChildren(el('p','关注作者后，可以集中查看他们在站内索引中的论文。','muted'),add,list,feed);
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
  const topic = p.topics.find(value=>practices.some(practice=>practice.tags.includes(value)));
  const options = {onRelated:openPaper,onTitle:render,onFilter:filterBy,favorite:favoriteButton,scholar:authorAction,
    onNote:(paper,hasNote)=>{
      if (notePapers.has(paper.doi)===hasNote) return;
      if (hasNote) notePapers.set(paper.doi,paper.source); else notePapers.delete(paper.doi);
      savePreferences('note-papers',notePapers);
      if (view==='favorites') render();
    },
    onPractice:topic?()=>browseTopic(topic,'practice'):null};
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
  card.append(el('h3',p.title),el('p',p.evidence,'evidence'),tags(p.tags,[],filterBy));
  const actions = el('div',null,'actions');
  actions.append(link('媒体原文',p.url),el('span',p.region),el('span','初筛文献 '+p.checked));
  const details = el('details');
  details.append(el('summary','建模切入点与相邻文献'),el('h4','决策与模型'),el('p',p.model),
    el('h4','与现有研究的距离'),el('p',p.gap));
  if (p.observe) details.append(el('h4','可观察数据'),el('p',p.observe));
  const refs = el('ul');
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
  for (const id of ['query','source','year','year-start','year-end','method','region']) $(id).value = '';
  pendingTopic = topic;
  if (location.hash==='#'+route) {
    $('topic').value = pendingTopic;
    pendingTopic = '';
    filterChanged();
  } else location.hash = route;
}
function renderTopics() {
  const recentDate = new Date();
  recentDate.setMonth(recentDate.getMonth()-6);
  const since = recentDate.toISOString().slice(0,10);
  const groups = Object.values(researchTopics).flatMap(Object.keys);
  const recentPapers = snapshot.papers.filter(p=>p.date>=since).map(withResearch);
  const statistics = groups.map(topic=>({topic,
    recent:recentPapers.filter(p=>p.topics.includes(topic)).length,
    cases:practices.filter(p=>p.tags.includes(topic)).length}))
    .filter(row=>row.recent || row.cases).sort((a,b)=>b.recent-a.recent || b.cases-a.cases);
  const cards = statistics.map(row=>{
    const card = el('article',null,'scholar');
    const topic = el('button',row.topic,'title-button');
    topic.type = 'button';
    topic.addEventListener('click',()=>browseTopic(row.topic,'papers'));
    card.append(topic,el('p',row.recent+' 篇近期论文 · '+row.cases+' 个精选实践','topic-count'));
    if (row.cases) {
      const practice = el('button','查看实践','translation-action');
      practice.type = 'button';
      practice.addEventListener('click',()=>browseTopic(row.topic,'practice'));
      card.append(practice);
    }
    return card;
  });
  const list = el('div',null,'scholar-list');
  list.append(...cards);
  $('count').textContent = '按最近六个月的站点快照统计';
  $('results').replaceChildren(list);
  $('active-filters').hidden = $('more').hidden = $('translate-page').hidden = true;
}
function renderReading() {
  const panel = $('reading-panel');
  panel.hidden = view!=='favorites';
  if (panel.hidden) return;
  panel.replaceChildren(...[['favorites','已收藏 '+favorites.size],['notes','有笔记 '+notePapers.size]].map(([mode,label])=>{
    const button = el('button',label,'button secondary');
    button.type = 'button';
    button.setAttribute('aria-pressed',String(readingMode===mode));
    button.addEventListener('click',()=>{readingMode=mode;limit=20;render();void search();});
    return button;
  }));
}
function render() {
  const query = $('query').value.trim();
  const topic = $('topic').value;
  const source = $('source').value;
  const year = $('year').value;
  const start = $('year-start').value;
  const end = $('year-end').value;
  const method = $('method').value;
  const sort = $('sort').value;
  const isPapers = view!=='practice';
  const solo = scholarKey(activeScholar);
  renderScholars();
  renderReading();
  if (view==='topics') return renderTopics();
  const saved = readingMode==='notes'?notePapers:favorites;
  const filtered = view==='practice'
    ? practices.filter(p=>(!$('region').value || p.region===$('region').value) && (!topic || p.tags.includes(topic)) &&
      matches(query,[p.title,p.source,p.evidence,p.model,p.gap,p.keywords,...p.tags].join(' ')))
    : papers.filter(p=>(view!=='favorites' || saved.has(p.doi)) &&
      (view!=='scholars' || (!solo && !followedOnly) || p.authors.some(name=>solo?scholarKey(name)===solo:follows.has(scholarKey(name)))) &&
      (!source || p.source===source) && (!year || p.date.startsWith(year)) &&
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
  $('count').textContent = isPapers ? filtered.length+' 篇论文 · 已载入 '+papers.length+' 篇题录' :
    filtered.length+' 个研究问题 · 文献缺口待进一步核查';
  visiblePapers = isPapers?filtered.slice(0,limit):[];
  const shown = filtered.slice(0,limit).map(isPapers?paperCard:practiceCard);
  $('translate-page').hidden = !isPapers || !visiblePapers.some(p=>!chinese(p.doi,'title'));
  if (!shown.length) shown.push(el('p',!isPapers?'暂无匹配的商业实践。':view==='favorites' && !saved.size?
    (readingMode==='notes'?'在详情中做过笔记的论文会显示在这里。':'收藏的论文会显示在这里。'):'当前索引暂无匹配。可以调整筛选条件。','empty'));
  const chips = $('active-filters');
  const remove = [];
  for (const [id,value] of [['source',source],['year',year],['year-start',start],['year-end',end],['topic',topic],['method',method]]) {
    if (value && (isPapers || id==='topic')) remove.push([value,()=>filterBy(id,value)]);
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
  if (view==='practice' && snapshot.candidates.length) {
    const details = el('details',null,'coverage');
    details.append(el('summary','近期媒体线索 · 待筛查'));
    const list = el('ul');
    snapshot.candidates.filter(c=>matches(query,c.title+' '+c.source)).slice(0,18).forEach(c=>{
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
  $('more').hidden = view==='practice' || filtered.length<=limit;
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
  $('search-form').hidden = view==='topics';
  $('paper-filters').hidden = $('sort-label').hidden = $('coverage').hidden = practice || view==='topics';
  $('search-button').textContent = practice?'筛选实践':'检索论文';
  $('practice-filters').hidden = !practice;
  $('query').placeholder = practice?'实践、媒体或机制':'标题、作者或 DOI';
  for (const id of ['query','source','year','year-start','year-end','method','region']) $(id).value = '';
  $('topic').value = pendingTopic;
  pendingTopic = '';
  if (view==='ssrn') $('source').value = 'SSRN';
  $('search-button').removeAttribute('aria-busy');
  limit = 20;
  notice();
  render();
  if (view==='favorites' || (view==='scholars' && (activeScholar || followedOnly)) || (view==='papers' && $('topic').value)) void search();
}
function filterChanged() {
  limit = 20;
  render();
  if (view!=='practice' && ($('source').value || $('year').value || $('year-start').value || $('year-end').value ||
      $('topic').value || $('method').value || $('sort').value!=='latest')) void search();
}
let inputTimer;
$('query').addEventListener('input',()=>{
  clearTimeout(inputTimer);
  filterChanged();
  if (view!=='practice' && $('query').value.trim()) inputTimer = setTimeout(search,350);
});
for (const id of ['source','year','year-start','year-end','sort','topic','method','region']) $(id).addEventListener('change',()=>{
  if (id==='year' && $('year').value) $('year-start').value = $('year-end').value = '';
  if ((id==='year-start' || id==='year-end') && $(id).value) $('year').value = '';
  filterChanged();
});
$('search-form').addEventListener('reset',()=>setTimeout(()=>{limit=20;$('sort').value='latest';notice();render();},0));
$('search-form').addEventListener('submit',event=>{event.preventDefault();clearTimeout(inputTimer);void search();});
$('more').addEventListener('click',()=>{limit+=20;render();});
$('refresh').addEventListener('click',refresh);
$('auto').addEventListener('change',()=>{
  try { localStorage.setItem('om-radar-auto-update',$('auto').checked?'on':'off'); } catch {}
  if ($('auto').checked) void refresh();
});
$('close-paper').addEventListener('click',()=>dialog.close());
$('translate-page').addEventListener('click',async()=>{
  const batch = visiblePapers.filter(p=>!chinese(p.doi,'title')).slice(0,20);
  if (!batch.length) return;
  $('translate-page').disabled = true;
  try {
    for (let i=0;i<batch.length;i++) {
      $('translate-page').textContent = '翻译标题 '+(i+1)+' / '+batch.length;
      await translatePaper(batch[i],'title');
    }
    render();
  } catch {
    render();
    notice('部分译文暂未生成，可点击单篇标题下方的按钮重试。');
  } finally {
    $('translate-page').disabled = false;
    $('translate-page').textContent = '翻译当前页标题';
  }
});
window.addEventListener('hashchange',route);
setInterval(()=>{if ($('auto').checked && !document.hidden) void refresh();},10*60*1000);
route();
$('status').textContent = '正在加载近期论文…';
void refresh();
