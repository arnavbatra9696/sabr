/* SABR sound. The app's own sounds (needle, brake, sleeves, switches) stay as they are; ruido (MIT, @anaarsonist/ruido 0.2.1,
   the package used on the portfolio and in the VHSynth film) does two quiet jobs:
   1. body: a low layer under the main ones, well below them
   2. touch: one short sound for clicks that were silent. Never two sounds for one click, none on hover, silent under frantic clicking */
import { defineCue, play, setEnabled } from '/__skin/ruido/index.js';
import { tone, noise, struck, knock, thud } from '/__skin/ruido/layers.js';
import { room, hall } from '/__skin/ruido/effects.js';
const small = room({ mix: .1 }), wide = hall({ decay: 1.6, mix: .22, damping: .6 });
/* trims in dB. Measured (loudest 30 ms): the needle is at -20, a switch press at -30. Body sits about 8 dB under the sound it supports, touch at or under a switch press */
const TRIM = { felt: 16, body: 10, ring: 3, press: 11, tap: 13, tab: 13, open: 1, close: 1, mode: -2, flick: -2, clack: -2, done: 1 };
const cue = (layers, o = {}) => ({ layers, room: 0, vary: { pitch: .012, level: .1 }, ...o });
const wood = (frequency, decay, peak, o = {}) => struck({ frequency, material: 'wood', decay, peak, ...o });
/* E and B, the notes the side-end chime already plays */
const E4 = 329.63, B4 = 493.88, E5 = 659.25, B5 = 987.77;
const paper = (a, b, d, peak) => noise({ color: 'pink', type: 'bandpass', q: .9, frequency: a, glideTo: b, glideTime: d, attack: d * .45, decay: d * .6, peak });
const defs = {
  /* body */
  felt: cue([thud(78, { decay: .16, peak: .22 }), wood(148, .09, .05, { hardness: 0 })]),
  body: cue([knock(170, { decay: .035, peak: .12 }), wood(310, .05, .03)]),
  ring: cue([struck({ frequency: E5, material: 'glass', decay: 1.1, peak: .03 }), struck({ frequency: B5, material: 'glass', decay: 1.3, peak: .026, offset: .18 })], { effects: [wide], vary: undefined }),
  /* touch */
  press: cue([knock(185, { decay: .04, peak: .14 }), wood(E4, .08, .06)], { effects: [small] }),
  tap: cue([wood(B4, .055, .07), knock(240, { decay: .02, peak: .06 })]),
  tab: cue([wood(E5, .06, .06), knock(260, { decay: .02, peak: .05 })]),
  open: cue([paper(900, 2600, .16, .09), wood(E4, .09, .05, { offset: .1 })], { effects: [small] }),
  close: cue([paper(2400, 800, .15, .08), wood(246.94, .09, .05, { offset: .1 })], { effects: [small] }),
  /* the header switch: its key meets the stop, then the page wipes. Same two sounds as mode, the knock first */
  flick: cue([knock(170, { decay: .05, peak: .16 }), paper(500, 2200, .3, .1)], { effects: [small] }),
  clack: cue([knock(170, { decay: .05, peak: .16 })], { effects: [small] }),
  mode: cue([paper(500, 2200, .3, .1), knock(150, { decay: .05, peak: .12, offset: .3 })], { effects: [small] }),
  done: cue([wood(E5, .1, .06), struck({ frequency: B5, material: 'glass', decay: .35, peak: .03, offset: .09 })], { effects: [small] }),
};
export const cues = Object.fromEntries(Object.entries(defs).map(([k, d]) => [k, defineCue({ ...d, gain: 10 ** (TRIM[k] / 20) })]));
export const LEVEL = { felt: .5, body: .5, ring: .5, press: .5, tap: .4, tab: .4, open: .5, close: .5, mode: .5, flick: .5, clack: .5, done: .5 };
let on = true; try { on = localStorage.getItem('sabr:sound') !== 'off' } catch {}
setEnabled(on);
export const log = [];                                  // the last few sounds, for tests
const put = (name, k = 1, o = {}) => { log.push(name); if (log.length > 40) log.shift(); play(cues[name], { ...o, volume: Math.min(1, LEVEL[name] * k) }) };

