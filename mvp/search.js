'use strict';

const normalizeSearch = value => value.toLowerCase().replaceAll('ё', 'е').trim();
const englishKeys = 'qwertyuiop[]asdfghjkl;’zxcvbnm,.';
const russianKeys = 'йцукенгшщзхъфывапролджэячсмитьбю';
function russianLayout(value) {
  return Array.from(value, ch => russianKeys[englishKeys.indexOf(ch === "'" ? '’' : ch)] ?? ch).join('');
}

function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}

function matchProduct(name, query) {
  const target = normalizeSearch(name);
  const typed = normalizeSearch(query);
  if (!typed) return { rank: 0, index: -1, length: 0 };
  const correctedLayout = russianLayout(typed);
  for (const term of new Set([typed, correctedLayout])) {
    const index = target.indexOf(term);
    if (index >= 0) return { rank: index ? 1 : 0, index, length: term.length, corrected: term !== typed };
  }
  if (!/^[а-яa-z]+$/u.test(correctedLayout)) return null;
  const limit = correctedLayout.length >= 7 ? 2 : correctedLayout.length >= 4 ? 1 : 0;
  if (!limit) return null;
  const word = target.split(/\s+/)[0];
  const lengths = Array.from({ length: 2 * limit + 1 }, (_, i) => correctedLayout.length - limit + i)
    .filter(length => length > 0 && length <= word.length);
  const candidates = lengths.map(length => ({ length, cost: editDistance(correctedLayout, word.slice(0, length)) }))
    .sort((a, b) => a.cost - b.cost || Math.abs(a.length - correctedLayout.length) - Math.abs(b.length - correctedLayout.length));
  if (candidates[0]?.cost <= limit) return { rank: 2, index: 0, length: candidates[0].length, corrected: true, fuzzy: true };
  return null;
}

function searchProducts(products, query) {
  return products.flatMap(product => {
    const match = matchProduct(product.name, query);
    return match ? [{ product, match }] : [];
  }).sort((a, b) => a.match.rank - b.match.rank);
}
