/* مێشکی سکانەکە: ژمارەی گۆشەکان لێرە دەگۆڕدرێت */
window.SCAN = { FRAMES: 24, SIZE: 1080, MAX: 45 };
(() => {
  const S = 48, small = Object.assign(document.createElement("canvas"), { width: S, height: S }), sx = small.getContext("2d", { willReadFrequently: true });
  const mid = Object.assign(document.createElement("canvas"), { width: 200, height: 200 }), mx = mid.getContext("2d", { willReadFrequently: true });
  /* واژۆی بچووکی وێنە: بۆ زانینی جووڵە و گەڕانەوە بۆ سەرەتا */
  SCAN.sig = c => { sx.drawImage(c, 0, 0, S, S); const d = sx.getImageData(0, 0, S, S).data, o = new Float32Array(S * S); let m = 0; for (let i = 0; i < o.length; i++) m += o[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; m /= o.length; for (let i = 0; i < o.length; i++) o[i] -= m; return o };
  SCAN.diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length };
  SCAN.sharp = c => { mx.drawImage(c, c.width * .2, c.height * .2, c.width * .6, c.height * .6, 0, 0, 200, 200); const d = mx.getImageData(0, 0, 200, 200).data; let s = 0, n = 0; const L = i => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let y = 2; y < 198; y += 2) for (let x = 2; x < 198; x += 2) { const i = (y * 200 + x) * 4, v = 4 * L(i) - L(i - 4) - L(i + 4) - L(i - 800) - L(i + 800); s += v * v; n++ } return s / n };
  /* ئایا کاڵاکە لە شوێنی باشدایە؟ */
  const T = 96, tc = Object.assign(document.createElement("canvas"), { width: T, height: T }), tx = tc.getContext("2d", { willReadFrequently: true });
  SCAN.check = (v, r) => {
    tx.drawImage(v, r.x, r.y, r.s, r.s, 0, 0, T, T); const d = tx.getImageData(0, 0, T, T).data; let lum = 0; for (let i = 0; i < d.length; i += 4) lum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; lum /= T * T;
    if (lum < 48) return "dark"; if (lum > 242) return "bright";
    const cols = new Uint16Array(T), rows = new Uint16Array(T); let n = 0;
    for (let y = 0; y < T; y++) { const L = [0, 0, 0], R = [0, 0, 0]; for (let x = 0; x < 5; x++)for (let k = 0; k < 3; k++) { L[k] += d[(y * T + x) * 4 + k] / 5; R[k] += d[(y * T + T - 1 - x) * 4 + k] / 5 }
      for (let x = 0; x < T; x++) { const i = (y * T + x) * 4, dl = Math.abs(d[i] - L[0]) + Math.abs(d[i + 1] - L[1]) + Math.abs(d[i + 2] - L[2]), dr = Math.abs(d[i] - R[0]) + Math.abs(d[i + 1] - R[1]) + Math.abs(d[i + 2] - R[2]); if (Math.min(dl, dr) > 58) { cols[x]++; rows[y]++; n++ } } }
    if (n < T * T * .02) return "none"; const ext = a => { let p = 0, q = T - 1; while (p < T && a[p] < 5) p++; while (q > p && a[q] < 5) q--; return [p, q] }, [x0, x1] = ext(cols), [y0, y1] = ext(rows), big = Math.max(x1 - x0, y1 - y0) / T;
    if (big < .32) return "far"; if (x0 < 3 && x1 > T - 4 || y0 < 3 && y1 > T - 3 && big > .97) return "near"; if (Math.abs((x0 + x1) / 2 / T - .5) > .2) return "side"; return "ok" };
  /* ئاراستەی کامێرا بە پلە، لە هەستەوەرەکانی مۆبایلەوە */
  SCAN.yaw = e => { if (e.alpha == null) return null; const k = Math.PI / 180, a = e.alpha * k, b = e.beta * k, g = e.gamma * k, x = Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g), y = Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g); return Math.hypot(x, y) < .25 ? null : Math.atan2(-x, -y) / k };
  /* کەی بازنەکە تەواو بوو؟ کاتێک وێنەکە دەگەڕێتەوە بۆ وەک یەکەم جار */
  SCAN.moving = L => { const m = L.map((f, i) => i ? SCAN.diff(f.sig, L[i - 1].sig) : 0), s = m.slice(1).sort((a, b) => a - b), t = (s[Math.floor(s.length * .6)] || 0) * .3; return m.map(v => v > t) };
  SCAN.closed = L => { if (L.length < 25) return -1; const mv = SCAN.moving(L); let a = mv.indexOf(true); a = Math.max(0, a - 1); const z = L[a].sig, d = L.map((f, i) => i < a ? 0 : SCAN.diff(f.sig, z)); let mxd = 0, used = 0, best = -1; const floor = d.slice(a + 1, a + 3).reduce((p, q) => p + q, 0) / 2;
    for (let i = a; i < d.length; i++) { if (mv[i]) used++; mxd = Math.max(mxd, d[i]); if (used > 22 && d[i] < Math.max(mxd * .3, floor * 1.15) && (best < 0 || d[i] < d[best])) best = i }
    /* تەنها کاتێک کە تێپەڕیوە لە نزیکترین خاڵ */
    return best > 0 && (best < d.length - 2) && L[best].t - L[a].t > 3.5 ? best : -1 };
  /* باشترین وێنە بۆ هەر گۆشەیەک */
  SCAN.pick = (L, N = SCAN.FRAMES, force) => {
    const ys = L.map(f => f.yaw), gy = ys.every(y => y != null), tot = gy ? ys.at(-1) - ys[0] : 0; let P, loop = true, used;
    if (gy && Math.abs(tot) > 60) { const s = Math.sign(tot), base = ys[0]; loop = Math.abs(tot) > 325; P = ys.map(y => (y - base) * s / (loop ? 360 : Math.abs(tot))); used = L.map((_, i) => i) }
    else { const c = SCAN.closed(L), mv = SCAN.moving(L); loop = c > 0; let a = Math.max(0, mv.indexOf(true) - 1), b = c > 0 ? c : mv.lastIndexOf(true); if (b <= a + 5) { a = 0; b = L.length - 1 } let q = 0; P = L.map((f, i) => { if (i > a && i <= b && mv[i]) q += f.t - L[i - 1].t; return q }); P = P.map((p, i) => i < a || i > b ? -9 : p / (q || 1)); used = L.map((_, i) => i).filter(i => i >= a && i <= b) }
    const out = [], M = loop ? N : N - 1; for (let k = 0; k < N; k++) { const t = k / M; let best = -1, bs = -1e9, near = 1e9; for (const i of used) near = Math.min(near, Math.abs(P[i] - t));
      for (const i of used) { const e = Math.abs(P[i] - t); if (e > near + .3 / N) continue; const s = Math.log(L[i].sharp + 1) - e * N * 1.2; if (s > bs) { bs = s; best = i } } out.push(L[best]) }
    /* بۆ کام لا دەجووڵێت؟ تا پەنجە و کاڵا بە یەک ئاراستە بڕۆن */
    let num = 0; for (let j = 1; j < used.length; j++) { const A = L[used[j - 1]].sig, B = L[used[j]].sig; let a = 0, b = 0; for (let y = 16; y < 34; y++)for (let x = 15; x < 33; x++) { const i = y * S + x, ix = (A[i + 1] - A[i - 1] + B[i + 1] - B[i - 1]) / 4; a += ix * (B[i] - A[i]); b += ix * ix } if (b > 1) num += Math.max(-1, Math.min(1, -a / b)) }
    if (num < 0) loop ? out.push(...out.splice(0).reverse()) : out.reverse(); return { frames: out, loop, dir: num, gyro: gy && Math.abs(tot) > 60 } };
  /* وێنەیەکی چوارگۆشە بە کوالێتی بەرز */
  SCAN.grab = (v, r) => { const z = Math.min(SCAN.SIZE + 120, Math.round(r.s)), c = document.createElement("canvas"); c.width = c.height = z; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(v, r.x, r.y, r.s, r.s, 0, 0, z, z); return c };
  SCAN.blob = c => new Promise(r => c.toBlob(r, "image/jpeg", .94));
  /* ڤیدیۆی ئامادە: لە مۆبایلەوە */
  SCAN.fromVideo = async (file, prog) => { const v = document.createElement("video"); v.muted = v.playsInline = true; v.preload = "auto"; v.src = URL.createObjectURL(file); try {
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(Error("video")); setTimeout(() => no(Error("video")), 20000) }); try { await v.play(); v.pause() } catch { }
      let D = v.duration; if (!isFinite(D)) { v.currentTime = 1e6; await new Promise(r => v.onseeked = r); D = v.duration } if (D < 3) throw Error("short"); D = Math.min(D, 60);
      const s = Math.min(v.videoWidth, v.videoHeight), r = { x: (v.videoWidth - s) / 2, y: (v.videoHeight - s) / 2, s }, st = Math.max(.1, D / 200), L = [];
      for (let t = 0; t < D - .03; t += st) { v.currentTime = t; await new Promise(k => { v.onseeked = k; setTimeout(k, 3000) }); const c = SCAN.grab(v, r); L.push({ t, yaw: null, sig: SCAN.sig(c), sharp: SCAN.sharp(c), blob: await SCAN.blob(c) }); prog && prog(t / D) } return L
    } finally { URL.revokeObjectURL(v.src) } };
})();
