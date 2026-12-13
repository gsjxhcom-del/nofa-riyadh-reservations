export const services = [
  {
    "id": "spa-1",
    "name": "علاجات أماني",
    "price": 620,
    "unit": "جلسة 60 دقيقة",
    "basis": "session"
  },
  {
    "id": "spa-2",
    "name": "الحمام المغربي",
    "price": 750,
    "unit": "جلسة",
    "basis": "session"
  },
  {
    "id": "spa-3",
    "name": "الجاكوزي وغرفة البخار",
    "price": 250,
    "unit": "شخص",
    "basis": "person",
    "waive": true
  },
  {
    "id": "spa-4",
    "name": "صالون الشعر والأظافر",
    "price": 350,
    "unit": "باقة أساسية",
    "basis": "fixed"
  },
  {
    "id": "spa-5",
    "name": "لياقة للرجال والسيدات",
    "price": 0,
    "unit": "مشمول بالإقامة",
    "basis": "guest"
  },
  {
    "id": "spa-6",
    "name": "مسبح السيدات الخارجي",
    "price": 250,
    "unit": "شخص",
    "basis": "person",
    "waive": true
  },
  {
    "id": "events-7",
    "name": "اجتماعات الأعمال",
    "price": 1500,
    "unit": "قاعة / نصف يوم",
    "basis": "fixed"
  },
  {
    "id": "events-8",
    "name": "القاعات والمؤتمرات",
    "price": 18000,
    "unit": "قاعة / يوم",
    "basis": "fixed"
  },
  {
    "id": "events-9",
    "name": "غرفة الطعام الخاصة",
    "price": 3500,
    "unit": "غرفة حتى 12 شخصاً",
    "basis": "fixed",
    "max": 12
  },
  {
    "id": "events-10",
    "name": "حفلات الزفاف والاحتفالات",
    "price": 35000,
    "unit": "باقة أساسية",
    "basis": "fixed"
  },
  {
    "id": "events-11",
    "name": "تجهيزات العروس وشهر العسل",
    "price": 1200,
    "unit": "باقة",
    "basis": "fixed"
  },
  {
    "id": "sports-12",
    "name": "البادل",
    "price": 150,
    "unit": "شخص / ساعة",
    "basis": "person"
  },
  {
    "id": "sports-13",
    "name": "التجديف بالكاياك",
    "price": 100,
    "unit": "شخص / جلسة",
    "basis": "person"
  },
  {
    "id": "sports-14",
    "name": "الغولف",
    "price": 300,
    "unit": "شخص / 18 حفرة",
    "basis": "person"
  },
  {
    "id": "sports-15",
    "name": "الميني غولف",
    "price": 100,
    "unit": "شخص / جولة",
    "basis": "person"
  },
  {
    "id": "sports-16",
    "name": "البلياردو وتنس الطاولة",
    "price": 0,
    "unit": "مشمول بالإقامة",
    "basis": "guest"
  },
  {
    "id": "sports-17",
    "name": "التنس",
    "price": 100,
    "unit": "شخص / ساعة للتنس",
    "basis": "person"
  },
  {
    "id": "sports-18",
    "name": "الدراجات ومسارات الجري",
    "price": 0,
    "unit": "مشمول بالإقامة",
    "basis": "guest"
  },
  {
    "id": "activities-19",
    "name": "السينما",
    "price": 100,
    "unit": "شخص / فيلم",
    "basis": "person"
  },
  {
    "id": "activities-20",
    "name": "البولينج",
    "price": 100,
    "unit": "شخص / ساعة",
    "basis": "person"
  },
  {
    "id": "activities-21",
    "name": "حديقة مغامرات الأطفال الداخلية",
    "price": 0,
    "unit": "مشمول بالإقامة",
    "basis": "guest"
  },
  {
    "id": "activities-22",
    "name": "نادي الأطفال",
    "price": 0,
    "unit": "مشمول بالإقامة",
    "basis": "guest"
  },
  {
    "id": "offers-23",
    "name": "باقة العطلة العائلية",
    "price": 5550,
    "unit": "ليلة",
    "basis": "night"
  },
  {
    "id": "offers-24",
    "name": "باقة أكوارابيا لشخصين",
    "price": 2850,
    "unit": "ليلة لشخصين",
    "basis": "night",
    "max": 2
  },
  {
    "id": "offers-25",
    "name": "باقة سيكس فلاجز لشخصين",
    "price": 3550,
    "unit": "ليلة لشخصين",
    "basis": "night",
    "max": 2
  },
  {
    "id": "offers-26",
    "name": "سفاري الخيل للمجموعات",
    "price": 250,
    "unit": "شخص / ساعة",
    "basis": "person"
  },
  {
    "id": "sports-volleyball",
    "name": "الكرة الطائرة",
    "price": 0,
    "unit": "شخص",
    "basis": "person"
  },
  {"id":"activities-day-pass","name":"تذكرة الدخول اليومية","basis":"range","price":500,"maxPrice":580,"unit":"شخص"},
  {"id":"activities-game-room","name":"غرفة الألعاب","basis":"quote","price":null,"unit":"التسعيرة الداخلية"},
  {"id":"sports-pedal-boats","name":"قوارب البدال","basis":"quote","price":null,"unit":"التسعيرة الداخلية"},
  {"id":"events-tea-room","name":"حفلة الشاي (African Tea Room)","basis":"quote","price":null,"unit":"قائمة الأفراد أو عرض المجموعة"},
  {"id":"events-safari-tea","name":"رحلة السفاري وحفلة الشاي","basis":"safari-tea","price":150,"unit":"شخص مدفوع للسفاري","max":50}
];
const enUnits=["60-minute session","session","person","basic package","included with stay","person","room / half day","hall / day","room up to 12 guests","basic package","package","person / hour","person / session","person / 18 holes","person / round","included with stay","person / hour (tennis)","included with stay","person / film","person / hour","included with stay","included with stay","night","night for two","night for two","person / hour","person","person","internal rate","internal rate","individual menu or group quote","paying safari participant"];
const enNames=["Amani treatments","Moroccan hammam","Jacuzzi and steam room","Hair and nail salon","Fitness","Ladies outdoor pool","Business meetings","Conferences","Private dining","Weddings","Bridal and honeymoon","Padel","Kayaking","Golf","Mini golf","Billiards and table tennis","Tennis","Cycling and running","Cinema","Bowling","Indoor adventure playground","Kids club","Family holiday package","Aquarabia package","Six Flags package","Group horse safari","Volleyball","Day Pass","Games room","Pedal boats","African Tea Room","Safari and afternoon tea"];
export function localizedServiceName(s,en=false){return en?enNames[services.indexOf(s)]||s.name:s.name;}
const creditIds=['sports-12','sports-13','sports-15','activities-19','activities-20','activities-game-room','sports-pedal-boats'];
export function golfRate(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;const day=new Date(date+'T00:00:00Z').getUTCDay();return Number.isNaN(day)?null:day===5?350:day===6?300:150;}
export function servicePrice(s,en=false){
 if(s.basis==='safari-tea')return en?'Safari 150 SAR Sun–Thu / 165 SAR Fri–Sat per paying guest + tea quote; feeding +50 each':'السفاري 150 ر.س الأحد–الخميس / 165 ر.س الجمعة والسبت للشخص المدفوع + تكلفة الشاي حسب العرض؛ الإطعام 50 لكل تجربة';
 if(s.id==='sports-14')return en?'150 SAR Sun–Thu · 350 Fri · 300 Sat & holidays (cart included)':'150 ر.س الأحد–الخميس · 350 الجمعة · 300 السبت والعطلات (تشمل عربة الجولف)';
 if(s.basis==='range')return en?'500–580 SAR/person · includes SAR 500 resort credit':'500–580 ر.س للشخص · تشمل رصيد 500 ر.س داخل المنتجع';
 if(s.basis==='quote')return s.id==='events-tea-room'?(en?'Individual menu or group quote':'حسب قائمة الأفراد أو عرض المجموعة'):(en?'Day Pass credit or internal rate':'من رصيد الدخول اليومي أو التسعيرة الداخلية');
 if(creditIds.includes(s.id))return s.price.toLocaleString('en-US')+(en?' SAR / '+enUnits[services.indexOf(s)]+' · or Day Pass credit, subject to confirmation':' ر.س / '+s.unit+' · أو من رصيد الدخول اليومي حسب التأكيد');
if(en)return s.basis==='guest'?'Included for staying guests — visitor price on request':s.price.toLocaleString('en-US')+' SAR / '+enUnits[services.indexOf(s)]+(s.waive?' · included for treatment recipients':'');return s.basis==='guest'?'مجاني للنزلاء — سعر الزائر عند الطلب':s.price.toLocaleString('en-US')+' ر.س / '+s.unit+(s.waive?' · مجاني للمستفيد من العلاج':'');}
export function quoteServices(items, hasStay, guests, date) {
 const lines=[];const ids=new Set();
 const treated=items.filter(x=>['spa-1','spa-2'].includes(x.id)).reduce((n,x)=>n+x.people,0);
 for(const x of items){
 const s=services.find(y=>y.id===x.id);
 if(!s||ids.has(x.id)||!Number.isInteger(x.people)||x.people<1||x.people>(s.max||750)||!Number.isInteger(x.qty)||x.qty<1||x.qty>30)return {error:'تحقق من عدد الأشخاص والكمية'};
 if(s.basis==='safari-tea'&&(x.qty!==1||!['13:00','14:00'].includes(x.departure)||![x.giraffe,x.elephant].every(n=>Number.isInteger(n)&&n>=0&&n<=x.people)||!Number.isInteger(x.infants)||x.infants<0||x.infants>50||x.people+x.infants>50))return {error:'تحقق من وقت البرنامج وأعداد المشاركين والإضافات'};
 if(s.basis==='safari-tea'&&items.some(y=>y.id==='events-tea-room'))return {error:'حفلة الشاي جزء من برنامج السفاري؛ احذف الخدمة المكررة'};
 ids.add(x.id);
 if(hasStay&&x.people+(s.basis==='safari-tea'?x.infants:0)>guests)return {error:'عدد المستفيدين يتجاوز ضيوف الإقامة'};
 if(hasStay&&s.basis==='night')return {error:'اختر باقة الإقامة بدلاً من الفيلا لتجنب احتساب الإقامة مرتين'};
 let total=s.basis==='guest'?(hasStay?0:null):s.price*x.qty*(['fixed','night'].includes(s.basis)?1:x.people);
 const range=s.basis==='range'?[s.price*x.people*x.qty,s.maxPrice*x.people*x.qty]:null;
 if(s.basis==='quote'||range)total=null;
 if(s.id==='sports-14'){const r=golfRate(date);total=r===null?null:r*x.people*x.qty;}
 // Day Pass credit redemption is not guaranteed; do not double-count eligible activities as cash charges.
 if(creditIds.includes(s.id)&&ids.has('activities-day-pass'))total=null;
 if(creditIds.includes(s.id)&&items.some(y=>y.id==='activities-day-pass'))total=null;
 let partial=null;
 if(s.basis==='safari-tea'){const d=new Date(date+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)return {error:'اختر تاريخ البرنامج'};const rate=[5,6].includes(d.getUTCDay())?165:150;partial=rate*x.people+50*(x.giraffe+x.elephant);total=null;}
 if(s.waive)total=s.price*Math.max(0,x.people-treated)*x.qty;
 lines.push({...x,name:s.name,total,range,partial,rateNote:s.id==='sports-14'?'سعر اليوم العادي؛ العطلات 300 ر.س، يؤكد التاريخ قبل الحجز':null,unit:s.unit});
 }
 const knownTotal=lines.reduce((n,x)=>n+(x.total??x.partial??0),0);
 return {lines,knownTotal,total:lines.some(x=>x.total===null)?null:knownTotal};
}
