// Marek Odrobina – web B „Kondice“. Vanilla JS, bez knihoven.
document.documentElement.classList.add('js');
var klid = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Formulář: demo režim neodesílá nic, ostrý režim posílá na endpoint ze site.json ----------
(function () {
  document.querySelectorAll('form.formular').forEach(function (f) {
    var stav = f.querySelector('.formular-stav');
    f.addEventListener('submit', function (e) {
      var endpoint = f.getAttribute('data-endpoint');
      var demo = f.getAttribute('data-demo') === '1';
      var p = f.querySelector('input.past, .past input'); if (p && p.value) { e.preventDefault(); return; }   // robot
      if (demo || !endpoint) {
        e.preventDefault();
        stav.textContent = 'Ukázka formuláře: nic se neodesílá. Po spuštění webu bude zpráva doručena Markovi na e-mail.'; stav.className = 'formular-stav je-ok';
        return;
      }
      e.preventDefault();
      stav.textContent = 'Odesílám…';
      fetch(endpoint, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); f.reset(); stav.textContent = 'Děkujeme, zpráva byla odeslána.'; })
        .catch(function () { stav.textContent = 'Odeslání se nepodařilo. Napište prosím e-mailem.'; });
    });
  });
})();

// ---------- Hlavička: scroll stav, dropdowny, burger ----------
(function () {
  var h = document.querySelector('[data-hlavicka]');
  if (!h) return;
  var naScroll = function () { h.classList.toggle('je-scroll', window.scrollY > 40); };
  naScroll();
  window.addEventListener('scroll', naScroll, { passive: true });

  document.querySelectorAll('.menu__sipka').forEach(function (b) {
    var li = b.closest('.ma-pod');
    b.addEventListener('click', function () {
      var otevrit = b.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('.ma-pod.je-otevrena').forEach(function (x) { x.classList.remove('je-otevrena'); x.querySelector('.menu__sipka').setAttribute('aria-expanded', 'false'); });
      li.classList.toggle('je-otevrena', otevrit);
      b.setAttribute('aria-expanded', otevrit ? 'true' : 'false');
    });
    li.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { li.classList.remove('je-otevrena'); b.setAttribute('aria-expanded', 'false'); b.focus(); }
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.ma-pod')) document.querySelectorAll('.ma-pod.je-otevrena').forEach(function (x) { x.classList.remove('je-otevrena'); x.querySelector('.menu__sipka').setAttribute('aria-expanded', 'false'); });
  });

  var burger = document.querySelector('[data-burger]');
  var panel = document.querySelector('[data-panel]');
  if (!burger || !panel) return;
  var zavrit = function () {
    burger.setAttribute('aria-expanded', 'false'); panel.hidden = true;
    h.classList.remove('je-otevrena'); document.body.style.overflow = '';
  };
  burger.addEventListener('click', function () {
    var otevrit = burger.getAttribute('aria-expanded') !== 'true';
    if (!otevrit) return zavrit();
    burger.setAttribute('aria-expanded', 'true'); panel.hidden = false;
    h.classList.add('je-otevrena'); document.body.style.overflow = 'hidden';
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { zavrit(); burger.focus(); } });
  panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', zavrit); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1100 && !panel.hidden) zavrit(); });
})();

