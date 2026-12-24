// SABR remote: play, pause, lift the needle and flip the record that is on in SABR on the computer.
// The widget makes its own code once. Typed into SABR, it links the two. No Spotify login is here.
const API = "https://sabr-selects.vercel.app/api/remote";
const BG = "#0A0A0A", INK = "#F5F5F3", GRAY = "#F5F5F3B3", SLAB = "#3A3A38", POP = "#FF4A1C";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const AB = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const VINYL = "https://sabr-selects.vercel.app/remote/deck/w_vinyl.webp";
const newCode = () => Array.from({ length: 12 }, () => AB[Math.floor(Math.random() * 32)]).join("");
const spaced = c => (c || "").replace(/(.{4})(?=.)/g, "$1 ");
const clock = (ms, ctx) => new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", minute: "2-digit", timeZone: ctx.timeZone }).format(new Date(ms));

// r: the relay's answer. The deck's position is kept against this iPhone's own clock.
function take(ctx, r) {
  if (r.on === true && r.state) { ctx.state.deck = { ...r.state, seen: ctx.now - Math.max(0, r.now - r.state.at) }; ctx.state.linked = true; ctx.state.open = true; }
  else if (r.on === false) ctx.state.open = false;
}
async function read(ctx) {
  const r = await fetch(API, { headers: { "x-room": ctx.state.code, "x-as": "widget" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " for the deck: " + (await r.text()).slice(0, 200));
  take(ctx, await r.json());
}

// Where the record is at ctx.now: it goes on by itself between two loads, track by track, up to the end of the side.
function now(ctx) {
  const { linked, open, deck: d } = ctx.state;
  if (!linked) return { m: "link" };
  if (!open || !d || d.mode === "off") return { m: "closed" };
  if (d.mode === "none" || d.mode === "done") return { m: d.mode };
  const segs = d.segs?.length ? d.segs : [d.dur || 1], total = segs.reduce((a, b) => a + b, 0) || 1, AorB = d.side ? "B" : "A";
  const start = d.before + d.pos, run = d.mode === "playing" ? Math.max(0, ctx.now - d.seen) / 1000 : 0;
  let at = Math.min(total, start + run), m = d.mode, i = 0, sum = 0;
  if (m === "playing" && at >= total) m = d.sides > 1 && d.side === 0 ? "flip" : "done";
  if (m === "flip" || m === "turning") at = total;
  while (i < segs.length - 1 && at >= sum + segs[i]) sum += segs[i++];
  if (m === "done") return { m };
  return { m, at, total, segs, i, side: AorB, two: d.sides > 1, title: d.names?.[i] || d.title, artist: d.artist, album: d.album, left: total - at, ends: ctx.now + (total - at) * 1000 };
}
// The record, whole, with the album's cover on it. It turns once when a tap sets it going.
function record(ctx, p, size) {
  const url = p.segs ? ctx.state.deck?.cover || "" : "", turns = ctx.state.turns || 0, inner = Math.round(size * 0.52);
  const cover = /^https:\/\/i\.scdn\.co\//.test(url) ? (size > 150 ? url : url.replace("ab67616d0000b273", "ab67616d00001e02")) : "";
  return ZStack({ width: size, height: size, label: p.segs ? "The record, " + p.album : "Empty record" },
    Image(VINYL, { mode: "fill", media: true, width: size, height: size, clip: "circle" }),
    Circle({ stroke: "#F5F5F333", lineWidth: 1, width: size - 1, height: size - 1 }),
    cover ? Image(cover, { mode: "fill", media: true, width: inner, height: inner, clip: "circle", rotation: 360 * turns, animation: { curve: "easeOut", duration: 1.8, value: turns } }) : Circle({ fill: POP, width: inner, height: inner }),
    Circle({ fill: BG, width: Math.max(4, size * 0.03), height: Math.max(4, size * 0.03) }));
}
const next = m => (m === "playing" || m === "lowering" ? "pause" : m === "flip" || m === "turning" ? "flip" : "play");

widget = {
  layout: 2,
  initialState: { code: "", linked: false, open: false, deck: null, turns: 0 },
  refreshMinutes: 15,
  async load(ctx) {
    if (!ctx.state.code) ctx.state.code = newCode();
    await read(ctx);
  },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    async tap(ctx, args) {
      const cmd = args?.cmd || next(now(ctx).m);
      // one real turn of the record for each tap that sets it going
      if (/^(play|lower|flip)$/.test(cmd)) ctx.state.turns = (ctx.state.turns || 0) + 1;
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", "x-room": ctx.state.code, "x-as": "widget" }, body: JSON.stringify({ cmd, wait: true }) });
      const j = await r.json().catch(() => ({}));
      take(ctx, j);
      if (j.on === undefined && ctx.state.deck) ctx.state.deck = { ...ctx.state.deck, mode: { play: "playing", lower: "playing", pause: "stopped", lift: "lifted", flip: "lifted" }[cmd], seen: ctx.now };
      // the arm takes a moment to land and the record to turn over: ask again until it has
      for (let n = 0; n < 4 && j.on && /^(lowering|turning)$/.test(ctx.state.deck?.mode); n++) { await sleep(1300); await read(ctx); }
    },
  },
  // new songs of the side, and its end
  timeline(ctx) {
    const p = now(ctx), d = ctx.state.deck;
    if (p.m !== "playing") return [];
    const zero = d.seen - (d.before + d.pos) * 1000, at = [];
    let sum = 0;
    for (const s of p.segs) at.push(zero + (sum += s) * 1000 + 500);
    // iOS wants 5 minutes between pictures. The end of the side always gets one: it is the time to flip
    const end = at.pop(), GAP = 301000, keep = [];
    for (const t of at) if (t - (keep.at(-1) ?? ctx.now) >= GAP && end - t >= GAP) keep.push(t);
    return (end > ctx.now + 1000 ? [...keep, end] : keep).map(t => ({ at: t, state: {} }));
  },
  relevantNow(ctx) { return now(ctx).m === "flip"; },
  leftOut: { small: ["refresh"] },

  // one record, one title, one button
  render(ctx) {
    const f = ctx.family, p = now(ctx), link = p.m === "link", code = spaced(ctx.state.code);
    const flip = p.m === "flip" || p.m === "turning", playing = p.m === "playing" || p.m === "lowering";
    const title = { link: code, closed: "SABR is closed", none: "No record on", done: "Record finished" }[p.m] || (flip ? "Time to flip" : p.title);
    const cmd = flip ? "flip" : playing ? "pause" : "play", icon = !p.segs ? "arrow-clockwise" : { flip: "arrows-clockwise", pause: "pause", play: "play" }[cmd];
    const word = link ? "Connect" : !p.segs ? "Check again" : { flip: "Flip", pause: "Pause", play: "Play" }[cmd];
    const act = p.segs ? { action: "tap", args: { cmd } } : { action: "refresh" };
    const root = { containerBackground: { linear: [BG, BG] }, tint: POP, color: INK, padding: 4, ...FULL, spacing: 0 }, left = { maxWidth: "infinity", frameAlign: "leading" };
    const name = (font, lines = 2) => Text(title, { font, weight: "bold", color: INK, lineLimit: lines, minScale: 0.85, accentable: true, ...left });
    const round = size => Button(act, Icon(icon, { font: 17, style: p.segs ? "fill" : "bold", color: BG, label: word, width: size, height: size, background: INK, clip: "circle" }));
    const wide = Button({ ...act, maxWidth: "infinity" }, Text(word, { font: 15, weight: "semibold", color: BG, height: 40, maxWidth: "infinity", background: INK, clip: "capsule" }));
    // a tap on the record asks SABR what is playing now
    const disc = size => Button({ action: "refresh", label: "Refresh" }, record(ctx, p, size));
    const hint = link ? Text("Type this in Remote", { font: 15, color: GRAY, lineLimit: 1, ...left }) : null, gap = Spacer({ minLength: 0 });

    if (f === "small") return link
      ? VStack({ ...root, align: "leading" }, Text("Code for SABR", { font: 15, color: GRAY, lineLimit: 1, ...left }), Spacer({ minLength: 8, maxHeight: 8 }), ...[code.slice(0, 9), code.slice(10)].map(c => Text(c, { font: 17, weight: "bold", color: INK, lineLimit: 1, accentable: true, ...left })), gap, wide)
      : VStack({ ...root, align: "leading" }, HStack({ align: "top", maxWidth: "infinity" }, record(ctx, p, 76), gap, round(36)), gap, name(15, title.length > 14 ? 2 : 1));
    if (f === "medium") return HStack({ ...root, spacing: 20 }, disc(122), VStack({ align: "leading", spacing: 4, ...FULL }, hint, name(20), gap, wide));
    if (f === "large") return VStack(root, disc(link ? 196 : 224), gap, HStack({ spacing: 16, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 4, ...left }, hint, name(28)), round(44)));
    if (f === "extraWide") return HStack({ ...root, spacing: 40 }, disc(Math.min(318, ctx.height - 40)), VStack({ align: "leading", spacing: 6, ...FULL }, gap, hint, name(34), Spacer({ minLength: 24, maxHeight: 24 }), wide, gap));
    return VStack(root, disc(302), gap, VStack({ align: "leading", spacing: 6, ...left }, hint, name(34)), gap, wide);
  },
  extraWide: ctx => widget.render(ctx),

  lockScreen: {
    circular: ctx => { const p = now(ctx); return p.segs ? Gauge({ value: p.at, max: p.total, valueLabel: p.side, label: "Side", style: "circularCapacity" }) : Icon("vinyl-record", { font: 28, style: "fill", label: "No record playing" }); },
    rectangular: ctx => {
      const p = now(ctx), a = { font: 15, lineLimit: 1 };
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text(p.segs ? (p.m === "flip" ? "Flip the record" : p.title) : "SABR remote", { ...a, weight: "semibold", minScale: 0.7 }),
        Text(p.segs ? "Side " + p.side + (p.m === "playing" ? ", until " + clock(p.ends, ctx) : p.m === "flip" ? " is done" : ", paused") : p.m === "link" ? "Not linked yet" : "No record on", a),
        p.segs ? Progress({ value: p.at, total: p.total }) : null);
    },
    inline: ctx => { const p = now(ctx); return Text(!p.segs ? "No record on" : p.m === "flip" ? "Flip the record" : "Side " + p.side + (p.m === "playing" ? " to " + clock(p.ends, ctx) : ", paused"), { lineLimit: 1 }); },
  },
  control: ctx => {
    const m = now(ctx).m, c = next(m);
    return { title: c === "flip" ? "Flip record" : c === "pause" ? "Pause record" : "Play record", value: m === "playing" ? "Playing" : m === "flip" ? "Side is done" : "Paused", icon: c === "flip" ? "arrow-clockwise" : c, action: "tap", args: { cmd: c } };
  },
};
