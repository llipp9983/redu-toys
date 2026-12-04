// Minimal CDP client using Node's global WebSocket.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
export async function launch({port=9333, userDir, extra=[]}){
  const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
  fs.rmSync(userDir,{recursive:true,force:true});
  const p=spawn(chrome,['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${userDir}`,'--autoplay-policy=no-user-gesture-required','--no-first-run','--hide-scrollbars','--mute-audio',...extra,'about:blank'],{stdio:'ignore'});
  let ws;
  for(let i=0;i<50;i++){try{const list=await getJSON(`http://127.0.0.1:${port}/json/list`);const t=list.find(x=>x.type==='page');if(t){ws=t.webSocketDebuggerUrl;break}}catch{}await sleep(200)}
  const sock=new WebSocket(ws);await new Promise(r=>sock.onopen=r);
  let id=0;const pending=new Map();const listeners=[];
  sock.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const {res,rej}=pending.get(m.id);pending.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result)}else listeners.forEach(f=>f(m))};
  const send=(method,params={})=>new Promise((res,rej)=>{const i=++id;pending.set(i,{res,rej});sock.send(JSON.stringify({id:i,method,params}))});
  const evalJS=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value};
  return {send,evalJS,on:f=>listeners.push(f),close:()=>{try{sock.close()}catch{};p.kill()}};
}
function getJSON(u){return new Promise((res,rej)=>http.get(u,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d))}catch(e){rej(e)}})}).on('error',rej))}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export function serve(dir,port){const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};return http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0].split('#')[0]);if(u.endsWith('/'))u+='index.html';const f=path.join(dir,u);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});s.end(d)})}).listen(port)}
