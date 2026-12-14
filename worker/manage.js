const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
const json=(data,status=200)=>Response.json(data,{headers,status});
const fail=(message,status=400)=>json({message},status);
const text=(v,n)=>typeof v==='string'&&v.length<=n;
const now=()=>new Date().toISOString();
const enc=new TextEncoder();
const stages=['New','Contacted','Visit scheduled','Quote sent','Negotiating','Confirmed','Closed'];
const page='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enquiries · DreamHomez</title><link rel="stylesheet" href="/desk.css"></head><body><main>Opening your dashboard…</main><script src="/desk.js"></script></body></html>';
async function key(env){
 return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(env.ALERT_ENCRYPTION_KEY)),{name:'AES-GCM'},false,['encrypt','decrypt']);
}
async function encrypt(env,token){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(env),enc.encode(token));
 return btoa(String.fromCharCode(...iv,...new Uint8Array(bytes)));
}
async function settings(env){
 if(!env.ENQUIRY_OWNER)return null;
 if(env.RESEND_API_KEY&&env.ALERT_FROM)return {sender:env.ALERT_FROM,token:env.RESEND_API_KEY};
 if(!env.ALERT_ENCRYPTION_KEY)return null;
 const row=await env.DB.prepare("SELECT * FROM mail_settings WHERE id='owner'").first();
 if(!row)return null;
 const bytes=Uint8Array.from(atob(row.cipher),c=>c.charCodeAt(0));
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await key(env),bytes.slice(12));
 return {sender:row.sender,token:new TextDecoder().decode(plain)};
}
async function mail(env,config,id){
 const response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
 headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json','Idempotency-Key':'dreamhomez-'+(id||crypto.randomUUID())},
 body:JSON.stringify({from:config.sender,to:[env.ENQUIRY_OWNER],subject:id?'DreamHomez • New quote request':'DreamHomez • Email test',
 text:id?'A new quote request has been saved. Open the private DreamHomez dashboard to review it. Reference '+id.slice(0,8):'Your DreamHomez enquiry alerts are ready.'})});
 if(!response.ok||!(await response.json()).id)throw Error('Delivery not accepted');
}
export async function notify(env,id){
 try{
  const config=await settings(env);
  if(!config)return 'Off';
  const time=now();
  const lock=await env.DB.prepare("INSERT INTO alerts(id,state,updated) VALUES (?,'Sending',?) ON CONFLICT(id) DO UPDATE SET state='Sending',updated=excluded.updated WHERE state='Failed' OR (state='Sending' AND updated<?)").bind(id,time,new Date(Date.now()-120000).toISOString()).run();
  if(!lock.meta.changes)return 'Already processed';
  let state='Failed';
  try{await mail(env,config,id);state='Accepted'}catch{}
  await env.DB.prepare('UPDATE alerts SET state=?,updated=? WHERE id=? AND updated=?').bind(state,now(),id,time).run();
  return state;
 }catch{return 'Failed'}
}
export async function manage(req,env){
 const url=new URL(req.url);
 if(url.pathname==='/api/admin'&&req.method==='GET')return new Response(page,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"}});
 if(url.pathname!=='/api/admin/data')return fail('Unknown address',404);
 if(req.method==='GET'){
  const {results}=await env.DB.prepare("SELECT e.*,f.stage,f.visit,f.notes,f.items,f.revision,a.state,a.updated FROM enquiries e LEFT JOIN followups f ON e.id=f.id LEFT JOIN alerts a ON e.id=a.id ORDER BY received DESC").all();
  const config=await settings(env).catch(()=>null);
  return json({rows:results,stages,sender:config?.sender||'',owner:env.ENQUIRY_OWNER||'',editable:!!(env.ENQUIRY_OWNER&&env.ALERT_ENCRYPTION_KEY&&!env.RESEND_API_KEY)});
 }
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return fail('Invalid request',403);
 if(+req.headers.get('content-length')>32000)return fail('Request too long',413);
 const p=await req.json().catch(()=>null);
 if(!p)return fail('Invalid data');
 if(p.action==='connect'||p.action==='disconnect'){
  if(!env.ENQUIRY_OWNER||!env.ALERT_ENCRYPTION_KEY||env.RESEND_API_KEY)return fail('Use the hosting settings for this deployment.');
  if(p.action==='disconnect'){await env.DB.prepare("DELETE FROM mail_settings WHERE id='owner'").run();return json({ok:true})}
  if(!text(p.sender,200)||!/^\S+@[^\s@]+\.\S+$/.test(p.sender)||!text(p.token,256)||!/^re_[\w-]{10,}$/.test(p.token))return fail('Check your sender address and API key.');
  try{await mail(env,p,null)}catch{return fail('Test email was not accepted. Check the sending key, sender domain and recipient permissions.',502)}
  await env.DB.prepare("INSERT INTO mail_settings(id,cipher,sender) VALUES('owner',?,?) ON CONFLICT(id) DO UPDATE SET cipher=excluded.cipher,sender=excluded.sender").bind(await encrypt(env,p.token),p.sender).run();
  return json({ok:true})
 }
 if(!text(p.id,50)||!await env.DB.prepare('SELECT id FROM enquiries WHERE id=?').bind(p.id).first())return fail('Enquiry not found',404);
 if(p.action==='retry')return json({state:await notify(env,p.id)});
 if(p.action!=='save'||!stages.includes(p.stage)||!text(p.notes,2000)||!text(p.visit,16)||!text(p.revision,50)||
 (p.visit&&(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(p.visit)||!Number.isFinite(Date.parse(p.visit+'+05:30'))))||
 (p.stage==='Visit scheduled'&&!p.visit)||!Array.isArray(p.items)||p.items.length>30||
 !p.items.every(i=>i&&text(i.label,120)&&i.label.trim()&&Number.isFinite(i.qty)&&i.qty>0&&i.qty<=100000&&Number.isFinite(i.rate)&&i.rate>=0&&i.rate<=100000000))return fail('Check the stage, visit time and quotation items.');
 const revision=crypto.randomUUID();
 const result=await env.DB.prepare('INSERT INTO followups(id,stage,visit,notes,items,revision) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET stage=excluded.stage,visit=excluded.visit,notes=excluded.notes,items=excluded.items,revision=excluded.revision WHERE revision=?').bind(p.id,p.stage,p.visit,p.notes,JSON.stringify(p.items),revision,p.revision).run();
 if(!result.meta.changes)return fail('Another edit was saved. Refresh before editing again.',409);
 return json({revision});
}
