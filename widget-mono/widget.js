// J Church at Church St & 18th St, San Francisco, for a black-and-white (tinted or clear) Home Screen. Live trains from the person's own relay. Data: 511.org
// iOS draws every part there in one tone, so nothing here needs a color: the order comes from opacity, weight, size and shape. Dots are drawn as strokes, and nothing dark lies over a light shape.
const RELAY = "https://muni-j-widget.vnsparacio.workers.dev/", ZONE = "America/Los_Angeles";
const DIRS = { downtown: { name: "Downtown", icon: "arrow-up", other: "outbound" }, outbound: { name: "Outbound", icon: "arrow-down", other: "downtown" } };
const C = { ground: "#0B0C0E", ink: "#FFFFFF", gray: "#FFFFFFB3", muted: "#FFFFFF8C", street: "#FFFFFF1C", park: "#FFFFFF12", dim: "#FFFFFF59", well: "#FFFFFF12", rim: "#FFFFFF38", key: "#FFFFFF24", on: "#FFFFFF52" };
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const ROOT = { containerBackground: { linear: [C.ground, C.ground] }, tint: C.ink, color: C.ink, lineGap: 3, ...FULL };
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);

// THE MAP. Points are [latitude, longitude]. The J line runs from Embarcadero (north) to Balboa Park (south); the stop is point 8.
const LINE = [[37.793, -122.3965], [37.7892, -122.4014], [37.7844, -122.408], [37.7786, -122.4144], [37.7752, -122.4192], [37.7694, -122.4291], [37.7673, -122.429], [37.7645, -122.4287],
  [37.7613, -122.4284], [37.7598, -122.4279], [37.7581, -122.4274], [37.7565, -122.427], [37.7549, -122.4277], [37.7517, -122.4274], [37.7486, -122.4271], [37.7455, -122.4268], [37.7422, -122.4265],
  [37.7423, -122.4243], [37.7424, -122.4225], [37.7397, -122.4241], [37.737, -122.4262], [37.735, -122.43], [37.7331, -122.4338], [37.7296, -122.4378], [37.7252, -122.4429], [37.7228, -122.4455], [37.7212, -122.4471]];
const STOP = LINE[8], CHURCH = -122.4285, L18 = 37.7614;
// The street grid of the Mission and Noe Valley leans a little: these two give a street its far end.
const ew = (lat, a = -122.47, b = -122.37) => [[lat + (a - CHURCH) * 0.0614, a], [lat + (b - CHURCH) * 0.0614, b]];
const ns = (lon, a, b) => [[a, lon + (a - L18) * -0.0978], [b, lon + (b - L18) * -0.0978]];
const STREETS = [...[37.7695, 37.7679, 37.7663, 37.7648, 37.7632, 37.7614, 37.7598, 37.7582, 37.7566, 37.755, 37.7534, 37.7518, 37.7502, 37.7487].map(l => ew(l)),
  ...[37.7471, 37.7455, 37.7439, 37.7423].map(l => ew(l, -122.47, -122.4222)),
  ...Array.from({ length: 44 }, (_, i) => CHURCH + (i - 18) * 0.002255).map(l => ns(l, 37.776, l < -122.4235 ? 37.7423 : 37.7481)),
  [[37.741, -122.4222], [37.7392, -122.416], [37.7388, -122.41]]];
const MAJORS = [[[37.7745, -122.4195], [37.7673, -122.429], [37.7626, -122.435], [37.76, -122.4385]], ew(37.7481),
  [...ns(-122.4195, 37.776, 37.7481), [37.7445, -122.4205], [37.741, -122.4222], [37.7372, -122.424], [37.733, -122.427]]];
const PARK = [[37.7614, -122.4284], [37.7616, -122.4261], [37.7584, -122.4258], [37.7582, -122.4281]];   // Dolores Park
const ROUNDS = [[37.7372, -122.4199, 120], [37.7432, -122.4142, 240], [37.7248, -122.4405, 190]];        // Holly Park, Bernal Heights Park, Balboa Park: center and radius in meters

// A view puts the map into w x H points: `top` is the latitude at y 0, `bottom` the one 26 pt over `fit`. pad: the room of the chips at the top. right: room kept free at the bottom right.
const view = (w, H, fit, top, bottom, churchX, pad, right) => { const s = (fit - 26) / (top - bottom), k = s * 0.7907; return { w, H, fit, pad, right, s, x: lon => churchX + (lon + 122.4284) * k, y: lat => (top - lat) * s }; };
const R = n => Math.round(n * 1e4) / 1e4;
const clip = (x1, y1, x2, y2, w, h) => { let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;   // the part of a line inside the box
  for (const [p, q] of [[-dx, x1], [dx, w - x1], [-dy, y1], [dy, h - y1]]) { if (p === 0) { if (q < 0) return null; } else { const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } }
  return [x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy]; };
