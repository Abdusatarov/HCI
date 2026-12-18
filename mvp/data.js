'use strict';

const categories = [
  ['medicine', 'Лекарства', 'pill'],
  ['vitamins', 'Витамины и БАДы', 'leaf'],
  ['care', 'Гигиена', 'drop'],
  ['equipment', 'Мед. техника', 'pulse'],
];
const catalog = [
  ['Парацетамол', 'Таблетки · 500 мг · 10 шт.', 1200, 'medicine'],
  ['Пластырь', 'Набор · 10 шт.', 750, 'care'],
  ['Рецептурный товар', 'Учебная позиция', 1600, 'medicine', true],
  ['Активированный уголь', 'Таблетки · 250 мг · 10 шт.', 560, 'medicine'],
  ['Витамин C', 'Таблетки · 60 шт.', 1850, 'vitamins'],
  ['Витамин D3', 'Капли · 10 мл', 3100, 'vitamins'],
  ['Ватные диски', 'Упаковка · 80 шт.', 680, 'care', false, 'beauty'],
  ['Детские салфетки', 'Упаковка · 60 шт.', 1450, 'care', false, 'family'],
  ['Крем для рук', 'Туба · 50 мл', 1900, 'care', false, 'beauty'],
  ['Детский термометр', 'Электронный · 1 шт.', 2900, 'equipment', false, 'family'],
  ['Тонометр', 'Автоматический · 1 шт.', 18900, 'equipment'],
  ['Пульсоксиметр', 'Пальчиковый · 1 шт.', 8900, 'equipment'],
].map(([name, detail, price, category, rx = false, tag], id) => ({ id, name, detail, price, category, rx, tag }));

const almaty = [43.2389, 76.8897];
const pharmacies = [
  ['Центр', 'ул. Учебная, 10', 43.2441, 76.9286, 0, 24, [3,5,2,4,9,4,2,3,6,2,1,2]],
  ['Север', 'ул. Демо, 21', 43.2761, 76.9295, 8, 21, [0,7,0,5,3,0,6,3,1,0,2,1]],
  ['Орбита', 'ул. Тестовая, 18', 43.1935, 76.8921, 9, 22, [0,0,1,3,0,3,5,0,0,4,0,0]],
  ['Юг', 'ул. Макетная, 7', 43.2149, 76.944, 0, 24, [3,5,0,3,4,5,1,6,5,3,2,3]],
  ['Запад', 'ул. Проектная, 31', 43.246, 76.845, 8, 20, [2,2,1,2,4,0,4,3,4,0,1,0]],
  ['Восток', 'ул. Проверочная, 45', 43.2557, 76.9789, 10, 23, [0,5,3,3,0,2,0,1,1,1,0,3]],
  ['Парк', 'ул. Сценарная, 16', 43.2612, 76.9573, 8, 22, [0,0,0,6,2,5,2,5,4,0,1,1]],
  ['Вокзал', 'ул. Примерная, 9', 43.2887, 76.9446, 9, 21, [0,3,1,0,5,1,4,0,3,2,0,0]],
].map(([title, address, lat, lng, opens, closes, inventory], id) => ({
  id, name: 'Рядом · ' + title, address, lat, lng, opens, closes, inventory, allDay: closes === 24,
}));

function isOpen(pharmacy, now = new Date()) {
  const localHour = Number(new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Almaty', hour: 'numeric', hourCycle: 'h23',
  }).format(now));
  return pharmacy.allDay || (localHour >= pharmacy.opens && localHour < pharmacy.closes);
}

function distance(point, pharmacy) {
  const rad = Math.PI / 180;
  const lat = (pharmacy.lat - point[0]) * rad;
  const lng = (pharmacy.lng - point[1]) * rad;
  const a = Math.sin(lat / 2) ** 2 + Math.cos(point[0] * rad) *
    Math.cos(pharmacy.lat * rad) * Math.sin(lng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
