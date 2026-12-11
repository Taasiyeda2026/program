# Integration with "מרעיון למוצר" (future)

> **Status:** the interface is implemented in `js/integration.js` and tested against a **mock host** (`tests/mock-host.html`) with mock data only.
> `idea-to-prd.html` has **not** been modified and nothing in it calls the studio yet. This document is the contract for the day it does.

## Model

The studio runs on its own page (`app-design-studio/index.html`). A host page embeds it in an `<iframe>` (or opens it as a window) and talks to it with
`window.postMessage`. No shared storage, no shared globals: the studio never touches the host's data (`taasiyeda.idea-to-product.v1`) and the host decides what to keep.

Why postMessage: works on GitHub Pages, same-origin or cross-origin, no server, easy to test, and the two code bases stay independent.

## Envelope (protocol `taasiyeda.app-design-studio`, version `1`)

```json
{ "protocol": "taasiyeda.app-design-studio", "version": 1, "id": "h12", "type": "init", "replyTo": null, "payload": { } }
```

* Every request carries a unique `id`; the studio's `ack` / `result` / `error` carries `replyTo: <that id>`.
* Messages with another `protocol` are **ignored silently** (other scripts may post messages too).
* A wrong `version` is answered with `error: unsupported-version` (`detail.supported` lists the versions).
* Security: the studio accepts messages only from its own origin, `window.parent` / `window.opener`, and origins in
  `ADS.integration.allowedOrigins` (default `https://taasiyeda.work`). It answers only the origin that wrote to it. Payloads over 12 MB are refused.
  Everything received goes through `sanitizeProject()` (see DATA-MODEL.md); there is no HTML injection path.

## Host → studio

| `type` | `payload` | Reply |
|---|---|---|
| `hello` | `{}` | `ready` (capabilities) |
| `init` | `{ product, starter?, lang?, externalId?, mode? }` **or** `{ project, lang?, externalId?, mode? }` — creates a **new** project the first time; the student's other projects stay in storage. Sending the same hand-over again (e.g. after the host reloads the frame) **reopens that project instead of creating a copy** | `ack {projectId, screens, reused?}` |
| `load-project` | `{ project, externalId?, mode? }` — a project document or an export wrapper; gets a new id the first time, then behaves like `init` | `ack {projectId, reused?}` |
| `set-brand` | `{ product }` or the product fields directly – updates name/slogan/audience/purpose/palette/logo of the open project (undoable) | `ack` |
| `get-outputs` | `{ include?: [...] }` | `result` |
| `ping` | `{}` | `ack {time}` |

### `product` (what "מרעיון למוצר" can hand over)

```json
{
  "name": "BeautyMe",
  "slogan": "שגרת טיפוח שמתאימה לעור שלך",
  "audience": "בני נוער…",
  "goal": "להמליץ על שגרה אישית…",
  "need": "קשה לדעת אילו מוצרים מתאימים לי",
  "actions": ["לענות על שאלון", "לקבל שגרה"],
  "journey": ["פתיחה", "שאלון", "שגרה"],
  "palette": ["#c2185b", "#fde4ef", "#3a1b2b", "#fffafc", "#c2185b"],
  "logoSvg": "<svg …>",
  "lang": "he"
}
```
`palette` is either the 5-element array used by the existing environment (`[primary, secondary, text, background, button]`) or an object
`{primary, secondary, text, bg, button}`. Invalid colours are ignored; `logoSvg` is sanitised; text is length-limited.
`starter: true` pre-creates three screens (splash, home, login) so the student starts with something to edit.

### `get-outputs` → `include`

| value | adds to `result.payload` |
|---|---|
| `project` | `project` – the export wrapper (full project JSON, images included) |
| `brand`, `product` | brand block / product-thinking block |
| `prototype-map` | `prototypeMap { start, screens[], links[{from,to,kind,element,broken}], broken, unreachable[] }` |
| `prototype-html` | `prototypeHtml` – a standalone interactive HTML document (string) |
| `images` | `images { overview: dataURL(PNG), screens: [{id,name,png: dataURL}] }` – for the research poster |

