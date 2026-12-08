'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createClient}=require('@supabase/supabase-js');
const ROOT=__dirname;
const PORT=Number(process.env.PORT||3000),HOST=process.env.HOST||'0.0.0.0';
const ADMIN_USERNAME=(process.env.BANIDO_ADMIN_USERNAME||'ryztyl').trim().toLowerCase();
const ADMIN_PASSWORD=process.env.BANIDO_ADMIN_PASSWORD||(process.env.NODE_ENV==='production'?'':'drstd77');
const SESSION_MS=12*60*60*1000,sessions=new Map(),limits=new Map();
const SUPABASE_URL=process.env.SUPABASE_URL||'',SUPABASE_SERVICE_ROLE_KEY=process.env.SUPABASE_SERVICE_ROLE_KEY||'';
const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const statuses=new Set(['draft','ready','submitted','review','resolved','rejected']);
const categories=new Set(['Penipuan','Penyamaran identitas','Spam','Pelecehan atau ancaman','Akun diretas','Konten berbahaya','Lainnya']);
const mime={'.mp4':'video/mp4','.webm':'video/webm','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};
function send(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});res.end(JSON.stringify(data))}
function body(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>1048576){reject(Error('Payload terlalu besar.'));req.destroy()}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{})}catch{reject(Error('JSON tidak valid.'))}});req.on('error',reject)})}
function clean(v,n){return typeof v==='string'?v.trim().slice(0,n):''}
function validUrl(s){if(!s)return true;try{return ['http:','https:'].includes(new URL(s).protocol)}catch{return false}}
function hashPassword(password,salt){return new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(e,key)=>e?reject(e):resolve(key.toString('hex'))))}
async function makeUser(username,password,role='user'){const salt=crypto.randomBytes(16).toString('hex');return {id:crypto.randomUUID(),username,username_key:username.toLowerCase(),password_salt:salt,password_hash:await hashPassword(password,salt),role,active:true,created_at:new Date().toISOString()}}
async function verifyPassword(user,password){const hash=await hashPassword(password,user.password_salt);const a=Buffer.from(hash,'hex'),b=Buffer.from(user.password_hash,'hex');return a.length===b.length&&crypto.timingSafeEqual(a,b)}
function dbError(error){if(error)throw error}
async function init(){
 if(!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY)throw Error('Set SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY sebelum server dijalankan.');
 if(process.env.NODE_ENV==='production'&&(!ADMIN_PASSWORD||ADMIN_PASSWORD.length<16))throw Error('Set BANIDO_ADMIN_PASSWORD minimal 16 karakter untuk production.');
 const {data:found,error}=await db.from('users').select('*').eq('username_key',ADMIN_USERNAME).maybeSingle();dbError(error);
 if(!found){const admin=await makeUser(ADMIN_USERNAME,ADMIN_PASSWORD,'admin');const {error:e}=await db.from('users').insert(admin);dbError(e)}
 else if(found.role!=='admin'){const {error:e}=await db.from('users').update({role:'admin'}).eq('id',found.id);dbError(e)}
 const {error:check}=await db.from('reports').select('id').limit(1);dbError(check);
}
function sessionToken(req){const h=req.headers.authorization||'';return h.startsWith('Bearer ')?h.slice(7):''}
async function sessionUser(req){const token=sessionToken(req),s=sessions.get(token);if(!s)return null;if(s.expiresAt<Date.now()){sessions.delete(token);return null}const {data:user,error}=await db.from('users').select('*').eq('id',s.userId).maybeSingle();if(error||!user||!user.active){sessions.delete(token);return null}return {user,token}}
function rateLimit(req,key,max=12,windowMs=15*60*1000){const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').toString().split(',')[0].trim(),id=key+':'+ip,now=Date.now(),old=limits.get(id)||{count:0,reset:now+windowMs};if(old.reset<now){old.count=0;old.reset=now+windowMs}old.count++;limits.set(id,old);return old.count<=max}
function publicUser(u){return {id:u.id,username:u.username,role:u.role,active:u.active,createdAt:u.created_at}}
function reportOut(r){return {id:r.id,userId:r.user_id,platform:r.platform,account:r.account,category:r.category,reason:r.reason,evidence:r.evidence||'',notes:r.notes||'',status:r.status,createdAt:r.created_at,updatedAt:r.updated_at}}
function staticFile(req,res){let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return send(res,400,{error:'URL tidak valid.'})}const rel=pathname==='/'?'index.html':pathname.replace(/^\/+/,''),target=path.resolve(ROOT,rel);if(!target.startsWith(ROOT+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self' data: https://fonts.googleapis.com https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});fs.createReadStream(target).pipe(res)}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/healthz')return send(res,200,{ok:true,service:'BANIDO',database:'supabase'});
 if(req.method==='GET'&&!url.pathname.startsWith('/api/'))return staticFile(req,res);
 if(req.method==='POST'&&url.pathname==='/api/guest-session'){
  if(!rateLimit(req,'guest-session',30,60*60*1000))return send(res,429,{error:'Terlalu banyak sesi tamu dari jaringan ini. Coba lagi nanti.'});
  const id=crypto.randomUUID().replace(/-/g,'').slice(0,16),username='guest_'+id,password=crypto.randomBytes(32).toString('hex');
  const guest=await makeUser(username,password,'guest');const {data:created,error}=await db.from('users').insert(guest).select('*').single();dbError(error);
  const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{userId:created.id,expiresAt:Date.now()+SESSION_MS});
  return send(res,201,{token,user:publicUser(created)});
 }
 if(req.method==='POST'&&url.pathname==='/api/register'){
  if(!rateLimit(req,'register',8))return send(res,429,{error:'Terlalu banyak percobaan pendaftaran. Coba lagi nanti.'});
  const b=await body(req),username=clean(b.username,24),password=typeof b.password==='string'?b.password:'';
  if(!/^[a-zA-Z0-9_]{3,24}$/.test(username))return send(res,400,{error:'Username 3–24 karakter: huruf, angka, dan underscore.'});
  if(password.length<10||password.length>128)return send(res,400,{error:'Password harus 10–128 karakter.'});
  const user=await makeUser(username,password,'user');const {data:created,error}=await db.from('users').insert(user).select('*').single();
  if(error){if(error.code==='23505')return send(res,409,{error:'Username sudah digunakan.'});throw error}
  const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{userId:created.id,expiresAt:Date.now()+SESSION_MS});
  return send(res,201,{token,user:publicUser(created)});
 }
 if(req.method==='POST'&&url.pathname==='/api/login'){
  if(!rateLimit(req,'login',10))return send(res,429,{error:'Terlalu banyak percobaan login. Coba lagi nanti.'});
  const b=await body(req),key=clean(b.username,24).toLowerCase(),password=typeof b.password==='string'?b.password:'';
  const {data:user,error}=await db.from('users').select('*').eq('username_key',key).maybeSingle();dbError(error);
  if(!user||!user.active||!(await verifyPassword(user,password)))return send(res,401,{error:'Username atau password tidak cocok.'});
  const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{userId:user.id,expiresAt:Date.now()+SESSION_MS});
  return send(res,200,{token,user:publicUser(user)});
 }
 const session=await sessionUser(req);if(!session)return send(res,401,{error:'Sesi tidak valid atau berakhir. Silakan login kembali.'});
 const current=session.user;
 if(req.method==='POST'&&url.pathname==='/api/logout'){sessions.delete(session.token);return send(res,200,{ok:true})}
 if(req.method==='GET'&&url.pathname==='/api/me')return send(res,200,{user:publicUser(current)});
 if(req.method==='GET'&&url.pathname==='/api/reports'){
  const {data,error}=await db.from('reports').select('*').eq('user_id',current.id).order('created_at',{ascending:false});dbError(error);
  return send(res,200,{reports:(data||[]).map(reportOut)});
 }
 if(req.method==='POST'&&url.pathname==='/api/reports'){
  const b=await body(req),platform=clean(b.platform,40),account=clean(b.account,180),category=clean(b.category,80),reason=clean(b.reason,5000),evidence=clean(b.evidence,1000),notes=clean(b.notes,2000);
  if(!platform||!account||!categories.has(category)||reason.length<20)return send(res,400,{error:'Lengkapi platform, akun, kategori, dan kronologi minimal 20 karakter.'});
  if(!validUrl(evidence))return send(res,400,{error:'Tautan bukti harus berupa URL HTTP/HTTPS.'});
  const {data:existing,error:readError}=await db.from('reports').select('platform,account,category,reason').eq('user_id',current.id);dbError(readError);
  const sig=[platform,account,category,reason].join('|').toLowerCase();
  if((existing||[]).some(r=>[r.platform,r.account,r.category,r.reason].join('|').toLowerCase()===sig))return send(res,409,{error:'Catatan serupa sudah ada.'});
  const now=new Date().toISOString(),item={id:crypto.randomUUID(),user_id:current.id,platform,account,category,reason,evidence,notes,status:'draft',created_at:now,updated_at:now};
  const {data:saved,error}=await db.from('reports').insert(item).select('*').single();dbError(error);return send(res,201,{report:reportOut(saved)});
 }
 const reportMatch=url.pathname.match(/^\/api\/reports\/([a-f0-9-]{36})$/i);
 if(reportMatch){
  const {data:r,error:readError}=await db.from('reports').select('*').eq('id',reportMatch[1]).eq('user_id',current.id).maybeSingle();dbError(readError);
  if(!r)return send(res,404,{error:'Laporan tidak ditemukan.'});
  if(req.method==='DELETE'){const {error}=await db.from('reports').delete().eq('id',r.id).eq('user_id',current.id);dbError(error);return send(res,200,{ok:true})}
  if(req.method==='PATCH'){
   const b=await body(req),patch={};
   if(Object.hasOwn(b,'status')){if(!statuses.has(b.status))return send(res,400,{error:'Status tidak valid.'});patch.status=b.status}
   for(const [k,n] of Object.entries({platform:40,account:180,category:80,reason:5000,evidence:1000,notes:2000}))if(Object.hasOwn(b,k)){if(typeof b[k]!=='string')return send(res,400,{error:'Field tidak valid.'});patch[k]=clean(b[k],n)}
   const next={...r,...patch};if(!categories.has(next.category)||next.reason.length<20||!next.account||!next.platform||!validUrl(next.evidence||''))return send(res,400,{error:'Data laporan tidak valid.'});
   patch.updated_at=new Date().toISOString();const {data:updated,error}=await db.from('reports').update(patch).eq('id',r.id).eq('user_id',current.id).select('*').single();dbError(error);return send(res,200,{report:reportOut(updated)});
  }
 }
 if(req.method==='GET'&&url.pathname==='/api/admin/users'){
  if(current.role!=='admin')return send(res,403,{error:'Akses admin diperlukan.'});
  const {data,error}=await db.from('users').select('*').neq('role','guest').order('created_at',{ascending:true});dbError(error);
  return send(res,200,{users:(data||[]).map(publicUser)});
 }
 const userMatch=url.pathname.match(/^\/api\/admin\/users\/([a-f0-9-]{36})$/i);
 if(userMatch&&req.method==='PATCH'){
  if(current.role!=='admin')return send(res,403,{error:'Akses admin diperlukan.'});
  const {data:target,error:readError}=await db.from('users').select('*').eq('id',userMatch[1]).maybeSingle();dbError(readError);
  if(!target)return send(res,404,{error:'Pengguna tidak ditemukan.'});
  const b=await body(req);if(target.role==='admin')return send(res,400,{error:'Status akun admin utama tidak dapat diubah di sini.'});
  if(typeof b.active!=='boolean')return send(res,400,{error:'Nilai active harus boolean.'});
  const {data:updated,error}=await db.from('users').update({active:b.active}).eq('id',target.id).select('*').single();dbError(error);
  if(!updated.active)for(const [t,s] of sessions)if(s.userId===target.id)sessions.delete(t);
  return send(res,200,{user:publicUser(updated)});
 }
 return send(res,404,{error:'Endpoint tidak ditemukan.'});
 }catch(e){console.error(e);if(!res.headersSent)send(res,500,{error:'Kesalahan server.'})}});
init().then(()=>server.listen(PORT,HOST,()=>console.log('BANIDO terhubung ke Supabase dan berjalan di http://'+HOST+':'+PORT))).catch(e=>{console.error('Gagal inisialisasi:',e);process.exit(1)});
process.on('SIGINT',()=>server.close(()=>process.exit(0)));process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
