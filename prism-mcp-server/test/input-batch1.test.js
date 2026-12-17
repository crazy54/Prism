// Input gallery, intake batch 1 (docs/adr/ADR-0001-inspiration-only-intake.md, docs/sop-element-intake.md).
// Guards the 21 elements in the real Prism.html island: present, NEW, faceted (category, componentType,
// interaction) so search finds them, valid per validateFacet, token-only colour, and carrying their own CSS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PrismMCPServer } from '../index.js';
import { validateFacet } from '../utils/validate.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PRISM_HTML = path.resolve(HERE, '..', '..', 'Prism.html');

// id -> [category, componentType, interaction, class prefix]
const BATCH = {
  'input-detent-rotary-selector': ['Choice Groups', 'input-radio', 'click', 'nrd'],
  'input-icon-option-cards': ['Choice Groups', 'input-radio', 'click', 'nrd'],
  'input-tuner-strip': ['Choice Groups', 'input-radio', 'click', 'nrd'],
  'input-count-badge-tab-radios': ['Choice Groups', 'input-radio', 'click', 'nrd'],
  'input-select-all-group': ['Check & Multiselect', 'input-checkbox', 'toggle', 'nck'],
  'input-checkbox-tile-card': ['Check & Multiselect', 'input-checkbox', 'toggle', 'nck'],
  'input-radial-wipe-check': ['Check & Multiselect', 'input-checkbox', 'toggle', 'nck'],
  'input-pin-toggle-checkbox': ['Check & Multiselect', 'input-checkbox', 'toggle', 'nck'],
  'input-rich-tooltip': ['Tooltips & Hints', 'tooltip', 'hover', 'ntt'],
  'input-help-dot-popover': ['Tooltips & Hints', 'tooltip', 'hover', 'ntt'],
  'input-icon-label-tooltip': ['Tooltips & Hints', 'tooltip', 'hover', 'ntt'],
  'input-edge-aware-tooltip': ['Tooltips & Hints', 'tooltip', 'hover', 'ntt'],
  'input-hold-to-confirm-button': ['Stateful Buttons', 'button', 'click', 'nbt'],
  'input-split-button': ['Stateful Buttons', 'button', 'click', 'nbt'],
  'input-download-progress-button': ['Stateful Buttons', 'button', 'click', 'nbt'],
  'input-rolling-label-button': ['Stateful Buttons', 'button', 'hover', 'nbt'],
  'input-sign-in-card': ['Forms & Cards', 'input-text', 'click', 'nfm'],
  'input-inline-validated-registration': ['Forms & Cards', 'input-text', 'focus', 'nfm'],
  'input-plan-card-with-checklist': ['Forms & Cards', 'callout', 'static', 'nfm'],
  'input-destructive-confirm-card': ['Forms & Cards', 'alert', 'click', 'nfm'],
  'input-message-composer': ['Forms & Cards', 'input-text', 'click', 'nfm'],
};

// A chromatic #rrggbb / #rgb (channels not all equal). Greys, #fff and #000 are allowed for masks.
function chromaticHex(css) {
  return (css.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || []).filter((h) => {
    const x = h.length === 4 ? h.slice(1).split('').map((c) => c + c) : [h.slice(1, 3), h.slice(3, 5), h.slice(5, 7)];
    return !(x[0].toLowerCase() === x[1].toLowerCase() && x[1].toLowerCase() === x[2].toLowerCase());
  });
}

test('input batch 1: all 21 elements ship in the real island, NEW, faceted, valid and token-only', async (t) => {
  if (!fs.existsSync(PRISM_HTML)) return t.skip('Prism.html not found');
  const server = new PrismMCPServer(PRISM_HTML, { watch: false, logLevel: 'silent' });
  await server.load();
  try {
    for (const [id, [category, ctype, interact, prefix]] of Object.entries(BATCH)) {
      const e = server.store.get(id);
      assert.ok(e, `${id} missing from the island`);
      assert.equal(e.gallery, 'input', `${id} gallery`);
      assert.equal(e.isNew, true, `${id} is not marked NEW`);
      assert.equal(e.category, category, `${id} category`);
      assert.equal(e.componentType, ctype, `${id} componentType`);
      assert.equal(e.interaction, interact, `${id} interaction`);
      assert.ok(e.ref && e.ref.startsWith(`.${prefix}-`), `${id} ref ${e.ref} lacks prefix ${prefix}`);
      assert.ok(e.html.includes(`${prefix}-`), `${id} html lacks its ${prefix}- classes`);
      assert.ok(e.css.includes(`.${prefix}-`), `${id} css lacks its .${prefix}- rules`);
      assert.deepEqual(chromaticHex(e.css), [], `${id} css has raw chromatic hex`);
      assert.doesNotMatch(e.html + e.css, /uiverse|https?:\/\//i, `${id} names a source or URL`);
      const v = validateFacet(e, { existingIds: new Set([id]), isUpdate: true });
      assert.equal(v.valid, true, `${id} validateFacet: ${JSON.stringify(v.errors)}`);
    }
  } finally {
    server.close();
  }
});
