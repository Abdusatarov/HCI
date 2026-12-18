'use strict';

const slots = ['Сегодня, 18:00–20:00', 'Завтра, 10:00–12:00'];
const screen = document.querySelector('#screen');
const summary = document.querySelector('#summary');
const picker = document.querySelector('#scenario');
const money = value => value.toLocaleString('ru-RU') + ' ₸';
const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const button = (action, label, cls = '') =>
  '<button type="button" data-action="' + action + '" class="' + cls + '">' + label + '</button>';
const back = (action, label = 'Назад', style = 'secondary') => button(action, label, style);
const notice = (message, error = false) =>
  '<p class="notice' + (error ? ' error" role="alert' : '') + '">' + message + '</p>';
const deliveryPrice = 500;
const methods = ['Учебная карта', 'Другой учебный способ'];
const example = 'Алматы, ул. Учебная, 10';

function newSession(scenario) {
  return { scenario, view: 'home', query: '', product: 0, cart: catalog.map(() => 0),
    address: example, slot: 0, method: 0, operation: null, recovered: false,
    addressRejected: false, addressDemoFailed: false, refund: '', qty: 1, removed: null,
    category: '', onlyStock: false, sort: 'relevance', point: null, pharmacy: null,
    apartment: '', entrance: '', courierNote: '', orderStep: 1,
    pharmacyFilter: { address: '', open: false, allDay: false, product: '' } };
}

let state = newSession('A');
let paymentTimer;
const subtotal = () => state.cart.reduce((sum, qty, id) => sum + qty * catalog[id].price, 0);
const total = () => subtotal() + deliveryPrice;
const pending = () => ['processing', 'unknown'].includes(state.operation?.status);
const cartLocked = () => pending() || state.operation?.status === 'confirmed';
const stock = id => state.scenario === 'B' && id === 0 ? 0 : Math.max(...pharmacies.map(p => p.inventory[id]));
const sortedPharmacies = items => [...items].sort((a, b) => distance(state.point || almaty, a) - distance(state.point || almaty, b));
const nearby = id => stock(id) ? sortedPharmacies(pharmacies.filter(p => p.inventory[id] > 0)) : [];
const fulfillment = () => sortedPharmacies(pharmacies.filter(p => isOpen(p) &&
  state.cart.every((qty, id) => qty <= p.inventory[id] && (!qty || (!catalog[id].rx && stock(id))))))[0];
const km = p => distance(state.point || almaty, p).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' км';
const hours = p => p.allDay ? 'Круглосуточно' : [p.opens, p.closes].map(hour => String(hour).padStart(2, '0') + ':00').join('–');

function visiblePharmacies() {
  const filter = state.pharmacyFilter;
  return sortedPharmacies(pharmacies.filter(p => (!filter.open || isOpen(p)) && (!filter.allDay || p.allDay) &&
    normalizeSearch(p.address + ' ' + p.name).includes(normalizeSearch(filter.address)) &&
    (filter.product === '' || (stock(Number(filter.product)) && p.inventory[Number(filter.product)] > 0))));
}
function pharmacyCards(list) {
  const id = state.pharmacyFilter.product === '' ? state.product : Number(state.pharmacyFilter.product);
  return list.length ? '<div class="stack">' + list.map(p => '<article class="card pharmacy"><div class="row between"><h3>' +
    p.name + '</h3><span class="badge">' + (isOpen(p) ? 'Открыто' : 'Закрыто') + '</span></div><p>' +
    p.address + ' · ' + km(p) + '</p><small>' + hours(p) + ' · ' + catalog[id].name + ': ' +
    (stock(id) ? p.inventory[id] : 0) + ' шт.</small></article>').join('') + '</div>'
    : '<p>По этим фильтрам аптек нет.</p>';
}

