(() => {
  'use strict';
  const CLE = 'revision-3is-acquis';
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const puce = /^\s*(?:-->|[-–•])\s*/;
  const puceHtml = /^\s*(?:--&gt;|[-–•])\s*/;
  let acquis = {};
  let cible = null;

  try { acquis = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { acquis = {}; }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(acquis)); } catch (e) { /* stockage bloqué : la progression ne sera pas gardée */ } };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nettoyer = t => t.replace(/\s+/g, ' ').replace(/\s*[:.]\s*$/, '').trim();
  const sansAccent = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  /* Un bloc est un titre s'il est un vrai titre Word, une numérotation (I. / 1. / A.),
     un paragraphe entièrement en gras, ou une courte ligne qui finit par « : ». */
  function niveauTitre(el) {
    const t = el.textContent.replace(/\s+/g, ' ').trim();
    if (!t || t.length > 90) return 0;
    const h = /^H([1-6])$/.exec(el.tagName);
    if (h) return Math.min(+h[1], 3);
    if (el.tagName !== 'P' || puce.test(t)) return 0;
    if (t.length <= 60) {
      if (/^[IVX]+\s?[.)]\s*\S/.test(t)) return 1;
      if (/^\d{1,2}\s?[.°)]/.test(t) || /^[A-D]\s?[.°)]\s*\S/.test(t)) return 2;
    }
    const f = el.firstElementChild;
    if (t.length <= 80 && el.children.length === 1 && /^(STRONG|B|EM)$/.test(f.tagName) && f.textContent.trim() === el.textContent.trim()) return 3;
    if (t.length <= 60 && /:$/.test(t)) return 3;
    return 0;
  }

  function decouper(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const blocs = [...doc.body.children].filter(b => b.textContent.trim() || b.tagName === 'TABLE' || b.querySelector('img'));
    const fiches = [];
    let cur = { titre: '', niveau: 1, html: [], txt: [], ul: false, intro: true };
    const clore = () => {
      if (cur.ul) cur.html.push('</ul>');
      if (!cur.intro || cur.html.length) fiches.push(cur);
    };
    const ajouter = b => {
      const p = b.tagName === 'P' && puce.test(b.textContent);
      if (p && !cur.ul) { cur.html.push('<ul>'); cur.ul = true; }
      if (!p && cur.ul) { cur.html.push('</ul>'); cur.ul = false; }
      cur.html.push(p ? '<li>' + b.innerHTML.replace(puceHtml, '') + '</li>' : b.outerHTML);
      cur.txt.push(b.textContent);
    };
    for (const b of blocs) {
      const n = niveauTitre(b);
      if (n) { clore(); cur = { titre: nettoyer(b.textContent), niveau: n, html: [], txt: [], ul: false }; }
      else ajouter(b);
    }
    clore();
    const reels = fiches.filter(f => !f.intro);
    const min = reels.length ? Math.min(...reels.map(f => f.niveau)) : 1;
    return fiches.map((f, i) => ({
      id: i,
      titre: f.intro ? (reels.length ? 'Introduction' : 'Cours complet') : f.titre,
      niveau: f.intro ? 0 : f.niveau - min,
      html: f.html.join(''),
      txt: f.txt.join(' ').replace(/\s+/g, ' ').trim()
    }));
  }

  const cours = COURS.map(c => { const fiches = decouper(c.html); delete c.html; return { ...c, fiches }; });
  const parId = id => cours.find(c => c.id === id);
  const nbFiches = c => c.fiches.filter(f => f.html).length;
  const nbAcquis = c => Object.keys(acquis[c.id] || {}).length;

  const pct = c => nbFiches(c) ? Math.round(100 * nbAcquis(c) / nbFiches(c)) : 0;
  const ligne = c => `<li><div><a href="#${c.id}">${c.partiel ? `<mark>${esc(c.titre)}</mark>` : esc(c.titre)}</a>
    <span class="meta">${nbFiches(c)} fiches, ${nbAcquis(c)} acquises</span><span class="barre" aria-hidden="true"><i style="width:${pct(c)}%"></i></span></div></li>`;

  const partiel = () => `
    <section class="partiel">
      <h2>Au programme du partiel</h2>
      <p class="meta">Neuf matières. Les cours surlignés sont ceux à travailler en priorité.</p>
      <div class="sujets">${SUJETS.map(s => `
        <div class="sujet"><h3><mark>${esc(s)}</mark></h3>
          <ul>${cours.filter(c => c.partiel === s).map(c => `<li><a href="#${c.id}">${esc(c.titre)}</a></li>`).join('')}</ul></div>`).join('')}
      </div>
    </section>`;

  function vueAccueil() {
    app.innerHTML = `
      <section class="hero"><div class="page">
        <h1>Fiches de <mark>révision</mark></h1>
        <p class="chapo">Cours de 3iS Paris classés par matière. Cochez « Acquis » sur une fiche pour suivre votre avancement.</p>
        <p class="meta">Merci à Arthur Simon pour ses fiches.</p>
        <label class="cherche">Rechercher dans tous les cours<input type="search" id="q"></label>
      </div></section>
      <div class="page">
        <div id="res"></div>
        <div id="cats">${partiel()}${CATEGORIES.map(k => `
          <section class="matiere k-${k.id}"><h2>${esc(k.titre)}</h2>
            <ul class="liste">${cours.filter(c => c.cat === k.id).map(ligne).join('')}</ul></section>`).join('')}</div>
      </div>`;
  }

  const ficheHtml = (c, f) => {
    const h = 'h' + Math.min(f.niveau + 2, 4);
    const ok = (acquis[c.id] || {})[f.id];
    return `<section class="fiche${ok ? ' ok' : ''}" id="f${f.id}"><${h}>${esc(f.titre)}</${h}>${f.html
      ? `<div class="corps">${f.html}</div><label class="acq"><input type="checkbox" data-a="${f.id}"${ok ? ' checked' : ''}> Acquis</label>`
      : ''}</section>`;
  };

  function vueCours(c) {
    app.classList.remove('seul');
    const k = CATEGORIES.find(x => x.id === c.cat);
    const liste = cours.filter(x => x.cat === c.cat);
    const i = liste.indexOf(c);
    const lien = (x, avant) => x ? `<a href="#${x.id}">${avant} : ${esc(x.titre)}</a>` : '<span></span>';
    const a = acquis[c.id] || {};
    const ouvert = matchMedia('(min-width:801px)').matches ? ' open' : '';
    app.innerHTML = `
      <div class="page k-${c.cat}"><p class="nav"><a href="#">Toutes les matières</a></p>
      <div class="cols">
        <details class="sommaire"${ouvert}><summary>Sommaire</summary>
          <ul>${c.fiches.map(f => `<li class="n${Math.min(f.niveau, 2)}${a[f.id] ? ' ok' : ''}" data-s="${f.id}"><a href="#" data-f="${f.id}">${esc(f.titre)}</a></li>`).join('')}</ul>
        </details>
        <article>
          ${c.partiel ? `<p class="badge"><mark>Au partiel</mark> ${esc(c.partiel)}</p>` : ''}
          <h1>${esc(c.titre)}</h1>
          <span class="meta">${esc(k.titre)}</span>
          <span class="meta" id="prog"></span>
          <div class="outils">
            <label><input type="checkbox" id="seul"> Masquer les fiches acquises</label>
            <button type="button" id="imp">Imprimer</button>
          </div>
          ${c.fiches.map(f => ficheHtml(c, f)).join('')}
          <nav class="suite">${lien(liste[i - 1], 'Précédent')}${lien(liste[i + 1], 'Suivant')}</nav>
        </article>
      </div></div>`;
    majProg(c);
    suivre();
  }

  let io;
  function suivre() {
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      document.querySelectorAll('.sommaire li.on').forEach(l => l.classList.remove('on'));
      const li = $(`[data-s="${e.target.id.slice(1)}"]`);
      if (li) li.classList.add('on');
    }), { rootMargin: '0px 0px -70% 0px' });
    document.querySelectorAll('.fiche').forEach(f => io.observe(f));
  }

  function majProg(c) {
    $('#prog').textContent = `${nbAcquis(c)} fiches acquises sur ${nbFiches(c)}`;
  }

  function chercher(q) {
    const out = $('#res');
    q = sansAccent(q.trim());
    $('#cats').hidden = q.length >= 2;
    if (q.length < 2) { out.innerHTML = ''; return; }
    const r = [];
    for (const c of cours) for (const f of c.fiches) {
      const t = f.titre + ' ' + f.txt;
      f.n = f.n || sansAccent(t);
      const i = f.n.indexOf(q);
      if (i >= 0) r.push(`<li><div><a href="#${c.id}" data-c="${c.id}" data-f="${f.id}">${esc(c.titre)} : ${esc(f.titre)}</a>
        <span class="meta">…${esc(t.slice(Math.max(0, i - 50), i + 90))}…</span></div></li>`);
    }
    out.innerHTML = r.length ? `<ul class="liste">${r.slice(0, 50).join('')}</ul>` : '<p class="meta">Aucun résultat.</p>';
  }

  function afficher() {
    const c = parId(location.hash.slice(1));
    document.title = c ? c.titre + ' : fiches de révision' : 'Fiches de révision';
    c ? vueCours(c) : vueAccueil();
    const el = cible !== null && document.getElementById('f' + cible);
    cible = null;
    el ? el.scrollIntoView() : scrollTo(0, 0);
  }

  app.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.id === 'imp') print();
    else if (t.dataset.f !== undefined) {
      if (t.dataset.c) cible = +t.dataset.f;
      else { e.preventDefault(); document.getElementById('f' + t.dataset.f).scrollIntoView(); }
    }
  });

  app.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'seul') app.classList.toggle('seul', t.checked);
    else if (t.dataset.a !== undefined) {
      const c = parId(location.hash.slice(1));
      const a = acquis[c.id] = acquis[c.id] || {};
      if (t.checked) a[t.dataset.a] = true; else delete a[t.dataset.a];
      t.closest('.fiche').classList.toggle('ok', t.checked);
      $(`[data-s="${t.dataset.a}"]`).classList.toggle('ok', t.checked);
      sauver();
      majProg(c);
    }
  });

  app.addEventListener('input', e => { if (e.target.id === 'q') chercher(e.target.value); });
  addEventListener('hashchange', afficher);
  afficher();
})();
