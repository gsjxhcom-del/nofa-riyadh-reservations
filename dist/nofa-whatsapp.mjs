export const bookingPhone = '966553462341';
export function bookingLink(request, quote, guest) {
  if (quote.error || !guest.name.trim() || !/^\+?[0-9 ]{8,20}$/.test(guest.phone)) throw new Error('يرجى التحقق من بيانات الطلب');
  const lines = ['طلب حجز — منصة مستقلة / Independent booking enquiry', 'الاسم / Name: '+guest.name, 'الجوال / Phone: '+guest.phone];
  if (guest.email) lines.push('Email: '+guest.email);
  if (quote.stay) lines.push('الإقامة / Stay: '+quote.stay.unit.name_ar, 'Check-in: '+request.checkin, 'Check-out: '+request.checkout, 'Adults: '+request.adults, 'Children: '+request.kids);
  if (quote.event) lines.push('Activity: '+quote.event.activity.name, 'Date: '+request.activityDate, 'Time: '+(request.activityTime || 'Flexible'), 'Participants: '+request.participants, ...(request.activity==='wild'?['Giraffe feeding: '+request.giraffe,'Elephant feeding: '+request.elephant]:[]));
  for(const e of quote.extraEvents||[]) lines.push('Activity: '+e.activity.name+' | Date: '+e.date+' | Participants: '+e.participants+' | '+e.total+' SAR');
  if (quote.service) lines.push('Service: '+quote.service.name, 'Date: '+request.serviceDate, 'Guests: '+request.servicePeople);
  for (const item of quote.serviceLines || []) lines.push('Service: '+item.name+' | Date: '+request.serviceDate+' | Guests: '+item.people+' | Quantity: '+item.qty+' | '+(item.total===null?'Price on request':item.total+' SAR'));
  if (quote.total===null && quote.knownTotal) lines.push('Known subtotal: '+quote.knownTotal+' SAR; remaining price on request');
  if (guest.notes) lines.push('Notes: '+guest.notes);
  if (quote.total !== null) lines.push('Estimated total: '+quote.total+' SAR');
  lines.push('طلب استفسار فقط؛ السعر والتوفر يخضعان للتأكيد. Enquiry only; price and availability subject to confirmation.');
  const url = new URL('https://wa.me/'+bookingPhone);
  url.searchParams.set('text', lines.join('\n'));
  return url.href;
}
