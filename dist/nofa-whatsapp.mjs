export const bookingPhone = '966553462341';
export function enquiryReference(now=new Date(),randomBytes=globalThis.crypto.getRandomValues(new Uint8Array(8))){
 return 'NOFA-'+now.toISOString().slice(0,10).replace(/-/g,'')+'-'+Array.from(randomBytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function enquiryText(request,quote,guest,reference){
 if(quote.error||!guest.name.trim()||!/^\+?[0-9 ]{8,20}$/.test(guest.phone))throw new Error('يرجى التحقق من بيانات الطلب');
 const amount=v=>v===null?'عند الطلب':Number(v).toLocaleString('en-US')+' ر.س';
 const lines=['منتجع نوفا الرياض — طلب استفسار عبر منصة مستقلة','الرقم المرجعي: '+reference,'الحالة: طلب غير مؤكد','','بيانات مقدم الطلب','الاسم: '+guest.name,'الجوال: '+guest.phone];
 if(guest.email)lines.push('البريد: '+guest.email);
 if(quote.stay)lines.push('','الإقامة: '+quote.stay.unit.name_ar,'الوصول: '+request.checkin+' | المغادرة: '+request.checkout,'الليالي: '+quote.stay.nights+' | بالغون: '+request.adults+' | أطفال: '+request.kids,'تكلفة الإقامة: '+amount(quote.stay.total));
 if(quote.event)lines.push('','الفعالية: '+quote.event.activity.name,'التاريخ: '+request.activityDate+' | الوقت: '+(request.activityTime||'مرن')+' | المشاركون: '+request.participants,'التكلفة: '+amount(quote.event.total),...(request.activity==='wild'?['إطعام الزرافات: '+request.giraffe+' | إطعام الفيلة: '+request.elephant+' | الإضافات: '+amount(quote.event.extrasTotal)]:[]));
 for(const e of quote.extraEvents||[])lines.push('','فعالية إضافية: '+e.activity.name+' | التاريخ: '+e.date+' | المشاركون: '+e.participants+' | '+amount(e.total));
 for(const item of quote.serviceLines||[])lines.push('','خدمة: '+item.name+' | التاريخ: '+request.serviceDate+' | المستفيدون: '+item.people+' | الكمية: '+item.qty+' | '+(item.partial!==null&&item.partial!==undefined?amount(item.partial)+' للسفاري والإضافات + تكلفة الشاي عند التأكيد | الانطلاق: '+item.departure+' | أطفال دون سنتين: '+item.infants+' | إطعام الزرافات: '+item.giraffe+' | إطعام الفيلة: '+item.elephant:item.range?amount(item.range[0])+' – '+amount(item.range[1]):amount(item.total))+(item.rateNote?' | '+item.rateNote:''));
 if(quote.service)lines.push('خدمة: '+quote.service.name+' | التاريخ: '+request.serviceDate+' | الأشخاص: '+request.servicePeople);
 if(guest.notes)lines.push('','ملاحظات: '+guest.notes);
 lines.push('',quote.total===null?'المجموع المعروف: '+amount(quote.knownTotal)+' — الإجمالي النهائي عند التأكيد':'الإجمالي التقديري: '+amount(quote.total),'','هذا الطلب ليس تأكيد حجز أو إيصال دفع. السعر والتوفر يخضعان للتأكيد من جهة التنسيق.');
 return lines.join('\n');
}
export function bookingLink(request,quote,guest,reference=enquiryReference()){
 const url=new URL('https://wa.me/'+bookingPhone);
 url.searchParams.set('text',enquiryText(request,quote,guest,reference));
 return url.href;
}
