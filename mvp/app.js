'use strict';

const catalog = [
  { name: 'Парацетамол', detail: 'Таблетки · 500 мг · 10 шт.', price: 1200, stock: 3 },
  { name: 'Пластырь', detail: 'Набор · 10 шт.', price: 750, stock: 5 },
  { name: 'Рецептурный товар', detail: 'Учебная позиция', price: 1600, stock: 2, rx: true },
];
const slots = ['Сегодня, 18:00–20:00', 'Завтра, 10:00–12:00'];
const screen = document.querySelector('#screen');
const summary = document.querySelector('#summary');
const picker = document.querySelector('#scenario');
const money = value => value.toLocaleString('ru-RU') + ' ₸';
const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const button = (action, label, cls = '') =>
  '<button type="button" data-action="' + action + '" class="' + cls + '">' + label + '</button>';
const back = (action, label = 'Назад') => button(action, label, 'secondary');
const notice = (message, error = false) =>
  '<p class="notice' + (error ? ' error" role="alert' : '') + '">' + message + '</p>';
const deliveryPrice = 500;
const methods = ['Учебная карта', 'Другой учебный способ'];
const example = 'Алматы, ул. Учебная, 10';

function newSession(scenario) {
  return { scenario, view: 'home', query: '', product: 0, cart: [0, 0, 0],
    address: example, slot: 0, method: 0, operation: null, recovered: false,
    addressRejected: false, refund: '' };
}

let state = newSession('A');
let paymentTimer;
const subtotal = () => state.cart.reduce((sum, qty, id) => sum + qty * catalog[id].price, 0);
const total = () => subtotal() + deliveryPrice;
const pending = () => ['processing', 'unknown'].includes(state.operation?.status);
const cartLocked = () => pending() || state.operation?.status === 'confirmed';
const stock = id => state.scenario === 'B' && id === 0 ? 0 : catalog[id].stock;

