import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';

const release = process.argv[2];
if (!/^[a-z0-9-]{1,64}$/i.test(release || '')) throw Error('A Pages release ID is required.');
const output = new URL('./dist/',import.meta.url);
await mkdir(output,{recursive:true});

const readJSON = async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const manifest = await readJSON('./catalog/index.json');
const snapshot = await readJSON('./snapshot.json');
const shards = [['recent',snapshot.papers]];
for (const {file} of Object.values(manifest.sources)) {
  shards.push([file.slice(0,-5),await readJSON('./catalog/'+file)]);
}
for (const [shard,papers] of shards) {
  const translations = await readJSON('./zh/'+shard+'.json');
  const missing = papers.find(p=>!translations[p.doi]?.[0] || (p.abstract?.trim() && !translations[p.doi]?.[1]));
  if (missing) throw Error('Incomplete Chinese index '+shard+' · '+missing.doi);
}

const files = ['index.html','style.css','app.mjs','curated.mjs','sources.mjs','taxonomy.mjs',
  'translation.mjs','paper-detail.mjs'];
const checkRelease = `<script>
(() => {
  const release = "${release}";
  const check = async () => {
    try {
      const manifest = new URL('./release.json', location.href);
      manifest.searchParams.set('check', Date.now());
      const response = await fetch(manifest, {cache:'no-store', signal:AbortSignal.timeout(6000)});
      if (!response.ok) return;
      const latest = (await response.json()).release;
      const target = new URL(location.href);
      if (typeof latest === 'string' && /^[a-z0-9-]{1,64}$/i.test(latest) &&
          latest !== release && target.searchParams.get('v') !== latest) {
        target.searchParams.set('v', latest);
        location.replace(target);
      }
    } catch {}
  };
  void check();
  window.addEventListener('radar-check-release', check);
  window.addEventListener('pageshow', event => { if (event.persisted) void check(); });
})();
</script>`;

await Promise.all(files.map(async name=>{
  let text = await readFile(new URL(name,import.meta.url),'utf8');
  text = text.replace(/(["'])(\.\/[\w-]+\.(?:mjs|css))\1/g,
    (_,quote,path)=>quote+path+'?v='+release+quote);
  if (name==='index.html') text = text.replace('</head>',checkRelease+'\n</head>');
  await writeFile(new URL(name,output),text);
}));
await cp(new URL('./catalog/',import.meta.url),new URL('catalog/',output),{recursive:true});
await cp(new URL('./zh/',import.meta.url),new URL('zh/',output),{recursive:true});
await cp(new URL('./snapshot.json',import.meta.url),new URL('snapshot.json',output));
await writeFile(new URL('release.json',output),JSON.stringify({release})+'\n');