/* ---- 1. body, and the switch, around the app's own sounds ---- */
let own = -1e9;                                         // when the app last made a sound itself
function wrap(name, after) { const f = window[name]; if (typeof f !== 'function') return;
  window[name] = function (...a) { if (!on) return; own = performance.now(); f.apply(this, a); after?.(...a) } }
wrap('thunk', (v = 1) => put('felt', v));
wrap('chime', (v = 1) => put('ring', v));
wrap('hwSnd', (kind, pan = 0, vol = 1) => { if (kind === 'press' || kind === 'lever') put('body', vol, { pan: pan * .7 }) });
['sweep', 'knock', 'sleeveSnd', 'brakeSfx', 'motorSfx'].forEach(n => wrap(n));

/* ---- 2. touch ---- */
const RULES = [
  ['.bin button,.slots button', null],                                                 // a sleeve sounds as it leaves and as it lands, in pages.js
  ['.sabrSeg button,.sabrSnd button', null],                                           // these sound when their key lands, in skin.js
  ['[data-theme-btn]', 'mode'],
  ['#needleBtn,#eject,.crateSec .play,.arrow,.sleeve,[data-play],.now .btn', null],         // the sleeve and the deck make their own sound
  ['.pick button,.sort button', 'tab'],
  ['[data-copy],[data-card],[data-a=cid]', null],                                      // these sound when the work is done, below
  ['a[href^="#how"],a[href^="#log"],#railShow,#meBtn,.rGo,#setBtn', 'open'],
  ['#railHide,#pfX,.gBack', 'close'],
  ['.btn,.gBtn', 'press'],
  ['button,a[href],[role=button],summary', 'tap'],
];
let hits = [];
function touch(e) {
  if (!on || !e.isTrusted) return;
  const path = e.composedPath().filter(n => n.matches), t0 = performance.now();
  const el = path.find(n => n.matches('button,a[href],[role=button],summary')); if (!el || el.disabled) return;
  const r = RULES.find(([s]) => el.matches(s)); if (!r || !r[1]) return;
  let name = r[1], o = {};
  if ((name === 'open') && el.getAttribute('aria-expanded') === 'true') name = 'close';
  if (name === 'tab') { const i = [...el.parentNode.children].indexOf(el); o.pitch = [0, 2, 4, 7, 9][i] || 0 }
  hits = hits.filter(t => t0 - t < 900); hits.push(t0); if (hits.length > 4) return;
  /* after the click has done its work: if the app made its own sound for it, that one is enough */
  setTimeout(() => { if (!on || own >= t0 - 220) return; put(name, 1, o) });
}
addEventListener('click', touch, true);
/* Escape on an open page puts it away */
let wasOpen = false; const pg = document.getElementById('sabrPage');
if (pg) new MutationObserver(() => { const o = !pg.hidden; if (wasOpen && !o && performance.now() - (hits.at(-1) ?? -1e9) > 300 && performance.now() - own > 300 && navigator.userActivation?.hasBeenActive && on) put('close'); wasOpen = o }).observe(pg, { attributes: true, attributeFilter: ['hidden'] });
window.sabrCue = n => { if (on) put(n) };
window.sabrDone = () => { if (on) put('done') };

/* ---- the switch, next to Mode in the sidebar ---- */
const row = document.createElement('div'); row.className = 'spSeg sabrSnd';
row.innerHTML = '<span id="sabrS1">Sounds</span><div class="sg" role="group" aria-labelledby="sabrS1"><button type="button" data-s="on">On</button><button type="button" data-s="off">Off</button></div>';
const seg = row.querySelector('.sg');
const paint = () => { seg.set?.(on ? 'on' : 'off'); row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.s === 'on') === on)) };
const turn = t => { const was = on; on = t === 'on'; setEnabled(on);
  try { localStorage.setItem('sabr:sound', on ? 'on' : 'off') } catch {} paint(); if (on && !was) put('done') };
row.addEventListener('click', e => e.stopPropagation());
sabrSwitch(seg, { words: true, get: () => on ? 'on' : 'off', go: turn, cue: 'clack' });
document.querySelector('.rFoot .sabrSeg')?.after(row); paint();
window.sabrSound = { log, cues, LEVEL, get on() { return on } };
