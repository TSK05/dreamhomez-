import {manage,notify} from './manage.js';
import {workbook} from './export.js';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function enquiries(req,env,ctx=null){
 const url=new URL(req.url);
 const error=status=>new Response('Request unavailable',{status,headers});
 if(url.pathname!=='/api/enquiries'){
  if(!env.EXPORT_PASSWORD||env.EXPORT_PASSWORD.length<24)return error(403);
  const digest=value=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  const [given,expected]=await Promise.all([digest(req.headers.get('Authorization')||''),digest('Basic '+btoa('admin:'+env.EXPORT_PASSWORD))]);
  const a=new Uint8Array(given), b=new Uint8Array(expected);
  if(a.reduce((diff,v,i)=>diff|(v^b[i]),0)!==0)return new Response('Owner access required',{status:401,headers:{...headers,'WWW-Authenticate':'Basic realm="DreamHomez"'}});
  if(url.pathname!=='/api/enquiries.xlsx')return manage(req,env);
  if(req.method!=='GET')return error(405);
  const rows=await env.DB.prepare('SELECT received,name,mobile,location,property,service,budget,details,contact,id FROM enquiries ORDER BY received DESC,id').raw();
  for(const r of rows)r[0]=new Date(Date.parse(r[0])+19800000).toISOString().slice(0,19).replace('T',' ');
  return new Response(workbook(rows),{headers:{...headers,'Content-Disposition':'attachment; filename="DreamHomez-Enquiries.xlsx"','Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}});
 }
 if(req.method!=='POST')return error(405);
 if(req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json'))return error(403);
 if(Number(req.headers.get('content-length'))>12000)return error(413);
 const payload=await req.json().catch(()=>null);
 if(!payload||typeof payload.id!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i.test(payload.id))return error(400);
 const values=[];
 for(const [key,max] of Object.entries({Name:80,Mobile:18,Location:120,Property:40,Service:60,Budget:40,Details:600,Contact:20})){
 const v=payload[key];if(typeof v!=='string'||v.length>max||(!v.trim()&&!['Budget','Details'].includes(key)))return error(400);
 values.push(v.trim())
 }
 if(!/^\+?[0-9 ]+$/.test(values[1])||!/^\d{10,15}$/.test(values[1].replace(/\D/g,''))||!['Mulla Abbas','Shaik Faisal'].includes(values[7]))return error(400);
 const result=await env.DB.prepare('INSERT INTO enquiries (id,received,name,mobile,location,property,service,budget,details,contact) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(payload.id,new Date().toISOString(),...values).run();
 if(result.meta?.changes){
  const alert=notify(env,payload.id);
  if(ctx?.waitUntil)ctx.waitUntil(alert);else await alert;
 }
 return Response.json({saved:true},{headers});
}