function render(view, focus = true) {
  state.view = view;
  const [title, body, step] = views[view]();
  screen.innerHTML = (step ? '<p class="eyebrow">Оформление · ' + step + ' из 4</p>' : '') +
    '<h1 id="title" tabindex="-1">' + title + '</h1>' + body;
  summary.innerHTML = subtotal()
    ? '<p>Товары <strong>' + money(subtotal()) + '</strong></p><p>Доставка ' +
      money(deliveryPrice) + '</p><p><strong>Итого ' + money(total()) + '</strong></p>'
    : '<p class="muted">Корзина пуста</p>';
  document.querySelector('aside [data-action="cart"]').disabled = cartLocked();
  if (focus) {
    screen.querySelector('#title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function options(name, values, selected) {
  return values.map((value, i) => '<label class="choice card"><input type="radio" name="' +
    name + '" value="' + i + '"' + (i === selected ? ' checked' : '') + '> ' + value + '</label>').join('');
}

const views = {
  home: () => ['Когда нужно — рядом', '<p class="muted">Найдите известный товар и проверьте условия доставки.</p>' +
    '<form id="search" class="stack"><label for="query">Название товара</label><input id="query" name="query" required placeholder="Например, парацетамол" value="' +
    escape(state.query) + '"><div><button>Найти товар</button></div></form>' +
    '<p>Популярные позиции</p>' + back('catalog', 'Открыть каталог')],
  catalog: () => {
    const query = state.query.trim().toLowerCase();
    const results = catalog.map((p, id) => ({ ...p, id })).filter(p => p.name.toLowerCase().includes(query));
    return [results.length ? 'Результаты поиска' : 'Ничего не нашли',
      (results.length ? '<div class="stack">' + results.map(p => '<article class="card"><h2>' + p.name +
        '</h2><p>' + p.detail + '</p><p>' + (p.rx ? 'Требуется рецепт' : stock(p.id) ? 'В наличии' : 'Нет в наличии') +
        ' · ' + money(p.price) + '</p>' + back('product-' + p.id, 'Открыть товар') + '</article>').join('') +
        '</div>' : '<p>Проверьте название или откройте весь каталог.</p>') +
      '<div class="actions">' + back('home', 'Изменить запрос') + back('catalog', 'Весь каталог') + '</div>'];
  },
  product: () => {
    const p = catalog[state.product];
    return [p.name, '<p class="muted">' + p.detail + '</p><p><strong>' + money(p.price) + '</strong></p>' +
      (p.rx ? notice('Рецепт проверяет фармацевт. До подтверждения покупка заблокирована. В демо документы не загружаются.') :
        stock(state.product) ? '<p>Доступно: ' + stock(state.product) + ' шт.</p>' + button('add', 'Добавить в корзину') :
          notice('Товар закончился. Можно вернуться в каталог. Автоматическая замена отключена.')) +
      ' ' + back('results', 'К результатам')];
  },
  cart: () => ['Корзина', subtotal() ? '<div class="stack">' + state.cart.map((qty, id) =>
    qty ? '<article class="card"><h2>' + catalog[id].name + '</h2><p>' + money(qty * catalog[id].price) +
    '</p><div class="row">' + back('minus-' + id, 'Убрать одну') + '<span>Количество: ' + qty +
    '</span><button type="button" class="secondary" data-action="plus-' + id + '"' +
    (qty >= stock(id) ? ' disabled' : '') + '>Добавить одну</button></div></article>' : '').join('') +
    '</div>' + button('address', 'Перейти к адресу') + ' ' + back('catalog', 'Продолжить поиск') :
    '<p>Добавьте подходящий товар из каталога.</p>' + button('catalog', 'Открыть каталог')],
  address: () => ['Адрес доставки', '<p>Для показа используйте оставленный в поле учебный адрес.</p>' +
    '<form id="address-form" class="stack"><label for="address">Город, улица и дом</label>' +
    '<input id="address" name="address" required maxlength="100" value="' + escape(state.address) + '"' +
    (state.addressRejected ? ' aria-invalid="true" aria-describedby="address-error"' : '') + '>' +
    (state.addressRejected ? '<p id="address-error" class="notice error" role="alert">Адрес не найден. Проверьте улицу и номер дома. Введённый адрес сохранён.</p>' : '') +
    '<div class="actions"><button>Проверить адрес</button>' + back('cart') + '</div></form>', 1],
  delivery: () => ['Выберите доставку', '<form id="delivery-form" class="stack"><fieldset class="stack">' +
    '<legend>Интервал · ' + money(deliveryPrice) + '</legend>' + options('slot', slots, state.slot) +
    '</fieldset><div class="actions"><button>Выбрать оплату</button>' + back('address') + '</div></form>', 2],
  payment: () => ['Способ оплаты', '<form id="payment-form" class="stack"><fieldset class="stack">' +
    '<legend>Учебный способ оплаты</legend>' + options('method', methods, state.method) +
    '</fieldset><div class="actions"><button>Проверить заказ</button>' + back('delivery') + '</div></form>', 3],
  review: () => ['Проверьте заказ', '<div class="card"><p>' + escape(state.address) + '</p><p>' +
    slots[state.slot] + '</p><p>' + methods[state.method] + '</p><p><strong>Итого ' + money(total()) +
    '</strong></p></div><p class="muted">Учебная оплата. Реквизиты карты не требуются.</p>' +
    button('pay', 'Оплатить ' + money(total())) + ' ' + back('payment', 'Изменить способ'), 4],
  processing: () => ['Обрабатываем оплату', '<div role="status">' +
    notice('Ожидаем ответ учебного сервиса. Повторная оплата заблокирована.') +
    '</div><p>Операция ' + state.operation.id + '</p><button disabled>Оплата обрабатывается…</button>'],
  declined: () => ['Оплата не прошла', notice('Учебный сервис подтвердил отказ. Заказ не оплачен. Выберите другой способ.', true) +
    '<p>Операция ' + state.operation.id + '</p>' + button('payment', 'Выбрать оплату')],
  unknown: () => ['Проверяем статус оплаты', notice('Проверяем статус оплаты. Не повторяйте платёж.') +
    '<p>Проверяем существующую операцию <strong>' + state.operation.id + '</strong>.</p>' +
    (state.checked ? '<p role="status">Подтверждение пока не получено.</p>' : '') +
    button('check', 'Проверить статус') + '<details class="stack"><summary>Управление демонстрацией</summary>' +
    '<p>Имитирует подтверждённый ответ сервиса по той же операции.</p>' +
    back('confirm', 'Получить подтверждение по операции') + '</details>'],
  success: () => ['Заказ принят', '<p role="status">Учебный платёж и создание заказа подтверждены.</p><p><strong>' +
    state.operation.orderId + '</strong> · ' + money(state.operation.total) + '</p>' + button('tracking', 'Отследить заказ')],
  tracking: () => ['Ваш заказ', '<p>' + state.operation.orderId + '</p>' +
    (state.scenario === 'H' && !state.recovered
      ? notice('Доставка задерживается. Новое время пока уточняется.') + button('recover', 'Обновить статус')
      : '<p role="status">Заказ собираем. Интервал доставки: ' + (state.recovered ? slots[1] : slots[state.slot]) + '.</p>') +
    ' ' + back('cancel', 'Запросить отмену')],
  cancel: () => ['Отменить заказ?', '<p>В демо можно запросить отмену заказа и проверить статус возврата.</p>' +
    button('refund', 'Запросить отмену') + ' ' + back('tracking')],
  refund: () => ['Возврат запрошен', '<p>Учебная отмена подтверждена. Возврат средств ожидает подтверждения.</p>' +
    '<details><summary>Управление демонстрацией</summary><p>Получить учебное подтверждение возврата.</p>' +
    back('confirm-refund', 'Подтвердить возврат в демо') + '</details>'],
  refunded: () => ['Возврат подтверждён', '<p>Учебный сервис подтвердил завершение возврата.</p>'],
  offline: () => ['Нет соединения', notice('Учебный сбой сети. Данные поиска и корзины сохранены.', true) +
    button('retry', 'Повторить поиск')],
  help: () => ['Мы поможем', '<p>Для учебной поддержки назовите номер заказа или операции. Данные карты, диагнозы и документы не нужны.</p>' +
    (state.operation ? '<p>Операция ' + state.operation.id + '</p>' : '') + button('return', 'Вернуться к задаче')],
};

function startScenario() {
  clearTimeout(paymentTimer);
  state = newSession(picker.value);
  if (['C', 'D', 'E', 'H'].includes(state.scenario)) state.cart[0] = 1;
  if (state.scenario === 'G') state.product = 2;
  const entry = { B: 'product', C: 'address', D: 'review', E: 'review', G: 'product', H: 'review' };
  render(entry[state.scenario] || 'home');
}

function pay() {
  if (state.view !== 'review' || cartLocked() || !subtotal()) return;
  const id = 'DEMO-PAY-' + globalThis.crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase();
  const scenario = state.scenario === 'D' && state.method === 1 ? 'A' : state.scenario;
  state.operation = checkout.start(state.operation, id, scenario, total());
  render('processing');
  paymentTimer = setTimeout(() => {
    state.operation = checkout.settle(state.operation);
    const outcome = { confirmed: 'success', declined: 'declined', unknown: 'unknown' }[state.operation.status];
    if (state.view === 'help') state.returnTo = outcome;
    else render(outcome);
  }, 700);
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control || control.disabled) return;
  const action = control.dataset.action;
  if (action === 'reset') return startScenario();
  if (action === 'help') {
    if (state.view === 'help') return;
    state.returnTo = state.view;
    return render('help');
  }
  if (action === 'return') return render(state.returnTo);
  if (action === 'cart' && cartLocked()) return;
  const [kind, rawId] = action.split('-');
  const id = Number(rawId);
  if (kind === 'product') { state.product = id; return render('product'); }
  if (action === 'add') {
    if (!cartLocked() && !catalog[state.product].rx && state.cart[state.product] < stock(state.product)) {
      state.cart[state.product]++;
    }
    if (!cartLocked()) render('cart');
    return;
  }
  if (kind === 'plus' || kind === 'minus') {
    if (!cartLocked()) {
      state.cart[id] = Math.max(0, Math.min(stock(id), state.cart[id] + (kind === 'plus' ? 1 : -1)));
      render('cart');
      const next = screen.querySelector('[data-action="' + action + '"]:enabled');
      if (next) next.focus();
    }
    return;
  }
  if (action === 'pay') return pay();
  if (action === 'check') { state.checked = true; return render('unknown'); }
  if (action === 'confirm' && state.operation.status === 'unknown') {
    state.operation = checkout.confirm(state.operation);
    return render('success');
  }
  if (action === 'refund') { state.refund = 'pending'; return render('refund'); }
  if (action === 'confirm-refund' && state.refund === 'pending') {
    state.refund = 'confirmed';
    return render('refunded');
  }
  if (action === 'recover') { state.recovered = true; return render('tracking'); }
  if (action === 'retry') { state.recovered = true; return render('catalog'); }
  if (action === 'results') return render('catalog');
  if (action === 'catalog') state.query = '';
  if (Object.hasOwn(views, action)) render(action);
});

document.addEventListener('input', event => {
  if (event.target.id === 'address') state.address = event.target.value;
  if (event.target.id === 'query') state.query = event.target.value;
});

document.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.target);
  if (event.target.id === 'search') {
    state.query = data.get('query').trim();
    render(state.scenario === 'F' && !state.recovered ? 'offline' : 'catalog');
  } else if (event.target.id === 'address-form') {
    state.address = data.get('address').trim();
    state.addressRejected = !/[\p{L}].*\d/u.test(state.address) || (state.scenario === 'C' && !state.addressRejected);
    render(state.addressRejected ? 'address' : 'delivery');
    if (state.addressRejected) screen.querySelector('#address').focus();
  } else if (event.target.id === 'delivery-form') {
    state.slot = Number(data.get('slot'));
    render('payment');
  } else if (event.target.id === 'payment-form') {
    state.method = Number(data.get('method'));
    render('review');
  }
});

render('home', false);
