export interface Env {
  DB: D1Database;
  APP_ORIGIN: string;
}
const SESSION_DAYS = 7;
const enc = new TextEncoder();
function json(data: unknown, status=200, headers: HeadersInit={}) {
  return new Response(JSON.stringify(data), { status, headers: {
    "content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...headers
  }});
}
function b64(bytes: Uint8Array) {
  let s=''; bytes.forEach(b=>s+=String.fromCharCode(b));
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
}
function unb64(s:string) {
  const b=atob(s.replace(/-/g,'+').replace(/_/g,'/'));
  return Uint8Array.from(b,c=>c.charCodeAt(0));
}
async function sha(s:string) {
  return b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))));
}
async function verifyPassword(password:string, stored:string) {
  const p=stored.split('$');
  if(p.length!==4 || p[0]!=='pbkdf2-sha256') return false;
  const iterations=Number(p[1]);
  if(!Number.isInteger(iterations)||iterations<100000||iterations>1000000) return false;
  const expected=unb64(p[3]);
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unb64(p[2]),iterations},key,expected.length*8);
  const actual=new Uint8Array(bits); let diff=0;
  for(let i=0;i<actual.length;i++) diff|=actual[i]^expected[i];
  return diff===0;
}
function getCookie(req:Request,name:string) {
  for(const part of (req.headers.get('cookie')||'').split(';')) {
    const [k,...v]=part.trim().split('=');
    if(k===name) return v.join('=')||null;
  }
  return null;
}
function cookie(token:string,maxAge:number) {
  return `wasan_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
async function userFor(req:Request,env:Env) {
  const token=getCookie(req,'wasan_session'); if(!token) return null;
  return env.DB.prepare(`SELECT u.id,u.username,u.display_name FROM sessions s
    JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.is_active=1`)
    .bind(await sha(token),new Date().toISOString())
    .first<{id:string;username:string;display_name:string}>();
}
export default {
 async fetch(req:Request,env:Env) {
  const url=new URL(req.url);
  const origin=req.headers.get('origin');
  if(origin && origin!==env.APP_ORIGIN) return json({error:'origin_not_allowed'},403);
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers:{
    'access-control-allow-origin':env.APP_ORIGIN,'access-control-allow-credentials':'true',
    'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type','vary':'Origin'
  }});
  if(url.pathname==='/api/health'&&req.method==='GET') return json({status:'ok',service:'wasan-api'});
  if(url.pathname==='/api/auth/login'&&req.method==='POST') {
    let body:any; try{body=await req.json()}catch{return json({error:'invalid_json'},400)}
    const username=String(body.username||'').trim(), password=String(body.password||'');
    if(!username||!password||username.length>100||password.length>200) return json({error:'invalid_credentials'},400);
    const key=await sha(username.toLowerCase());
    const attempts=await env.DB.prepare(`SELECT COUNT(*) total FROM login_attempts
      WHERE identity_key=? AND attempted_at>datetime('now','-15 minutes') AND succeeded=0`).bind(key).first<{total:number}>();
    if((attempts?.total||0)>=8) return json({error:'too_many_attempts'},429);
    const u=await env.DB.prepare('SELECT id,username,display_name,password_hash FROM users WHERE username=? AND is_active=1')
      .bind(username).first<{id:string;username:string;display_name:string;password_hash:string}>();
    const valid=u?await verifyPassword(password,u.password_hash):false;
    await env.DB.prepare('INSERT INTO login_attempts(id,identity_key,succeeded) VALUES(?,?,?)')
      .bind(crypto.randomUUID(),key,valid?1:0).run();
    if(!valid||!u) return json({error:'invalid_credentials'},401);
    await env.DB.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(new Date().toISOString()).run();
    const token=b64(crypto.getRandomValues(new Uint8Array(32))), tokenHash=await sha(token);
    const expiry=new Date(Date.now()+SESSION_DAYS*86400000).toISOString();
    await env.DB.prepare('INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)')
      .bind(crypto.randomUUID(),u.id,tokenHash,expiry).run();
    return json({user:{id:u.id,username:u.username,displayName:u.display_name}},200,{'set-cookie':cookie(token,SESSION_DAYS*86400)});
  }
  if(url.pathname==='/api/auth/logout'&&req.method==='POST') {
    const token=getCookie(req,'wasan_session');
    if(token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha(token)).run();
    return json({ok:true},200,{'set-cookie':'wasan_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
  }
  if(url.pathname==='/api/auth/me'&&req.method==='GET') {
    const u=await userFor(req,env);
    return u?json({user:{id:u.id,username:u.username,displayName:u.display_name}}):json({error:'unauthorized'},401);
  }
  if(url.pathname==='/api/settings'&&req.method==='GET') {
    if(!await userFor(req,env)) return json({error:'unauthorized'},401);
    const result=await env.DB.prepare('SELECT key,value FROM app_settings').all<{key:string;value:string}>();
    return json({settings:Object.fromEntries((result.results||[]).map(x=>[x.key,x.value]))});
  }
  return json({error:'not_found'},404);
 }
};
