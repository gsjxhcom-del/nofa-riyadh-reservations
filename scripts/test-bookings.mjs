import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../dist/server/index.js';
import { todayInRiyadh,nextDate } from '../dist/nofa-pricing.mjs';

const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../drizzle/0000_booking_admin.sql',import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
sqlite.exec(readFileSync(new URL('../drizzle/0001_preliminary_approval.sql',import.meta.url),'utf8'));
function prepared(sql,args=[]) {
  return {
    sql,args,bind(...values){return prepared(sql,values)},
    async first(){return sqlite.prepare(sql).get(...args)??null},
    async all(){return {results:sqlite.prepare(sql).all(...args)}},
    async run(){const result=sqlite.prepare(sql).run(...args);return {meta:{changes:Number(result.changes)}}}
  };
}
const DB={prepare:prepared,async batch(items){
  sqlite.exec('BEGIN');
  try { const results=[];for(const item of items)results.push(await item.run());sqlite.exec('COMMIT');return results }
  catch(error){sqlite.exec('ROLLBACK');throw error}
}};
const env={DB,ADMIN_EMAIL:'owner@example.com'};
const context={waitUntil(promise){promise.catch(()=>{})}};
const origin='https://test.example';
const admin={'oai-authenticated-user-id':'owner-id','oai-authenticated-user-email':env.ADMIN_EMAIL};
const request=(path,method='GET',data,headers={})=>new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...headers},...(data?{body:JSON.stringify(data)}:{})});
const run=(...args)=>worker.fetch(request(...args),env,context);
assert.equal((await run('/api/admin/requests')).status,403);
assert.equal((await run('/admin/')).status,302);
assert.equal((await run('/admin/','GET',null,admin)).status,200);
const date=nextDate(todayInRiyadh());
const payload={requestKey:crypto.randomUUID(),token:'a'.repeat(64),name:'عميل اختبار',phone:'+966500000001',request:{mode:'stay',unit:1,checkin:date,checkout:nextDate(date),adults:2,kids:0}};
const first=await run('/api/requests','POST',payload);
assert.equal(first.status,201);
const saved=await first.json();
assert.equal(saved.status,'review');
const repeated=await (await run('/api/requests','POST',payload)).json();
assert.equal(repeated.id,saved.id);
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM booking_requests').get().n,1);
assert.equal((await run('/api/requests','POST',{...payload,token:'b'.repeat(64)})).status,409);
assert.equal((await run('/api/status/'+saved.id)).status,404);
assert.equal((await run('/api/status/'+saved.id,'GET',null,{'X-Booking-Token':payload.token})).status,200);
assert.equal((await run('/api/admin/requests/'+saved.id,'PATCH',{status:'confirmed',revision:0})).status,403);
assert.equal((await run('/api/admin/requests/'+saved.id,'PATCH',{status:'confirmed',revision:0},admin)).status,200);
assert.equal((await run('/api/admin/requests/'+saved.id,'PATCH',{status:'rejected',revision:0},admin)).status,409);
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM booking_history').get().n,2);
for(const [revision,status] of [[1,'awaiting_payment'],[2,'rejected'],[3,'approved'],[4,'review']]){
 assert.equal((await run('/api/admin/requests/'+saved.id,'PATCH',{status,revision},admin)).status,200);
 const tracked=await (await run('/api/status/'+saved.id,'GET',null,{'X-Booking-Token':payload.token})).json();
 assert.equal(tracked.status,status);
}
assert.equal((await run('/api/admin/requests/'+saved.id,'PATCH',{status:'invalid',revision:4},admin)).status,400);
assert.equal((await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),request:{...payload.request,checkout:date}})).status,400);
assert.equal((await run('/api/admin/push','POST',{endpoint:'https://127.0.0.1/private'},admin)).status,400);
assert.equal((await run('/sw.js')).headers.get('Content-Type'),'text/javascript');
const servicePayload={...payload,requestKey:crypto.randomUUID(),request:{mode:'service',service:'spa-1',serviceDate:date,servicePeople:2}};
const serviceSaved=await run('/api/requests','POST',servicePayload);
assert.equal(serviceSaved.status,201);
const list=await (await run('/api/admin/requests','GET',null,admin)).json();
assert.equal(list.requests.find(item=>item.payload.mode==='service').quote.service.name,'علاجات أماني');
assert.equal((await run('/api/requests','POST',{...servicePayload,requestKey:crypto.randomUUID(),request:{...servicePayload.request,service:'not-real'}})).status,400);
const withContact={...payload,requestKey:crypto.randomUUID(),email:' guest+booking@example.com ',carPlate:' أ ب ج ١٢٣٤ '};
const contactResponse=await run('/api/requests','POST',withContact);
assert.equal(contactResponse.status,201);
const contactId=(await contactResponse.json()).id;
const contactList=await (await run('/api/admin/requests','GET',null,admin)).json();
const contact=contactList.requests.find(row=>row.id===contactId);
assert.equal(contact.payload.email,'guest+booking@example.com');
assert.equal(contact.payload.carPlate,'أ ب ج ١٢٣٤');
for(const invalid of [{email:'invalid@'},{email:5},{carPlate:'<script>'},{carPlate:'A'.repeat(31)}]){
 assert.equal((await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),...invalid})).status,400);
}
console.log('Booking persistence, retry deduplication, authorization, five statuses, concurrent revision, tracking and endpoint validation passed');
