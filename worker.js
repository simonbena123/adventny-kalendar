const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function sign(secret,value){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,enc.encode(value)))}
function equal(a,b){if(typeof a!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
const reply=(body,status=200,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
const cookie='__Host-advent';
const loginPage=(error='')=>reply(`<!doctype html><html lang="sk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f8eee3"><title>Only for you.</title><style>*{box-sizing:border-box}body{margin:0;background:#f8eee3;color:#742e3c;font-family:system-ui;min-height:100dvh;display:grid;place-items:center}main{text-align:center;width:min(90%,350px);padding:24px}h1{font:italic 46px Georgia;margin:16px 0}p{color:#88666a}small{letter-spacing:2px}input{width:100%;padding:15px;text-align:center;letter-spacing:12px;font-size:26px;border:1px solid #d8b9b5;border-radius:14px;background:#fff7ef;color:#742e3c}button{width:100%;margin-top:14px;border:0;border-radius:30px;padding:14px;background:#742e3c;color:#fff7ef;font:inherit}footer{margin-top:25px;font-size:12px;color:#88666a}</style><main><small>JUST FOR YOU · 2026</small><div style="font-size:45px;margin-top:20px">♡</div><h1>Only for you.</h1><p>Niektoré dátumy sú výnimočnejšie ako ostatné.</p><form method="post" action="/login"><input aria-label="Štvormiestny PIN" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off"><button>Otvoriť kalendár ♡</button></form><p role="alert">${error}</p><footer>Malá nápoveda: náš deň. ♡</footer></main><script>document.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,alert=document.querySelector("[role=alert]");try{const res=await fetch("/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","X-Advent-Login":"1"},body:new URLSearchParams(new FormData(form)),credentials:"same-origin"});if(res.ok&&res.redirected){location.replace("/");return}alert.textContent=res.status===429?"Príliš veľa pokusov. Skús o minútu.":res.status===401?"Skús to ešte raz, láska.":"Prihlásenie zlyhalo ("+res.status+").";}catch{alert.textContent="Skús to znova.";}});</script></html>`,error?401:200,{'Content-Type':'text/html; charset=utf-8'});
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname;
 if(!/^\d{4}$/.test(env.CALENDAR_PIN||'')||!env.SESSION_SECRET||env.SESSION_SECRET.length<32||!env.LOGIN_LIMIT)return reply('Kalendár sa pripravuje.',503);
 if(p==='/login'&&req.method==='POST'){
 const origin=req.headers.get('Origin'), site=req.headers.get('Sec-Fetch-Site'), referer=req.headers.get('Referer');
 if(req.headers.get('X-Advent-Login')!=='1' || site==='cross-site' || (origin&&origin!=='null'&&origin!==u.origin))return reply('Otvor kalendár priamo v Safari a skús znova.',403);
 const limit=await env.LOGIN_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'});if(!limit.success)return reply('Príliš veľa pokusov. Skús o minútu.',429,{'Retry-After':'60'});
 if(!(req.headers.get('Content-Type')||'').startsWith('application/x-www-form-urlencoded'))return reply('Bad request',400);
 const body=await req.text();if(body.length>128)return reply('Bad request',400);
 const pin=new URLSearchParams(body).get('pin')||'';
 if(!equal(pin,env.CALENDAR_PIN))return loginPage('Skús to ešte raz, láska.');
 const exp=Math.floor(Date.now()/1000)+86400*30;const value=exp+'.'+crypto.randomUUID();const token=value+'.'+await sign(env.SESSION_SECRET,value);
 return reply(null,303,{Location:'/', 'Set-Cookie':cookie+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000'});
 }
 const token=(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
 const parts=token.split('.');const valid=parts.length===3&&Number(parts[0])>Date.now()/1000&&equal(parts[2],await sign(env.SESSION_SECRET,parts[0]+'.'+parts[1]));
 if(!valid)return (p==='/'||p==='/index.html'||p==='/login')&&req.method==='GET'?loginPage():reply('Unauthorized',401);
 if(p==='/logout'&&req.method==='POST'&&req.headers.get('Origin')===u.origin)return reply(null,303,{Location:'/', 'Set-Cookie':cookie+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'});
 if(!['GET','HEAD'].includes(req.method))return reply('Method not allowed',405);
 if(!['/','/index.html','/app.js','/content.js','/manifest.json','/icon.svg','/sw.js'].includes(p))return reply('Not found',404);
 const asset=await env.ASSETS.fetch(req);const h=new Headers(asset.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);return new Response(asset.body,{status:asset.status,headers:h});
}};