const strokes = (v, lines, paint) => { const d = [];
  for (const pts of lines) for (let i = 1; i < pts.length; i++) { const c = clip(v.x(pts[i - 1][1]), v.y(pts[i - 1][0]), v.x(pts[i][1]), v.y(pts[i][0]), v.w, v.H); if (c) d.push(["M", R(c[0] / v.w), R(c[1] / v.H)], ["L", R(c[2] / v.w), R(c[3] / v.H)]); }
  return d.length ? draw(d.slice(0, 200), v.w, v.H, paint) : null; };
// A round dot as a very short thick stroke: a stroke keeps its full strength on a tinted Home Screen.
const dot = (v, x, y, d, o = {}) => draw([["M", R(x / v.w), R(y / v.H)], ["L", R((x + 0.6) / v.w), R(y / v.H)]], v.w, v.H, { stroke: C.ink, lineWidth: d, lineCap: "round", ...o });

// DATA
// A train's GPS point moves onto the drawn line when it is within about 300 m of it. The third value is the piece of the line that it is on.
const snap = (la, lo) => { let best = [la, lo, null], bd = 9e-6;
  for (let i = 1; i < LINE.length; i++) { const [a1, o1] = LINE[i - 1], [a2, o2] = LINE[i], dx = (o2 - o1) * 0.79, dy = a2 - a1, t = Math.min(1, Math.max(0, ((lo - o1) * 0.79 * dx + (la - a1) * dy) / (dx * dx + dy * dy))),
    pa = a1 + t * (a2 - a1), po = o1 + t * (o2 - o1), dd = ((lo - po) * 0.79) ** 2 + (la - pa) ** 2; if (dd < bd) { bd = dd; best = [pa, po, i]; } }
  return best; };
const late = t => { const n = Math.round((t.expected - t.aimed) / 60000); return n >= 2 ? n : 0; };
const live = (ctx, k) => (ctx.state.data?.[k] ?? []).filter(t => t.expected > ctx.now - 20000).slice(0, 4);
const clock = (ctx, ms) => { const p = {}; for (const { type, value } of new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours !== 24, timeZone: ZONE }).formatToParts(new Date(ms))) p[type] = value; return p.hour + ":" + p.minute; };

// PARTS
const say = (s, font, o = {}) => Text(String(s), { font, color: C.ink, lineLimit: 1, ...o });
const timer = (ctx, t, font, o = {}) => Text({ timerInterval: [ctx.now, Math.max(ctx.now + 1000, t.expected)], countsDown: true, font, weight: font > 15 ? "bold" : "semibold", monospacedDigit: true, color: C.ink, lineLimit: 1, minScale: 0.6, ...o });
const badge = d => Text("J", { font: d > 20 ? 15 : 13, weight: "bold", color: C.ink, width: d, height: d, background: C.on, clip: "circle" });
const flip = (dir, w) => Button({ action: "flip" }, HStack({ spacing: 4, height: 32, padding: 2, background: C.key, clip: "capsule" },
  ["downtown", "outbound"].map(k => say(DIRS[k].name, 13, { weight: "semibold", color: k === dir ? C.ink : C.muted, width: w, height: 28, background: k === dir ? C.on : "clear", clip: "capsule" }))));
const swap = (dir, h) => Button({ action: "flip" }, HStack({ spacing: 6, height: h, padding: { horizontal: 12 }, background: C.key, clip: "capsule" }, Icon("swap", { font: 17, weight: "semibold", color: C.ink }), say(DIRS[dir].name, 13, { weight: "semibold", width: 76, frameAlign: "leading" })));
const again = () => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: C.gray, width: 32, height: 32, background: C.key, clip: "circle" }));

// The ground of the map: streets and parks, all very faint.
const land = v => { const cl = n => Math.min(1, Math.max(0, n));
  return ZStack({ align: "topLeading", width: v.w, height: v.H, label: "Map of the J line" }, strokes(v, STREETS, { stroke: C.street, lineWidth: 1.5 }), strokes(v, MAJORS, { stroke: C.street, lineWidth: 2.5 }),
    draw([...PARK.map((p, i) => [i ? "L" : "M", R(cl(v.x(p[1]) / v.w)), R(cl(v.y(p[0]) / v.H))]), ["Z"]], v.w, v.H, { fill: C.park }),
    ROUNDS.map(([la, lo, m]) => { const r = m / 111000 * v.s, x = v.x(lo), y = v.y(la); return x - r < 6 || x + r > v.w - 6 || y - r < 6 || y + r > v.H - 6 ? null : box(x - r, y - r, 2 * r, 2 * r, Circle({ fill: C.park, width: 2 * r, height: 2 * r })); })); };
