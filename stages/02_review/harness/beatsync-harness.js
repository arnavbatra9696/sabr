/* Beat sync harness (p191). Plays a synthetic 40 s, 124 BPM song through orb._test (the same analyser path as tab
   capture, minus capture's ~20 ms) and measures what the glow did.
   Sections: verse 0-10 (kick .55), chorus 10-18 (kick 1 + held bass), breakdown 18-26 (pad, riser from 22),
   drop 26-36 (kick 1 + held bass, loud), outro 36-40 silence.

   Setup in the pane (see memory preview-gotchas):
     1. open http://127.0.0.1:8765/?demo=1 (not localhost); a demo record is restored on the deck
     2. paste this file, then:  setFocus(true); st={pos:0,paused:false,ts:Date.now()}; window.__beatReport=null; beatHarness()
     3. in a second call:       await new Promise(r=>{const c=()=>window.__beatReport?r():setTimeout(c,500);c()}); __beatReport
   Keep the pane shown. Song time comes from the AudioContext clock, not performance.now(): under load the pane's audio
   thread stalls (seen up to 5 s behind by 40 s), and wall-clock timing then misplaces every section. audioLagMaxS says
   how far it fell behind; numbers after the point it starts slipping are not trustworthy. */
window.beatHarness = async (opts = {}) => {
  const BPM = opts.bpm || 124, P = 60 / BPM, DUR = 40, LEAD_IN = 0.25;
  const SEC = [['verse', 0, 10], ['chorus', 10, 18], ['breakdown', 18, 26], ['drop', 26, 36], ['outro', 36, 40]];
  const secOf = t => (SEC.find(s => t >= s[1] && t < s[2]) || ['after'])[0];
  const kicks = [], snares = [];
  for (let k = 0; k * P < DUR; k++) { const t = k * P, s = secOf(t); const amp = s === 'verse' ? .55 : (s === 'chorus' || s === 'drop') ? 1 : 0; if (amp) { kicks.push({ t, amp, s }); if (k % 4 === 1 || k % 4 === 3) snares.push({ t, s }) } }
  const SR = 44100, oc = new OfflineAudioContext(1, Math.ceil(SR * DUR), SR);
  const nb = oc.createBuffer(1, SR * 2, SR); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1 }
  const master = oc.createGain(); master.gain.value = .42; master.connect(oc.destination);
  const noise = (t, dur, loop) => { const n = oc.createBufferSource(); n.buffer = nb; n.loop = !!loop; n.start(t, Math.random()); n.stop(t + dur); return n };
  const kick = (t, a) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + .25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .003); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(master); o.start(t); o.stop(t + .32) };
  const snare = (t, a) => { const n = noise(t, .2), f = oc.createBiquadFilter(), g = oc.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .8; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); n.connect(f); f.connect(g); g.connect(master) };
  const hat = (t, a) => { const n = noise(t, .06), f = oc.createBiquadFilter(), g = oc.createGain(); f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + .04); n.connect(f); f.connect(g); g.connect(master) };
  const bass = (t0, t1, a) => { const o = oc.createOscillator(), f = oc.createBiquadFilter(), g = oc.createGain(); o.type = 'sawtooth'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 300; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + .05); g.gain.setValueAtTime(a, t1 - .05); g.gain.linearRampToValueAtTime(0, t1); o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t1) };
  for (const k of kicks) kick(k.t, k.amp);
  for (const s of snares) snare(s.t, s.s === 'verse' ? .35 : .7);
  for (let t = 0; t < 36; t += P / 2) { const s = secOf(t); if (s === 'verse') hat(t, .06); else if (s === 'chorus' || s === 'drop') hat(t, .14) }
  if (!opts.noBass) { bass(10, 18, .3); bass(26, 36, .35); }
  [220, 277.2, 329.6].forEach(fq => { const o = oc.createOscillator(), g = oc.createGain(); o.type = 'triangle'; o.frequency.value = fq; g.gain.setValueAtTime(0, 18); g.gain.linearRampToValueAtTime(.08, 18.5); g.gain.setValueAtTime(.08, 25.9); g.gain.linearRampToValueAtTime(0, 26); o.connect(g); g.connect(master); o.start(18); o.stop(26) });
  { const n = noise(22, 4, true), f = oc.createBiquadFilter(), g = oc.createGain(); f.type = 'highpass'; f.frequency.setValueAtTime(300, 22); f.frequency.exponentialRampToValueAtTime(8000, 26); g.gain.setValueAtTime(0, 22); g.gain.linearRampToValueAtTime(.5, 25.95); g.gain.linearRampToValueAtTime(0, 26); n.connect(f); f.connect(g); g.connect(master) }
  const song = await oc.startRendering();
  let t0perf = 0;
  const ctx = await orb._test(c => { const src = c.createBufferSource(); src.buffer = song; const at = c.currentTime + LEAD_IN; t0perf = performance.now() + (at - c.currentTime) * 1000; window.__at0 = at; src.start(at); return src });
  const songT = perf => ctx.currentTime - window.__at0 - (performance.now() - perf) / 1000; let lagMax = 0;
  const S = orb.S, samples = [], strikes = [], pulses = [], lockTL = [], secTL = [], ticks = [], envs = {};
  let prevT = S.T, lastKickTs = S.kicks.length ? S.kicks[S.kicks.length - 1][0] : -1, lastLock = 0, lastSec = 0, lastI = performance.now();
  const iv = setInterval(() => {
    const now = performance.now(), t = songT(now); ticks.push(now - lastI); lagMax = Math.max(lagMax, (now - t0perf) / 1000 - t); lastI = now;
    samples.push([t, S.K, S.E, S.T]); if (S.T > prevT + .02) strikes.push({ t, v: S.T }); prevT = S.T;
    for (const [ts, s] of S.kicks) if (ts > lastKickTs) { pulses.push({ t: songT(ts), s }); lastKickTs = ts }
    for (const at of [9, 16, 33]) if (!envs[at] && t >= at && orb.det._env) envs[at] = orb.det._env();   /* onset envelope snapshots, for tempo debugging */
    if (now - lastLock >= 500) { lastLock = now; const d = orb.det; lockTL.push([+t.toFixed(1), d?.locked ? 1 : 0, d?.period ? +(d.period(now) ? 60 / d.period(now) : 0).toFixed(1) : 0]) }
    if (orb.sec && now - lastSec >= 250) { lastSec = now; const o = {}; for (const k of ['c', 'dyn', 'tension', 'drop', 'bdT', 'q']) { const v = orb.sec[k]; o[k] = k === 'bdT' ? (v ? 1 : 0) : +v.toFixed(2) } secTL.push([+t.toFixed(1), o]) }
  }, 10);
  await new Promise(r => { const c = () => (ctx.currentTime - window.__at0 > DUR + .3) ? r() : setTimeout(c, 200); c() });
  clearInterval(iv); try { orb.stop() } catch { }
  const r2 = x => +x.toFixed(3), mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))) };
  const kPeak = t => { let m = 0; for (const s of samples) if (s[0] >= t && s[0] <= t + .25 && s[1] > m) m = s[1]; return m };
  const sections = SEC.map(([name, a, b]) => {
    const st = strikes.filter(s => s.t >= a && s.t < b), pu = pulses.filter(p => p.t >= a && p.t < b), sm = samples.filter(s => s[0] >= a && s[0] < b);
    return { section: name, kicks: kicks.filter(k => k.s === name).length, pulses: pu.length, strikes: st.length, strikeMean: r2(mean(st.map(s => s.v))), strikeMax: r2(Math.max(0, ...st.map(s => s.v))), kPeakMean: r2(mean(st.map(s => kPeak(s.t)))), eMean: r2(mean(sm.map(s => s[2]))) }
  });
  const match = evs => { const lat = [], used = new Set(); let falseN = 0; for (const e of evs) { let best = null; for (const k of kicks) { const d = e.t - k.t; if (Math.abs(d) <= .15 && (!best || Math.abs(d) < Math.abs(best.d))) best = { k, d } } if (best) { lat.push(best.d * 1000); used.add(best.k) } else falseN++ } return { matched: lat.length, latMeanMs: +mean(lat).toFixed(1), latSdMs: +sd(lat).toFixed(1), false: falseN, kicksMissed: kicks.length - used.size } };
  const firstDropKick = kicks.find(k => k.t >= 26).t; const fs = strikes.find(s => s.t >= 26);
  const report = {
    audioLagMaxS: r2(lagMax), tickMs: r2(mean(ticks)), tickMax: r2(Math.max(...ticks)), sections, pulsesVsKicks: match(pulses), strikesVsKicks: match(strikes),
    drop: { firstKick: r2(firstDropKick), firstStrikeAfterMs: fs ? Math.round((fs.t - firstDropKick) * 1000) : null, firstStrikeV: fs ? r2(fs.v) : null, drops: orb.sec?.drops },
    outroPulses: pulses.filter(p => p.t >= 36).length, lockTimeline: lockTL, secTimeline: secTL, envs, strikes, pulses
  };
  window.__beatReport = report; return report;
};
'beatHarness ready';