// ---------- Reveal a linky perem ----------
(function () {
  var cile = document.querySelectorAll(
    '.sekce__hlava, .cesta, .zalozky, .kalk, .kniha__text, .kniha__foto, .marek__text, .clanek-radek, .bok-blok, ' +
    '.reference__polozka, .newsletter__in > *, .zaver__text, .uvod .obal > *, .otazky li, .rozcestnik li, .pribeh__kus, ' +
    '.stahni, .video-karta, .kroky li, .zdarma, .kniha__prinosy, [data-reveal]'
  );
  var linky = document.querySelectorAll('.linka');
  if (klid || !('IntersectionObserver' in window)) {
    linky.forEach(function (l) { l.classList.add('je-videt'); });
    return;
  }
  cile.forEach(function (el, i) {
    if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92) el.classList.add('je-videt');
  });
  var io = new IntersectionObserver(function (zaznamy) {
    zaznamy.forEach(function (z) { if (z.isIntersecting) { z.target.classList.add('je-videt'); io.unobserve(z.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  cile.forEach(function (el) { if (!el.classList.contains('je-videt')) io.observe(el); });
  linky.forEach(function (l) { io.observe(l); });
})();

// ---------- Test finančního zdraví (firmy / jednotlivci) ----------
(function () {
  document.querySelectorAll('[data-test]').forEach(function (t) {
    var vysledky = JSON.parse(t.querySelector('[data-vysledky]').textContent);
    var postup = t.querySelector('[data-postup]');
    var sady = t.querySelectorAll('[data-sada]');
    var aktivni = null;
    var ovladace = {};
    sady.forEach(function (f) {
      var otazky = f.querySelectorAll('[data-otazka]');
      var n = otazky.length, i = 0;
      var pruh = f.querySelector('[data-pruh]');
      var zpet = f.querySelector('[data-zpet]'), vysl = f.querySelector('[data-vysledek]');
      var popis = function () { postup.textContent = i < n ? 'Otázka ' + (i + 1) + ' z ' + n : 'Hotovo – váš výsledek'; };
      var ukaz = function (k, fokus) {
        i = k;
        otazky.forEach(function (o, j) { o.hidden = j !== k; });
        vysl.hidden = k < n;
        zpet.hidden = k === 0 || k >= n;
        pruh.style.width = (Math.min(k, n) / n * 100) + '%';
        popis();
        if (k >= n) {
          var skore = 0;
          otazky.forEach(function (o) { var c = o.querySelector('input:checked'); if (c) skore += +c.value; });
          var v = vysledky[0];
          vysledky.forEach(function (x) { if (skore >= x.od) v = x; });
          vysl.querySelector('[data-skore-nazev]').textContent = v.nazev;
          vysl.querySelector('[data-skore-text]').textContent = v.text;
          vysl.focus({ preventScroll: true });
        } else if (fokus) {
          var prvni = otazky[k].querySelector('input:checked') || otazky[k].querySelector('input');
          if (prvni) prvni.focus({ preventScroll: true });
        }
      };
      otazky.forEach(function (o, j) {
        o.querySelectorAll('input').forEach(function (inp) {
          inp.addEventListener('change', function () { setTimeout(function () { ukaz(j + 1, true); }, klid ? 0 : 260); });
        });
      });
      zpet.addEventListener('click', function () { ukaz(Math.max(0, i - 1), true); });
      f.querySelector('[data-znovu]').addEventListener('click', function () { f.reset(); ukaz(0, true); });
      f.addEventListener('submit', function (e) { e.preventDefault(); });
      ovladace[f.getAttribute('data-sada')] = popis;
      if (!f.hidden && !aktivni) aktivni = popis;
    });
    t.querySelectorAll('input[name$="-sada"]').forEach(function (r) {
      r.addEventListener('change', function () {
        sady.forEach(function (s) { s.hidden = s.getAttribute('data-sada') !== r.value; });
        if (ovladace[r.value]) ovladace[r.value]();
      });
    });
  });
})();

// ---------- Cashflow kalkulačka ----------
(function () {
  var kc = function (x) { return Math.round(x).toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč'; };
  var cislo = function (s) { var v = parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(',', '.')); return isFinite(v) ? v : 0; };
  var zkratka = function (x) {
    var a = Math.abs(x), z = x < 0 ? '−' : '';
    if (a >= 1e6) return z + (a / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) + ' mil.';
    if (a >= 1e3) return z + Math.round(a / 1e3) + ' tis.';
    return z + Math.round(a);
  };
  var NS = 'http://www.w3.org/2000/svg';
  var X0 = 40, X1 = 590, Y0 = 20, Y1 = 230;

  document.querySelectorAll('[data-kalk]').forEach(function (k) {
    var f = k.querySelector('form');
    var out = function (n) { return k.querySelector('[data-out="' + n + '"]'); };
    var svg = k.querySelector('[data-graf]');
    var krivka = svg.querySelector('[data-krivka]'), lepsi = svg.querySelector('[data-lepsi]');
    var mrizka = svg.querySelector('[data-mrizka]'), osa = svg.querySelector('[data-osa]'), nula = svg.querySelector('[data-nula]');
    var verdikt = k.querySelector('[data-verdikt]');
    var range = f.querySelector('input[type=range]');
    var prvni = true, casovac;

    var prepocet = function () {
      var zust = cislo(f.zustatek.value), prijmy = cislo(f.prijmy.value), vydaje = cislo(f.vydaje.value);
      var splatnost = Math.max(0, Math.min(180, cislo(f.splatnost.value)));
      var pozde = (+range.value) / 100;
      range.style.setProperty('--p', (range.value / range.max * 100) + '%');
      out('pozde').textContent = range.value + ' %';

      var cf = prijmy - vydaje;
      var pohl = prijmy * splatnost / 30 + prijmy * pozde;
      var rezerva = vydaje > 0 ? zust / vydaje : 0;
      out('cf').textContent = kc(cf);
      out('cf').classList.toggle('je-minus', cf < 0);
      out('pohl').textContent = kc(pohl);
      k.querySelectorAll('[data-polstar] span i').forEach(function (el, ix) {
        el.style.width = (Math.max(0, Math.min(1, rezerva - ix)) * 100) + '%';
      });
      var pl = k.querySelector('[data-polstar]'); if (pl) pl.classList.toggle('je-malo', rezerva < 3);
      out('rezerva').textContent = (rezerva < 10 ? rezerva.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : Math.round(rezerva)) + ' ' + (rezerva >= 1 && rezerva < 1.5 ? 'měsíc' : rezerva >= 1.5 && rezerva < 4.5 ? 'měsíce' : rezerva < 1 ? 'měsíce' : 'měsíců');

      // Křivka dnes: pozdní platby = každý měsíc přijde jen (1 − pozde) tržeb z aktuálního měsíce + pozdní z minulého.
      // Rozdíl oproti „ideálu“ je trvale vázaný kapitál (pohledávky), který se v prvním měsíci propíše do zůstatku.
      var dnes = [zust], ideal = [zust];
      var uvolni = prijmy * Math.max(0, splatnost - 14) / 30 + prijmy * pozde; // peníze, které by se uvolnily
      for (var m = 1; m <= 12; m++) {
        var vypadek = m === 1 ? prijmy * pozde : 0;            // první měsíc chybí pozdní platby
        dnes.push(dnes[m - 1] + cf - vypadek);
        var navic = m === 1 ? uvolni * 0.6 : m === 2 ? uvolni * 0.4 : 0;  // zkrácení splatnosti se projeví do 2 měsíců
        ideal.push(ideal[m - 1] + cf + navic);
      }
      kresli(dnes, ideal);

      var dojde = -1;
      for (var j = 1; j <= 12; j++) if (dnes[j] < 0) { dojde = j; break; }
      if (dojde > 0) {
        verdikt.textContent = 'Pozor: při tomhle tempu vám peníze na účtu dojdou zhruba v ' + dojde + '. měsíci. Kratší splatnost a důslednější vymáhání by vám uvolnily asi ' + kc(uvolni) + '.';
      } else if (cf < 0) {
        verdikt.textContent = 'Účet zatím vydrží, ale každý měsíc ubývá ' + kc(-cf) + '. Rezerva vám kupuje čas, ne řešení.';
      } else {
        verdikt.textContent = 'Za rok budete mít na účtu asi ' + kc(dnes[12]) + '. Kdyby odběratelé platili do 14 dní a včas, bylo by to o ' + kc(ideal[12] - dnes[12]) + ' víc.';
      }
    };

    var kresli = function (a, b) {
      var vse = a.concat(b, [0]);
      var min = Math.min.apply(null, vse), max = Math.max.apply(null, vse);
      if (max === min) max = min + 1;
      var rozp = max - min, pad = rozp * 0.08;
      min -= pad; max += pad;
      var y = function (v) { return Y1 - (v - min) / (max - min) * (Y1 - Y0); };
      var x = function (i) { return X0 + i / 12 * (X1 - X0); };
      var cesta = function (arr) {
        var d = 'M' + x(0).toFixed(1) + ' ' + y(arr[0]).toFixed(1);
        for (var i = 1; i < arr.length; i++) {
          var cx = (x(i - 1) + x(i)) / 2;
          d += ' C' + cx.toFixed(1) + ' ' + y(arr[i - 1]).toFixed(1) + ' ' + cx.toFixed(1) + ' ' + y(arr[i]).toFixed(1) + ' ' + x(i).toFixed(1) + ' ' + y(arr[i]).toFixed(1);
        }
        return d;
      };
      krivka.setAttribute('d', cesta(a));
      lepsi.setAttribute('d', cesta(b));
      var y0 = y(0).toFixed(1);
      nula.setAttribute('y1', y0); nula.setAttribute('y2', y0);
      nula.style.display = min < 0 ? '' : 'none';

      // mřížka + popisky osy Y (4 linky) a X (měsíce)
      mrizka.textContent = ''; osa.textContent = '';
      for (var g = 0; g <= 3; g++) {
        var hodnota = min + (max - min) * g / 3, yy = y(hodnota);
        var l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', X0); l.setAttribute('x2', X1); l.setAttribute('y1', yy); l.setAttribute('y2', yy);
        mrizka.appendChild(l);
        var t = document.createElementNS(NS, 'text');
        t.setAttribute('x', X0 - 8); t.setAttribute('y', yy + 4); t.setAttribute('text-anchor', 'end');
        t.textContent = zkratka(hodnota);
        osa.appendChild(t);
      }
      [0, 3, 6, 9, 12].forEach(function (m) {
        var t = document.createElementNS(NS, 'text');
        t.setAttribute('x', x(m)); t.setAttribute('y', 252); t.setAttribute('text-anchor', m === 0 ? 'start' : m === 12 ? 'end' : 'middle');
        t.textContent = m === 0 ? 'dnes' : m + '. měsíc';
        osa.appendChild(t);
      });

      if (prvni && !klid && 'IntersectionObserver' in window) {
        prvni = false;
        var fig = svg.closest('.kalk__graf');
        var io = new IntersectionObserver(function (z) {
          if (z[0].isIntersecting) { fig.classList.add('je-kresli'); io.disconnect(); }
        }, { threshold: 0.4 });
        krivka.addEventListener('animationend', function () { fig.classList.add('je-hotovo'); fig.classList.remove('je-kresli'); });
        io.observe(fig);
      }
    };

    // Formát čísel při psaní (mezery po tisících)
    f.querySelectorAll('input[inputmode=numeric]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        clearTimeout(casovac); casovac = setTimeout(prepocet, 120);
      });
      inp.addEventListener('blur', function () {
        var v = cislo(inp.value);
        inp.value = inp.name === 'splatnost' ? String(Math.round(v)) : Math.round(v).toLocaleString('cs-CZ').replace(/\s/g, ' ');
        prepocet();
      });
    });
    range.addEventListener('input', prepocet);
    f.addEventListener('submit', function (e) { e.preventDefault(); prepocet(); });
    prepocet();
  });
})();

// ---------- Záložky služeb ----------
(function () {
  document.querySelectorAll('[data-zalozky]').forEach(function (z) {
    var tlac = Array.prototype.slice.call(z.querySelectorAll('[role=tab]'));
    var vyber = function (b, fokus) {
      tlac.forEach(function (x) {
        var ano = x === b;
        x.setAttribute('aria-selected', ano ? 'true' : 'false');
        x.tabIndex = ano ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !ano;
      });
      if (fokus) b.focus();
    };
    tlac.forEach(function (b, i) {
      b.addEventListener('click', function () { vyber(b); });
      b.addEventListener('keydown', function (e) {
        var c = null;
        if (e.key === 'ArrowRight') c = tlac[(i + 1) % tlac.length];
        else if (e.key === 'ArrowLeft') c = tlac[(i - 1 + tlac.length) % tlac.length];
        else if (e.key === 'Home') c = tlac[0];
        else if (e.key === 'End') c = tlac[tlac.length - 1];
        if (c) { e.preventDefault(); vyber(c, true); }
      });
    });
  });
})();

// ---------- Nákup knihy (ukázka) ----------
(function () {
  document.querySelectorAll('[data-nakup]').forEach(function (f) {
    var btn = f.querySelector('[data-cena-btn]'), hl = f.querySelector('[data-hlaska]');
    f.querySelectorAll('input[name=format]').forEach(function (r) {
      r.addEventListener('change', function () { btn.textContent = r.getAttribute('data-cena'); hl.hidden = true; });
    });
    f.addEventListener('submit', function (e) { e.preventDefault(); hl.hidden = false; });
  });
})();

// ---------- Ukázkové e-mailové formuláře ----------
(function () {
  document.querySelectorAll('[data-demo-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var past = f.querySelector('input.past, .past input');
      if (past && past.value) return;
      var em = f.querySelector('input[type=email]');
      var hl = f.querySelector('[data-hlaska]');
      if (em && !em.checkValidity()) { em.reportValidity(); return; }
      if (hl) hl.hidden = false;
    });
  });
})();

// ---------- Filtry (blog, videa) ----------
(function () {
  document.querySelectorAll('[data-filtry]').forEach(function (box) {
    var cil = document.querySelector(box.getAttribute('data-filtry'));
    if (!cil) return;
    var tlacitka = box.querySelectorAll('[data-filtr]');
    tlacitka.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-filtr');
        tlacitka.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        cil.querySelectorAll('[data-tema]').forEach(function (el) {
          el.classList.toggle('je-skryty', t !== 'vse' && el.getAttribute('data-tema') !== t);
        });
      });
    });
  });
})();

// ---------- Videa: přehrát na místě (youtube-nocookie) ----------
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-video]');
    if (!a || a.classList.contains('hraje')) return;
    e.preventDefault();
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-video') + '?autoplay=1&rel=0';
    f.title = a.getAttribute('aria-label') || 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    a.classList.add('hraje');
    a.appendChild(f);
    a.removeAttribute('href');
    f.focus();
  });
})();
