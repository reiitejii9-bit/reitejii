const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'reports.json');
const PORT = Number(process.env.PORT || 3000);
// Localhost is the safe default. Set HOST=0.0.0.0 only behind a trusted HTTPS proxy.
const HOST = process.env.HOST || '127.0.0.1';
const PASSWORD = process.env.BANIDO_PASSWORD;
if (!PASSWORD || PASSWORD.length < 12) {
  console.error('Set BANIDO_PASSWORD to a strong password (at least 12 characters).');
  process.exit(1);
}
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]\n', { mode: 0o600 });
let sessions = new Set();
let writes = Promise.resolve();
const statuses = new Set(['draft','ready','submitted','review','resolved','rejected']);
const categories = new Set(['Penipuan','Penyamaran identitas','Spam','Pelecehan atau ancaman','Akun diretas','Konten berbahaya','Lainnya']);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};

function send(res, code, data, extra={}) {
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',...extra});
  res.end(JSON.stringify(data));
}
function readDb(){try{const x=JSON.parse(fs.readFileSync(DB_FILE,'utf8'));return Array.isArray(x)?x:[]}catch{return []}}
function saveDb(rows){
  writes = writes.then(()=>new Promise((resolve,reject)=>{
    const tmp=DB_FILE+'.tmp';
    fs.writeFile(tmp,JSON.stringify(rows,null,2)+'\n',{mode:0o600},err=>{
      if(err)return reject(err);
      fs.rename(tmp,DB_FILE,err2=>err2?reject(err2):resolve());
    });
  }));
  return writes;
}
function body(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>1024*1024){reject(new Error('Payload terlalu besar.'));req.destroy()}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{})}catch{reject(new Error('JSON tidak valid.'))}});req.on('error',reject)})}
function auth(req){const h=req.headers.authorization||'';return h.startsWith('Bearer ')&&sessions.has(h.slice(7))}
function clean(v,max){return typeof v==='string'?v.trim().slice(0,max):''}
function validUrl(s){if(!s)return true;try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)}catch{return false}}
function staticFile(req,res){
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const rel=pathname==='/'?'index.html':pathname.replace(/^\/+/, '');
  const target=path.resolve(ROOT,rel);
  if(!target.startsWith(ROOT+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);return res.end('Not found')}
  const ext=path.extname(target);
  res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none' "});
  fs.createReadStream(target).pipe(res);
}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(req.method==='GET'&&!url.pathname.startsWith('/api/'))return staticFile(req,res);
    if(req.method==='POST'&&url.pathname==='/api/login'){
      const b=await body(req);const given=Buffer.from(String(b.password||''));const expected=Buffer.from(PASSWORD);
      if(given.length!==expected.length||!crypto.timingSafeEqual(given,expected))return send(res,401,{error:'Password tidak cocok.'});
      const token=crypto.randomBytes(32).toString('hex');sessions.add(token);
      return send(res,200,{token});
    }
    if(!auth(req))return send(res,401,{error:'Unauthorized. Silakan login kembali.'});
    if(req.method==='GET'&&url.pathname==='/api/reports')return send(res,200,{reports:readDb()});
    if(req.method==='POST'&&url.pathname==='/api/reports'){
      const b=await body(req);const platform=clean(b.platform,40),account=clean(b.account,180),category=clean(b.category,80),reason=clean(b.reason,5000),evidence=clean(b.evidence,1000),notes=clean(b.notes,2000);
      if(!platform||!account||!categories.has(category)||reason.length<20)return send(res,400,{error:'Lengkapi platform, akun, kategori, dan kronologi minimal 20 karakter.'});
      if(!validUrl(evidence))return send(res,400,{error:'Tautan bukti harus berupa URL HTTP/HTTPS.'});
      const rows=readDb();const signature=[platform,account,category,reason].join('|').toLowerCase();
      if(rows.some(r=>[r.platform,r.account,r.category,r.reason].join('|').toLowerCase()===signature))return send(res,409,{error:'Catatan serupa sudah ada. Periksa riwayat sebelum membuat duplikat.'});
      const now=new Date().toISOString();const item={id:crypto.randomUUID(),platform,account,category,reason,evidence,notes,status:'draft',createdAt:now,updatedAt:now};
      rows.unshift(item);await saveDb(rows);return send(res,201,{report:item});
    }
    const match=url.pathname.match(/^\/api\/reports\/([a-f0-9-]{36})$/i);
    if(match){
      const rows=readDb(),i=rows.findIndex(r=>r.id===match[1]);if(i<0)return send(res,404,{error:'Laporan tidak ditemukan.'});
      if(req.method==='DELETE'){rows.splice(i,1);await saveDb(rows);return send(res,200,{ok:true})}
      if(req.method==='PATCH'){
        const b=await body(req),r=rows[i];
        if(Object.hasOwn(b,'status')){if(!statuses.has(b.status))return send(res,400,{error:'Status tidak valid.'});r.status=b.status}
        for(const [k,max] of Object.entries({platform:40,account:180,category:80,reason:5000,evidence:1000,notes:2000})){
          if(Object.hasOwn(b,k)){if(typeof b[k]!=='string')return send(res,400,{error:'Field tidak valid: '+k});r[k]=clean(b[k],max)}
        }
        if(!categories.has(r.category)||r.reason.length<20||!r.account||!r.platform||!validUrl(r.evidence))return send(res,400,{error:'Data laporan tidak lengkap atau tidak valid.'});
        r.updatedAt=new Date().toISOString();await saveDb(rows);return send(res,200,{report:r});
      }
    }
    return send(res,404,{error:'Endpoint tidak ditemukan.'});
  }catch(e){console.error(e);if(!res.headersSent)send(res,500,{error:'Kesalahan server.'})}
});
server.listen(PORT,HOST,()=>console.log('BANIDO berjalan di http://'+HOST+':'+PORT));
process.on('SIGINT',()=>{server.close(()=>process.exit(0))});
process.on('SIGTERM',()=>{server.close(()=>process.exit(0))});
