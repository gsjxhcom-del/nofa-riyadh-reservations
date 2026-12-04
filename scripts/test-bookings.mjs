import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../dist/server/index.js';
import { todayInRiyadh,nextDate,getQuote } from '../dist/nofa-pricing.mjs';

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
const env={DB,ADMIN_EMAIL:'owner@example.com',ADMIN_AUTH_MODE:'sites'};
const context={waitUntil(promise){promise.catch(()=>{})}};
const origin='https://test.example';
const admin={'oai-authenticated-user-id':'owner-id','oai-authenticated-user-email':env.ADMIN_EMAIL};
const request=(path,method='GET',data,headers={})=>new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...headers},...(data?{body:JSON.stringify(data)}:{})});
const run=(...args)=>worker.fetch(request(...args),env,context);
assert.equal((await run('/api/admin/requests')).status,403);
assert.equal((await worker.fetch(request('/api/admin/requests','GET',null,admin),{DB,ADMIN_EMAIL:env.ADMIN_EMAIL},context)).status,403);
assert.equal((await worker.fetch(request('/admin/','GET',null,admin),{DB,ADMIN_EMAIL:env.ADMIN_EMAIL},context)).status,403);
assert.equal((await run('/%61dmin/')).status,302);
assert.equal((await run('/api/admin/requests','GET',null,{'oai-authenticated-user-id':'other','oai-authenticated-user-email':'other@example.com'})).status,403);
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
// Regression coverage for v18.
const fixedToday = '2026-12-05';
const mixed = {mode:'stay',unit:1,checkin:'2026-12-10',checkout:'2026-12-13',adults:2,kids:0};
assert.equal(getQuote(mixed,fixedToday).total,2800); // Thursday 1200 + Friday/Saturday 800 each
assert.equal(getQuote({...mixed,unit:3},fixedToday).total,null);
assert.ok(getQuote({...mixed,checkout:'2026-12-10'},fixedToday).error);
assert.ok(getQuote({...mixed,checkin:'2026-02-30'},fixedToday).error);
assert.ok(getQuote({...mixed,kids:1},fixedToday).error);
const safari={mode:'activity',activity:'wild',activityDate:'2026-12-11',participants:2,giraffe:1,elephant:2,activityTime:'10:00'};
assert.equal(getQuote(safari,fixedToday).total,480);
assert.equal(getQuote({...mixed,...safari,mode:'combined'},fixedToday).total,3280);
assert.ok(getQuote({...safari,giraffe:3},fixedToday).error);
assert.ok(getQuote({...safari,activityTime:'16:00'},fixedToday).error);
assert.ok(getQuote({...safari,activity:'horse'},fixedToday).error);
assert.equal(getQuote({...safari,activity:'horse',ageConfirmed:true},fixedToday).total,500);
const bowling={mode:'service',service:'activities-20',serviceDate:'2026-12-10',servicePeople:2};
assert.equal(getQuote(bowling,fixedToday).total,200);
assert.equal(getQuote({...bowling,serviceHours:2,serviceTime:'18:00'},fixedToday).total,400);
assert.ok(getQuote({...bowling,serviceHours:8},fixedToday).error);
assert.ok(getQuote({...bowling,serviceHours:2,serviceTime:'21:00'},fixedToday).error);
assert.ok(getQuote({...bowling,serviceTime:'14:00'},fixedToday).error);
assert.ok(getQuote({...bowling,service:'offers-26'},fixedToday).error);
assert.equal(getQuote({...bowling,service:'offers-23'},fixedToday).total,null);
assert.equal(getQuote({...bowling,service:'breakfast',servicePeople:1,serviceFreeAge5:1},fixedToday).total,0);
assert.equal(getQuote({...bowling,service:'breakfast',serviceFreeAge5:1},fixedToday).total,null);
assert.ok(getQuote({...bowling,service:'breakfast',serviceFreeAge5:3},fixedToday).error);
assert.equal(getQuote({...bowling,service:'entry-ticket'},fixedToday).total,null);
for(const phone of ['        ','123 4567','+1234567890123456']) {
 assert.equal((await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),phone})).status,400);
}
const requestRaw=(body,ct='application/json')=>worker.fetch(new Request(origin+'/api/requests',{method:'POST',headers:{Origin:origin,'Content-Type':ct},body}),env,context);
assert.equal((await requestRaw('{')).status,400);
assert.equal((await requestRaw('null')).status,400);
assert.equal((await requestRaw('[]')).status,400);
assert.equal((await requestRaw('x','text/plain')).status,415);
assert.equal((await requestRaw(JSON.stringify({notes:'س'.repeat(7000)}))).status,413);
const overlap=await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),token:'d'.repeat(64),phone:'+966 500 000 001',request:{...payload.request,ignored:'not stored'}});
assert.equal(overlap.status,201);
const overlapId=(await overlap.json()).id;
const overlapRow=sqlite.prepare('SELECT phone,payload FROM booking_requests WHERE id=?').get(overlapId);
assert.equal(overlapRow.phone,'+966500000001');
assert.equal(JSON.parse(overlapRow.payload).ignored,undefined);
assert.equal((await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),request:{...bowling,serviceDate:date,serviceHours:2}})).status,201);
const bookingHtml=await (await run('/booking/')).text();
assert.ok(bookingHtml.includes('966563382236'));
assert.ok(!bookingHtml.includes('966535938971'));
const activityHtml=await (await run('/activities/')).text();
assert.ok(activityHtml.includes('100 ر.س للشخص / ساعة'));
assert.ok(activityHtml.includes('الطفل بعمر خمس سنوات مجانًا'));
assert.equal((await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID()},{Origin:'https://evil.example'})).status,403);
// Admin history, database-side search and advisory conflicts.
assert.equal((await run('/api/admin/requests/'+saved.id+'/history')).status,403);
const history=await (await run('/api/admin/requests/'+saved.id+'/history','GET',null,admin)).json();
assert.ok(history.history.length >= 6);
assert.equal(history.history[0].status,'review');
assert.equal((await run('/api/admin/requests?status=invalid','GET',null,admin)).status,400);
assert.equal((await run('/api/admin/requests?page=0','GET',null,admin)).status,400);
const matched=await (await run('/api/admin/requests?q='+encodeURIComponent('عميل اختبار'),'GET',null,admin)).json();
assert.ok(matched.total >= 1);
assert.equal(matched.limit,50);
assert.equal((await run('/api/admin/requests/'+saved.id,'PATCH',{status:'confirmed',revision:5},admin)).status,200);
const confirmed=await (await run('/api/admin/requests?status=confirmed','GET',null,admin)).json();
assert.equal(confirmed.total,1);
const conflicts=await (await run('/api/admin/requests?q='+overlapId,'GET',null,admin)).json();
assert.equal(conflicts.requests[0].overlappingConfirmed,1);
const nonoverlap=await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),request:{...payload.request,checkin:nextDate(date),checkout:nextDate(nextDate(date))}});
assert.equal(nonoverlap.status,201);
const nonoverlapId=(await nonoverlap.json()).id;
const noConflicts=await (await run('/api/admin/requests?q='+nonoverlapId,'GET',null,admin)).json();
assert.equal(noConflicts.requests[0].overlappingConfirmed,0);
const fixture=sqlite.prepare('INSERT INTO booking_requests (id,request_key,token_hash,payload,quote,guest_name,phone) VALUES (?,?,?,?,?,?,?)');
for(let i=0;i<55;i++) fixture.run(crypto.randomUUID(),crypto.randomUUID(),'test',JSON.stringify({mode:'service',service:'spa-1'}),JSON.stringify({service:{name:'Fixture'},total:null}),'pagination fixture','+966500000003');
const pagination1=await (await run('/api/admin/requests?q=pagination%20fixture&page=1','GET',null,admin)).json();
const pagination2=await (await run('/api/admin/requests?q=pagination%20fixture&page=2','GET',null,admin)).json();
assert.equal(pagination1.total,55);
assert.equal(pagination1.requests.length,50);
assert.equal(pagination2.requests.length,5);
assert.ok(pagination2.requests.every(row=>!pagination1.requests.some(first=>first.id===row.id)));
assert.equal((await run('/api/requests','POST',{...payload,requestKey:crypto.randomUUID(),request:{mode:'service',service:'offers-26',serviceDate:date,servicePeople:5}})).status,400);
console.log('V18 security, phone, service pricing, expiry, overlap, and HTML regression tests passed');
console.log('Booking persistence, retry deduplication, authorization, five statuses, concurrent revision, tracking and endpoint validation passed');
