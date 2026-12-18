'use strict';

let activeMap;
let removeOnlineTiles;
function mapBlock(mode) {
  return '<section class="map-block"><h2>' + (mode === 'tracking' ? 'Учебный маршрут' : 'Карта Алматы') +
    '</h2><div id="map-canvas" class="map-canvas" aria-label="Карта Алматы"></div>' +
    '<p id="map-status" class="muted" role="status"></p>' +
    (mode === 'address' ? '<p id="coordinates" role="status"></p>' +
      '<div class="row">' + back('map-center', 'Выбрать центр карты') +
      back('geolocate', 'Моё местоположение') + '</div><p id="geo-status" role="status"></p>' +
      '<details><summary>Список учебных аптек</summary>' + pharmacyCards(sortedPharmacies(pharmacies)) + '</details>' : '') +
    '</section>';
}
const pointLabel = point => point.map(value => value.toFixed(5)).join(', ');
function clearMap() {
  removeOnlineTiles = null;
  if (activeMap) { activeMap.remove(); activeMap = null; }
}
function mapIcon(kind) {
  return L.divIcon({ className: 'map-dot map-' + kind, html: icon(kind === 'courier' ? 'box' : kind === 'shop' ? 'cross' : 'pin'),
    iconSize: [32, 32], iconAnchor: [16, 16] });
}
function selectPoint(point) {
  state.point = point;
  const coordinates = document.querySelector('#coordinates');
  if (coordinates) coordinates.textContent = 'Точка: ' + pointLabel(point) + '. Подтвердите улицу и дом в поле ниже.';
}
function mountMap(mode) {
  const canvas = document.querySelector('#map-canvas');
  if (!canvas) return;
  const status = document.querySelector('#map-status');
  if (!window.L) {
    canvas.hidden = true;
    status.textContent = 'Карта недоступна. Список учебных аптек работает.';
    return;
  }
  const referrerAvailable = ['http:', 'https:'].includes(location.protocol);
  activeMap = L.map(canvas, { scrollWheelZoom: false, attributionControl: false, maxBoundsViscosity: 1 })
    .setView(state.point || almaty, 12);
  activeMap.setMaxBounds([[43.10, 76.65], [43.45, 77.18]]);
  activeMap.setMinZoom(11);
  activeMap.setMaxZoom(17);
  const attribution = L.control.attribution({ prefix: false }).addTo(activeMap);
  const fallback = referrerAvailable ? 'Подложка недоступна. Показана схема с учебными точками; список аптек доступен.'
    : 'В локальном файле показана схема с учебными точками. Подложка OpenStreetMap доступна при запуске по HTTP.';
  status.textContent = fallback;
  if (referrerAvailable && navigator.onLine) {
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(activeMap);
    tiles.on('tileload', () => { status.textContent = ''; });
    tiles.on('tileerror', () => { status.textContent = fallback; });
    removeOnlineTiles = () => { activeMap.removeLayer(tiles); status.textContent = fallback; };
  }
  if (mode === 'tracking') {
    if (!state.pharmacy) return;
    const from = [state.pharmacy.lat, state.pharmacy.lng];
    const to = state.point || almaty;
    const bend = [from[0] + (to[0] - from[0]) * 0.65, from[1]];
    L.polyline([from, bend, to], { color: '#146858', weight: 5, dashArray: '7 6' }).addTo(activeMap);
    L.marker(from, { icon: mapIcon('shop'), title: state.pharmacy.name }).addTo(activeMap);
    L.marker(to, { icon: mapIcon('pin'), title: 'Точка доставки' }).addTo(activeMap);
    L.marker(state.orderStep >= 3 ? to : state.orderStep >= 2 ? bend : from,
      { icon: mapIcon('courier'), title: 'Курьер (демо)', zIndexOffset: 100 }).addTo(activeMap);
    activeMap.fitBounds([from, to], { padding: [32, 32], maxZoom: 14 });
    return;
  }
  const places = mode === 'pharmacies' ? visiblePharmacies() : pharmacies;
  places.forEach(p => L.marker([p.lat, p.lng], { icon: mapIcon('shop'), title: p.name })
    .addTo(activeMap).bindPopup('<strong>' + p.name + '</strong><br>' + p.address));
  if (mode === 'address' || mode === 'pharmacies') {
    const marker = L.marker(state.point || almaty, { draggable: true, icon: mapIcon('pin'), title: 'Точка доставки' })
      .addTo(activeMap);
    activeMap.on('click', event => setMapPoint(event.latlng));
    marker.on('dragend', () => setMapPoint(marker.getLatLng()));
    activeMap.chooseCenter = () => setMapPoint(activeMap.getCenter());
    activeMap.choosePoint = setMapPoint;
    if (state.point && mode === 'address') selectPoint(state.point);
    function setMapPoint(latLng) {
      marker.setLatLng(latLng);
      selectPoint([latLng.lat, latLng.lng]);
      if (mode === 'pharmacies') {
        document.querySelector('#pharmacy-list').innerHTML = pharmacyCards(visiblePharmacies());
        document.querySelector('#pharmacy-point').textContent = 'Точка отсчёта: ' + pointLabel(state.point);
      }
    }
  }
  // Keep attribution control alive even when an optional tile layer is unavailable.
  attribution.setPrefix(false);
}
window.addEventListener('offline', () => removeOnlineTiles?.());
