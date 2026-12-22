// The shop mounts its own open shadow tree as a direct child of a new
// modal. Only observe modal insertion, never the packet animation subtree.
(() => {
  function dress(dialog) {
    const root = dialog?.firstElementChild?.shadowRoot;
    if (!root || root.querySelector('[data-cabinet-finish]')) return;
    const style = document.createElement('style');
    style.dataset.cabinetFinish = '';
    // The host attribute follows the selected case. Colours use CSS
    // inheritance. Scope the rules so Original retains the stock cabinet.
    style.textContent = `
      :host([data-finish]) #app {
        background:var(--binding);
        box-shadow:inset 0 0 0 2px var(--hi), inset 0 0 0 5px var(--trim),0 14px 34px #0005;
      }
      :host([data-finish]) :is(header,footer) {
        background:var(--trim);
        box-shadow:inset 0 2px #fff3,inset 0 -3px #0005;
      }
      :host([data-finish]) #cab {background:var(--cabinet)}
      :host([data-finish]) #wallet {border-color:var(--shade);box-shadow:0 0 0 2px var(--ink),inset 0 1px var(--hi)}
      :host([data-finish]) #wallet b {
        color:var(--readout);
        text-shadow:none;
        background:linear-gradient(#0007,transparent 46%,#0006 48% 52%,transparent),var(--well);
      }
      :host([data-finish]) #wallet b.off {opacity:.32}
      :host([data-finish]) :is(header button,footer button,#clear,#pay) {
        --key:var(--cap);
        --letter:var(--legend);
        text-shadow:none;
      }
      :host([data-finish]) footer #pay {--key:var(--flash);--letter:#121821}
      :host([data-finish]) #push {color:var(--readout);background:var(--well);border-color:var(--shade)}
      :host([data-finish]) #door {background:repeating-linear-gradient(90deg,#0004 0 2px,transparent 2px 5px),var(--trim)}
      :host([data-finish=b]) :is(#cab,#sign,.price) {border-radius:4px}
      :host([data-finish=d]) #plate {background:linear-gradient(115deg,#996b3a,#ffe4a8 38%,#b2814d 40%,#745138)}
      /* Keep the cabinet's hold-progress span and packet slots unobstructed. */
      :host([data-finish]) #app :is(header button, footer button, button.key){
        --depth:5px;--sink:0px;--wall:color-mix(in srgb,var(--key),#100d19 44%);
        --key:var(--cap);--letter:var(--legend);
        border:2px solid var(--well);border-radius:7px;box-sizing:border-box;
        color:var(--letter);text-shadow:none;transform:none;
        background:linear-gradient(#fff4,transparent 25% 78%,#0001),var(--key);
        box-shadow:inset 0 2px #fff6,inset 0 calc(-1 * var(--depth)) var(--wall),0 1px #0008;
        padding-block:var(--sink) var(--depth);transition:box-shadow 90ms ease-out,padding 90ms ease-out
      }
      :host([data-finish]) #app :is(footer #pay,button.key.go,button.key.active){--key:var(--accent);--letter:#171c1d}
      :host([data-finish=b]) #app :is(header button,footer button,button.key){
        background:linear-gradient(135deg,#fff5,transparent 36%,#16172916),var(--key);
        box-shadow:inset 0 0 0 2px #fff3,inset 3px 3px #fff4,inset -3px calc(-1 * var(--depth)) var(--wall),0 1px #0007
      }
      :host([data-finish=c]) #app :is(header button,footer button,button.key){
        border-radius:14px;background:radial-gradient(ellipse 70% 12px at 44% 0,#fff6,transparent),linear-gradient(120deg,#fff1 18%,transparent 18% 76%,#fff1 76%),var(--key)
      }
      :host([data-finish=d]) #app :is(header button,footer button,button.key){
        border-radius:3px;background:linear-gradient(#0002,#fff4 15%,transparent 28% 72%,#6e360e2e),var(--key)
      }
      :host([data-finish]) #app :is(header button,footer button,button.key):is(:active,.holding):not(:disabled){
        --depth:1px;--sink:3px;box-shadow:inset 0 4px #0004,inset 0 -1px var(--wall);transition-duration:32ms
      }
      :host([data-still]) #app button{transition:none!important}
      @media(prefers-reduced-motion:reduce){:host([data-finish]) #app button{transition:none!important}}
    `;
    root.append(style);
    function sync() {
      root.host.toggleAttribute('data-still',document.body.dataset.motion==='off');
      const id = document.documentElement.dataset.case;
      if (['b','c','d'].includes(id)) root.host.dataset.finish = id;
      else delete root.host.dataset.finish;
    }
    sync();
    const changes = new MutationObserver(sync);
    changes.observe(document.body,{attributes:true,attributeFilter:['data-motion']});
    changes.observe(document.documentElement,{attributes:true,attributeFilter:['data-case']});
    dialog.addEventListener('close',()=>changes.disconnect(),{once:true});
  }
  function init() {
    dress(document.getElementById('pack-o-mat'));
    new MutationObserver(entries => {
      for (const entry of entries) for (const node of entry.addedNodes)
        if (node.id === 'pack-o-mat') dress(node);
    }).observe(document.body,{childList:true});
  }
  if (document.body) init();
  else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