// What matters on the map: the line, the stop, and a bead for each train with its countdown beside it. A late train's tag has a warning sign.
const track = (ctx, v, dir, named) => {
  const sx = v.x(STOP[1]), sy = v.y(STOP[0]), rail = (pts, on) => strokes(v, [pts], { stroke: on ? C.ink : C.dim, lineWidth: 6, lineCap: "round", accentable: on });
  const leftIn = (y0, y1) => { let m = Infinity;   // the leftmost x of the line south of the stop, inside a band of y
    for (let i = 9; i < LINE.length; i++) for (let s = 0; s <= 8; s++) { const y = v.y(LINE[i - 1][0] + (LINE[i][0] - LINE[i - 1][0]) * s / 8); if (y >= y0 && y <= y1) m = Math.min(m, v.x(LINE[i - 1][1] + (LINE[i][1] - LINE[i - 1][1]) * s / 8)); }
    return m; };
  let up = 0, down = 0;
  const marks = live(ctx, dir).filter(t => t.lat != null && t.lon != null).map(t => { const [la, lo, seg] = snap(t.lat, t.lon), x = v.x(lo), y = v.y(la), n = late(t), bg = n ? C.on : C.key;
    if (y < v.pad || y > v.fit - 12 || x < 28 || x > v.w - 28) {   // off the map: a chip at the edge where the train will come in, clear of the line
      if (!named) return null;
      const top = y < v.pad || (y <= v.fit - 12 && t.lat > STOP[0]), py = top ? v.pad + 28 * up++ : v.fit - 24 - 28 * down++, m = top ? Infinity : leftIn(py - 6, py + 30);
      const px = top ? Math.max(16, sx - 112) : m < Infinity ? Math.max(16, m - 100) : Math.min(v.w - 16 - v.right - 88, Math.max(16, x - 44));
      return box(px, py, 88, 24, HStack({ spacing: 4, width: 88, height: 24, cornerRadius: 12, background: bg }, Icon(top ? "arrow-up" : "arrow-down", { font: 17, weight: "bold", color: C.ink }), timer(ctx, t, 13, { width: 46 }))); }
    const bead = dot(v, x, y, 14, { accentable: true });
    if (!named) return bead;
    const tw = n ? 80 : 56, upright = seg == null || Math.abs((LINE[seg][1] - LINE[seg - 1][1]) * 0.79) < 0.35 * Math.abs(LINE[seg][0] - LINE[seg - 1][0]), low = !upright && y + 37 > v.fit;
    const tx = upright ? (x + 16 + tw > v.w - 16 ? x - 16 - tw : x + 16) : low ? Math.max(16, x - 12 - tw) : Math.min(x + 12, v.w - 16 - tw), ty = upright ? y - 12 : low ? y - 37 : y + 13;
    return [bead, box(tx, ty, tw, 24, HStack({ spacing: 4, width: tw, height: 24 }, timer(ctx, t, 13, { width: 56, height: 24, background: bg, cornerRadius: 12, textAlign: "center" }), n ? Icon("warning", { font: 17, weight: "bold", color: C.ink, label: "Late" }) : null))]; });
  return ZStack({ align: "topLeading", width: v.w, height: v.H }, rail(LINE.slice(0, 9), dir === "outbound"), rail(LINE.slice(8), dir === "downtown"),
    box(sx - 15, sy - 15, 30, 30, Circle({ stroke: C.dim, lineWidth: 2, width: 30, height: 30 })), dot(v, sx, sy, 18),
    named ? box(sx + 22, sy - 12, 139, 24, HStack({ spacing: 6, width: 139, height: 24, padding: { leading: 2, trailing: 10 }, background: C.well, cornerRadius: 8, border: { color: C.rim, width: 1 } }, badge(20), say("Church & 18th", 13, { weight: "semibold" }))) : null,
    marks);
};
const map = (x, y, ctx, v, dir, named) => [box(x, y, v.w, v.H, land(v)), box(x, y, v.w, v.H, track(ctx, v, dir, named))];

