# Figma и макеты · пункт 4

**Статус: нативные экраны собраны локально в Figma; публикация ожидает восстановления синхронизации Figma.**

[Файл Figma](https://www.figma.com/design/eCPOhPRPZCemoEinfGuRh4) создан. В нём создана библиотека из 18 семейств компонентов с вариантами, локальные цветовые токены и текстовые стили. Использованы доступные Simple Design System Button/Input, spacing, background и Body Base. Исходники Code Connect в исходном репозитории отсутствовали.

При повторной попытке короткая проверка доступа прошла, но чтение структуры и создание экранов снова отклонены лимитом. Достаточный доступ к редактированию не восстановлен.

Starter MCP действительно исчерпал лимит, поэтому сборка продолжена через Scripter в локальном Edge. 1 декабря 2026 в файл добавлены 33 мобильных экрана, 3 desktop-экрана и launcher сценариев A–H. Аудит Scripter: 325 экземпляров компонентов, 0 image nodes и 155 интерактивных экземпляров. Экраны состоят из Frame/Text/Instance, а не из единого PNG. После создания Figma показала `Connection issue affecting saving`: изменения сохранены локально и должны синхронизироваться после восстановления соединения. До этой синхронизации не выдавать локальную сборку за опубликованный облачный результат и не перезагружать вкладку.

## Что доступно сейчас

- [Статичный HTML-прототип](preview.html) — скачать вместе с репозиторием и открыть локально. Переходы выполнены ссылками по ID; реального каталога/корзины/ввода/оплаты нет.
- [12 основных мобильных макетов](exports/mobile-main.png), [21 альтернативное состояние](exports/mobile-recovery.png).
- Десктопные макеты: [каталог](exports/D01.png), [checkout](exports/D02.png), [подтверждение](exports/D03.png). Они также сгенерированы локально.
- [Low-fi wireframes](exports/wireframes.svg) — 8 основных шагов до оплаты.
- Отдельные мобильные PNG `exports/S01.png` … `S33.png`, всего 33 состояния.
- [Машиночитаемая спецификация](screen-specs.json) и [карта экранов](../docs/screen-map.md).
- [Состояние Figma и реальные ID](figma-state.json); генераторы [foundations.js](foundations.js) и [screens.js](screens.js).

Локальные PNG созданы отдельным генератором `scripts/design-preview.mjs`, не экспортированы из Figma. Они показывают визуальное направление и контент, но не доказывают совпадение с нативными слоями. Основной шрифт Figma — Inter; локальный просмотр использует доступный DejaVu Sans (замена явно ограничена локальными материалами).

## Дизайн-система и scope

Основные цвета: текст #16332E, вторичный #526A64, CTA #146858 на белом; предупреждения и ошибки имеют явный текст. Основной body 16 px, заголовок 28 px, основной CTA минимум 48 px, радиус 16 px, spacing из библиотеки. Полный mobile flow — приоритет, desktop — 3 репрезентативные композиции 1440 px в подготовленном генераторе.

| Компонент | Созданные варианты |
|---|---|
| Button | Default, Hover, Focus, Pressed, Disabled, Loading |
| Input | Default, Focus, Filled, Error, Success, Disabled |
| Search | Default, Focus, Loading, Empty, Error, Disabled |
| Select, Checkbox, Radio | Default, Hover, Focus, Pressed, Disabled, Loading |
| Toast | Info, Success, Error |
| Alert | Info, Warning, Error, Success |
| Modal, BottomSheet | Default, Focus, Disabled, Loading |
| ProductCard | In stock, Low stock, Out of stock, Prescription required, Unavailable, Loading, Error |
| CartItem | Normal, Quantity updated, Item unavailable, Price changed, Partial stock, Loading, Error |
| PriceSummary | Default |
| DeliverySlot | Default, Selected, Unavailable, Loading, Error |
| PaymentMethod | Idle, Selected, Processing, Success, Declined, Cancelled, Unknown, Service error |
| OrderStatus | Processing, Confirmed, Delayed, Delivered, Cancelled, Refund pending, Refund completed |
| Stepper, Skeleton | Default / Loading |

Checkbox, Radio и Select доработаны нативными вариантами Checked/Selected/Error/Open, а не текстовыми заготовками; контрольный набор находится в `Controls · проверенные состояния` (`18:167`). Полная публикационная приёмка всё ещё требует успешной синхронизации и экспорта из Figma.

## Как автономно продолжить

1. После восстановления лимита подключить этот же файл; открыть `figma-state.json`, проверить существующие ID. Файл и библиотеку повторно не создавать.
2. Основной генератор `screens.js` остаётся воспроизводимым исходником. Для текущего файла фактическая сборка уже выполнена через Scripter; повторный запуск нужно защищать от дублей, сверяя section IDs в `figma-state.json`.
3. Сохранить реальные возвращённые ID экранов в state ledger; проверить узлы, image fills (целые UI-скриншоты недопустимы), шрифт, clipping и размеры.
4. Получить screenshot композиции, устранить выявленные дефекты, проверить сценарии A–H и отредактировать controls. Только после этого закрыть пункт 4.

Для локального воспроизведения: `npm run design:export`. Ручное рисование или взаимодействие с онлайн-редактором не требуется. Лимит внешнего сервиса остаётся единственным блокером нативного завершения Figma; не требуется покупать инструменты для генерации диаграмм.
