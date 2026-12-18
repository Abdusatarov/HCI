'use strict';

const iconPaths = {
  cross: 'M12 5v14M5 12h14', home: 'm3 10 9-7 9 7v10h-6v-6H9v6H3z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  bag: 'M4 8h16l1 13H3zM8 9V7a4 4 0 0 1 8 0v2',
  box: 'm3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 9a3 3 0 1 1 4 3l-1 1v1m0 3h.01',
  pill: 'M5 19a5 5 0 0 1 0-7l7-7a5 5 0 1 1 7 7l-7 7a5 5 0 0 1-7 0zm4-11 7 7',
  leaf: 'M20 4C9 4 4 8 4 15a5 5 0 0 0 5 5c7 0 11-5 11-16zM4 20 14 10',
  drop: 'M12 2S5 11 5 15a7 7 0 0 0 14 0c0-4-7-13-7-13z',
  pulse: 'M2 12h5l3-7 4 14 3-7h5',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0zm-8 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  check: 'm4 12 5 5L20 6', search: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 5 5',
};
const icon = name => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  iconPaths[name] + '"/></svg>';
const tiles = [...categories, ['family', 'Мать и дитя', 'heart'], ['beauty', 'Красота', 'drop']];
iconPaths.heart = 'M12 21 4 13C-2 7 6 1 12 7c6-6 14 0 8 6z';

function categoryTiles() {
  return '<div class="category-grid">' + tiles.map(([key, title, glyph]) =>
    back('category-' + key, icon(glyph) + '<span>' + title + '</span>')).join('') + '</div>';
}

function searchForm(id = 'search', inputId = 'query') {
  const listId = inputId + '-suggestions';
  return '<form class="searchbox" id="' + id + '" role="search"><label for="' + inputId + '">Название товара</label>' +
    '<div class="searchrow"><input id="' + inputId + '" name="query" maxlength="80" value="' +
    escape(state.query) + '" placeholder="Например, парацетамол" autocomplete="off" role="combobox" ' +
    'aria-autocomplete="list" aria-expanded="false" aria-controls="' + listId + '"><button aria-label="Найти товар">' +
    icon('search') + '</button></div><div class="suggestions" hidden><ul id="' + listId +
    '" role="listbox" aria-label="Подсказки поиска"></ul><div class="suggestion-fallback"></div></div></form>';
}

function highlight(name, match) {
  if (match.index < 0) return escape(name);
  if (!match.fuzzy) {
    return escape(name.slice(0, match.index)) + '<mark>' + escape(name.slice(match.index, match.index + match.length)) +
      '</mark>' + escape(name.slice(match.index + match.length));
  }
  const typed = russianLayout(normalizeSearch(match.query));
  return Array.from(name, (letter, i) => i < match.length && normalizeSearch(letter) === typed[i]
    ? '<mark>' + escape(letter) + '</mark>' : escape(letter)).join('');
}

let suggestTimer;
let suggestionIndex = -1;
function closeSuggestions(form) {
  if (!form) return;
  clearTimeout(suggestTimer);
  form.querySelector('.suggestions').hidden = true;
  const input = form.elements.query;
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
  suggestionIndex = -1;
}
function showSuggestions(form) {
  if (!form.isConnected) return;
  const input = form.elements.query;
  const query = input.value;
  if (normalizeSearch(query).length < 2) return closeSuggestions(form);
  const rows = searchProducts(catalog, query).slice(0, 6);
  form.querySelector('ul').innerHTML = rows.map(({ product: p, match }, i) =>
    '<li id="' + input.id + '-option-' + i + '" role="option" aria-selected="false" data-action="product-' + p.id +
    '"><strong>' + highlight(p.name, { ...match, query }) + '</strong><small>' + p.detail + ' · ' +
    money(p.price) + ' · ' + stockLabel(p) + '</small></li>').join('');
  const corrected = rows[0]?.match.corrected && rows[0].product.name;
  form.querySelector('.suggestion-fallback').innerHTML = corrected
    ? '<p>Возможно, вы искали: ' + escape(corrected) + '</p>'
    : rows.length ? '' : '<p>Нет совпадений. Посмотрите категории.</p>' + categoryTiles();
  form.querySelector('.suggestions').hidden = false;
  input.setAttribute('aria-expanded', 'true');
  input.removeAttribute('aria-activedescendant');
  suggestionIndex = -1;
}
document.addEventListener('input', event => {
  const input = event.target.closest('[role="combobox"]');
  if (!input) return;
  clearTimeout(suggestTimer);
  if (normalizeSearch(input.value).length < 2) return closeSuggestions(input.form);
  suggestTimer = setTimeout(() => showSuggestions(input.form), 150);
});
document.addEventListener('keydown', event => {
  const input = event.target.closest('[role="combobox"]');
  if (!input) return;
  const form = input.form;
  if (event.key === 'Escape') { closeSuggestions(form); return; }
  if (input.getAttribute('aria-expanded') !== 'true') return;
  const options = [...form.querySelectorAll('[role="option"]')];
  if (!options.length) return;
  if (event.key === 'Enter' && suggestionIndex >= 0) {
    event.preventDefault();
    options[suggestionIndex].click();
  } else if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault();
    suggestionIndex = suggestionIndex < 0 ? (event.key === 'ArrowDown' ? 0 : options.length - 1)
      : (suggestionIndex + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options.forEach((node, i) => node.setAttribute('aria-selected', String(i === suggestionIndex)));
    input.setAttribute('aria-activedescendant', options[suggestionIndex].id);
    options[suggestionIndex].scrollIntoView({ block: 'nearest' });
  }
});
document.addEventListener('focusout', event => {
  const form = event.target.closest('.searchbox');
  if (form && event.relatedTarget && !form.contains(event.relatedTarget)) closeSuggestions(form);
});