// One train in the card: the live countdown, the scheduled time, and how late it runs.
const facts = (ctx, t, big) => { const n = late(t); return VStack({ align: "leading", spacing: 4, width: big ? 94 : 60 }, timer(ctx, t, big ? 28 : 15, { height: 34, accentable: big }),
  say((big ? "Sched " : "") + clock(ctx, t.aimed), 13, { color: C.gray, monospacedDigit: true }), say((n || 0) + (big ? " min late" : " late"), 13, { weight: "bold", hidden: !n })); };
const card = (ctx, k) => { const ts = live(ctx, k), d = ctx.state.data;
  return HStack({ align: "top", spacing: 4, height: 98, padding: 12, maxWidth: "infinity", frameAlign: "leading", background: C.well, cornerRadius: "concentric", border: { color: C.rim, width: 1 } },
    ts.length ? ts.map((t, i) => facts(ctx, t, !i)) : VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "leading" },
      say(d ? "No trains listed" : ctx.loadError ? "No data yet" : "Loading trains", 17, { weight: "semibold" }), say(d ? "511 shows none for now" : "Live times from 511.org", 13, { color: C.gray }))); };

// LOCK SCREEN. iOS takes all color away there, so these parts set none. A late train has an exclamation mark after its countdown.
const tick = (ctx, t, o = {}) => Text({ timerInterval: [ctx.now, Math.max(ctx.now + 1000, t.expected)], countsDown: true, font: 15, monospacedDigit: true, lineLimit: 1, fixedSize: true, ...o });
const lockRow = (ctx, k) => { const ts = live(ctx, k).slice(0, 2);
  return HStack({ spacing: 8, height: 18 }, Icon(DIRS[k].icon, { font: 15, weight: "bold", label: DIRS[k].name }),
    ts.length ? ts.map(t => HStack({ spacing: 0 }, tick(ctx, t), late(t) ? Text("!", { font: 15, weight: "bold", fixedSize: true }) : null))
      : Text(ctx.state.data ? "No trains" : "Loading", { font: 15, color: "secondary", lineLimit: 1 })); };

