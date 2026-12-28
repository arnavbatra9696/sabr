/* What the remote feels like under a thumb: sound, the phone's own tick, and keys that go down when you touch them and come up when you let go.
   Two sources, as on SABR: the app's own needle, sleeve and switch sounds (copied from site/index.html: thunk, chime, sweep, sleeveSnd, hwSnd)
   and ruido (MIT, @anaarsonist/ruido) under and between them (the cues are the ones in sound.js: change both together).
   Everything is drawn once into short recordings and played from one place, because a sound that comes late feels broken: nothing is worked out while you touch.
   app.js calls feel.play for what a gesture does; the plain press of a button is handled here */
import { renderToBuffer, defineCue } from '/__skin/ruido/index.js';
import { noise, struck, knock, thud } from '/__skin/ruido/layers.js';
import { room, hall } from '/__skin/ruido/effects.js';

const SR = 44100, B = {}, AC = window.AudioContext || window.webkitAudioContext;
const touchy = matchMedia('(pointer: coarse)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let on = true; try { on = localStorage.getItem('sabr:rsnd') !== 'off' } catch {}

/* ---- SABR's own sounds ---- */
const draw = (sec, fn) => { const c = new OfflineAudioContext(1, Math.ceil(sec * SR), SR); fn(c, 0); return c.startRendering() };
const hush = (c, d) => { const n = Math.floor(SR * d), b = c.createBuffer(1, n, SR), x = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { p = p * .6 + (Math.random() * 2 - 1) * .4; x[i] = p } return b };
function sweep(c, { d = .5, pts, type = 'bandpass', q = 1, g = .05, at = .25, delay = 0 }) {
  const t = delay, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = hush(c, d + .05); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(pts[0][1], t); pts.slice(1).forEach(([k, v]) => f.frequency.exponentialRampToValueAtTime(v, t + k * d));
  a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + d * at); a.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(f).connect(a).connect(c.destination); s.start(t); s.stop(t + d + .05) }
function thump(c, t = 0) {
  const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(40, t + .15);
  g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .22);
  const n = Math.floor(SR * .05), b = c.createBuffer(1, n, SR), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), a = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 800; a.gain.value = .1; s.buffer = b; s.connect(f).connect(a).connect(c.destination); s.start(t) }
function wood1(c, t) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(150, t + .09);
  g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .16) }
function sleeve(c) {
  const n = Math.floor(SR * .16), b = c.createBuffer(1, n, SR), x = b.getChannelData(0); let lp = 0; for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * .5; const k = i / n; x[i] = lp * Math.sin(Math.PI * Math.min(1, k * 5)) * Math.pow(1 - k, 1.6) }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(2050, 0); f.frequency.exponentialRampToValueAtTime(4500, .09);
  g.gain.setValueAtTime(.0001, 0); g.gain.exponentialRampToValueAtTime(.22, .012); g.gain.exponentialRampToValueAtTime(.0001, .15); s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start(0);
  const o = c.createOscillator(), a = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(225, .05); o.frequency.exponentialRampToValueAtTime(120, .11);
  a.gain.setValueAtTime(.0001, .05); a.gain.exponentialRampToValueAtTime(.07, .056); a.gain.exponentialRampToValueAtTime(.0001, .12); o.connect(a).connect(c.destination); o.start(.05); o.stop(.13) }
function chime(c) { [[659.25, 0], [987.77, .18]].forEach(([f, t]) => [[1, .15], [2.01, .033]].forEach(([k, v]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.6) })) }
const HW = { press: [1900, 1.1, .018, .42, 150, .045, .22], release: [2800, 1.4, .01, .22, 230, .02, .06], detent: [4300, 3, .006, .34], tick: [5200, 4, .004, .16], lever: [1300, 1.2, .03, .4, 105, .07, .26],
  grab: [3400, 2, .008, .18], pop: [2400, 1.6, .012, .3, 320, .03, .12], bottom: [900, .9, .014, .26, 90, .06, .3], stop: [1500, 1.3, .012, .3, 120, .05, .2] };
