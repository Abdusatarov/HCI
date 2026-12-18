# Visual polish handoff

## Current position

- The existing Figma page `01 · Аптека рядом · HCI` remains unchanged.
- Community Scripter created the new Figma page `02 · Visual polish` and the editable root `V2 · Components` (`57:419`).
- Visual inspection in the locally authenticated Edge session confirmed the state grid is present: Button variants, Input states, Checkbox/Radio/Select states, plus reusable UI patterns. The visible Select focus/error/disabled/open states have no text collision.

## Stage 1 acceptance

Completed on 2026-12-04. The first execution showed how Scripter appends pasted text to an open editor; after replacing the stale editor content, the idempotent script created the set successfully. The page was visually checked at 16% and 50% zoom. Do not rerun a different Stage 1 script that creates a second `V2 · Components` root.

## Next work after Stage 1

Create the fixed `Screen/Mobile` template and use it to assemble pilot screens S01, S08, S09, S11 and S23. Keep all UI editable and use project variables rather than page screenshots. Start by searching names and skipping an existing screen to keep every stage idempotent.

## Working Figma link

<https://www.figma.com/design/eCPOhPRPZCemoEinfGuRh4/HCI-%C2%B7-%D0%98%D0%BD%D1%82%D0%B5%D1%80%D0%BD%D0%B5%D1%82-%D0%B0%D0%BF%D1%82%D0%B5%D0%BA%D0%B0-%C2%B7-Flows---UI?node-id=57-419>

## 2026-12-06 verification record

- `02 · Visual polish` now contains 33 fixed 390×844 mobile frames, 3 1440 px desktop frames, and no IMAGE nodes. All 36 screen roots use auto-layout.
- The representative S01 frame (`59:388`) was inspected through the Figma API: it is visible, contains editable text/layer content and the expected header, search, cards, CTA and help link.
- The V2 set currently contains 60 editable components. Checkbox, Radio, Select and Input each have five concrete state components; the control names and state labels are queryable Figma layers, not text-only stand-ins.
- `Launcher · A–H` (`67:387`) has eight vertically arranged scenario buttons with readable labels. It is a visual launcher only until the prototype-reaction writer becomes available.
- The Figma MCP endpoint reads existing prototype reactions but currently rejects reaction writes. Community Scripter subsequently showed a WAF-validation page. Do not claim that the new Visual polish page has clickable reactions until they are successfully persisted and re-read.

## 2026-12-06 prototype writer check

- Re-read target screen roots and launcher: they have no persisted reactions yet. The principal primary-button nodes are present (for example, S01 `Button · Найти товар` is `59:403`; S02 is `61:388`).
- Retried the official Figma plugin API with the current documented `actions` reaction field, `ON_CLICK`, a `NODE` action, a resolved destination frame, `NAVIGATE`, reset flags, and both `null` and an explicit dissolve transition. Each attempt was rejected as `Reaction at index 0 was invalid`.
- The deprecated singular `action` format is explicitly rejected by the same endpoint, which confirms that the failed calls did not silently create partial links.
- Required next step remains a working reaction writer in the authenticated Figma editor (Scripter after its WAF page is cleared). Verify every persisted reaction by re-reading it before reporting the prototype as clickable.

## 2026-12-18 native interaction recovery

- The root cause was structural, not a Scripter failure: each visual-polish screen sat inside a container frame, while Figma requires navigation destinations to be top-level page frames. S02 was moved to direct page ownership first; S01’s CTA (`59:403`) → S02 (`61:388`) then created and re-read successfully as native interaction `77:387`.
- All 36 Visual polish screen frames are now direct children of page `57:419`; their editable internal auto-layout remains intact. They were re-laid out into a 3-column mobile grid with 100 px gaps and a separate desktop column to remove the overlap caused by the prior container layout.
- Figma then persisted 40 native `ON_CLICK → NAVIGATE_TO` interactions: 32 main/recovery CTA connections plus all eight launcher routes A→S01, B→S18, C→S23, D→S12, E→S11, F→S17, G→S19, H→S14. New interaction IDs are `79:387`–`79:425` (plus `77:387`).
- Immediately after the successful write, Starter MCP reached its call limit. Still pending: read-back of every new link, help and Back links, the S09 demo outcome path, an explicit prototype start point, Present-mode walk-through, and Figma PNG exports. Do not mark this as a fully accepted clickable prototype until those checks are completed.