widget = {
  layout: 2,
  initialState: { dir: "downtown", data: null },
  refreshMinutes: 6,
  async load(ctx) {
    const r = await fetch(RELAY);
    if (!r.ok) throw new Error("HTTP " + r.status + " for the J relay: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    if (!d || d.error || !d.downtown || !d.outbound) throw new Error("The J relay said: " + String(d?.error).slice(0, 200));
    const tidy = side => (Array.isArray(side.trains) ? side.trains : []).filter(t => t && String(t.line ?? "J").startsWith("J") && (t.expected || t.aimed))
      .map(t => ({ aimed: t.aimed ?? t.expected, expected: t.expected ?? t.aimed, lat: t.lat ?? null, lon: t.lon ?? null }));
    ctx.state.data = { at: d.at ?? ctx.now, downtown: tidy(d.downtown), outbound: tidy(d.outbound) };
  },
  actions: {
    flip(ctx) { ctx.state.dir = ctx.state.dir === "outbound" ? "downtown" : "outbound"; },
    async refresh(ctx) { await widget.load(ctx); },
  },
  leftOut: { small: ["refresh"] },
  // A new picture when a train of either direction has reached the stop: it leaves the list, and the next one moves up. Pictures are 5 minutes apart or more.
  timeline(ctx) { const d = ctx.state.data, out = []; if (!d) return out;
    for (const at of [...d.downtown, ...d.outbound].map(t => t.expected + 21000).sort((a, b) => a - b)) if (at > ctx.now && at < ctx.now + 3600000 && (!out.length || at - out[out.length - 1].at >= 300000)) out.push({ at, state: {} });
    return out; },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    // The small one below the time: the next Downtown train.
    circular: ctx => { const t = live(ctx, "downtown")[0]; return VStack({ spacing: 0 }, Icon("arrow-up", { font: 17, weight: "bold", label: "Downtown" }),
      t ? tick(ctx, t, { weight: "semibold", fixedSize: false, minScale: 0.6, textAlign: "center" }) : Text("J", { font: 15, weight: "semibold" })); },
    // The wide one below the time: both directions, 2 countdowns each. Arrow up is Downtown, arrow down is Outbound.
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("J Church & 18th", { font: 15, weight: "semibold", lineLimit: 1 }), lockRow(ctx, "downtown"), lockRow(ctx, "outbound")),
    // Above the time: the next Downtown train.
    inline: ctx => { const t = live(ctx, "downtown")[0]; return t ? HStack(Text("J ↑ Downtown" + (late(t) ? " late" : "")), Text({ date: t.expected, style: "timer" })) : Text(ctx.state.data ? "J Downtown: no trains" : "J Downtown: loading"); },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, dir = ctx.state.dir === "outbound" ? "outbound" : "downtown", o = DIRS[dir].other, d = ctx.state.data, ts = live(ctx, dir), next = ts[0], n = next ? late(next) : 0;
    const updated = d ? "As of " + clock(ctx, d.at) : "No data yet", whole = { ...ROOT, fullBleed: true, padding: 0, align: "topLeading", frameAlign: "topLeading" };
    const hero = HStack({ spacing: 8, height: 34 }, badge(24), next ? timer(ctx, next, 28, { accentable: true, width: 90, frameAlign: "leading" }) : say(d ? "No trains" : "Loading", 20, { weight: "bold" }));
    const meta = next ? (n ? say(n + " min late", 13, { weight: "bold" }) : say("Sched " + clock(ctx, next.aimed), 13, { color: C.gray, monospacedDigit: true })) : say(d ? "None listed now" : "Times from 511.org", 13, { color: C.gray });
    const then = k => say(ts.length > 1 ? "Then " + ts.slice(1, 1 + k).map(t => clock(ctx, t.expected)).join(" · ") : "", 13, { color: C.gray, monospacedDigit: true, height: 16 });
    const lines = k => [VStack({ align: "leading", spacing: 4, padding: { top: 6, leading: 4 } }, hero, HStack({ height: 16 }, meta), then(k)), Spacer({ minLength: 0 })];
    if (f === "small") return VStack({ ...ROOT, align: "leading", spacing: 0, frameAlign: "topLeading" }, swap(dir, 36), lines(1));
    if (f === "medium") return ZStack(whole, map(W - 152, 0, ctx, view(152, H, H - 16, 37.7665, 37.741, 50, 22, 0), dir, false), box(W - 48, 16, 32, 32, again()),
      VStack({ align: "leading", spacing: 0, width: 178, height: H, padding: { leading: 16, vertical: 20 }, frameAlign: "topLeading" }, swap(dir, 32), lines(2)));
    const top = () => HStack({ spacing: 8, height: 32 }, flip(dir, 84), Spacer({ minLength: 0 }), again());
    if (f === "extraWide") { const side = k => [HStack({ spacing: 6, height: 20 }, say(DIRS[k].name, 15, { weight: "semibold" }), Icon(DIRS[k].icon, { font: 17, color: C.gray })), Spacer({ height: 4 }), card(ctx, k)];
      return ZStack(whole, map(0, 0, ctx, view(371, H, H - 16, 37.7725, 37.7205, 190, 28, 0), dir, false),
        box(W - 355, 0, 355, H, VStack({ align: "leading", spacing: 0, width: 355, height: H, padding: { trailing: 20, vertical: 20 } }, top(), Spacer({ height: 12 }), side(dir), Spacer({ height: 12 }), side(o), Spacer({ minLength: 0 }), say(updated + " · 511.org data", 13, { color: C.muted })))); }
    // Large and extra large: the buttons stand on plain ground, the map has its own room under them, and nothing of it runs under the card.
    const xl = f === "extraLarge", os = live(ctx, o), under = xl ? 16 + 20 + 8 + 44 + 8 + 98 : 16 + 98, mh = H - under - 8 - 56;
    return ZStack(whole, map(0, 56, ctx, view(W, mh, mh, 37.7655, xl ? 37.7205 : 37.7372, xl ? 160 : 150, 8, 0), dir, true),
      VStack({ align: "leading", spacing: 8, padding: 16, ...FULL }, top(), Spacer({ minLength: 0 }), xl ? null : HStack({ height: 16, padding: { trailing: 4 } }, Spacer({ minLength: 0 }), say(updated, 13, { color: C.gray })), card(ctx, dir),
        xl ? HStack({ spacing: 8, height: 44, padding: { horizontal: 12 }, maxWidth: "infinity", background: C.well, cornerRadius: 16, border: { color: C.rim, width: 1 } }, say(DIRS[o].name, 15, { weight: "semibold" }), Icon(DIRS[o].icon, { font: 17, color: C.gray }),
          Spacer({ minLength: 0 }), say(os.length ? os.slice(0, 2).map(t => clock(ctx, t.expected)).join(" · ") : "No trains listed", 15, { color: C.gray, monospacedDigit: true })) : null,
        xl ? say(updated + " · 511.org data", 13, { color: C.muted, height: 16, padding: { leading: 4, bottom: 4 } }) : null));
  },
};