function render(view, focus = true) {
  clearMap();
  state.view = view;
  const [title, body, step] = views[view]();
  screen.dataset.view = view;
  screen.innerHTML = (step ? steps(step) : '') +
    '<h1 id="title" tabindex="-1">' + title + '</h1>' + body;
  summary.innerHTML = subtotal() ? totals() : '<p class="muted">Корзина пуста</p>';
  document.querySelector('aside [data-action="cart"]').disabled = cartLocked();
  document.querySelector('#bottom').innerHTML = mobileNav(view);
  document.querySelector('#header-search').innerHTML = searchForm('top-search', 'top-query');
  document.querySelector('#delivery-context').innerHTML = icon('pin') + '<div><strong>' + escape(state.address) +
    '</strong><small>' + slots[state.slot] + '</small></div>';
  mountMap(view);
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
  home: () => ['Когда нужно — рядом', '<div class="hero"><p>Найдите нужный товар и проверьте доставку в Алматы.</p>' +
    searchForm() + '</div><section class="section"><h2>Категории</h2>' + categoryTiles() +
    '</section><section class="section"><div class="row between"><h2>Популярные товары</h2>' +
    back('catalog', 'Весь каталог') + '</div><div class="product-grid">' +
    [0, 1, 4, 9].map(id => productCard(catalog[id])).join('') + '</div></section>'],
  catalog: () => {
    const results = searchProducts(catalog, state.query).filter(({ product: p }) =>
      (!state.category || p.category === state.category || p.tag === state.category) && (!state.onlyStock || stock(p.id)));
    if (state.sort !== 'relevance') results.sort((a, b) => (state.sort === 'low' ? 1 : -1) * (a.product.price - b.product.price));
    const suggestions = results.filter(row => row.match.corrected);
    return [results.length ? state.query ? 'Результаты поиска' : 'Каталог' : 'Ничего не нашли',
      searchForm() + '<form id="filters" class="filters"><label>Категория<select name="category"><option value="">Все</option>' +
      tiles.map(([key, label]) => '<option value="' + key + '"' + (key === state.category ? ' selected' : '') + '>' + label + '</option>').join('') +
      '</select></label><label>Сортировка<select name="sort">' + [['relevance','По совпадению'],['low','Сначала дешевле'],['high','Сначала дороже']].map(([key,label]) =>
        '<option value="' + key + '"' + (state.sort === key ? ' selected' : '') + '>' + label + '</option>').join('') +
      '</select></label><label class="choice"><input type="checkbox" name="onlyStock"' + (state.onlyStock ? ' checked' : '') + '> Только в наличии</label></form>' +
      (suggestions.length ? '<p class="info">Возможно, вы искали: ' + suggestions.map(({ product }) => product.name).join(', ') + '</p>' : '') +
      (results.length ? '<div class="product-grid">' + results.map(({ product, match }) => productCard(product, match, state.query)).join('') +
        '</div>' : '<p>Измените запрос или откройте одну из категорий.</p>' + categoryTiles() + '<p>' +
        button('catalog', 'Сбросить фильтры') + '</p>')];
  },
  product: () => {
    const p = catalog[state.product];
    const locations = nearby(p.id);
    const max = stock(p.id) - state.cart[p.id];
    return [p.name, packageArt(p) + '<p class="muted">' + p.detail + '</p><p class="price"><strong>' + money(p.price) + '</strong></p>' +
      (locations.length ? '<div class="info"><strong>В наличии в ' + locations.length + (locations.length === 1 ? ' аптеке' : ' аптеках') + '</strong><p>Ближайшая: ' +
      locations[0].name + ' · ' + km(locations[0]) + ' по прямой</p>' + back('product-pharmacies', 'Посмотреть аптеки') + '</div>' : '') +
      (p.rx ? notice('Рецепт проверяет фармацевт. До подтверждения покупка заблокирована. В демо документы не загружаются.') :
        stock(state.product) && max > 0 && !cartLocked() ? '<div class="row stepper"><span>Количество</span>' +
          '<button type="button" class="secondary" data-action="qty-down" aria-label="Уменьшить количество"' + (state.qty <= 1 ? ' disabled' : '') + '>−</button>' +
          '<strong aria-live="polite">' + state.qty + '</strong><button type="button" class="secondary" data-action="qty-up" aria-label="Увеличить количество"' +
          (state.qty >= max ? ' disabled' : '') + '>' + icon('cross') + '</button></div>' + button('add', 'Добавить в корзину') :
        stock(state.product) ? '<p>Нельзя добавить больше в текущую корзину.</p>' :
          notice('Товар закончился. Можно вернуться в каталог. Автоматическая замена отключена.')) +
      ' ' + back('results', 'К результатам')];
  },
  cart: () => ['Корзина', (state.removed ? '<p class="info" role="status">Товар удалён. ' + back('undo', 'Вернуть') + '</p>' : '') +
    (subtotal() ? '<div class="stack">' + state.cart.map((qty, id) =>
    qty ? '<article class="card"><h2>' + catalog[id].name + '</h2><p>' + money(qty * catalog[id].price) +
    '</p><div class="row">' + back('minus-' + id, 'Убрать одну') + '<span>Количество: ' + qty +
    '</span><button type="button" class="secondary" data-action="plus-' + id + '"' +
    (qty >= stock(id) ? ' disabled' : '') + '>Добавить одну</button></div>' + back('remove-' + id, 'Удалить', 'link') + '</article>' : '').join('') +
    '</div>' + totals() + button('address', 'Перейти к адресу') + ' ' + back('catalog', 'Продолжить поиск') :
    '<p>Добавьте подходящий товар из каталога.</p>' + button('catalog', 'Открыть каталог'))],
  address: () => ['Адрес доставки', '<p>Для показа используйте оставленный в поле учебный адрес.</p>' +
    mapBlock('address') + '<form id="address-form" class="stack" novalidate><label for="address">Улица и дом</label>' +
    '<input id="address" name="address" required maxlength="100" value="' + escape(state.address) + '"' +
    (state.addressRejected ? ' aria-invalid="true" aria-describedby="address-error"' : '') + '>' +
    (state.addressRejected ? '<p id="address-error" class="notice error" role="alert">Адрес не найден. Проверьте улицу и номер дома. Введённый адрес сохранён.</p>' : '') +
    [['apartment','Квартира'],['entrance','Подъезд'],['courierNote','Комментарий курьеру']].map(([key,label]) =>
      '<label for="' + key + '">' + label + ' <small>· необязательно</small></label><input id="' + key + '" name="' + key +
      '" maxlength="100" value="' + escape(state[key]) + '">').join('') +
    (state.fulfillmentError ? notice('Сейчас нет открытой аптеки со всеми позициями. Измените корзину или уменьшите количество.', true) : '') +
    '<div class="actions"><button>Проверить адрес</button>' + back('cart', 'К корзине') + '</div></form>', 1],
  delivery: () => ['Выберите доставку', '<form id="delivery-form" class="stack"><fieldset class="stack">' +
    '<legend>Интервал · ' + money(deliveryPrice) + '</legend>' +
    (state.pharmacy ? '<p class="info">' + state.pharmacy.name + ' · ' + km(state.pharmacy) + '</p>' : '') + options('slot', slots, state.slot) +
    '</fieldset><div class="actions"><button>Выбрать оплату</button>' + back('address') + '</div></form>', 2],
  payment: () => ['Способ оплаты', '<form id="payment-form" class="stack"><fieldset class="stack">' +
    '<legend>Учебный способ оплаты</legend>' + options('method', methods, state.method) +
    '</fieldset><div class="actions"><button>Проверить заказ</button>' + back('delivery') + '</div></form>', 3],
  review: () => ['Проверьте заказ', '<div class="card"><p>' + escape(state.address) +
    (state.apartment ? ' · кв. ' + escape(state.apartment) : '') + '</p><p>' + slots[state.slot] + '</p><p>' + methods[state.method] +
    '</p>' + (state.pharmacy ? '<p>Собирает ' + state.pharmacy.name + '</p>' : '') + '</div>' + totals() +
    (state.fulfillmentError ? notice('Ни одна открытая аптека не может собрать корзину. Измените состав заказа.', true) : '') +
    '<p class="muted">Учебная оплата. Реквизиты карты не требуются.</p>' +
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
  success: () => ['Заказ принят', '<div class="info" role="status">' + icon('check') +
    '<p>Учебный платёж и создание заказа подтверждены.</p></div><p><strong>' +
    state.operation.orderId + '</strong> · ' + money(state.operation.total) + '</p>' + button('tracking', 'Отследить заказ')],
  tracking: () => ['Ваш заказ', '<p>' + state.operation.orderId + '</p>' +
    (state.scenario === 'H' && !state.recovered
      ? notice('Доставка задерживается. Новое время пока уточняется.') + button('recover', 'Обновить статус')
      : '<p role="status">Интервал доставки: ' + (state.recovered ? slots[1] : slots[state.slot]) + '.</p>' +
      (state.orderStep < 3 ? button('advance', 'Обновить статус') : '<p class="info" role="status">Доставка подтверждена в демо.</p>')) +
    '<ol class="timeline">' + ['Принят', 'Собираем', 'У курьера', 'Доставлен'].map((label, index) =>
      '<li' + (index === state.orderStep ? ' aria-current="step"' : '') + '><span>' +
      (index < state.orderStep ? icon('check') : '') + '</span>' + label + '</li>').join('') +
    '</ol>' + mapBlock('tracking') + '<p class="muted">Маршрут схематичный. Движение курьера учебное.</p>' +
    (state.orderStep < 3 ? back('cancel', 'Запросить отмену') : '')],
  orderEmpty: () => ['Ваш заказ', '<p>Подтверждённого заказа пока нет.</p>' + button('catalog', 'К каталогу')],
  pharmacies: () => ['Аптеки', '<p class="info">Алматы · адреса и остатки учебные. Расстояние по прямой.</p>' +
    '<form id="pharmacy-filters" class="stack"><label for="pharmacy-city">Город</label><select id="pharmacy-city"><option>Алматы</option></select>' +
    '<label for="pharmacy-address">Поиск по адресу</label><input id="pharmacy-address" name="address" maxlength="100" value="' +
    escape(state.pharmacyFilter.address) + '"><label for="pharmacy-product">Есть мой товар</label><select id="pharmacy-product" name="product">' +
    '<option value="">Любой товар</option>' + catalog.map(p => '<option value="' + p.id + '"' +
    (String(p.id) === state.pharmacyFilter.product ? ' selected' : '') + '>' + p.name + '</option>').join('') +
    '</select><label class="choice"><input type="checkbox" name="open"' + (state.pharmacyFilter.open ? ' checked' : '') +
    '> Открыто сейчас</label><label class="choice"><input type="checkbox" name="allDay"' +
    (state.pharmacyFilter.allDay ? ' checked' : '') + '> Круглосуточно</label><div><button>Применить фильтры</button></div></form>' +
    mapBlock('pharmacies') + '<p id="pharmacy-point" role="status">' + (state.point ? 'Точка отсчёта: ' + pointLabel(state.point) : 'Расстояние от условного центра Алматы.') +
    '</p>' + back('map-center', 'Выбрать центр карты') + '<div id="pharmacy-list">' + pharmacyCards(visiblePharmacies()) + '</div>'],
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
  state.pharmacy = fulfillment();
  state.fulfillmentError = !state.pharmacy;
  if (!state.pharmacy) return render('review');
  const id = 'DEMO-PAY-' + globalThis.crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase();
  const scenario = state.scenario === 'D' && state.method === 1 ? 'A' : state.scenario;
  state.operation = checkout.start(state.operation, id, scenario, total());
  render('processing');
  paymentTimer = setTimeout(() => {
    state.operation = checkout.settle(state.operation);
    const outcome = { confirmed: 'success', declined: 'declined', unknown: 'unknown' }[state.operation.status];
    if (state.view === 'help') state.returnTo = outcome;
    else if (state.view === 'processing') render(outcome);
  }, 700);
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control || control.disabled) return;
  const action = control.dataset.action;
  if (action === 'contrast') return applyContrast(document.documentElement.dataset.contrast !== 'high');
  if (action === 'city') { cityDialog.showModal(); return; }
  if (action === 'map-center') return activeMap?.chooseCenter?.();
  if (action === 'geolocate') return locate();
  if (action === 'order' || (action === 'cart' && cartLocked())) {
    const view = state.refund === 'confirmed' ? 'refunded' : state.refund === 'pending' ? 'refund' :
      { confirmed: 'tracking', processing: 'processing', unknown: 'unknown', declined: 'declined' }[state.operation?.status];
    return render(view || 'orderEmpty');
  }
  if (action === 'reset') return startScenario();
  if (action === 'help') {
    if (state.view === 'help') return;
    state.returnTo = state.view;
    return render('help');
  }
  if (action === 'return') return render(state.returnTo);
  if (action === 'product-pharmacies') {
    state.pharmacyFilter.product = String(state.product);
    return render('pharmacies');
  }
  if (action.startsWith('category-')) {
    state.category = action.slice('category-'.length);
    state.query = '';
    state.onlyStock = false;
    return render('catalog');
  }
  const [kind, rawId] = action.split('-');
  const id = Number(rawId);
  if (kind === 'product') { state.product = id; state.qty = 1; return render('product'); }
  if (kind === 'qty') {
    state.qty += rawId === 'up' ? 1 : -1;
    render('product', false);
    restoreFocus(action);
    return;
  }
  if (kind === 'quick' && !cartLocked() && !catalog[id].rx && state.cart[id] < stock(id)) {
    state.cart[id]++;
    render(state.view, false);
    restoreFocus(action);
    announce('Добавлено: ' + catalog[id].name);
    return;
  }
  if (action === 'add') {
    if (!cartLocked() && !catalog[state.product].rx && state.cart[state.product] + state.qty <= stock(state.product)) {
      state.cart[state.product] += state.qty;
    }
    if (!cartLocked()) render('cart');
    return;
  }
  if (kind === 'remove' && !cartLocked()) {
    state.removed = { id, qty: state.cart[id] };
    state.cart[id] = 0;
    return render('cart');
  }
  if (action === 'undo' && !cartLocked()) {
    const { id, qty } = state.removed;
    state.cart[id] = Math.min(stock(id), state.cart[id] + qty);
    state.removed = null;
    render('cart');
    return announce('Товар возвращён в корзину');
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
  if (action === 'advance') { state.orderStep = Math.min(3, state.orderStep + 1); return render('tracking'); }
  if (action === 'retry') { state.recovered = true; return render('catalog'); }
  if (action === 'results') return render('catalog');
  if (action === 'catalog') Object.assign(state, { query: '', category: '', sort: 'relevance', onlyStock: false });
  if (action === 'address' && state.view === 'cart') state.fulfillmentError = false;
  if (Object.hasOwn(views, action)) render(action);
});

