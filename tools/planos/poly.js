const { chromium } = require('playwright'); const fs = require('fs');
const CFG = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8899/assets/img/lotes/' + CFG.file + '.webp');
  const out = await p.evaluate((CFG) => {
    const im = document.images[0], W = im.naturalWidth, H = im.naturalHeight;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data, N = W * H;
    const lab = new Int16Array(N).fill(-1), rep = [];
    CFG.polys.forEach(([lot, poly], li) => {
      const pc = document.createElement('canvas'); pc.width = W; pc.height = H; const g = pc.getContext('2d');
      g.beginPath(); poly.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill();
      const pd = g.getImageData(0, 0, W, H).data; let n = 0;
      for (let i = 0; i < N; i++) if (pd[i*4+3] > 127 && d[i*4+3] > 200) { lab[i] = li; n++; }
      rep.push(lot + '=' + n);
    });
    const o = x.createImageData(W, H), dbg = x.createImageData(W, H);
    const pal = i => [(i * 97) % 255, (i * 57 + 80) % 255, (i * 151 + 40) % 255];
    for (let i = 0; i < N; i++) { const l = lab[i];
      if (l >= 0) { o.data[i*4] = l + 1; o.data[i*4+3] = 255; const pc = pal(l);
        for (let k = 0; k < 3; k++) dbg.data[i*4+k] = (d[i*4+k] + pc[k]) / 2; dbg.data[i*4+3] = 255; }
      else { for (let k = 0; k < 3; k++) dbg.data[i*4+k] = d[i*4+k] * .4; dbg.data[i*4+3] = 255; } }
    x.putImageData(o, 0, 0); const lbl = c.toDataURL('image/png'); x.putImageData(dbg, 0, 0);
    return { lbl, dbg: c.toDataURL('image/png'), rep };
  }, CFG);
  fs.writeFileSync(CFG.file + '-lbl.png', Buffer.from(out.lbl.split(',')[1], 'base64'));
  fs.writeFileSync(CFG.file + '-dbg.png', Buffer.from(out.dbg.split(',')[1], 'base64'));
  console.log(out.rep.join(' ')); await b.close(); })();