function stockLabel(product) {
  return product.rx ? 'Требуется рецепт' : stock(product.id) ? 'В наличии' : 'Нет в наличии';
}
function packageArt(product) {
  return '<div class="pack pack-' + product.category + '">' + icon(categories.find(c => c[0] === product.category)[2]) +
    '<div><strong>' + product.name + '</strong><small>' + product.detail + '</small></div></div>';
}
function productCard(product, match, query = '') {
  const name = match ? highlight(product.name, { ...match, query }) : product.name;
  const open = back('product-' + product.id, name);
  const add = !product.rx && stock(product.id) > state.cart[product.id] && !cartLocked()
    ? '<button type="button" class="secondary quick" data-action="quick-' + product.id + '" aria-label="В корзину: ' +
      product.name + '">' + icon('cross') + '</button>' : '';
  return '<article class="card item">' + packageArt(product) + '<h3>' + open + '</h3><small>' +
    categories.find(c => c[0] === product.category)[1] + ' · ' + stockLabel(product) +
    '</small><div class="row between"><strong class="price">' + money(product.price) + '</strong>' + add + '</div></article>';
}

function totals() {
  return '<dl class="totals"><div><dt>Товары</dt><dd>' + money(subtotal()) +
    '</dd></div><div><dt>Доставка</dt><dd>' + money(deliveryPrice) +
    '</dd></div><div><dt>Итого</dt><dd>' + money(total()) + '</dd></div></dl>';
}

function steps(step) {
  return '<ol class="steps" aria-label="Шаги оформления">' + ['Адрес', 'Доставка', 'Оплата', 'Проверка'].map((name, i) =>
    '<li' + (i + 1 === step ? ' aria-current="step"' : '') + '><span>' +
    (i + 1 < step ? icon('check') : i + 1) + '</span>' + name + '</li>').join('') + '</ol>';
}
function mobileNav(view) {
  const entries = [['home','Главная','home'],['catalog','Каталог','grid'],['cart','Корзина','bag'],
    ['order','Заказ','box'],['help','Помощь','help']];
  const active = ['address','delivery','payment','review'].includes(view) ? 'cart'
    : ['tracking','success','processing','unknown','declined','cancel','refund','refunded'].includes(view) ? 'order'
      : view === 'product' || view === 'pharmacies' ? 'catalog' : view;
  const count = state.cart.reduce((sum, qty) => sum + qty, 0);
  return (count && !cartLocked() && ['home','catalog','product','pharmacies'].includes(view)
    ? '<button type="button" class="cart-strip" data-action="cart">Корзина <strong>' + money(total()) + '</strong></button>' : '') +
    '<nav aria-label="Основная навигация">' + entries.map(([key, label, glyph]) =>
      '<button type="button" class="plain" data-action="' + key + '"' + (active === key ? ' aria-current="page"' : '') +
      '>' + icon(glyph) + (key === 'cart' && count ? '<span class="count">' + count + '</span>' : '') +
      '<span>' + label + '</span></button>').join('') + '</nav>';
}