Default: `["project","brand","prototype-map"]`. `result.payload` always has `summary {name, screens, elements, startScreenId}`, `schema`, `generatedAt`.

## Studio → host

| `type` | when | `payload` |
|---|---|---|
| `ready` | on load when embedded, and as the reply to `hello` | `{protocol, version, schema, app, accepts[], emits[], outputs[]}` |
| `ack` / `result` / `error` | replies | see above |
| `changed` | debounced 1.5 s after edits, **after the host has written to the studio once** | `{updatedAt, screens}` (no content – ask with `get-outputs`) |
| `return` | the student chooses *File → חזרה לסביבת הלמידה* | same as `result` for `["project","brand","product","prototype-map","images"]` |

### Errors

`error.payload = { code, message, detail }`

| code | meaning |
|---|---|
| `bad-payload` | missing / unusable payload (e.g. `init` without `product` or `project`) |
| `unsupported-version` | envelope `version` ≠ 1 |
| `unknown-type` | message type not in `accepts` |
| `too-large` | message over 12 MB |
| `internal` | unexpected failure (details in the console) |

An invalid *project* inside `init`/`load-project` is reported as `internal` with `detail` = the validator message (`invalid`, `newer`).

## Minimal host example

```html
<iframe id="studio" src="app-design-studio/index.html"></iframe>
<script>
const f = document.getElementById('studio'), pending = {};
addEventListener('message', (e) => {
  const m = e.data; if (!m || m.protocol !== 'taasiyeda.app-design-studio') return;
  if (m.replyTo && pending[m.replyTo]) pending[m.replyTo](m);
  if (m.type === 'return') saveDesignIntoMyState(m.payload);          // student pressed "back to the learning environment"
});
const send = (type, payload) => new Promise((res) => { const id = 'm' + Math.random(); pending[id] = res;
  f.contentWindow.postMessage({ protocol: 'taasiyeda.app-design-studio', version: 1, id, type, payload }, '*'); });   // use the studio's real origin instead of '*'
f.addEventListener('load', async () => {
  await send('init', { product: myIdeaState.product, starter: true });
  // … later:
  const r = await send('get-outputs', { include: ['project', 'images'] });
});
</script>
```

## Mapping from the existing environment (for whoever wires it up)

`idea-to-prd.html` keeps its state under `taasiyeda.idea-to-product.v1` with `name`, `slogan`, `goal`, `audience` and `palette[5]` (+ logo SVG generator `logoSVG()`).
`I.projectFromProduct()` accepts exactly these; the host only needs to rename nothing and pass them in a `product` object. Wire-up steps (not done yet, deliberately):

1. add a button in the relevant step of `idea-to-prd.html` that opens the studio (iframe / modal);
2. on `ready` send `init` with the state's product fields;
3. on `return` store `payload.project` (or only `images.overview` + `prototype-map`) under a **new** key inside the host state – never replace existing fields;
4. add the overview image to the research-poster step.

## Testing

`node tests/e2e.js` → "integration protocol (mock host)" drives `tests/mock-host.html`: init with mock product, outputs, set-brand, all error codes, return-to-host, and a message from a foreign origin being ignored.

## Reloads and duplicates

`init` / `load-project` are idempotent per *hand-over key*: `payload.externalId` when the host sends one (any string, ≤100 chars — use the id of the idea/course/student record), otherwise a hash of the content (`product` / `project`, `lang`, `starter`).
The key is stored in the created project (`meta.sourceKey`). A second message with the same key opens the stored project — **with the student's edits** — and answers `ack { reused: true }`; nothing is overwritten and no second project is created.

* Same `externalId`, changed content → still the same project (the host's changes are not merged into the student's work; use `set-brand` for deliberate brand updates).
* Different `externalId` (or different content when no id is given) → a new project.
* `mode: "new"` always creates a new project.
* Deleting a project (it goes to "recently deleted" for 30 days) does not delete its key until it is removed for good; restoring it makes the key match again.
