import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const files = {
  'index.html':'text/html; charset=utf-8',
  'style.css':'text/css; charset=utf-8',
  'app.mjs':'text/javascript; charset=utf-8',
  'curated.mjs':'text/javascript; charset=utf-8',
  'sources.mjs':'text/javascript; charset=utf-8',
  'taxonomy.mjs':'text/javascript; charset=utf-8',
  'paper-detail.mjs':'text/javascript; charset=utf-8',
  'translation.mjs':'text/javascript; charset=utf-8',
  'translation-worker.mjs':'text/javascript; charset=utf-8',
  'snapshot.json':'application/json; charset=utf-8'
};
const port = Number(process.env.RADAR_PORT || 4173);
createServer(async (req,res)=>{
  const path = (req.url || '/').split('?')[0].slice(1) || 'index.html';
  const type = Object.hasOwn(files,path) ? files[path] :
    /^catalog\/(?:index|[\dX-]+)\.json$/.test(path) ? files['snapshot.json'] : null;
  if (type) {
    try {
      const contents = await readFile(new URL(path,import.meta.url));
      res.writeHead(200,{'Content-Type':type});
      return res.end(contents);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        res.writeHead(500);
        return res.end();
      }
    }
  }
  res.writeHead(404);
  res.end();
}).listen(port,'127.0.0.1',()=>console.log('Local http://127.0.0.1:'+port));
