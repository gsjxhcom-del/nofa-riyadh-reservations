export const $ = id => document.getElementById(id);
export const english = () => document.documentElement.lang === 'en';
export const tr = (ar,en) => english()?en:ar;
export const money = amount => new Intl.NumberFormat(english()?'en-US':'ar-SA',{maximumFractionDigits:0}).format(amount)+tr(' ر.س',' SAR');
export const cartKey='nofa-selection-v18';
export function normalizeCart(raw){const v=raw&&typeof raw==='object'?raw:{};return {unit:Number.isInteger(v.unit)&&v.unit>=1&&v.unit<=7?v.unit:null,activities:[...new Set(Array.isArray(v.activities)?v.activities.filter(x=>typeof x==='string'):[])].slice(0,5),services:[...new Map((Array.isArray(v.services)?v.services:[]).filter(x=>x&&typeof x.id==='string').map(x=>[x.id,{id:x.id,people:Number.isInteger(x.people)&&x.people>=1&&x.people<=750?x.people:1,qty:Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=30?x.qty:1,...(x.id==='events-safari-tea'?{departure:x.departure==='14:00'?'14:00':'13:00',infants:Number.isInteger(x.infants)&&x.infants>=0&&x.infants<=50?x.infants:0,giraffe:Number.isInteger(x.giraffe)&&x.giraffe>=0&&x.giraffe<=50?x.giraffe:0,elephant:Number.isInteger(x.elephant)&&x.elephant>=0&&x.elephant<=50?x.elephant:0}:{})}])).values()].slice(0,32)};}
export function readCart(){try{return normalizeCart(JSON.parse(sessionStorage.getItem(cartKey)||'{}'));}catch{return normalizeCart({});}}
export function writeCart(v){const cart=normalizeCart(v);try{sessionStorage.setItem(cartKey,JSON.stringify(cart));}catch{}return cart;}
export function addSelection(cart,kind,id){const c=normalizeCart(cart);if(kind==='unit')c.unit=Number(id);if(kind==='activity'&&!c.activities.includes(id))c.activities.push(id);if(kind==='service'&&!c.services.some(x=>x.id===id))c.services.push({id,people:1,qty:1});return normalizeCart(c);}
export const bookingPath=()=>tr('/booking/','/en/booking/');
