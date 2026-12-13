import assert from 'node:assert/strict';
import {getQuote,nextDate} from '../dist/nofa-pricing.mjs';
import {units} from '../dist/nofa-units.mjs';
import {enquiryText,bookingLink} from '../dist/nofa-whatsapp.mjs';
const today='2027-01-01';const q={mode:'stay',unit:1,checkin:today,checkout:nextDate(today),adults:2,kids:0};const quote=getQuote(q,today);assert.ok(!quote.error);assert.equal(quote.total,units[0].pricing.weekend);assert.ok(getQuote({...q,adults:3},today).error);assert.ok(getQuote({...q,checkout:today},today).error);assert.ok(getQuote({...q,checkin:'2026-12-31'},today).error);const guest={name:'Test Guest',phone:'0500000000',car:'ABC 123'};assert.ok(enquiryText(q,quote,guest,'TEST').includes('ABC 123'));assert.throws(()=>bookingLink(q,quote,guest,'TEST'),/disabled/);console.log('Static quote and privacy checks passed');
