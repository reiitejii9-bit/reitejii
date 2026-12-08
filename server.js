'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=__dirname,DATA_DIR=path.join(ROOT,'data'),REPORTS_FILE=path.join(DATA_DIR,'reports.json'),USERS_FILE=path.join(DATA_DIR,'users.json');
const PORT=Number(process.env.PORT||3000),HOST=process.env.HOST||'0.0.0.0';
const ADMIN_USERNAME=(process.env.BANIDO_ADMIN_USERNAME||'ryztyl').trim().toLowerCase();
const ADMIN_PASSWORD=process.env.BANIDO_ADMIN_PASSWORD||(process.env.NODE_ENV==='production'?'':'drstd77');
const SESSION_MS=12*60*60*1000,users=new Map(),sessions=new Map(),limits=new Map();let writes=Promise.resolve();
const statuses=new Set(['draft','ready','submitted','review','resolved','rejected']);
const categories=new Set(['Penipuan','Penyamaran identitas','Spam','Pelecehan atau ancaman','Akun diretas','Konten berbahaya','Lainnya']);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};
fs.mkdirSync(DATA_DIR,{recursive:true});
function send(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});res.end(JSON.stringify(data))}
function readJson(file,fallback){try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch{return fallback}}
function writeJson(file,data){writes=writes.then(()=>new Promise((resolve,reject)=>{const tmp=file+'.tmp';fs.writeFile(tmp,JSON.stringify(data,null,2)+'\n',{mode:0o600},e=>{if(e)return reject(e);fs.rename(tmp,file,e2=>e2?reject(e2):resolve())})}));return writes}
function body(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>1048576){reject(Error('Payload terlalu besar.'));req.destroy()}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{})}catch{reject(Error('JSON tidak valid.'))}});req.on('error',reject)})}
function clean(v,n){return typeof v==='string'?v.trim().slice(0,n):''}
function validUrl(s){if(!s)return true;try{return ['http:','https:'].includes(new URL(s).protocol)}catch{return false}}
function hashPassword(password,salt){return new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(e,key)=>e?reject(e):resolve(key.toString('hex'))))}
async function makeUser(username,password,role='user'){const salt=crypto.randomBytes(16).toString('hex');return {id:crypto.randomUUID(),username,usernameKey:username.toLowerCase(),salt,passwordHash:await hashPassword(password,salt),role,active:true,createdAt:new Date().toISOString()}}
async function verifyPassword(user,password){const hash=await hashPassword(password,user.salt);const a=Buffer.from(hash,'hex'),b=Buffer.from(user.passwordHash,'hex');return a.length===b.length&&crypto.timingSafeEqual(a,b)}
async function saveUsers(){await writeJson(USERS_FILE,[...users.values()])}
async function init(){if(process.env.NODE_ENV==='production'&&(!ADMIN_PASSWORD||ADMIN_PASSWORD.length<16))throw Error('Set BANIDO_ADMIN_PASSWORD to at least 16 characters before production startup.');const loaded=readJson(USERS_FILE,[]);for(const u of loaded)if(u&&u.id&&u.usernameKey)users.set(u.id,u);let admin=[...users.values()].find(u=>u.usernameKey===ADMIN_USERNAME);if(!admin){admin=await makeUser(ADMIN_USERNAME,ADMIN_PASSWORD,'admin');users.set(admin.id,admin);await saveUsers()}else if(admin.role!=='admin'){admin.role='admin';await saveUsers()}if(!fs.existsSync(REPORTS_FILE))await writeJson(REPORTS_FILE,[]);const oldReports=reportRows();let migrated=false;for(const r of oldReports)if(!r.userId){r.userId=admin.id;migrated=true}if(migrated)await writeJson(REPORTS_FILE,oldReports)}
function reportRows(){const rows=readJson(REPORTS_FILE,[]);return Array.isArray(rows)?rows:[]}
function sessionUser(req){const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return null;const token=h.slice(7),s=sessions.get(token);if(!s)return null;if(s.expiresAt<Date.now()){sessions.delete(token);return null}const u=users.get(s.userId);return u&&u.active?{user:u,token}:null}
function rateLimit(req,key,max=12,windowMs=15*60*1000){const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').toString().split(',')[0].trim(),id=key+':'+ip,now=Date.now(),old=limits.get(id)||{count:0,reset:now+windowMs};if(old.reset<now){old.count=0;old.reset=now+windowMs}old.count++;limits.set(id,old);return old.count<=max}
function publicUser(u){return {id:u.id,username:u.username,role:u.role,active:u.active,createdAt:u.createdAt}}
function staticFile(req,res){let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return send(res,400,{error:'URL tidak valid.'})}const rel=pathname==='/'?'index.html':pathname.replace(/^\/+/,''),target=path.resolve(ROOT,rel);if(!target.startsWith(ROOT+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self' data: https://fonts.googleapis.com https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});fs.createReadStream(target).pipe(res)}
const server=http.createServer(async(req,res)=>{try{
const url=new URL(req.url,'http://localhost');
if(req.method==='GET'&&url.pathname==='/healthz')return send(res,200,{ok:true,service:'BANIDO'});
if(req.method==='GET'&&!url.pathname.startsWith('/api/'))return staticFile(req,res);
if(req.method==='POST'&&url.pathname==='/api/register'){
 if(!rateLimit(req,'register',8))return send(res,429,{error:'Terlalu banyak percobaan pendaftaran. Coba lagi nanti.'});
 const b=await body(req),username=clean(b.username,24),password=typeof b.password==='string'?b.password:'';
 if(!/^[a-zA-Z0-9_]{3,24}$/.test(username))return send(res,400,{error:'Username 3–24 karakter: huruf, angka, dan underscore.'});
 if(password.length<10||password.length>128)return send(res,400,{error:'Password harus 10–128 karakter.'});
 const key=username.toLowerCase();if([...users.values()].some(u=>u.usernameKey===key))return send(res,409,{error:'Username sudah digunakan.'});
 const user=await makeUser(username,password,'user');if([...users.values()].some(u=>u.usernameKey===key))return send(res,409,{error:'Username sudah digunakan.'});users.set(user.id,user);await saveUsers();
 const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{userId:user.id,expiresAt:Date.now()+SESSION_MS});
 return send(res,201,{token,user:publicUser(user)});
}
if(req.method==='POST'&&url.pathname==='/api/login'){
 if(!rateLimit(req,'login',10))return send(res,429,{error:'Terlalu banyak percobaan login. Coba lagi nanti.'});
 const b=await body(req),key=clean(b.username,24).toLowerCase(),password=typeof b.password==='string'?b.password:'';
 const user=[...users.values()].find(u=>u.usernameKey===key);
 if(!user||!user.active||!(await verifyPassword(user,password)))return send(res,401,{error:'Username atau password tidak cocok.'});
 const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{userId:user.id,expiresAt:Date.now()+SESSION_MS});
 return send(res,200,{token,user:publicUser(user)});
}
const session=sessionUser(req);if(!session)return send(res,401,{error:'Sesi tidak valid atau berakhir. Silakan login kembali.'});
const current=session.user;
if(req.method==='POST'&&url.pathname==='/api/logout'){sessions.delete(session.token);return send(res,200,{ok:true})}
if(req.method==='GET'&&url.pathname==='/api/me')return send(res,200,{user:publicUser(current)});
if(req.method==='GET'&&url.pathname==='/api/reports'){const rows=reportRows().filter(r=>r.userId===current.id);return send(res,200,{reports:rows})}
if(req.method==='POST'&&url.pathname==='/api/reports'){
 const b=await body(req),platform=clean(b.platform,40),account=clean(b.account,180),category=clean(b.category,80),reason=clean(b.reason,5000),evidence=clean(b.evidence,1000),notes=clean(b.notes,2000);
 if(!platform||!account||!categories.has(category)||reason.length<20)return send(res,400,{error:'Lengkapi platform, akun, kategori, dan kronologi minimal 20 karakter.'});
 if(!validUrl(evidence))return send(res,400,{error:'Tautan bukti harus berupa URL HTTP/HTTPS.'});
 const rows=reportRows(),sig=[platform,account,category,reason].join('|').toLowerCase();
 if(rows.some(r=>r.userId===current.id&&[r.platform,r.account,r.category,r.reason].join('|').toLowerCase()===sig))return send(res,409,{error:'Catatan serupa sudah ada.'});
 const now=new Date().toISOString(),item={id:crypto.randomUUID(),userId:current.id,platform,account,category,reason,evidence,notes,status:'draft',createdAt:now,updatedAt:now};rows.unshift(item);await writeJson(REPORTS_FILE,rows);return send(res,201,{report:item});
}
const reportMatch=url.pathname.match(/^\/api\/reports\/([a-f0-9-]{36})$/i);
if(reportMatch){const rows=reportRows(),i=rows.findIndex(r=>r.id===reportMatch[1]&&r.userId===current.id);if(i<0)return send(res,404,{error:'Laporan tidak ditemukan.'});
 if(req.method==='DELETE'){rows.splice(i,1);await writeJson(REPORTS_FILE,rows);return send(res,200,{ok:true})}
 if(req.method==='PATCH'){const b=await body(req),r=rows[i];if(Object.hasOwn(b,'status')){if(!statuses.has(b.status))return send(res,400,{error:'Status tidak valid.'});r.status=b.status}
 for(const [k,n] of Object.entries({platform:40,account:180,category:80,reason:5000,evidence:1000,notes:2000}))if(Object.hasOwn(b,k)){if(typeof b[k]!=='string')return send(res,400,{error:'Field tidak valid.'});r[k]=clean(b[k],n)}
 if(!categories.has(r.category)||r.reason.length<20||!r.account||!r.platform||!validUrl(r.evidence))return send(res,400,{error:'Data laporan tidak valid.'});r.updatedAt=new Date().toISOString();await writeJson(REPORTS_FILE,rows);return send(res,200,{report:r})}
}
if(req.method==='GET'&&url.pathname==='/api/admin/users'){
 if(current.role!=='admin')return send(res,403,{error:'Akses admin diperlukan.'});
 return send(res,200,{users:[...users.values()].map(publicUser).sort((a,b)=>a.createdAt.localeCompare(b.createdAt))});
}
const userMatch=url.pathname.match(/^\/api\/admin\/users\/([a-f0-9-]{36})$/i);
if(userMatch&&req.method==='PATCH'){
 if(current.role!=='admin')return send(res,403,{error:'Akses admin diperlukan.'});
 const target=users.get(userMatch[1]);if(!target)return send(res,404,{error:'Pengguna tidak ditemukan.'});
 const b=await body(req);if(target.role==='admin')return send(res,400,{error:'Status akun admin utama tidak dapat diubah di sini.'});
 if(typeof b.active!=='boolean')return send(res,400,{error:'Nilai active harus boolean.'});
 target.active=b.active;if(!target.active)for(const [t,s] of sessions)if(s.userId===target.id)sessions.delete(t);
 await saveUsers();return send(res,200,{user:publicUser(target)});
}
return send(res,404,{error:'Endpoint tidak ditemukan.'});
}catch(e){console.error(e);if(!res.headersSent)send(res,500,{error:'Kesalahan server.'})}});
init().then(()=>server.listen(PORT,HOST,()=>console.log('BANIDO berjalan di http://'+HOST+':'+PORT))).catch(e=>{console.error('Gagal inisialisasi:',e);process.exit(1)});
process.on('SIGINT',()=>server.close(()=>process.exit(0)));process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