document.addEventListener('input', event => {
  if (['address','apartment','entrance','courierNote'].includes(event.target.id)) state[event.target.id] = event.target.value;
  if (event.target.getAttribute('role') === 'combobox') state.query = event.target.value;
});
document.addEventListener('change', event => {
  if (event.target.form?.id !== 'filters') return;
  const data = new FormData(event.target.form);
  Object.assign(state, { category: data.get('category'), sort: data.get('sort'), onlyStock: data.has('onlyStock') });
  render('catalog', false);
  document.querySelector('#filters').elements[event.target.name].focus();
});

document.addEventListener('submit', event => {
  if (!event.target.id) return;
  event.preventDefault();
  const data = new FormData(event.target);
  if (['search', 'top-search'].includes(event.target.id)) {
    state.query = data.get('query').trim();
    Object.assign(state, { category: '', onlyStock: false, sort: 'relevance' });
    render(state.scenario === 'F' && !state.recovered ? 'offline' : 'catalog');
  } else if (event.target.id === 'address-form') {
    state.address = data.get('address').trim();
    for (const field of ['apartment','entrance','courierNote']) state[field] = data.get(field).trim();
    const demoFailure = state.scenario === 'C' && !state.addressDemoFailed;
    state.addressDemoFailed ||= demoFailure;
    state.addressRejected = !/[\p{L}].*\d/u.test(state.address) || demoFailure;
    state.pharmacy = state.addressRejected ? null : fulfillment();
    state.fulfillmentError = !state.addressRejected && !state.pharmacy;
    render(state.addressRejected || state.fulfillmentError ? 'address' : 'delivery');
    if (state.addressRejected) screen.querySelector('#address').focus();
  } else if (event.target.id === 'delivery-form') {
    state.slot = Number(data.get('slot'));
    render('payment');
  } else if (event.target.id === 'payment-form') {
    state.method = Number(data.get('method'));
    render('review');
  } else if (event.target.id === 'pharmacy-filters') {
    state.pharmacyFilter = { address: data.get('address'), open: data.has('open'),
      allDay: data.has('allDay'), product: data.get('product') };
    render('pharmacies');
  }
});