const hw = p => draw(.12, c => { const [f, q, d, g, lf, ld, lg] = p, n = Math.max(32, Math.floor(SR * (d + .01))), b = c.createBuffer(1, n, SR), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = c.createBufferSource(), bp = c.createBiquadFilter(), a = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; a.gain.value = g * .7; s.buffer = b; s.connect(bp).connect(a).connect(c.destination); s.start(0);
  if (lf) { const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(lf, 0); o.frequency.exponentialRampToValueAtTime(lf * .55, ld); og.gain.setValueAtTime(lg * .7, 0); og.gain.exponentialRampToValueAtTime(.001, ld); o.connect(og).connect(c.destination); o.start(0); o.stop(ld + .02) } });

/* ---- ruido ---- */
const small = room({ mix: .1 }), wide = hall({ decay: 1.6, mix: .22, damping: .6 }), E4 = 329.63, B4 = 493.88, E5 = 659.25, B5 = 987.77;
const wood = (frequency, decay, peak, o = {}) => struck({ frequency, material: 'wood', decay, peak, ...o });
const paper = (a, b, d, peak) => noise({ color: 'pink', type: 'bandpass', q: .9, frequency: a, glideTo: b, glideTime: d, attack: d * .45, decay: d * .6, peak });
const CUES = {
  felt: [16, [thud(78, { decay: .16, peak: .22 }), wood(148, .09, .05, { hardness: 0 })]],
  body: [10, [knock(170, { decay: .035, peak: .12 }), wood(310, .05, .03)]],
  ring: [3, [struck({ frequency: E5, material: 'glass', decay: 1.1, peak: .03 }), struck({ frequency: B5, material: 'glass', decay: 1.3, peak: .026, offset: .18 })], [wide]],
  tap: [13, [wood(B4, .055, .07), knock(240, { decay: .02, peak: .06 })]],
  tab: [13, [wood(E5, .06, .06), knock(260, { decay: .02, peak: .05 })]],
  open: [1, [paper(900, 2600, .16, .09), wood(E4, .09, .05, { offset: .1 })], [small]],
  close: [1, [paper(2400, 800, .15, .08), wood(246.94, .09, .05, { offset: .1 })], [small]],
  clack: [-2, [knock(170, { decay: .05, peak: .16 })], [small]],
  done: [1, [wood(E5, .1, .06), struck({ frequency: B5, material: 'glass', decay: .35, peak: .03, offset: .09 })], [small]],
};
const cue = ([db, layers, effects = []]) => renderToBuffer(defineCue({ layers, effects, room: 0, gain: 10 ** (db / 20) * .5 }), { sampleRate: SR });

/* ---- what each touch sounds like: which recordings, how loud each. Told apart by weight: Play and Flip are heavy levers, other keys are light, a detent is only a tick.
   Balanced for a phone's own speaker, which has no bass: a thump always has something wooden or metal on top of it ---- */
const MIX = {
  key: [['press', .8], ['body', 1.6]], keyUp: [['release', 1.3]], big: [['lever', 1], ['body', 2]], bigUp: [['bottom', .6], ['release', .8]],
  tap: [['tap', 2.4]], tab: [['tab', 2.6]], clack: [['clack', 4], ['detent', 1.8]], open: [['open', 2.2]], close: [['close', 2.2]], done: [['done', 2.4]],
  tick: [['tick', 2.6]], notch: [['detent', 1.8], ['body', 1]], stop: [['stop', .9]], dead: [['stop', .45]], grab: [['grab', 1.8]], free: [['pop', 1.2], ['detent', 1]],
  sleeve: [['sleeve', 1.2]], out: [['out', 3.4]], back: [['in', 1.4]], fly: [['fly', 3]], land: [['thunk', .7], ['air', 5], ['felt', 1.4], ['bottom', .35]],
  needle: [['thunk', .8], ['felt', 1.4], ['pop', .5]], lift: [['thunk', .3], ['release', 1.2]], turn: [['out', 2.6], ['fly', 3]], side: [['chime', .45], ['ring', 1.6]],
};
async function bake() {
  if (!AC || !window.OfflineAudioContext) return;
  const own = { thunk: () => draw(.26, thump), chime: () => draw(1.85, chime), sleeve: () => draw(.2, sleeve),
    out: () => draw(.5, c => sweep(c, { d: .46, pts: [[0, 900], [.7, 2800], [1, 3400]], q: .9, g: .045, at: .55 })),
    in: () => draw(.75, c => { sweep(c, { d: .5, pts: [[0, 3200], [.6, 1500], [1, 700]], q: .9, g: .045, at: .3 }); wood1(c, .5) }),
    fly: () => draw(.62, c => sweep(c, { d: .56, pts: [[0, 280], [.45, 1500], [1, 320]], type: 'lowpass', q: .7, g: .04, at: .45 })),
    air: () => draw(.18, c => sweep(c, { d: .12, pts: [[0, 500], [1, 260]], type: 'lowpass', q: .6, g: .03, at: .15 })),
    rub: () => draw(1.5, c => { const s = c.createBufferSource(); s.buffer = hush(c, 1.5); s.connect(c.destination); s.start(0) }) };
  /* the press sounds first: they are the ones that can't be late */
  for (const k of ['press', 'release', 'lever', 'bottom', 'detent', 'tick', 'stop', 'grab', 'pop']) B[k] = await hw(HW[k]);
  for (const k in CUES) try { B[k] = await cue(CUES[k]) } catch (e) { console.warn('feel', k, e) }
  for (const k in own) B[k] = await own[k]();
}
const ready = bake().catch(e => console.warn('feel', e));

