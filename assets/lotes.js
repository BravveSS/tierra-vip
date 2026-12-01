/* TIERRA — Mapa de lotes interactivo (data-driven, datos reales por proyecto) */
(function(){
  'use strict';
  // estado: 'vendido' | 'lofts' | número = precio MXN (disponible)
  // mapa: PNG "de etiquetas" del plano — cada píxel guarda en el canal rojo el
  // número de orden del lote (1 = primer lote de la lista). Así el plano se
  // colorea solo con el estado de esta lista: si un lote se vende, basta con
  // cambiarlo aquí. Se genera con tools/planos (ver README ahí).
  const LOTES = {
    azimut: {
      nombre:'Azimut', wa:'529581087977', plano:'assets/img/lotes/azimut.webp', mapa:'assets/img/lotes/azimut-lotes.png?v=1',
      nota:'Precios en pesos mexicanos (MXN), pago de contado.',
      lotes:[
        {n:1,m2:1333,e:'vendido'},{n:2,m2:681,e:'lofts'},{n:3,m2:487,e:'vendido'},
        {n:4,m2:670,e:'vendido'},{n:5,m2:487,e:'vendido'},{n:6,m2:477,e:'vendido'},
        {n:7,m2:617,e:'vendido'},{n:8,m2:683,e:956200},{n:9,m2:611,e:855680},
        {n:10,m2:533,e:'vendido'},{n:11,m2:754,e:'vendido'},{n:12,m2:771,e:1079330},
        {n:13,m2:1299,e:1558620},{n:14,m2:1234,e:1481100},{n:15,m2:639,e:766380},
        {n:16,m2:784,e:941160},{n:17,m2:797,e:956400},{n:18,m2:601,e:721200},{n:19,m2:422,e:506280}
      ]
    },
    nabani: {
      nombre:'Nabani', wa:'529581087977', plano:'assets/img/lotes/nabani.webp', mapa:'assets/img/lotes/nabani-lotes.png?v=1',
      nota:'Precios en pesos mexicanos (MXN). Zona de departamentos (Etapa 2) y Beach Club.',
      lotes:[
        {n:'L1',m2:259,e:'vendido'},{n:'L2',m2:250,e:'vendido'},{n:'L3',m2:241,e:'vendido'},
        {n:'L4',m2:257,e:514000},{n:'L5',m2:299,e:598000},{n:'L6',m2:307,e:'vendido'},
        {n:'L7',m2:299,e:'vendido'},{n:'L8',m2:277,e:'vendido'},{n:'L9',m2:426,e:852000},
        {n:'L10',m2:415,e:830000},{n:'L11',m2:418,e:'vendido'},{n:'L12',m2:418,e:'vendido'},
        {n:'L13',m2:406,e:902222},{n:'L14',m2:474,e:1053333},{n:'L15',m2:481,e:1068889},
        {n:'L16',m2:488,e:1084444},{n:'L17',m2:685,e:'vendido'},{n:'L18',m2:675,e:1500000},
        {n:'L19',m2:788,e:1751111},{n:'L20',m2:598,e:1129556},{n:'L21',m2:468,e:884000},
        {n:'L22',m2:598,e:1129556},{n:'L23',m2:778,e:1469556},{n:'L24',m2:726,e:1371333},
        {n:'L25',m2:804,e:1518667},{n:'L26',m2:449,e:997778},{n:'L27',m2:449,e:997778},
        {n:'L28',m2:449,e:997778},{n:'L29',m2:309,e:'vendido'},{n:'L30',m2:226,e:502222},
        {n:'L31',m2:247,e:590056},{n:'L32',m2:241,e:575722},{n:'L33',m2:241,e:575722},{n:'L34',m2:288,e:688000}
      ]
    },
    aldea: {
      nombre:'Aldea Tao', wa:'529581087977', plano:'assets/img/lotes/aldea-tao.webp', mapa:'assets/img/lotes/aldea-tao-lotes.png?v=1',
      nota:'Precios en pesos mexicanos (MXN). Lotes con vista al Océano Pacífico.',
      lotes:[
        {n:1,m2:1000,e:'vendido'},{n:2,m2:1000,e:1760000},{n:3,m2:1000,e:1760000},
        {n:4,m2:1000,e:'vendido'},{n:5,m2:1000,e:'vendido'},{n:6,m2:1000,e:'vendido'},
        {n:7,m2:1000,e:'vendido'},{n:8,m2:1187,e:1827980},{n:9,m2:1985,e:3494286},
        {n:10,m2:955,e:'vendido'},{n:11,m2:500,e:'vendido'},{n:12,m2:500,e:687500},
        {n:13,m2:500,e:687500},{n:14,m2:500,e:550000},{n:15,m2:500,e:687500},
        {n:16,m2:500,e:687500},{n:17,m2:500,e:687500},{n:18,m2:500,e:550000},
        {n:19,m2:500,e:550000},{n:20,m2:500,e:550000},{n:21,m2:500,e:550000},
        {n:22,m2:500,e:880000},{n:23,m2:500,e:880000},{n:24,m2:500,e:880000},
        {n:25,m2:500,e:880000},{n:26,m2:500,e:687500},{n:27,m2:500,e:687500},
        {n:28,m2:500,e:687500},{n:29,m2:500,e:687500},{n:30,m2:426,e:585558},
        {n:31,m2:500,e:687500},{n:32,m2:500,e:687500}
      ]
    }
  };

  // Para otras páginas que muestran resúmenes del inventario (inversionistas):
  // así toda cifra pública sale de esta única lista.
  window.TIERRA_LOTES = LOTES;

  const EN = () => window.__LANG === 'en';
  const fmt = n => '$' + Math.round(n).toLocaleString('es-MX');
  const T = (es,en) => EN() ? en : es;

  document.querySelectorAll('[data-lotes]').forEach(host => {
    const data = LOTES[host.dataset.lotes];
    if (!data) return;
    const total = data.lotes.length;
    const libres = data.lotes.filter(l => typeof l.e === 'number');
    const disp = libres.length;
    const precios = libres.map(l => l.e);
    const porM2 = libres.map(l => l.e / l.m2);

    const wrap = document.createElement('div');
    wrap.className = 'lt';

    // resumen + filtro
    const head = document.createElement('div'); head.className = 'lt-head';
    // El resumen incluye el precio de entrada: es lo primero que busca quien llega
    // desde Google ("terrenos en Mazunte precio") y evita que tenga que sumar solo.
    head.innerHTML = '<div class="lt-sum"><b>' + disp + '</b> ' + T('lotes disponibles de','lots available of') + ' ' + total
      + (disp ? '<span class="lt-desde">' + T('desde','from') + ' <b>' + fmt(Math.min.apply(null, precios)) + ' MXN</b>'
                + ' · ' + fmt(Math.min.apply(null, porM2)) + '/m²</span>' : '') + '</div>';
    const filt = document.createElement('div'); filt.className = 'lt-filt';
    const bAll = document.createElement('button'); bAll.textContent = T('Todos','All'); bAll.className = 'on';
    const bDisp = document.createElement('button'); bDisp.textContent = T('Disponibles','Available');
    filt.append(bAll, bDisp); head.appendChild(filt);
    wrap.appendChild(head);

    // plano (si existe la imagen; si no, se oculta) + capa de colores por estado
    if (data.plano){
      const fig = document.createElement('figure'); fig.className = 'lt-plano';
      const img = document.createElement('img');
      img.src = data.plano; img.alt = T('Mapa de lotes de ','Lot map of ') + data.nombre; img.loading = 'lazy';
      img.onerror = () => fig.remove();
      fig.appendChild(img); wrap.appendChild(fig);
      if (data.mapa) colorear(fig, data);
    }

    // leyenda
    const leg = document.createElement('div'); leg.className = 'lt-leg';
    leg.innerHTML = '<span><i class="d-disp"></i> ' + T('Disponible','Available') + '</span>'
      + '<span><i class="d-sold"></i> ' + T('Vendido','Sold') + '</span>'
      + (data.lotes.some(l => l.e === 'lofts') ? '<span><i class="d-loft"></i> Lofts</span>' : '');
    wrap.appendChild(leg);

    // grid de lotes
    const grid = document.createElement('div'); grid.className = 'lt-grid';
    data.lotes.forEach(l => {
      const av = typeof l.e === 'number';
      const cell = document.createElement(av ? 'button' : 'div');
      cell.className = 'lt-cell ' + (av ? 'av' : (l.e === 'lofts' ? 'loft' : 'sold'));
      const estado = av ? fmt(l.e) : (l.e === 'lofts' ? 'Lofts' : T('Vendido','Sold'));
      cell.innerHTML = '<span class="lt-n">' + l.n + '</span><span class="lt-m">' + l.m2 + ' m²</span><span class="lt-p">' + estado + '</span>';
      if (av){
        cell.addEventListener('click', () => {
          const msg = T('Hola, me interesa el Lote ' + l.n + ' de ' + data.nombre + ' (' + l.m2 + ' m², ' + fmt(l.e) + ' MXN). ¿Me comparten más información?',
                        'Hi, I am interested in Lot ' + l.n + ' at ' + data.nombre + ' (' + l.m2 + ' m², ' + fmt(l.e) + ' MXN). Could you share more info?');
          window.open('https://wa.me/' + data.wa + '?text=' + encodeURIComponent(msg), '_blank');
        });
      }
      grid.appendChild(cell);
    });
    wrap.appendChild(grid);

    if (data.nota){
      const nota = document.createElement('p'); nota.className = 'lt-nota'; nota.textContent = data.nota;
      wrap.appendChild(nota);
    }

    // filtro disponibles/todos
    const apply = only => {
      grid.querySelectorAll('.lt-cell').forEach((c,i) => {
        c.style.display = (only && !c.classList.contains('av')) ? 'none' : '';
      });
      bDisp.classList.toggle('on', only); bAll.classList.toggle('on', !only);
    };
    bAll.addEventListener('click', () => apply(false));
    bDisp.addEventListener('click', () => apply(true));

    host.appendChild(wrap);
    // El host nace vacío (altura 0) y el IntersectionObserver de .reveal nunca
    // dispara sobre elementos sin área → el mapa quedaba invisible. Se revela solo.
    host.classList.add('in');

    // Los datos estructurados de la página traen los precios escritos a mano para
    // que un buscador que no ejecute JS los lea igual. Aquí los recalculamos desde
    // esta misma lista: si Tomás vende un lote y solo edita este archivo, el
    // AggregateOffer se corrige solo y nunca queda un precio viejo publicado.
    sincronizarLD(disp, precios);
  });

  // ── Plano coloreado ──
  const COL = { av:[46,184,92,.42], sold:[220,38,30,.72], loft:[52,140,214,.55] };
  const tipo = l => typeof l.e === 'number' ? 'av' : (l.e === 'lofts' ? 'loft' : 'sold');
  function colorear(fig, data){
    const lbl = new Image();
    lbl.onload = () => {
      const W = lbl.naturalWidth, H = lbl.naturalHeight;
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
      const tx = tmp.getContext('2d', { willReadFrequently: true });
      let ids;
      try { tx.drawImage(lbl, 0, 0); ids = tx.getImageData(0, 0, W, H).data; } catch (_e) { return; }
      const lotOf = new Uint8Array(W * H);
      for (let i = 0; i < lotOf.length; i++) if (ids[i*4+3] > 200) lotOf[i] = ids[i*4];
      const cv = document.createElement('canvas'); cv.className = 'lt-capa'; cv.width = W; cv.height = H;
      cv.setAttribute('aria-hidden', 'true');
      const cx = cv.getContext('2d'), out = cx.createImageData(W, H);
      let hot = 0;
      const pintar = () => {
        const o = out.data;
        for (let i = 0; i < lotOf.length; i++) {
          const k = lotOf[i]; if (!k) { o[i*4+3] = 0; continue; }
          const l = data.lotes[k - 1]; if (!l) { o[i*4+3] = 0; continue; }
          const c = COL[tipo(l)];
          o[i*4] = c[0]; o[i*4+1] = c[1]; o[i*4+2] = c[2];
          o[i*4+3] = Math.round(255 * (k === hot ? Math.min(c[3] + .25, .9) : c[3]));
        }
        cx.putImageData(out, 0, 0);
      };
      pintar(); fig.appendChild(cv); fig.classList.add('con-capa');

      // tooltip: pasar el ratón o tocar un lote muestra sus datos
      const tip = document.createElement('div'); tip.className = 'lt-tip'; fig.appendChild(tip);
      const lotEn = ev => {
        const r = cv.getBoundingClientRect();
        const x = Math.floor((ev.clientX - r.left) / r.width * W), y = Math.floor((ev.clientY - r.top) / r.height * H);
        if (x < 0 || y < 0 || x >= W || y >= H) return 0;
        return lotOf[y * W + x];
      };
      const mostrar = (k, ev) => {
        if (k !== hot) { hot = k; pintar(); }
        const l = k && data.lotes[k - 1];
        if (!l) { tip.classList.remove('on'); cv.style.cursor = ''; return; }
        const t = tipo(l);
        tip.innerHTML = '<b>' + T('Lote ','Lot ') + String(l.n).replace(/^L/, '') + '</b> · ' + l.m2 + ' m²<br>'
          + (t === 'av' ? '<span class="av">' + fmt(l.e) + ' MXN</span>' : t === 'loft' ? '<span class="loft">Lofts</span>' : '<span class="sold">' + T('Vendido','Sold') + '</span>');
        const r = fig.getBoundingClientRect();
        let left = ev.clientX - r.left + 14, top = ev.clientY - r.top + 14;
        tip.classList.add('on');
        if (left + tip.offsetWidth > r.width - 6) left = ev.clientX - r.left - tip.offsetWidth - 14;
        if (top + tip.offsetHeight > r.height - 6) top = ev.clientY - r.top - tip.offsetHeight - 14;
        tip.style.left = Math.max(6, left) + 'px'; tip.style.top = Math.max(6, top) + 'px';
        cv.style.cursor = t === 'av' ? 'pointer' : 'default';
      };
      let raf = 0;
      cv.addEventListener('pointermove', ev => {
        if (ev.pointerType !== 'mouse') return;
        cancelAnimationFrame(raf); raf = requestAnimationFrame(() => mostrar(lotEn(ev), ev));
      });
      // En táctil el dedo "sale" tras cada toque: solo el ratón limpia al salir
      cv.addEventListener('pointerleave', ev => { if (ev.pointerType !== 'mouse') return; hot = 0; pintar(); tip.classList.remove('on'); });
      // clic en un lote disponible = mismo WhatsApp que su casilla; en táctil,
      // el primer toque muestra los datos y el segundo abre WhatsApp
      cv.addEventListener('click', ev => {
        const k = lotEn(ev), l = k && data.lotes[k - 1];
        const ya = k && k === hot && tip.classList.contains('on');
        mostrar(k, ev);
        if (!l || tipo(l) !== 'av') return;
        if (ev.pointerType && ev.pointerType !== 'mouse' && !ya) return;
        const msg = T('Hola, me interesa el Lote ' + l.n + ' de ' + data.nombre + ' (' + l.m2 + ' m², ' + fmt(l.e) + ' MXN). ¿Me comparten más información?',
                      'Hi, I am interested in Lot ' + l.n + ' at ' + data.nombre + ' (' + l.m2 + ' m², ' + fmt(l.e) + ' MXN). Could you share more info?');
        window.open('https://wa.me/' + data.wa + '?text=' + encodeURIComponent(msg), '_blank');
      });
    };
    lbl.src = data.mapa;
  }

  function sincronizarLD(disp, precios){
    const tag = document.querySelector('script[type="application/ld+json"][data-lotes-ld]');
    if (!tag || !disp) return;
    try {
      const ld = JSON.parse(tag.textContent);
      const of = ld && ld.offers;
      if (!of || of['@type'] !== 'AggregateOffer') return;
      of.lowPrice = String(Math.round(Math.min.apply(null, precios)));
      of.highPrice = String(Math.round(Math.max.apply(null, precios)));
      of.offerCount = disp;
      tag.textContent = JSON.stringify(ld);
    } catch (_e) { /* si el JSON no se puede leer, se queda el estático */ }
  }
})();