function restoreFocus(action) {
  const next = screen.querySelector('[data-action="' + action + '"]:enabled') ||
    screen.querySelector('[data-action="qty-down"]:enabled, [data-action="qty-up"]:enabled') ||
    screen.querySelector('#title');
  next.focus({ preventScroll: true });
}
function announce(text) {
  document.querySelector('#announcement').textContent = text;
}
function locate() {
  const status = document.querySelector('#geo-status');
  if (!navigator.geolocation) { status.textContent = 'Геолокация недоступна. Введите адрес вручную.'; return; }
  status.textContent = 'Определяем местоположение…';
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (!status.isConnected) return;
    if (coords.latitude < 43.10 || coords.latitude > 43.45 || coords.longitude < 76.65 || coords.longitude > 77.18) {
      status.textContent = 'Вы вне учебной зоны Алматы. Выберите точку на карте или введите адрес вручную.';
      return;
    }
    selectPoint([coords.latitude, coords.longitude]);
    activeMap?.choosePoint?.({ lat: coords.latitude, lng: coords.longitude });
    activeMap?.setView(state.point, 14);
    status.textContent = 'Точка определена. Введите улицу и дом вручную.';
  }, () => {
    if (status.isConnected) status.textContent = 'Не удалось получить местоположение. Введите адрес вручную.';
  }, { timeout: 6000 });
}
function savedPreference(key) {
  try { return localStorage.getItem('pharmacy-' + key); } catch { return null; }
}
function savePreference(key, value) {
  try { localStorage.setItem('pharmacy-' + key, value); } catch { /* Local storage is optional. */ }
}
function applyContrast(enabled) {
  document.documentElement.dataset.contrast = enabled ? 'high' : 'normal';
  document.querySelector('[data-action="contrast"]').setAttribute('aria-pressed', String(enabled));
  savePreference('contrast', String(enabled));
}
const cityDialog = document.querySelector('#city-dialog');
cityDialog.addEventListener('close', () => savePreference('city', 'Алматы'));
document.querySelector('#brand-icon').innerHTML = icon('cross');
applyContrast(savedPreference('contrast') === 'true');
render('home', false);
if (!savedPreference('city')) cityDialog.showModal();
