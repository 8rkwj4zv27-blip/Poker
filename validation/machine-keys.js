'use strict';
// Track actual button hosts, including the dynamically constructed deal side.
const assert = require('node:assert/strict');
const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
const html = read('index.html'), css = read('css/skins.css'), keys = read('js/skin-keys.js');
for (const id of ['btn-quick-resolve','btn-award-pot-console','btn-result-secondary','btn-next-hand','btn-rebuy','btn-new-table']){
  const tag=html.match(new RegExp('<button[^>]*id="'+id+'"[^>]*>'))[0];
  assert(keys.includes('#'+id) || tag.match(/class="([^"]+)"/)[1].split(' ').some(c=>keys.includes('.'+c)),id);
}
for (const host of ['.actions-face-quick','#console-face-award','#ad-face-deal']){
  assert(css.split(host).length>=5,host+' missing a key finish');
}
assert(read('js/action-drum.js').includes("face.id = 'ad-face-deal'"));
assert(css.includes('.sd-lit #btn-award-pot-console'));
assert(read('js/skin-collection.js').includes('header button,footer button,button.key'));
process.stdout.write('Machine key coverage checks passed.\n');
