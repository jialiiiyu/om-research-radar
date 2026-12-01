import {chinese,translatePaper} from './translation.mjs';

export function el(tag,content,className) {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (className) node.className = className;
  return node;
}
export function link(text,url) {
  const node = el('a',text);
  node.href = url;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}
export function doi(p) {return 'https://doi.org/'+p.doi.split('/').map(encodeURIComponent).join('/');}
export function tags(topics,methods=[],onFilter) {
  const wrap = el('div',null,'tags');
  for (const [kind,list] of [['topic',topics],['method',methods]]) {
    for (const value of list) {
      const node = el(onFilter?'button':'span',value,kind==='topic'?'tag':'tag method');
      if (onFilter) {
        node.type = 'button';
        node.setAttribute('aria-label','筛选'+(kind==='topic'?'主题：':'方法：')+value);
        node.setAttribute('aria-pressed',String(document.getElementById(kind).value===value));
        node.addEventListener('click',()=>onFilter(kind,value));
      }
      wrap.append(node);
    }
  }
  return wrap;
}
function section(title,...children) {
  const node = el('section');
  node.append(el('h3',title),...children);
  return node;
}
const queued = [];
const jobs = new WeakMap();
let running = false;
let retryAfter = 0;
async function runTranslations() {
  if (running) return;
  running = true;
  try {
    while (queued.length) {
      const row = queued.shift();
      if (!row.isConnected) continue;
      if (Date.now()<retryAfter) {
        if (row.dataset.field==='abstract') row.textContent = '中文节译暂未载入，可先阅读摘要原文。';
        continue;
      }
      try { await jobs.get(row)?.(); }
      catch { retryAfter = Date.now()+120000; }
    }
  } finally { running = false; }
}
const observer = new IntersectionObserver(entries=>{
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    queued.push(entry.target);
  }
  void runTranslations();
});
export function stopTranslationIn(container) {
  container.querySelectorAll('.translation').forEach(row=>observer.unobserve(row));
}
export function translationLine(p,field,detail=false) {
  const row = el('div',null,'translation');
  row.dataset.field = field;
  const cached = chinese(p.doi,field);
  if (cached) {
    row.textContent = cached;
    return row;
  }
  if (field==='title') {
    const subjects = p.topics.slice(0,2).join('、');
    const method = p.methods[0];
    row.textContent = subjects ? '研究方向 · '+subjects+(method?'，涉及'+method:'')
      : method ? '研究方法 · '+method : '研究方向待识别';
  } else row.textContent = '正在准备中文节译…';
  jobs.set(row,async()=>{
    try {
      const translated = await translatePaper(p,field);
      if (translated) row.textContent = translated;
    } catch (error) {
      if (field==='abstract') row.textContent = '中文节译暂未载入，可先阅读摘要原文。';
      throw error;
    }
  });
  queueMicrotask(()=>{
    if (!row.isConnected) return;
    if (detail) {
      if (Date.now()<retryAfter) {
        if (field==='abstract') row.textContent = '中文节译暂未载入，可先阅读摘要原文。';
        return;
      }
      queued.unshift(row);
      void runTranslations();
    } else observer.observe(row);
  });
  return row;
}
const terms = title => new Set(title.toLowerCase().match(/[a-z]{4,}/g)?.filter(w=>!['with','from','under','through','study','model','using','approach','their'].includes(w)) || []);
export function relatedPapers(p,pool) {
  const original = terms(p.title);
  return pool.flatMap(candidate=>{
    if (candidate.doi===p.doi || candidate.title.toLowerCase()===p.title.toLowerCase()) return [];
    const sharedWords = [...terms(candidate.title)].filter(word=>original.has(word)).length;
    const sharedTopics = candidate.topics.filter(topic=>p.topics.includes(topic)).length;
    const sharedMethods = candidate.methods.filter(method=>p.methods.includes(method)).length;
    const score = sharedWords*2 + sharedTopics*3 + sharedMethods;
    return (sharedTopics || sharedWords>=2) && score ? [{candidate,score}] : [];
  }).sort((a,b)=>b.score-a.score || b.candidate.date.localeCompare(a.candidate.date)).slice(0,6).map(row=>row.candidate);
}
export function showPaper(p,pool,{onRelated,onFilter,onNote,onPractice,favorite,scholar}) {
  const dialog = document.getElementById('paper-dialog');
  const body = document.getElementById('paper-detail');
  const title = el('h2',p.title);
  title.id = 'paper-title';
  const actions = el('div',null,'actions');
  actions.append(link(p.source==='SSRN'?'打开 SSRN 原文':'打开期刊原文',doi(p)));
  actions.append(favorite(p));
  if (p.pdf) actions.append(link('公开 PDF',p.pdf));
  const cite = el('button','复制 BibTeX','button secondary');
  cite.type = 'button';
  const citationStatus = el('span');
  citationStatus.setAttribute('role','status');
  cite.addEventListener('click',async()=>{
    const safe = value=>value.replace(/[{}\\]/g,' ');
    const key = p.doi.replace(/[^a-z0-9]/gi,'');
    const citation = '@article{'+key+',\n  title = {'+safe(p.title)+'},\n  author = {'+
      safe(p.authors.join(' and '))+'},\n  journal = {'+safe(p.source)+'},\n  year = {'+p.date.slice(0,4)+'},\n  doi = {'+safe(p.doi)+'}\n}';
    try {
      await navigator.clipboard.writeText(citation);
      citationStatus.textContent = '已复制引用。';
    } catch {
      const box = el('textarea',null,'note-input');
      box.readOnly = true;
      box.value = citation;
      box.setAttribute('aria-label','BibTeX 引用');
      citationStatus.replaceChildren(box);
      box.select();
    }
  });
  actions.append(cite,citationStatus);
  const left = el('div');
  const right = el('div');
  const grid = el('div',null,'detail-grid');
  const abstract = /\p{Script=Han}/u.test((p.abstract || '').slice(0,30)) ? '' : p.abstract;
  left.append(section('摘要原文',el('p',abstract || '当前元数据未提供摘要，可在原文页面查看。')));
  if (abstract || chinese(p.doi,'abstract')) left.append(section('中文摘要节译',translationLine(p,'abstract',true)));
  const references = el('ul',null,'aligned-list');
  for (const item of relatedPapers(p,pool)) {
    const row = el('li');
    const button = el('button',item.title,'title-button');
    button.type = 'button';
    button.addEventListener('click',()=>onRelated(item));
    row.append(button,el('div',item.source+' · '+item.date,'muted'));
    references.append(row);
  }
  left.append(section('关联论文',...(references.children.length?
    [el('p','按主题、方法和标题匹配','muted'),references]:[el('p','索引中暂无足够相近的论文。','muted')])));
  if (onPractice) {
    const openCases = el('button','按主题查看实践','button secondary');
    openCases.type = 'button';
    openCases.addEventListener('click',onPractice);
    left.append(section('相关商业实践',openCases));
  }
  const authors = el('ul',null,'aligned-list');
  for (const name of p.authors.filter(Boolean)) {
    const institutions = p.affiliations?.find(author=>author.name===name)?.institutions;
    const item = el('li');
    item.append(scholar(name),el('div',institutions?.join(' / ') || '机构未收录','muted'));
    authors.append(item);
  }
  right.append(section('作者与机构',authors));
  const notes = el('textarea',null,'note-input');
  notes.setAttribute('aria-label','我的笔记');
  notes.placeholder = '记录研究问题、模型假设或可延伸的方向';
  const stored = 'om-radar-note-'+p.doi;
  const noteStatus = el('p','笔记保存在当前浏览器。','muted');
  noteStatus.setAttribute('role','status');
  try { notes.value = localStorage.getItem(stored) || ''; } catch {}
  notes.addEventListener('input',()=>{
    try {
      if (notes.value) localStorage.setItem(stored,notes.value); else localStorage.removeItem(stored);
      onNote(p,Boolean(notes.value.trim()));
      noteStatus.textContent = '已保存到当前浏览器。';
    } catch { noteStatus.textContent = '浏览器存储不可用，笔记暂无法保存。'; }
  });
  right.append(section('我的笔记',notes,noteStatus));
  grid.append(left,right);
  stopTranslationIn(body);
  body.replaceChildren(el('p',p.source+' · '+p.date+' · '+p.doi,'meta'),title,translationLine(p,'title',true),
    tags(p.topics,p.methods,onFilter),actions,grid);
  if (!dialog.open) dialog.showModal(); else dialog.scrollTop = 0;
}
