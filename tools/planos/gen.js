// Genera el "mapa de etiquetas" de cada plano: cada píxel dice a qué lote pertenece.
const { chromium } = require('playwright');
const fs = require('fs');
const CFG = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8899/assets/img/lotes/' + CFG.file + '.webp');
  const out = await p.evaluate((CFG) => {
    const im = document.images[0], W = im.naturalWidth, H = im.naturalHeight;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    const cls = new Function('r', 'g', 'b', 'a', CFG.interior);   // true = interior de lote
    const outside = new Function('r', 'g', 'b', 'a', CFG.outside); // true = fuera del predio
    const N = W * H, inter = new Uint8Array(N), out = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const r = d[i*4], g = d[i*4+1], bb = d[i*4+2], a = d[i*4+3];
      inter[i] = cls(r, g, bb, a) ? 1 : 0; out[i] = outside(r, g, bb, a) ? 1 : 0; }
    // componentes conexas del interior
    const comp = new Int32Array(N).fill(-1), sizes = []; const st = new Int32Array(N);
    for (let i = 0; i < N; i++) if (inter[i] && comp[i] < 0) {
      const id = sizes.length; let sp = 0, n = 0; st[sp++] = i; comp[i] = id;
      while (sp) { const k = st[--sp]; n++; const kx = k % W, ky = (k / W) | 0;
        if (kx > 0 && inter[k-1] && comp[k-1] < 0) { comp[k-1] = id; st[sp++] = k-1; }
        if (kx < W-1 && inter[k+1] && comp[k+1] < 0) { comp[k+1] = id; st[sp++] = k+1; }
        if (ky > 0 && inter[k-W] && comp[k-W] < 0) { comp[k-W] = id; st[sp++] = k-W; }
        if (ky < H-1 && inter[k+W] && comp[k+W] < 0) { comp[k+W] = id; st[sp++] = k+W; } }
      sizes.push(n); }
    const maxA = CFG.maxArea || N * CFG.maxFrac, minA = CFG.minArea || 400;
    const owner = {}; const report = [];
    CFG.seeds.forEach(([lot, sx, sy], li) => {
      let best = -1;
      for (let r = 0; r <= 40 && best < 0; r += 2) for (let t = 0; t < 32; t++) {
        const px = Math.round(sx + r * Math.cos(t * Math.PI / 16)), py = Math.round(sy + r * Math.sin(t * Math.PI / 16));
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const cid = comp[py * W + px]; if (cid < 0) continue;
        if (sizes[cid] > maxA || sizes[cid] < minA) continue;
        if (best < 0 || sizes[cid] > sizes[best]) best = cid;
      }
      if (best >= 0 && owner[best] != null) report.push('CONFLICT ' + lot + ' with ' + CFG.seeds[owner[best]][0]);
      if (best >= 0) owner[best] = li; else report.push('NOSEED ' + lot);
      report.push(lot + ':' + (best >= 0 ? sizes[best] : 0));
    });
    // etiquetas iniciales
    const lab = new Int16Array(N).fill(-1);
    for (let i = 0; i < N; i++) if (comp[i] >= 0 && owner[comp[i]] != null) lab[i] = owner[comp[i]];
    // crecimiento: hacia líneas (hasta 'grow' px) y huecos pequeños (texto, achurados)
    const small = new Uint8Array(sizes.length); sizes.forEach((s, k) => small[k] = (owner[k] == null && s < CFG.holeMax) ? 1 : 0);
    const dist = new Uint16Array(N).fill(65535); let q = [];
    for (let i = 0; i < N; i++) if (lab[i] >= 0) { dist[i] = 0; q.push(i); }
    while (q.length) { const nq = [];
      for (const k of q) { const kx = k % W, ky = (k / W) | 0;
        const nb = [kx > 0 ? k-1 : -1, kx < W-1 ? k+1 : -1, ky > 0 ? k-W : -1, ky < H-1 ? k+W : -1];
        for (const m of nb) { if (m < 0 || lab[m] >= 0 || out[m]) continue;
          let nd;
          if (comp[m] >= 0) { if (!small[comp[m]]) continue; nd = 0; }
          else { nd = dist[k] + 1; if (nd > CFG.grow) continue; }
          lab[m] = lab[k]; dist[m] = nd; nq.push(m); } }
      q = nq; }
    // zonas extra asignadas a mano (polígonos) — solo píxeles del predio sin dueño
    (CFG.fills || []).forEach(([lot, poly]) => {
      const li = CFG.seeds.findIndex(sd => sd[0] === lot); if (li < 0) return;
      const pc = document.createElement('canvas'); pc.width = W; pc.height = H; const g = pc.getContext('2d');
      g.beginPath(); poly.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill();
      const pd = g.getImageData(0, 0, W, H).data; let n = 0;
      // componentes que caen casi enteras dentro del polígono también cuentan
      const inC = new Int32Array(sizes.length); for (let i = 0; i < N; i++) if (comp[i] >= 0 && pd[i*4+3] > 127) inC[comp[i]]++;
      const okC = new Uint8Array(sizes.length); for (let k = 0; k < sizes.length; k++) okC[k] = (owner[k] == null && inC[k] > sizes[k] * 0.9) ? 1 : 0;
      for (let i = 0; i < N; i++) if (comp[i] >= 0 && okC[comp[i]] && lab[i] < 0) { lab[i] = li; n++; }
      for (let i = 0; i < N; i++) if (pd[i*4+3] > 127 && !out[i] && lab[i] < 0 && (comp[i] < 0 || small[comp[i]])) { lab[i] = li; n++; }
      report.push('fill ' + lot + ':' + n);
    });
    const cnt = {}; for (let i = 0; i < N; i++) if (lab[i] >= 0) cnt[lab[i]] = (cnt[lab[i]] || 0) + 1;
    report.push('TOTALS ' + Object.keys(cnt).map(k => CFG.seeds[k][0] + '=' + cnt[k]).join(' '));
    // salida: R = índice de lote + 1
    const o = x.createImageData(W, H), dbg = x.createImageData(W, H);
    const pal = i => [(i * 97) % 255, (i * 57 + 80) % 255, (i * 151 + 40) % 255];
    for (let i = 0; i < N; i++) { const l = lab[i];
      if (l >= 0) { o.data[i*4] = l + 1; o.data[i*4+3] = 255; const pc = pal(l);
        dbg.data[i*4] = (d[i*4] + pc[0]) / 2; dbg.data[i*4+1] = (d[i*4+1] + pc[1]) / 2; dbg.data[i*4+2] = (d[i*4+2] + pc[2]) / 2; dbg.data[i*4+3] = 255; }
      else { dbg.data[i*4] = d[i*4] * .35; dbg.data[i*4+1] = d[i*4+1] * .35; dbg.data[i*4+2] = d[i*4+2] * .35; dbg.data[i*4+3] = 255; } }
    x.putImageData(o, 0, 0); const lbl = c.toDataURL('image/png');
    x.putImageData(dbg, 0, 0); x.font = 'bold 15px sans-serif';
    CFG.seeds.forEach(([lot, sx, sy]) => { x.fillStyle = '#f00'; x.fillRect(sx-3, sy-3, 6, 6); x.fillStyle = '#ff0'; x.fillText(lot, sx + 5, sy - 5); });
    return { lbl, dbg: c.toDataURL('image/png'), report };
  }, CFG);
  fs.writeFileSync(CFG.file + '-lbl.png', Buffer.from(out.lbl.split(',')[1], 'base64'));
  fs.writeFileSync(CFG.file + '-dbg.png', Buffer.from(out.dbg.split(',')[1], 'base64'));
  console.log(out.report.join(' '));
  await b.close();
})();
