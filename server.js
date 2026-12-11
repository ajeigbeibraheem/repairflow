import http from 'node:http';
import {readFile} from 'node:fs/promises';
const files = new Map([['/','index.html'],['/index.html','index.html'],['/style.css','style.css'],['/src/app.js','src/app.js'],['/src/domain.js','src/domain.js'],['/src/storage.js','src/storage.js']]);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8'};
http.createServer(async (req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;const file=files.get(path);
 if(!file){res.writeHead(404);res.end('Not found');return;}
 try{const content=await readFile(new URL(file,import.meta.url));res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)],'X-Content-Type-Options':'nosniff'});res.end(content);}catch{res.writeHead(500);res.end('Unable to load file');}
}).listen(Number(process.env.PORT || 8080),'127.0.0.1',()=>console.log(`RepairFlow running at http://localhost:${process.env.PORT || 8080}`));
