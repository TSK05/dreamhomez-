import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './worker/index.js';
test('quotes persist once and workbook requires owner credentials',async()=>{
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync('migrations/0001_enquiries.sql','utf8'));
const env={DB:{prepare(sql){return {bind(...values){return {run:()=>db.prepare(sql).run(...values)}},raw(){const q=db.prepare(sql);q.setReturnArrays(true);return q.all()}}}}};
const origin='https://example.org',url=origin+'/api/enquiries';
const payload={id:crypto.randomUUID(),Name:'=TEST',Mobile:'0000000000',Location:'Test',Property:'Villa',Service:'Bedrooms',Budget:'',Details:'A&B',Contact:'Mulla Abbas'};
const submit=data=>worker.fetch(new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)}),env);
assert.equal((await submit({...payload,Mobile:''})).status,400);
for(let i=0;i<2;i++)assert.equal((await submit(payload)).status,200);
assert.equal(db.prepare('select count(*) n from enquiries').get().n,1);
const download=(headers={})=>worker.fetch(new Request(url+'.xlsx',{headers}),env);
assert.equal((await download()).status,403);
env.EXPORT_PASSWORD=crypto.randomUUID();
assert.equal((await download()).status,401);
const res=await download({Authorization:'Basic '+btoa('admin:'+env.EXPORT_PASSWORD)});
assert.equal(res.status,200);
const bytes=Buffer.from(await res.arrayBuffer());
assert.equal(bytes.subarray(0,2).toString(),'PK');
assert.ok(bytes.includes('A&amp;B'));
})