/* ---- one output. It mixes with whatever else the phone is playing and keeps quiet with the ring switch, unless the Lock Screen switch has asked for more ---- */
let ctx = null, out = null, idle = 0, sound = 0; const log = [];
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch {}
function wake() {
  if (!on || !AC || document.hidden) return null;
  if (!ctx) { try { ctx = new AC({ latencyHint: 'interactive' }) } catch { return null }
    const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -10; soft.ratio.value = 5; soft.attack.value = .002; soft.release.value = .1; out = ctx.createGain(); out.gain.value = 1.9; out.connect(soft).connect(ctx.destination) }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  clearTimeout(idle); idle = setTimeout(rest, 25000); return ctx }
/* no touch for a while: let the phone's sound hardware sleep */
function rest() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}) }
function put(name, o) { const t = ctx.currentTime + (o.delay || 0);
  for (const [k, v] of MIX[name]) { if (!B[k]) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = B[k]; s.playbackRate.value = (o.rate || 1) * (.97 + Math.random() * .06); g.gain.value = v * (o.vol ?? 1) * (.94 + Math.random() * .12);
    let n = s.connect(g); if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); n = n.connect(p) } n.connect(out); s.start(t) } }
function play(name, o = {}) {
  if (!on || !MIX[name] || document.hidden) return; log.push(name); if (log.length > 60) log.shift();
  const c = wake(); if (!c) return; if (c.state === 'running') return put(name, o);
  /* just woken: still worth playing if it takes no longer than a blink */
  const t = performance.now(); c.resume().then(() => { if (c.state === 'running' && performance.now() - t < 180) put(name, o) }).catch(() => {}) }

/* paper against paper for as long as something is being drawn out of its sleeve: louder and brighter the faster it moves, silent when it stops */
let rub = null;
function drag(v, tone = 1) { const c = on && wake(); if (!c || c.state !== 'running' || !B.rub) return;
  if (!rub) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = B.rub; s.loop = true; f.type = 'bandpass'; f.Q.value = .8; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); rub = { s, f, g, t: 0 } }
  const t = c.currentTime; v = Math.min(1, v); rub.f.frequency.setTargetAtTime((700 + 1900 * v) * tone, t, .03); rub.g.gain.cancelScheduledValues(t); rub.g.gain.setTargetAtTime(.075 * v, t, .015); rub.g.gain.setTargetAtTime(0, t + .06, .03);
  clearTimeout(rub.t); rub.t = setTimeout(() => { try { rub.s.stop() } catch {} rub = null }, 500) }

