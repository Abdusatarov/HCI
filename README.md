# HCI · Аптека рядом

Учебный HCI-проект интернет-аптеки для покупки известного аптечного товара с доставкой. Приоритеты: понятное состояние системы, предотвращение ошибок и безопасное восстановление. В команде два человека.

По сведениям команды, пункты 1–4 составляют **90 баллов**, а MVP добавляет **10% от набранного за пункты 1–4**. Подробную рубрику преподавателя ещё нужно подтвердить.

| Пункт | Результат | Статус |
|---|---|---|
| 1. Task Flow | [Исходник](diagrams/task-flow.mmd) · [SVG](diagrams/exports/task-flow.svg) · [PNG](diagrams/exports/task-flow.png) | Создан и экспортирован |
| 2. User Flow | [Исходник](diagrams/user-flow.mmd) · [SVG](diagrams/exports/user-flow.svg) · [PNG](diagrams/exports/user-flow.png) | Создан и экспортирован |
| 3. BPMN 2.0 | [XML + DI](diagrams/pharmacy-order.bpmn) · [Обзор](diagrams/exports/pharmacy-order.svg) · [5 детализаций](diagrams/README.md) | XSD и структурные проверки пройдены; SVG/PNG созданы |
| 4. Figma | [Нативный файл](https://www.figma.com/design/eCPOhPRPZCemoEinfGuRh4) · [Передача работы](docs/figma-delivery.md) | Страница 03: 50 уникальных экранов и 47 в режиме для слабовидящих |
| 5. MVP | [Учебное приложение](mvp/index.html) · [Запуск и показ](mvp/README.md) | Открывается из локальной копии в браузере |

## Что смотреть

1. [Scope, допущения, proto-personas и приоритеты](docs/project-scope.md).
2. [Диаграммы, нотация и объяснение процесса](diagrams/README.md).
3. [Матрица исключений](docs/edge-cases.md) и [Screen / Trigger / State / Action / Next State](docs/screen-map.md) и [новые экраны S34–S47](docs/new-screens.md).
4. [Статичный дизайн-прототип](design/preview.html) — скачать и открыть локально; это дизайн с переходами, без бизнес-функций.
5. [QA и фактические ограничения](docs/quality-review.md), [план usability-тестов](docs/usability-plan.md), [структурный отчёт](docs/validation.json).

![Основные мобильные макеты](design/exports/mobile-main.png)

## Автоматическое воспроизведение

Node.js 24, Python 3 + lxml, Chromium, DejaVu Sans. Бесплатные библиотеки; онлайн-редактор не нужен.

```sh
PUPPETEER_SKIP_DOWNLOAD=true npm ci
python -m pip install -r scripts/requirements.txt
npm run check
npm run design:export
```

Если Chromium расположен иначе, задать `CHROME_BIN`. Исходники Mermaid и BPMN, SVG/PNG, генераторы и документация хранятся в репозитории. GitHub Actions повторяет проверки и прикладывает результаты как artifacts; успешный CI запуск не заявлен до фактического выполнения.

Для первой версии в Figma подтверждены облачным read-back 33 mobile, 3 desktop, launcher A–H, 169 реакций и стартовая точка основного пути. Проверка Present подтвердила переход S01 → S02; штатный экспорт Figma PNG получен для ключевых mobile-состояний и D01–D03. Подробные реальные ID, ссылки и ограничения — в [delivery record](docs/figma-delivery.md). PNG в репозитории остаются локально генерируемым визуальным доказательством, а не байтовым экспортом Figma. Исследования и тесты на реальных пользователях не проводились; «WCAG compliant» и соответствие законодательству не заявляются.
