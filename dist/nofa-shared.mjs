export const $ = id => document.getElementById(id);
const sar = new Intl.NumberFormat('ar-SA', { maximumFractionDigits: 0 });
export const money = amount => sar.format(amount) + ' ر.س';
