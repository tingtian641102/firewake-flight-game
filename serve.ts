import {createServer} from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('./game/',import.meta.url));
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg','.txt':'text/plain'};
const server=createServer((req,res)=>{
  try{
    let path=decodeURIComponent(new URL(req.url||'/','http://localhost/').pathname);
    if(path==='/')path='/index.html';
    const filename=resolve(base,'.'+path);
    if(!filename.startsWith(base)||!['GET','HEAD'].includes(req.method||''))throw new Error();
    const info=statSync(filename);
    if(!info.isFile())throw new Error();
    res.writeHead(200,{'Content-Type':types[extname(filename)]||'application/octet-stream','Cache-Control':'no-cache','Content-Length':info.size,'X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else createReadStream(filename).pipe(res);
  }catch{res.writeHead(404);res.end('Not found')}
});
const port=Number(process.env.PORT||3000);
server.listen(port,'0.0.0.0',()=>console.log('Firewake on port',port));
