const http=require('http'),fs=require('fs'),path=require('path');
const PASS=process.env.ADMIN_PASS||'640664';
const DB=path.join(__dirname,'data.json');
let data={listings:[]};
try{data=JSON.parse(fs.readFileSync(DB,'utf8'))}catch(e){}
const save=()=>{try{fs.writeFileSync(DB,JSON.stringify(data))}catch(e){}};
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))};
const body=req=>new Promise(r=>{let s='';req.on('data',c=>{s+=c;if(s.length>2e7)req.destroy()});req.on('end',()=>{try{r(JSON.parse(s||'{}'))}catch(e){r({})}})});
const clean=o=>({title:String(o.title||'').slice(0,120),desc:String(o.desc||'').slice(0,2000),price:String(o.price||'').slice(0,40),area:String(o.area||'').slice(0,40),rooms:String(o.rooms||'').slice(0,10),baths:String(o.baths||'').slice(0,10),region:String(o.region||'').slice(0,80),type:String(o.type||'شقة').slice(0,30),deal:o.deal==='rent'?'rent':'sale',phone:String(o.phone||'').slice(0,20),images:Array.isArray(o.images)?o.images.slice(0,6).filter(x=>typeof x==='string'&&x.startsWith('data:image')):[]});
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x'),p=u.pathname;
 if(p==='/'||p==='/admin'){
   const f=p==='/'?'index.html':'admin.html';
   try{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(__dirname,f)))}
   catch(e){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<h2>قريباً</h2>')}
   return;
 }
 if(p==='/api/listings'&&req.method==='GET')
   return send(res,200,data.listings.filter(x=>x.status==='approved'));
 if(p==='/api/listings'&&req.method==='POST'){
   const o=clean(await body(req));
   if(!o.title||!o.phone)return send(res,400,{error:'اكتب العنوان ورقم التليفون'});
   const item={id:Date.now().toString(36),...o,status:'pending',created:Date.now()};
   data.listings.unshift(item);save();
   return send(res,201,{ok:true});
 }
 if(p.startsWith('/api/admin/')){
   if(req.headers['x-pass']!==PASS)return send(res,401,{error:'كلمة السر غلط'});
   if(p==='/api/admin/listings'&&req.method==='GET')return send(res,200,data.listings);
   const id=p.split('/').pop();
   const i=data.listings.findIndex(x=>x.id===id);
   if(i<0)return send(res,404,{error:'مش موجود'});
   if(req.method==='PUT'){
     const o=await body(req);
     data.listings[i]={...data.listings[i],...clean({...data.listings[i],...o})};
     if(['pending','approved','rejected'].includes(o.status))data.listings[i].status=o.status;
     save();return send(res,200,data.listings[i]);
   }
   if(req.method==='DELETE'){data.listings.splice(i,1);save();return send(res,200,{ok:true})}
 }
 send(res,404,{error:'not found'});
});
server.listen(process.env.PORT||3000,()=>console.log('Leen Marketing running'));
