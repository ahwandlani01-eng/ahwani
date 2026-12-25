/* سووڕانەوەی 360° بە پەنجە. frames = لیستی وێنەکان بە ڕیز */
window.Spin = function (el, opt = {}) {
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  cv.tabIndex = 0; cv.setAttribute("role", "slider"); cv.setAttribute("aria-label", "سووڕاندنەوەی کاڵا"); cv.setAttribute("aria-valuemin", 0); cv.setAttribute("aria-valuemax", 360); el.append(cv);
  let F = [], loop = true, pos = 0, cur = 0, v = 0, auto = false, drag = null, raf = 0, last = 0, zoom = 1, zt = 1, py = 0, tok = 0, shown = "";
  const fit = () => { const r = el.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); shown = ""; go() };
  /* pos = شوێنی پەنجە، cur = شوێنی پیشاندراو کە بە نەرمی بە دوایدا دێت */
  const wrap = i => { const n = F.length; return loop ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)) }, idx = () => wrap(Math.round(cur));
  const near = i => { const n = F.length; for (let k = 0; k < n; k++) { if (F[(i + k) % n]) return F[(i + k) % n]; if (F[(i - k + n) % n]) return F[(i - k + n) % n] } return null };
  function draw() {
    if (!F.length) { g.clearRect(0, 0, cv.width, cv.height); return }
    const b = Math.floor(cur), f = cur - b, A = near(wrap(b)), B = near(wrap(b + 1)); if (!A) return;
    let t = Math.max(0, Math.min(1, (f - .25) / .5)); t = t * t * (3 - 2 * t); if (calm || A === B) t = Math.round(t);
    const key = b + "|" + t.toFixed(3) + "|" + zoom.toFixed(3) + "|" + py.toFixed(1); if (key === shown) return; shown = key;
    const W = cv.width, H = cv.height, put = (im, a) => { const k = Math.min(W / im.width, H / im.height) * zoom, w = im.width * k, h = im.height * k; g.globalAlpha = a; g.drawImage(im, (W - w) / 2, (H - h) / 2 + py * (W / Math.max(1, cv.clientWidth)), w, h) };
    g.clearRect(0, 0, W, H); g.imageSmoothingQuality = "high";
    /* گۆشەکان بە نەرمی دەچنە ناو یەک، تا بازدان نەبینرێت */
    if (t < .5) { put(A, 1); if (t > .004) put(B, t) } else { put(B, 1); if (t < .996) put(A, 1 - t) } g.globalAlpha = 1;
    cv.setAttribute("aria-valuenow", Math.round(idx() / F.length * 360));
    opt.on && opt.on(wrap(b) / F.length + (loop ? f / F.length : 0));
  }
  function tick(t) {
    raf = 0; const dt = Math.min(50, t - last || 16); last = t; let rest = false;
    if (!drag) { if (auto) pos += F.length * dt / 7000; else if (Math.abs(v) > .0012) { pos += v * dt; v *= Math.pow(.9968, dt) } else { v = 0; const n = Math.round(pos); pos += (n - pos) * Math.min(1, dt / 110); if (Math.abs(n - pos) < .004) { pos = n; rest = true } } }
    if (!loop) pos = Math.max(0, Math.min(F.length - 1, pos));
    cur += (pos - cur) * (calm ? 1 : 1 - Math.exp(-dt / 45)); if (Math.abs(pos - cur) < .003) cur = pos;
    zoom += (zt - zoom) * Math.min(1, dt / 90); if (Math.abs(zt - zoom) < .002) zoom = zt; if (zt === 1) py *= .85;
    draw(); if (auto || !rest || cur !== pos || zoom !== zt || Math.abs(py) > .3 && zt === 1) go();
  }
  const go = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick) };
  cv.onpointerdown = e => { if (drag) return; cv.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; v = 0; auto = false; last = performance.now(); go(); opt.touch && opt.touch() };
  cv.onpointermove = e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(1, e.timeStamp - drag.t), s = dx / Math.max(260, Math.min(560, cv.clientWidth)) * F.length * 1.1 / Math.sqrt(zoom);
    pos += s; v = Math.max(-.05, Math.min(.05, v * .7 + s / dt * .3)); if (zt > 1) { const m = cv.clientHeight * .5; py = Math.max(-m, Math.min(m, py + dy)) } drag = { id: drag.id, x: e.clientX, y: e.clientY, t: e.timeStamp }; go() };
  cv.onpointerup = cv.onpointercancel = e => { if (!drag || e.pointerId !== drag.id) return; if (e.timeStamp - drag.t > 80) v = 0; if (calm) v = 0; drag = null; go() };
  cv.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); auto = false; v = 0; pos = Math.round(pos) + d; go(); opt.touch && opt.touch() } };
  new ResizeObserver(fit).observe(el); document.addEventListener("visibilitychange", go);
  const load = async s => { if (!s) return null; const b = typeof s === "string" ? await (await fetch(s)).blob() : s; return createImageBitmap(b) };
  return {
    /* وێنەی یەکەم زوو دەردەکەوێت، ئەوانی تر بە دوایدا دێن */
    async set(list, o = {}) {
      const my = ++tok, keep = o.keep ? pos : 0, N = new Array(list.length).fill(null); if (!o.keep) { F.forEach(b => b && b.close()); F = N; pos = cur = 0; shown = ""; auto = false }
      loop = o.loop !== false; const order = [0]; for (let s = 8; s >= 1; s >>= 1) for (let i = 0; i < list.length; i += s) if (!order.includes(i)) order.push(i);
      for (let i = 0; i < order.length; i += 4) { await Promise.all(order.slice(i, i + 4).map(async k => { try { N[k] = await load(list[k]) } catch { } })); if (my !== tok) { N.forEach(b => b && b.close()); return false } if (!o.keep) { shown = ""; go() } o.progress && o.progress(Math.min(1, (i + 4) / order.length)) }
      if (o.keep) { const old = F; F = N; old.forEach(b => b && b.close()); pos = cur = keep }
      shown = ""; auto = !calm && o.auto !== false && loop; last = performance.now(); go(); return true
    },
    zoom() { zt = zt > 1 ? 1 : 2.2; auto = false; last = performance.now(); go(); return zt > 1 },
    stop() { auto = false }, get pos() { return F.length ? idx() / F.length : 0 }
  };
};
