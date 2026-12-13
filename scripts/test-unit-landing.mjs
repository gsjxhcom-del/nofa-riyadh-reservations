import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {units} from '../dist/nofa-units.mjs';
const root=new URL('../public-v18/',import.meta.url);
const files=['index.html','units/index.html','en/index.html','en/units/index.html'];
assert.equal(units.length,7);
for(const name of files){
 const html=readFileSync(new URL(name,root),'utf8');
 assert.equal((html.match(/<article\b/g)||[]).length,7,name+' unit cards');
 for(const unit of units){
   assert.ok(html.includes(unit.cover),name+' cover '+unit.id);
   assert.ok(html.includes('?unit='+unit.id+'"'),name+' booking '+unit.id);
   for(const rate of [unit.pricing.weekday,unit.pricing.weekend]){
     assert.ok(html.includes(rate.toLocaleString('en-US')),name+' price '+unit.id);
   }
 }
 if(!name.startsWith('en/')) assert.ok(html.includes('id="photoDialog"'),name+' gallery');
 assert.ok(!html.includes('{{content}}'),name+' template');
}
let count=0;
for(const unit of units) for(const src of [unit.cover,...unit.photos.map(p=>p.src)]){
 const url=new URL(src.replace(/^\//,''),root);
 assert.ok(existsSync(url)&&statSync(url).size>12,'missing asset '+src);
 const bytes=readFileSync(url);
 assert.equal(bytes.toString('ascii',0,4),'RIFF',src);
 assert.equal(bytes.toString('ascii',8,12),'WEBP',src);
 count++;
}
console.log('4 built unit pages, 28 cards, '+count+' cover/gallery references verified');