/* ---- the phone's own tick. Android vibrates for as long as it is told; an iPhone gives a web page nothing but the tick of its own switch control, so one is flicked out of sight ---- */
const flick = !navigator.vibrate && 'switch' in HTMLInputElement.prototype;
function buzz(n) { try { if (navigator.vibrate) { if (touchy.matches) navigator.vibrate(n) } else if (flick) { const l = document.createElement('label'), i = document.createElement('input'); l.style.display = 'none'; l.id = 'hap'; i.type = 'checkbox'; i.setAttribute('switch', ''); l.append(i); document.head.append(l); l.click(); l.remove() } } catch {} }

/* ---- pressing. Every button goes down the moment it is touched and stays down at least long enough to be seen; one that can't be used right now is stiff ---- */
const KEYS = '#ctl button,#cC button,#nC button,#sC button,#hi button,#msg button,#alb button,#ok,#tipGo', BIG = '#play,#cGo,#flip,#aGo,#sP,#nGo,#dGo';
const kind = b => b.matches(BIG) ? 'big' : b.matches(KEYS) ? 'key' : b.matches('#nS button') ? 'grab' : '';
const at = e => (e.clientX / innerWidth - .5) * .7;
let held = null, last = 0;
function down(e) {
  if (e.button || !e.isPrimary) return; wake();
  let b = e.target.closest && e.target.closest('button'); if (!b) { const x = document.elementFromPoint(e.clientX, e.clientY); b = x && x.closest('button'); if (b && !b.disabled) b = null }
  if (!b || b.getAttribute('aria-hidden')) return; last = performance.now();
  if (b.disabled) { play('dead', { pan: at(e) }); buzz(4); if (!calm.matches) b.animate({ translate: ['0 0', '0 1.5px', '0 0'] }, { duration: 130, easing: 'ease-out' }); return }
  up(); const k = kind(b); held = { b, k, t: last, pan: at(e) }; b.dataset.dn = ''; if (k) play(k, { pan: held.pan }); buzz(k === 'big' ? 14 : 8) }
function up() { const h = held; if (!h) return; held = null; const wait = Math.max(0, 85 - (performance.now() - h.t));
  setTimeout(() => { if (!held || held.b !== h.b) delete h.b.dataset.dn; if (h.k === 'big' || h.k === 'key') play(h.k + 'Up', { pan: h.pan }) }, wait) }
addEventListener('pointerdown', down, true); addEventListener('pointerup', () => { wake(); up() }, true); addEventListener('pointercancel', up, true);
addEventListener('pointermove', e => { if (!held) return; const r = held.b.getBoundingClientRect(); if (e.clientX < r.left - 14 || e.clientX > r.right + 14 || e.clientY < r.top - 14 || e.clientY > r.bottom + 14) up() }, { capture: true, passive: true });
/* an iPhone lets sound begin only as a finger lifts */
addEventListener('touchend', wake, { capture: true, passive: true }); addEventListener('touchstart', () => {}, { passive: true });
/* the ones that are more a touch than a key sound once, when they act */
const RULES = [['#tabs button,#md button', 'tab'], ['#sw,#sv,#sn', 'clack'], ['#lk', 'open'], ['#bX,#grid button', 'close'], ['button', 'tap']];
addEventListener('click', e => { if (!e.isTrusted) return; const b = e.target.closest && e.target.closest('button'); if (!b) return; const k = kind(b);
  if (k) { if (performance.now() - last > 1500) play(k); return } /* pressed from a keyboard */
  const n = RULES.find(([s]) => b.matches(s))[1]; play(n, n === 'tab' ? { rate: [1, 1.12, 1.26, 1.5][[...b.parentNode.children].indexOf(b)] || 1 } : n === 'clack' ? { delay: .13 } : {}) }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { up(); rest() } });

/* ---- the switch in the settings sheet ---- */
const sn = document.getElementById('sn'), paint = () => sn && sn.setAttribute('aria-checked', on);
function set(v) { on = v; try { localStorage.setItem('sabr:rsnd', v ? 'on' : 'off') } catch {} paint(); if (v) { wake(); play('clack', { delay: .13 }) } else setTimeout(() => { if (!on) rest() }, 500) }
if (sn) sn.onclick = () => set(!on); paint();
window.feel = { play, drag, buzz, log, set, ready, B, MIX, get on() { return on }, get state() { return ctx ? ctx.state : 'none' } };
