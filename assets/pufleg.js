/* Pufleg storefront: product page, template editor, live preview, room mockups, cart, saved designs, gallery.
   Drawing is done by pf-core.js (window.PF); this file is only the interface. */
(function () {
  'use strict';
  var PF = window.PF;
  if (!PF) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function euro(n) { return '€' + (Math.round(n * 100) / 100).toFixed(2); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function qs(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; }
  function badge() { var n = read('cc_cart', []).reduce(function (s, i) { return s + (i.qty || 1); }, 0); $$('[data-cart-count]').forEach(function (e) { e.textContent = n; e.hidden = n === 0; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmtDay(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function addBiz(days) { var d = new Date(), n = 0; while (n < days) { d.setDate(d.getDate() + 1); var g = d.getDay(); if (g !== 0 && g !== 6) n++; } return d; }
  function el(html) { var t = document.createElement('div'); t.innerHTML = html.trim(); return t.firstChild; }

  var FREE_OVER = 50, DELIVERY_FEE = 4.95;
  var SIZES = [{ id: '20x20', w: 20, h: 20 }, { id: '30x40', w: 30, h: 40 }, { id: '40x30', w: 40, h: 30 }, { id: '50x40', w: 50, h: 40 }, { id: '60x45', w: 60, h: 45 }, { id: '90x60', w: 90, h: 60 }];
  function sizeOf(id) { return SIZES.filter(function (s) { return s.id === id; })[0] || SIZES[2]; }

  /* ---------------- saved designs (this browser) ---------------- */
  var DS = {
    get: function (id) { return id ? read('pf_d_' + id, null) : null; },
    ids: function () { return read('pf_dlist', []); },
    list: function () { return DS.ids().map(DS.get).filter(Boolean).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); }); },
    save: function (d) {
      d.updated = Date.now();
      if (!write('pf_d_' + d.id, d)) return false;
      var ids = DS.ids(); if (ids.indexOf(d.id) < 0) { ids.push(d.id); write('pf_dlist', ids); }
      return true;
    },
    remove: function (id) { drop('pf_d_' + id); drop('pf_draft_' + id); write('pf_dlist', DS.ids().filter(function (x) { return x !== id; })); },
    newId: function () { return 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); },
  };
  var STORAGE_FULL = 'Your browser’s storage is full, so we couldn’t save. Try fewer or smaller photos, or delete old designs on the Saved page.';

  /* ---------------- modals (Esc closes the top one) ---------------- */
  var stack = [];
  function modal(cls, html, opts) {
    opts = opts || {};
    var ov = el('<div class="pf-modal ' + cls + '" role="dialog" aria-modal="true"' + (opts.label ? ' aria-label="' + esc(opts.label) + '"' : '') + '>' + html + '</div>');
    document.body.appendChild(ov); document.documentElement.classList.add('pf-lock');
    var prevFocus = document.activeElement;
    var m = {
      el: ov,
      close: function () {
        if (m.closed) return; if (opts.beforeClose && opts.beforeClose() === false) return;
        m.closed = true; stack.splice(stack.indexOf(m), 1); ov.parentNode && ov.parentNode.removeChild(ov);
        if (!stack.length) document.documentElement.classList.remove('pf-lock');
        if (opts.onClose) opts.onClose();
        if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
      },
    };
    stack.push(m);
    $$('[data-close]', ov).forEach(function (b) { b.addEventListener('click', m.close); });
    if (opts.backdrop !== false) ov.addEventListener('click', function (e) { if (e.target === ov) m.close(); });
    setTimeout(function () { var f = $('[data-autofocus]', ov) || $('button, a, input', ov); if (f) try { f.focus(); } catch (e) {} }, 30);
    return m;
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stack.length) { e.preventDefault(); stack[stack.length - 1].close(); } });
  var X = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function matLabel(id) { return id === 'framed-canvas' ? 'Framed canvas' : id === 'framed-print' ? 'Framed print' : 'Canvas'; }
  function frameName(hex) { return hex === '#F3F0EA' ? 'White' : hex === '#C89B6A' ? 'Oak' : 'Black'; }
  function sizeLine(o) {
    var f = PF.finished(o.w, o.h, o.material);
    var s = o.w + ' × ' + o.h + ' cm ' + matLabel(o.material).toLowerCase();
    if (o.material !== 'canvas') s += ', ' + frameName(o.frame).toLowerCase() + ' frame — ' + f.w + ' × ' + f.h + ' cm overall';
    else s += ' on a 1.8 cm deep frame';
    return s;
  }

  /* ---------------- large live preview ---------------- */
  function openPreview(st, o, title, extra) {
    var m = modal('pf-pv', '<div class="pf-pv-card"><div class="pf-pv-head"><div><b>' + esc(title || 'Preview') + '</b><span>' + esc(sizeLine(o)) + '</span></div><button type="button" class="pf-x" data-close aria-label="Close preview">' + X + '</button></div>' +
      '<div class="pf-pv-stage">' + PF.mountedSvg(st, { w: o.w, h: o.h, material: o.material, frame: o.frame, attrs: ' role="img" aria-label="Large preview of your design"' }) + '</div>' +
      '<div class="pf-pv-foot"><p>What you see is what we print — true proportions, your fonts and colours, ' + esc(matLabel(o.material).toLowerCase()) + (o.material !== 'canvas' ? ' with ' + esc(frameName(o.frame).toLowerCase()) + ' frame' : ' with wrapped edges') + '.</p>' +
      '<div class="pf-pv-actions"><button type="button" class="btn btn-ghost" data-pv-room>See it in a room</button><button type="button" class="btn btn-accent" data-close>Close</button></div></div></div>', { label: 'Large preview' });
    $('[data-pv-room]', m.el).addEventListener('click', function () { m.close(); openRoomModal(st, o, extra || {}); });
    return m;
  }

  /* ---------------- rooms: your design at true scale on three illustrated walls ---------------- */
  function roomsUI(box, ctx) {
    var cur = { room: read('pf_room', 'living'), wall: read('pf_wall', PF.WALLS[0].hex) };
    if (!PF.ROOMS.some(function (r) { return r.id === cur.room; })) cur.room = 'living';
    box.innerHTML =
      '<div class="pf-room-tabs" role="tablist">' + PF.ROOMS.map(function (r) { return '<button type="button" role="tab" class="pf-room-tab" data-room="' + r.id + '">' + esc(r.label) + '</button>'; }).join('') + '</div>' +
      '<div class="pf-room-scene" data-room-scene></div>' +
      '<p class="pf-room-note" data-room-note></p>' +
      '<div class="pf-room-ctrl"><div class="pf-room-group"><span class="pf-room-lbl">Wall colour</span><div class="pf-wall-row">' +
      PF.WALLS.map(function (w) { return '<button type="button" class="pf-wall-sw" data-wall="' + w.hex + '" style="background:' + w.hex + '" title="' + esc(w.label) + '" aria-label="Wall colour: ' + esc(w.label) + '"></button>'; }).join('') +
      '</div></div><div class="pf-room-group"><span class="pf-room-lbl">Size</span><div class="pf-room-sizes" data-room-sizes></div></div></div>';
    function draw() {
      var o = ctx.opts(), st = ctx.state(), R = PF.ROOMS.filter(function (r) { return r.id === cur.room; })[0];
      $('[data-room-scene]', box).innerHTML = PF.roomSvg(cur.room, cur.wall, st, { w: o.w, h: o.h, material: o.material, frame: o.frame, attrs: ' role="img" aria-label="Your design in a ' + esc(R.label.toLowerCase()) + ', ' + esc(R.note) + '"' });
      var f = PF.finished(o.w, o.h, o.material);
      $('[data-room-note]', box).innerHTML = 'Drawn to scale: <b>' + f.w + ' × ' + f.h + ' cm</b> ' + esc(matLabel(o.material).toLowerCase()) + ' ' + esc(R.note) + '.';
      $$('[data-room]', box).forEach(function (b) { var on = b.getAttribute('data-room') === cur.room; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      $$('[data-wall]', box).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-wall') === cur.wall); });
      $('[data-room-sizes]', box).innerHTML = SIZES.map(function (s) {
        return '<button type="button" class="pf-room-size' + (s.id === o.size ? ' is-on' : '') + '" data-rsize="' + s.id + '"><b>' + s.w + '×' + s.h + '</b>' + (ctx.priceFor ? '<small>' + euro(ctx.priceFor(s.id)) + '</small>' : '') + '</button>';
      }).join('');
      $$('[data-rsize]', box).forEach(function (b) { b.addEventListener('click', function () { ctx.setSize(b.getAttribute('data-rsize')); draw(); }); });
    }
    $$('[data-room]', box).forEach(function (b) { b.addEventListener('click', function () { cur.room = b.getAttribute('data-room'); write('pf_room', cur.room); draw(); }); });
    $$('[data-wall]', box).forEach(function (b) { b.addEventListener('click', function () { cur.wall = b.getAttribute('data-wall'); write('pf_wall', cur.wall); draw(); }); });
    draw();
    return { draw: draw };
  }
  function openRoomModal(st, o, extra) {
    var local = { w: o.w, h: o.h, size: o.size, material: o.material, frame: o.frame };
    var m = modal('pf-rm', '<div class="pf-rm-card"><div class="pf-pv-head"><div><b>' + esc(extra.title || 'See it in a room') + '</b><span>' + esc(extra.sub || 'Your design, drawn to scale above real furniture sizes.') + '</span></div><button type="button" class="pf-x" data-close aria-label="Close">' + X + '</button></div><div class="pf-rooms" data-rm-box></div>' +
      (extra.actions || '') + '</div>', { label: 'See it in a room' });
    roomsUI($('[data-rm-box]', m.el), {
      state: function () { return st; }, opts: function () { return local; }, priceFor: extra.priceFor,
      setSize: function (id) { var s = sizeOf(id); local.w = s.w; local.h = s.h; local.size = id; if (extra.setSize) extra.setSize(id); },
    });
    return m;
  }

  /* ---------------- photo loading: downscale so designs fit in browser storage ---------------- */
  function loadPhoto(file, maxDim, cb, fail) {
    if (!file) return;
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|gif)$/i.test(file.name || '')) { fail('That file isn’t a photo. Please choose a JPG or PNG.'); return; }
    if (file.size > 25 * 1024 * 1024) { fail('That photo is over 25 MB. Please choose a smaller file.'); return; }
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var nw = im.naturalWidth, nh = im.naturalHeight, k = Math.min(1, maxDim / Math.max(nw, nh));
      var w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var cx = cv.getContext('2d'); cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url);
      var src; try { src = cv.toDataURL('image/jpeg', 0.85); } catch (e) { fail('We couldn’t read that photo. Please try a JPG or PNG.'); return; }
      cb({ src: src, w: w, h: h, nw: nw, nh: nh, zoom: 1, ox: 0, oy: 0, name: (file.name || 'photo').slice(0, 60) });
    };
    im.onerror = function () { URL.revokeObjectURL(url); fail('We couldn’t open that photo. Please use a JPG or PNG (some phone formats like HEIC aren’t supported yet).'); };
    im.src = url;
  }
  function photoDpi(ph, w, h) { if (!ph || !ph.nw) return 999; var z = ph.zoom || 1; return Math.round(Math.min(ph.nw / z / (w / 2.54), ph.nh / z / (h / 2.54)) * 1.15); }

  /* ---------------- the editor ---------------- */
  // P = product payload, o = { design, fresh, size, material, frame, onSave(design, opts) }
  function Editor(P, o) {
    var spec = PF.typeSpec(P.type), steps = spec.steps, design = o.design || null;
    var draftKey = 'pf_draft_' + (design ? design.id : 'new_' + P.slug);
    var size = sizeOf(o.size || P.defaultSize), material = o.material || 'canvas', frame = o.frame || '#1B1B1F';
    var st, restored = false, draft = read(draftKey, null);
    if (o.fresh) { drop(draftKey); draft = null; }
    if (draft && draft.st && draft.st.type === P.type && (!design || (draft.at || 0) > (design.updated || 0))) { st = draft.st; restored = true; if (draft.size) size = sizeOf(draft.size); }
    else st = design ? PF.clone(design.state) : PF.newState(P.template);
    var cur = 0, saveTimer = null, saveWarned = false;
    var tplName = function () { var t = PF.templateById(st.template); return t ? t.name : ''; };

    var html =
      '<div class="pf-ed-bar"><div class="pf-ed-title"><b>' + esc(design ? 'Edit your design' : 'Design your ' + P.typeName) + '</b><span data-ed-tplname></span></div>' +
      '<div class="pf-ed-bar-actions"><button type="button" class="btn btn-ghost pf-ed-pvbtn" data-ed-preview>Preview</button><button type="button" class="pf-x" data-close aria-label="Close editor">' + X + '</button></div></div>' +
      '<div class="pf-ed-body">' +
      '<nav class="pf-ed-steps" data-ed-steps aria-label="Design steps"></nav>' +
      '<div class="pf-ed-stage" data-ed-stage><div class="pf-ed-board" data-ed-board><div class="pf-ruler pf-ruler-x" data-ruler-x></div><div class="pf-ruler pf-ruler-y" data-ruler-y></div><div class="pf-ed-canvas" data-ed-canvas></div></div>' +
      '<div class="pf-ed-stagebar"><label class="pf-ed-sizesel">Size <select data-ed-size>' + SIZES.map(function (s) { return '<option value="' + s.id + '">' + s.w + ' × ' + s.h + ' cm</option>'; }).join('') + '</select></label><span class="pf-ed-live">Live preview · true proportions</span></div></div>' +
      '<div class="pf-ed-panel" data-ed-panel-wrap><div class="pf-ed-banner" data-ed-banner hidden></div><div data-ed-panel></div>' +
      '<div class="pf-ed-nav"><button type="button" class="btn btn-ghost" data-ed-back>Back</button><button type="button" class="btn btn-teal" data-ed-next>Next</button></div></div>' +
      '</div>' +
      '<div class="pf-ed-foot"><p class="pf-ed-progress" data-ed-progress></p><button type="button" class="btn btn-accent" data-ed-save>Save design</button></div>';
    var m = modal('pf-editor', html, { label: 'Design editor', backdrop: false, onClose: function () { window.removeEventListener('resize', fit); } });
    var E = m.el, canvas = $('[data-ed-canvas]', E), panel = $('[data-ed-panel]', E);
    $('[data-ed-size]', E).value = size.id;

    function persist() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        if (!write(draftKey, { st: st, at: Date.now(), size: size.id }) && !saveWarned) { saveWarned = true; banner('We couldn’t keep a backup copy of this design (browser storage is full). Save it before closing.', null); }
      }, 400);
    }
    function live() { canvas.innerHTML = PF.renderSvg(st, { ratio: size.w / size.h, attrs: ' role="img" aria-label="Live preview of your design"' }); }
    function changed(rerenderPanel) { live(); dots(); persist(); if (rerenderPanel) renderPanel(); }

    function rulers() {
      var stepCm = Math.max(size.w, size.h) > 50 ? 10 : 5;
      function ticks(len) { var o2 = ''; for (var c = 0; c <= len; c += stepCm) o2 += '<span style="--p:' + (c / len * 100) + '%">' + c + '</span>'; return o2; }
      $('[data-ruler-x]', E).innerHTML = ticks(size.w) + '<em>cm</em>';
      $('[data-ruler-y]', E).innerHTML = ticks(size.h);
    }
    function fit() {
      var stage = $('[data-ed-stage]', E), bar = $('.pf-ed-stagebar', E);
      var aw = stage.clientWidth - 64, ah = stage.clientHeight - (bar ? bar.offsetHeight : 0) - 70, r = size.w / size.h;
      var w = Math.max(120, Math.min(aw, ah * r)); canvas.style.width = Math.round(w) + 'px'; canvas.style.height = Math.round(w / r) + 'px';
    }
    window.addEventListener('resize', fit);

    function banner(text, action) {
      var b = $('[data-ed-banner]', E); b.hidden = false;
      b.innerHTML = '<p>' + esc(text) + '</p>' + (action ? '<button type="button" class="pf-linkbtn" data-ban-act>' + esc(action.label) + '</button>' : '') + '<button type="button" class="pf-linkbtn" data-ban-x>Dismiss</button>';
      if (action) $('[data-ban-act]', b).addEventListener('click', function () { b.hidden = true; action.fn(); });
      $('[data-ban-x]', b).addEventListener('click', function () { b.hidden = true; });
    }

    function dots() {
      var missing = PF.missingSteps(st);
      $('[data-ed-steps]', E).innerHTML = steps.map(function (s, i) {
        var need = PF.stepRequired(st, s) && !PF.stepDone(st, s);
        return '<button type="button" class="pf-ed-step' + (i === cur ? ' is-active' : '') + '" data-step="' + i + '"' + (i === cur ? ' aria-current="step"' : '') + '><i>' + (i + 1) + '</i><span>' + esc(s.label) + '</span>' + (need ? '<b class="pf-ed-dot" title="Still needed"></b>' : '') + '</button>';
      }).join('');
      $$('[data-step]', E).forEach(function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-step')); }); });
      var save = $('[data-ed-save]', E);
      save.disabled = missing.length > 0;
      $('[data-ed-progress]', E).innerHTML = missing.length ? '<b class="pf-ed-dot"></b> Still needed: ' + esc(missing.join(', ')) : 'All set — save your design to order it.';
      $('[data-ed-tplname]', E).textContent = tplName() ? 'Template: ' + tplName() : '';
      $('[data-ed-back]', E).disabled = cur === 0;
      $('[data-ed-next]', E).textContent = cur === steps.length - 1 ? 'Review & save' : 'Next: ' + steps[cur + 1].label;
    }
    function go(i) { cur = clamp(i, 0, steps.length - 1); renderPanel(); dots(); var pw = $('[data-ed-panel-wrap]', E); if (pw) pw.scrollTop = 0; }
    $('[data-ed-back]', E).addEventListener('click', function () { go(cur - 1); });
    $('[data-ed-next]', E).addEventListener('click', function () { if (cur === steps.length - 1) trySave(); else go(cur + 1); });
    $('[data-ed-preview]', E).addEventListener('click', function () { openPreview(st, { w: size.w, h: size.h, size: size.id, material: material, frame: frame }, 'Preview — ' + P.typeName); });
    $('[data-ed-size]', E).addEventListener('change', function () { size = sizeOf(this.value); rulers(); fit(); live(); persist(); if (steps[cur].kind === 'templates' || steps[cur].kind === 'photo') renderPanel(); });

    function renderPanel() {
      var s = steps[cur], h = '<h3>' + esc(s.label) + '</h3>';
      if (s.kind === 'templates') h += tplPanel();
      else if (s.kind === 'photo') h += photoPanel();
      else if (s.kind === 'photos') h += photosPanel();
      else if (s.kind === 'audio') h += audioPanel();
      else if (s.kind === 'slots') h += s.slots.map(slotHtml).join('');
      else if (s.kind === 'option') h += optionPanel(s);
      else if (s.kind === 'colours') h += coloursPanel();
      panel.innerHTML = h;
      wire(s);
    }

    /* templates */
    function tplPanel() {
      var r = size.w / size.h;
      return '<p class="pf-ed-hint">Pick a starting layout. Your photos and the text you’ve typed carry over — then change anything you like.</p><div class="pf-tpl-grid">' +
        PF.templatesFor(P.type).map(function (t) {
          var prevSt = PF.applyTemplate(st, t);
          return '<button type="button" class="pf-tpl' + (t.id === st.template ? ' is-on' : '') + '" data-tpl="' + t.id + '"><span class="pf-tpl-art">' + PF.renderSvg(prevSt, { ratio: r, attrs: ' aria-hidden="true"' }) + '</span><b>' + esc(t.name) + '</b><small>' + esc(t.blurb) + '</small></button>';
        }).join('') + '</div>';
    }
    /* single photo */
    function photoPanel() {
      var ph = st.photo, pet = spec.photo === 'pet';
      var h = dropZone(pet ? 'Add a photo of your pet' : 'Add your photo', false);
      if (ph && ph.src) {
        var dpi = photoDpi(ph, size.w, size.h);
        h += '<div class="pf-ph-row"><img src="' + ph.src + '" alt=""><div><b>' + esc(ph.name || 'Your photo') + '</b><small>' + (ph.nw ? ph.nw + ' × ' + ph.nh + ' px' : '') + '</small><button type="button" class="pf-linkbtn" data-ph-remove>Remove photo</button></div></div>' +
          (dpi < 60 ? '<p class="pf-ed-warn" role="status">This photo is small for ' + size.w + ' × ' + size.h + ' cm and may print soft. Try the original file, zoom out, or pick a smaller size.</p>' : '<p class="pf-ed-ok">Photo quality looks good for this size.</p>') +
          '<div class="pf-ed-controls">' + range('Zoom', 'zoom', 1, 3, 0.01, ph.zoom || 1) + range('Move left / right', 'ox', -1, 1, 0.01, ph.ox || 0) + range('Move up / down', 'oy', -1, 1, 0.01, ph.oy || 0) +
          '</div><p class="pf-ed-hint">Tip: you can also drag the photo on the preview.</p>';
      } else h += '<p class="pf-ed-hint">' + (pet ? 'A clear, well-lit photo where your pet looks at the camera works best.' : 'Phone photos work well. We keep a resized copy in this browser for your preview.') + '</p>';
      return h;
    }
    function range(label, key, min, max, step, v) { return '<label class="pf-range"><span>' + label + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '" data-ph="' + key + '"></label>'; }
    function dropZone(title, multi) {
      return '<label class="pf-drop" data-drop><input type="file" accept="image/*" ' + (multi ? 'multiple ' : '') + 'data-file class="pf-sr"><span class="pf-drop-ic" aria-hidden="true">+</span><b>' + esc(title) + '</b><small>Drag &amp; drop or tap to choose · JPG or PNG</small></label><p class="pf-ed-err" data-err hidden></p>';
    }
    /* collage photos */
    function photosPanel() {
      var need = PF.cellsFor(st), list = st.photos || [];
      var h = '<p class="pf-ed-hint">This layout has <b>' + need + '</b> spaces — ' + (list.length >= need ? 'all filled.' : 'add ' + (need - list.length) + ' more.') + ' Change the number in the Layout step.</p>';
      h += list.length < 9 ? dropZone('Add photos', true) : '';
      h += '<div class="pf-thumbs">' + list.map(function (p, i) {
        return '<div class="pf-thumb' + (i >= need ? ' is-extra' : '') + '"><img src="' + p.src + '" alt="Photo ' + (i + 1) + '"><span>' + (i + 1) + '</span>' +
          '<div class="pf-thumb-act">' + (i > 0 ? '<button type="button" data-ph-left="' + i + '" aria-label="Move earlier">‹</button>' : '') + '<button type="button" data-ph-rm="' + i + '" aria-label="Remove photo ' + (i + 1) + '">✕</button></div></div>';
      }).join('') + '</div>' + (list.length > need ? '<p class="pf-ed-hint">Photos after number ' + need + ' aren’t used in this layout.</p>' : '');
      return h;
    }
    /* voice */
    function audioPanel() {
      var has = st.audio && st.audio.peaks;
      return '<p class="pf-ed-hint">Record a message or upload a song clip (up to 60 seconds). We turn it into your soundwave.</p>' +
        '<div class="pf-audio"><button type="button" class="btn btn-teal" data-rec>● Record</button><label class="btn btn-ghost pf-up">Upload audio<input type="file" accept="audio/*" class="pf-sr" data-audio></label></div>' +
        '<p class="pf-rec-status" data-rec-status role="status">' + (has ? 'Sound added ✓ (' + (st.audio.secs || '?') + ' s). Record or upload again to replace it.' : '') + '</p>' +
        '<p class="pf-soon">Scan-to-play QR code — coming soon.</p>';
    }
    /* text, date and place fields */
    function slotHtml(id) {
      var d = PF.slotDef(P.type, id), s = st.slots[id] || (st.slots[id] = { v: '', t: true, f: 'Inter', s: 14, c: '#1B1B1F', a: 'center', fmt: 'long', time: '' });
      var sample = !s.t && String(s.v || '').trim();
      var h = '<div class="pf-slot" data-slot="' + id + '"><div class="pf-slot-head"><label for="f-' + id + '">' + esc(d.label) + (d.required ? ' <em>required</em>' : ' <small>optional</small>') + '</label>' + (sample ? '<span class="pf-sample">Sample text — replace it</span>' : '') + '</div>';
      if (d.kind === 'date') {
        var iso = /^\d{4}-\d{2}-\d{2}$/.test(s.v || '') ? s.v : '';
        h += '<div class="pf-date-row"><input id="f-' + id + '" type="date" value="' + esc(iso) + '" data-sv>' + (d.time ? '<input type="time" value="' + esc(s.time || '') + '" data-stime aria-label="Time (optional)">' : '') + '</div>' +
          '<label class="pf-fmt">Show the date as <select data-sfmt>' + PF.DATE_FORMATS.map(function (f) { return '<option value="' + f.id + '"' + (f.id === s.fmt ? ' selected' : '') + '>' + esc(PF.formatDate(iso || '2024-06-14', f.id)) + '</option>'; }).join('') + '</select></label>';
      } else if (d.kind === 'long') {
        h += '<textarea id="f-' + id + '" rows="7" maxlength="' + d.max + '" data-sv placeholder="Type or paste the lines you love…">' + esc(s.v) + '</textarea>';
      } else {
        var ph = d.kind === 'place' ? 'e.g. Lisbon, Portugal' : d.kind === 'coords' ? 'e.g. 38.7223° N, 9.1393° W' : '';
        h += '<input id="f-' + id + '" type="text" maxlength="' + (d.max || 40) + '" value="' + esc(s.v) + '" placeholder="' + esc(ph) + '" data-sv' + (d.kind === 'coords' ? ' inputmode="text"' : '') + '>';
      }
      h += '<div class="pf-slot-meta">' + (d.kind === 'date' ? '' : '<span data-count>' + String(s.v || '').length + '/' + (d.max || 40) + '</span>') + '<button type="button" class="pf-linkbtn" data-sclear>Clear</button></div>';
      if (d.kind === 'coords') h += '<p class="pf-ed-hint">Optional. Type any coordinates line you like — it’s printed exactly as written.</p>';
      if (d.kind === 'place' && P.type === 'star-map') h += '<p class="pf-ed-hint">The sky is a stylised artwork made from your place, date and time — not an astronomical chart.</p>';
      h += '<details class="pf-style"><summary>Font, size &amp; colour</summary><div class="pf-style-body">' +
        '<label>Font <select data-sf>' + PF.FONTS.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === s.f ? ' selected' : '') + ' style="font-family:' + esc(f.css) + '">' + esc(f.id) + '</option>'; }).join('') + '</select></label>' +
        '<label>Size <input type="range" min="' + (d.kind === 'long' ? 7 : 8) + '" max="' + (d.kind === 'long' ? 30 : 96) + '" step="1" value="' + s.s + '" data-ss></label>' +
        '<div class="pf-align" role="group" aria-label="Alignment">' + ['left', 'center', 'right'].map(function (a) { return '<button type="button" data-sa="' + a + '" class="' + (s.a === a ? 'is-on' : '') + '" aria-label="Align ' + a + '">' + alignIc(a) + '</button>'; }).join('') + '</div>' +
        '<div class="pf-swrow">' + swatches(s.c, 'data-sc') + '</div></div></details></div>';
      return h;
    }
    function alignIc(a) { var x = a === 'left' ? [3, 3, 3] : a === 'right' ? [7, 11, 9] : [5, 7, 6]; return '<svg viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><path d="M' + x[0] + ' 2h8M' + x[1] + ' 7h4M' + x[2] + ' 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; }
    function swatches(curHex, attr) {
      return PF.SWATCHES.map(function (c) { return '<button type="button" class="pf-sw' + (String(curHex).toUpperCase() === c ? ' is-on' : '') + '" ' + attr + '="' + c + '" style="background:' + c + '" aria-label="Colour ' + c + '"></button>'; }).join('') +
        '<label class="pf-sw pf-sw-pick" title="Any colour"><input type="color" value="' + esc(/^#[0-9a-f]{6}$/i.test(curHex) ? curHex : '#000000') + '" ' + attr + '-pick aria-label="Pick any colour"></label>';
    }
    function optionPanel(s) {
      var curV = st.opts[s.opt];
      return '<div class="pf-opts">' + s.options.map(function (op) {
        var ic = s.opt === 'paw' ? '<span class="pf-opt-ic">' + PF.pawSvg(op[0]) + '</span>' : s.opt === 'grid' ? '<span class="pf-opt-ic pf-opt-n">' + op[0] + '</span>' : '';
        return '<button type="button" class="pf-opt' + (String(curV) === op[0] ? ' is-on' : '') + '" data-opt="' + op[0] + '">' + ic + '<span>' + esc(op[1]) + '</span></button>';
      }).join('') + '</div>';
    }
    function coloursPanel() {
      return spec.colours.map(function (c) { return '<div class="pf-colrow" data-colkey="' + c[0] + '"><span class="pf-colrow-lbl">' + esc(c[1]) + '</span><div class="pf-swrow">' + swatches(st.colors[c[0]], 'data-col') + '</div></div>'; }).join('') +
        '<button type="button" class="pf-linkbtn" data-col-reset>Reset to the template’s colours</button>';
    }

    function showErr(msg) { var e = $('[data-err]', panel); if (e) { e.hidden = false; e.textContent = msg; } }
    function wireDrop(multi, onFiles) {
      var dz = $('[data-drop]', panel); if (!dz) return;
      var inp = $('[data-file]', dz);
      inp.addEventListener('change', function () { onFiles(inp.files); inp.value = ''; });
      dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-over'); });
      dz.addEventListener('dragleave', function () { dz.classList.remove('is-over'); });
      dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('is-over'); onFiles(e.dataTransfer.files); });
    }
    function wire(s) {
      if (s.kind === 'templates') $$('[data-tpl]', panel).forEach(function (b) {
        b.addEventListener('click', function () { var t = PF.templateById(b.getAttribute('data-tpl')); if (!t) return; st = PF.applyTemplate(st, t); changed(true); });
      });
      if (s.kind === 'photo') {
        wireDrop(false, function (files) {
          var dz = $('[data-drop]', panel); dz.classList.add('is-busy');
          loadPhoto(files[0], 1800, function (ph) { st.photo = ph; changed(true); }, function (msg) { dz.classList.remove('is-busy'); showErr(msg); });
        });
        $$('[data-ph]', panel).forEach(function (r) { r.addEventListener('input', function () { st.photo[r.getAttribute('data-ph')] = parseFloat(r.value); live(); persist(); }); r.addEventListener('change', function () { renderPanel(); }); });
        var rm = $('[data-ph-remove]', panel); if (rm) rm.addEventListener('click', function () { delete st.photo; changed(true); });
      }
      if (s.kind === 'photos') {
        wireDrop(true, function (files) {
          var list = st.photos = st.photos || [], arr = Array.prototype.slice.call(files, 0, Math.max(0, 9 - list.length)), left = arr.length;
          if (!left) return; $('[data-drop]', panel).classList.add('is-busy');
          arr.forEach(function (f) { loadPhoto(f, 1000, function (ph) { list.push(ph); if (--left === 0) changed(true); }, function (msg) { if (--left === 0) changed(true); setTimeout(function () { showErr(msg); }, 20); }); });
        });
        $$('[data-ph-rm]', panel).forEach(function (b) { b.addEventListener('click', function () { st.photos.splice(+b.getAttribute('data-ph-rm'), 1); changed(true); }); });
        $$('[data-ph-left]', panel).forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-ph-left'), t = st.photos[i]; st.photos[i] = st.photos[i - 1]; st.photos[i - 1] = t; changed(true); }); });
      }
      if (s.kind === 'audio') wireAudio();
      if (s.kind === 'slots') $$('[data-slot]', panel).forEach(wireSlot);
      if (s.kind === 'option') $$('[data-opt]', panel).forEach(function (b) {
        b.addEventListener('click', function () { st.opts[s.opt] = b.getAttribute('data-opt'); st.optT = st.optT || {}; st.optT[s.opt] = true; changed(true); });
      });
      if (s.kind === 'colours') {
        $$('[data-colkey]', panel).forEach(function (row) {
          var key = row.getAttribute('data-colkey');
          $$('[data-col]', row).forEach(function (b) { b.addEventListener('click', function () { st.colors[key] = b.getAttribute('data-col'); changed(true); }); });
          var pk = $('[data-col-pick]', row); pk.addEventListener('input', function () { st.colors[key] = pk.value.toUpperCase(); live(); persist(); });
        });
        $('[data-col-reset]', panel).addEventListener('click', function () { var t = PF.templateById(st.template); if (t) { st.colors = PF.clone(t.colors); changed(true); } });
      }
    }
    function wireSlot(box) {
      var id = box.getAttribute('data-slot'), s = st.slots[id], d = PF.slotDef(P.type, id);
      var v = $('[data-sv]', box), cnt = $('[data-count]', box);
      function touched() { s.t = true; var tag = $('.pf-sample', box); if (tag) tag.parentNode.removeChild(tag); }
      v.addEventListener('focus', function () { if (!s.t && v.select && d.kind !== 'date') v.select(); });
      v.addEventListener('input', function () { s.v = v.value; touched(); if (cnt) cnt.textContent = v.value.length + '/' + (d.max || 40); live(); dots(); persist(); });
      var tm = $('[data-stime]', box); if (tm) tm.addEventListener('input', function () { s.time = tm.value; touched(); live(); persist(); });
      var fm = $('[data-sfmt]', box); if (fm) fm.addEventListener('change', function () { s.fmt = fm.value; live(); persist(); });
      $('[data-sclear]', box).addEventListener('click', function () { s.v = ''; s.time = ''; touched(); v.value = ''; if (tm) tm.value = ''; if (cnt) cnt.textContent = '0/' + (d.max || 40); live(); dots(); persist(); v.focus(); });
      $('[data-sf]', box).addEventListener('change', function () { s.f = this.value; live(); persist(); });
      $('[data-ss]', box).addEventListener('input', function () { s.s = +this.value; live(); persist(); });
      $$('[data-sa]', box).forEach(function (b) { b.addEventListener('click', function () { s.a = b.getAttribute('data-sa'); $$('[data-sa]', box).forEach(function (x) { x.classList.toggle('is-on', x === b); }); live(); persist(); }); });
      $$('[data-sc]', box).forEach(function (b) { b.addEventListener('click', function () { s.c = b.getAttribute('data-sc'); $$('[data-sc]', box).forEach(function (x) { x.classList.toggle('is-on', x === b); }); live(); persist(); }); });
      var pk = $('[data-sc-pick]', box); pk.addEventListener('input', function () { s.c = pk.value.toUpperCase(); live(); persist(); });
    }

    /* voice recording / upload → waveform peaks */
    function wireAudio() {
      var status = $('[data-rec-status]', panel), up = $('[data-audio]', panel), recBtn = $('[data-rec]', panel), rec = null, timer = null, tick = null;
      up.addEventListener('change', function () { var f = up.files[0]; if (!f) return; if (f.size > 30 * 1024 * 1024) { status.textContent = 'That file is over 30 MB — please choose a shorter clip.'; return; } decode(f); });
      recBtn.addEventListener('click', function () {
        if (rec) { try { rec.stop(); } catch (e) {} return; }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { status.textContent = 'Recording isn’t available in this browser — please upload an audio file instead.'; return; }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          var chunks = [], t0 = Date.now(); rec = new MediaRecorder(stream);
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function () { clearTimeout(timer); clearInterval(tick); stream.getTracks().forEach(function (t) { t.stop(); }); rec = null; recBtn.textContent = '● Record'; recBtn.classList.remove('is-rec'); decode(new Blob(chunks)); };
          rec.start(); recBtn.textContent = '■ Stop'; recBtn.classList.add('is-rec');
          tick = setInterval(function () { status.textContent = 'Recording… ' + Math.round((Date.now() - t0) / 1000) + ' s of 60'; }, 250);
          timer = setTimeout(function () { try { rec.stop(); } catch (e) {} }, 60000);
        }).catch(function () { status.textContent = 'We couldn’t use your microphone. Check the permission, or upload an audio file instead.'; });
      });
      function decode(blob) {
        status.textContent = 'Reading your audio…';
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { status.textContent = 'Audio isn’t supported in this browser.'; return; }
        var fr = new FileReader();
        fr.onload = function () {
          var ctx = new AC();
          ctx.decodeAudioData(fr.result, function (buf) {
            var data = buf.getChannelData(0), secs = Math.min(60, buf.duration), len = Math.floor(Math.min(data.length, secs * buf.sampleRate)), N = 120, block = Math.max(1, Math.floor(len / N)), peaks = [], mx = 0;
            for (var i = 0; i < N; i++) { var p = 0; for (var j = 0; j < block; j += 4) { var a = Math.abs(data[i * block + j] || 0); if (a > p) p = a; } peaks.push(p); if (p > mx) mx = p; }
            peaks = peaks.map(function (p) { return Math.round(clamp(mx ? p / mx : 0, 0.04, 1) * 1000) / 1000; });
            st.audio = { peaks: peaks, secs: Math.round(secs) };
            if (ctx.close) ctx.close();
            changed(true);
            var s2 = $('[data-rec-status]', panel); if (s2) s2.textContent = 'Sound added ✓ (' + Math.round(secs) + ' s)' + (buf.duration > 60 ? ' — we used the first 60 seconds.' : '.');
          }, function () { status.textContent = 'We couldn’t read that audio file. Try an MP3, M4A or WAV.'; });
        };
        fr.readAsArrayBuffer(blob);
      }
    }

    /* drag the photo on the preview to move it */
    (function () {
      var drag = null;
      canvas.addEventListener('pointerdown', function (e) {
        if (!(spec.photo && st.photo && st.photo.src) || P.type === 'photo-collage') return;
        drag = { x: e.clientX, y: e.clientY, ox: st.photo.ox || 0, oy: st.photo.oy || 0 }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-drag');
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!drag) return; var w = canvas.clientWidth || 300;
        st.photo.ox = clamp(drag.ox - (e.clientX - drag.x) * 2 / w, -1, 1); st.photo.oy = clamp(drag.oy - (e.clientY - drag.y) * 2 / w, -1, 1); live();
      });
      function end() { if (!drag) return; drag = null; canvas.classList.remove('is-drag'); persist(); if (steps[cur].kind === 'photo') renderPanel(); }
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    })();

    /* save: confirm spelling and photos first */
    function trySave() {
      var missing = PF.missingSteps(st);
      if (missing.length) { var idx = 0; steps.some(function (s, i) { if (PF.stepRequired(st, s) && !PF.stepDone(st, s)) { idx = i; return true; } return false; }); go(idx); return; }
      var samples = PF.sampleSlots(st);
      var c = modal('pf-confirm', '<div class="pf-confirm-card"><div class="pf-pv-head"><div><b>Check your spelling and photos</b><span>We print exactly what you see.</span></div><button type="button" class="pf-x" data-close aria-label="Close">' + X + '</button></div>' +
        '<div class="pf-confirm-body"><div class="pf-confirm-art">' + PF.renderSvg(st, { ratio: size.w / size.h, attrs: ' role="img" aria-label="Your design"' }) + '</div><div class="pf-confirm-text">' +
        '<ul class="pf-check"><li>Names, dates and words are spelled right</li><li>Faces and important parts aren’t cut off</li><li>Colours and fonts look the way you want</li></ul>' +
        (samples.length ? '<p class="pf-ed-warn">These still show our sample text: <b>' + esc(samples.join(', ')) + '</b>. Keep them, or go back and write your own.</p>' : '') +
        '<p class="pf-ed-err" data-c-err hidden></p></div></div>' +
        '<div class="pf-confirm-actions"><button type="button" class="btn btn-ghost" data-close>Go back and edit</button><button type="button" class="btn btn-accent" data-c-ok data-autofocus>Looks good — save</button></div></div>', { label: 'Check your design' });
      $('[data-c-ok]', c.el).addEventListener('click', function () {
        var t = PF.templateById(st.template), now = Date.now();
        var d = design ? PF.clone(design) : { id: DS.newId(), slug: P.slug, type: P.type, created: now };
        d.name = P.typeName; d.template = st.template; d.templateName = t ? t.name : ''; d.state = st; d.size = size.id; d.material = material; d.frame = frame;
        if (!DS.save(d)) { var er = $('[data-c-err]', c.el); er.hidden = false; er.textContent = STORAGE_FULL; return; }
        clearTimeout(saveTimer); drop(draftKey); drop('pf_draft_' + d.id); write('pf_cur_' + P.slug, d.id);
        c.close(); m.close();
        if (o.onSave) o.onSave(d, { size: size.id });
      });
    }
    $('[data-ed-save]', E).addEventListener('click', trySave);

    if (restored) banner(design ? 'We restored changes you hadn’t saved yet.' : 'We restored the design you were working on.', {
      label: design ? 'Discard changes' : 'Start over',
      fn: function () { drop(draftKey); st = design ? PF.clone(design.state) : PF.newState(P.template); cur = 0; live(); renderPanel(); dots(); },
    });
    rulers(); live(); renderPanel(); dots();
    requestAnimationFrame(fit); setTimeout(fit, 120);
    return m;
  }

  /* ---------------- product page ---------------- */
  function initProduct() {
    var root = $('[data-pf-product]'); if (!root) return;
    var P; try { P = JSON.parse($('#pf-product-data').textContent); } catch (e) { return; }
    var S = { material: P.defaultMaterial, size: P.defaultSize, frame: P.frames[0].id }, design = null, fromCart = qs('from') === 'cart';
    var preview = $('[data-pf-preview]', root), roomsBox = $('[data-pf-rooms]'), rooms = null;

    var qd = qs('design');
    if (qd) { var dd = DS.get(qd); if (dd && dd.type === P.type) { design = dd; write('pf_cur_' + P.slug, dd.id); } }
    if (!design && P.personalized && !qs('start')) { var cd = DS.get(read('pf_cur_' + P.slug, '')); if (cd && cd.slug === P.slug) design = cd; }
    if (design) { if (design.size && sizeOf(design.size).id === design.size) S.size = design.size; if (design.material) S.material = design.material; if (design.frame) S.frame = frameIdOf(design.frame) || S.frame; }

    function frameIdOf(hex) { var f = P.frames.filter(function (x) { return x.hex === hex || x.id === hex; })[0]; return f && f.id; }
    function frameHex() { return (P.frames.filter(function (f) { return f.id === S.frame; })[0] || P.frames[0]).hex; }
    function mat() { return P.materials.filter(function (m) { return m.id === S.material; })[0] || P.materials[0]; }
    function priceFor(sz) { return (P.base[sz] || 0) + (P.surcharge[S.material] || 0); }
    function opts() { var s = sizeOf(S.size); return { w: s.w, h: s.h, size: S.size, material: S.material, frame: frameHex() }; }
    function state() { return design ? design.state : (P.personalized ? PF.newState(P.template) : PF.readyState(P.art)); }
    function selectIn(group, attr, v) { $$('[' + attr + ']', group).forEach(function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }

    function refresh() {
      var o = opts(), f = PF.finished(o.w, o.h, o.material);
      preview.innerHTML = PF.mountedSvg(state(), { w: o.w, h: o.h, material: o.material, frame: o.frame, attrs: ' role="img" aria-label="' + esc(P.name) + ' preview, ' + o.w + ' by ' + o.h + ' cm"' });
      preview.classList.toggle('is-sample', P.personalized && !design);
      $$('[data-size-price]', root).forEach(function (sp) { sp.textContent = euro(priceFor(sp.parentNode.getAttribute('data-size'))); });
      $('[data-pf-price]', root).textContent = euro(priceFor(S.size));
      $('[data-pf-dims]', root).textContent = o.material === 'canvas' ? o.w + ' × ' + o.h + ' cm canvas' : o.w + ' × ' + o.h + ' cm artwork · ' + f.w + ' × ' + f.h + ' cm with frame';
      var fin = $('[data-pf-finished]', root); if (fin) fin.textContent = '(finished ' + f.w + ' × ' + f.h + ' cm)';
      $('[data-pf-frames-wrap]', root).hidden = !mat().framed;
      selectIn($('[data-pf-materials]', root), 'data-material', S.material); selectIn($('[data-pf-frames]', root), 'data-frame', S.frame); selectIn($('[data-pf-sizes]', root), 'data-size', S.size);
      if (rooms) rooms.draw();
      cta();
    }
    $$('[data-material]', root).forEach(function (b) { b.addEventListener('click', function () { S.material = b.getAttribute('data-material'); refresh(); }); });
    $$('[data-frame]', root).forEach(function (b) { b.addEventListener('click', function () { S.frame = b.getAttribute('data-frame'); refresh(); }); });
    $$('[data-size]', root).forEach(function (b) { b.addEventListener('click', function () { S.size = b.getAttribute('data-size'); refresh(); }); });

    var del = $('[data-pf-delivery]', root);
    if (del) del.innerHTML = 'Order today, delivered <b>' + fmtDay(addBiz(5)) + ' – ' + fmtDay(addBiz(8)) + '</b>';

    function tags() { var s = sizeOf(S.size), t = [s.w + '×' + s.h + ' cm', mat().label]; if (mat().framed) t.push((P.frames.filter(function (f) { return f.id === S.frame; })[0] || {}).label + ' frame'); if (design && design.templateName) t.push(design.templateName + ' template'); return t; }
    function addToCart() {
      var s = sizeOf(S.size), key = [P.slug, design ? design.id : '', S.material, S.size, mat().framed ? S.frame : ''].join('|'), cart = read('cc_cart', []), hit = null;
      cart.forEach(function (l) { if (l.key === key) hit = l; });
      if (hit) hit.qty = (hit.qty || 1) + 1;
      else cart.push({ key: key, slug: P.slug, name: P.name, type: P.type, personalized: P.personalized, designId: design ? design.id : null, template: P.template || null, art: P.art || null,
        material: S.material, size: S.size, frame: mat().framed ? S.frame : null, frameHex: mat().framed ? frameHex() : null, w: s.w, h: s.h, tags: tags(), sizeLabel: tags().join(' · '), price: priceFor(S.size), qty: 1 });
      if (!write('cc_cart', cart)) { alert(STORAGE_FULL); return; }
      if (design) { design.size = S.size; design.material = S.material; design.frame = frameHex(); DS.save(design); }
      badge();
      var a = $('[data-pf-added]', root); if (a) { a.hidden = false; a.innerHTML = 'Added to your cart ✓ <a href="/pufleg-shop/cart/">View cart</a>'; }
    }
    function cta() {
      var primary = $('[data-pf-primary]', root), ready = $('[data-pf-ready]', root);
      if (!P.personalized) { primary.innerHTML = '<button type="button" class="btn btn-accent btn-block btn-lg" data-pf-addcart>Add to cart · ' + euro(priceFor(S.size)) + '</button>'; }
      else if (!design) { primary.innerHTML = '<button type="button" class="btn btn-accent btn-block btn-lg" data-pf-personalize>Personalize this design</button><p class="pg-cta-sub">Free live preview — nothing to pay until you’re happy.</p>'; }
      else { primary.innerHTML = '<button type="button" class="btn btn-accent btn-block btn-lg" data-pf-addcart>Add to cart · ' + euro(priceFor(S.size)) + '</button>'; }
      ready.hidden = !(P.personalized && design);
      if (design) {
        $('[data-pf-ready-summary]', root).textContent = 'Saved ' + new Date(design.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (design.templateName ? ' · ' + design.templateName + ' template' : '') + '. It’s stored in this browser.';
        var back = $('[data-pf-backcart]', root); if (back) back.hidden = !fromCart;
      }
      var p = $('[data-pf-personalize]', primary); if (p) p.addEventListener('click', function () { openEditor('resume'); });
      var ac = $('[data-pf-addcart]', primary); if (ac) ac.addEventListener('click', addToCart);
    }
    // mode: 'edit' (current design) | 'new' (blank from template) | 'resume' (new, but restore an unsaved draft)
    function openEditor(mode) {
      return Editor(P, { design: mode === 'edit' ? design : null, fresh: mode === 'new', size: S.size, material: S.material, frame: frameHex(), onSave: function (d, x) {
        design = d; if (x && x.size) S.size = x.size;
        if (history.replaceState) history.replaceState(null, '', location.pathname + '?design=' + encodeURIComponent(d.id) + (fromCart ? '&from=cart' : '') + '&view=1');
        refresh();
        var rm = openRoomModal(d.state, opts(), { title: 'Saved! Here it is on the wall', sub: 'Drawn to scale. Switch rooms, wall colours and sizes.', priceFor: priceFor,
          setSize: function (id) { S.size = id; refresh(); },
          actions: '<div class="pf-rm-actions"><button type="button" class="btn btn-ghost" data-close>Keep browsing</button><button type="button" class="btn btn-accent" data-rm-add>Add to cart</button></div>' });
        $('[data-rm-add]', rm.el).addEventListener('click', function () { addToCart(); rm.close(); });
      } });
    }
    var ea = $('[data-pf-edit-again]', root); if (ea) ea.addEventListener('click', function () { openEditor('edit'); });
    var nw = $('[data-pf-new]', root); if (nw) nw.addEventListener('click', function () { design = null; drop('pf_cur_' + P.slug); if (history.replaceState) history.replaceState(null, '', location.pathname); refresh(); openEditor('new'); });
    var pv = $('[data-pf-preview-btn]', root); if (pv) pv.addEventListener('click', function () { openPreview(state(), opts(), design ? 'Your design' : P.name + (P.personalized ? ' — sample' : ''), { priceFor: priceFor, setSize: function (id) { S.size = id; refresh(); } }); });
    var rb = $('[data-pf-room-btn]', root); if (rb) rb.addEventListener('click', function () { var t = $('#rooms'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if (roomsBox) rooms = roomsUI(roomsBox, { state: state, opts: opts, priceFor: priceFor, setSize: function (id) { S.size = id; refresh(); } });

    refresh();
    if (P.personalized) {
      if (qs('start') === '1') openEditor('resume');
      else if (design && qd && qs('view') !== '1') openEditor('edit');
    }
  }

  /* ---------------- cart ---------------- */
  function lineState(it) {
    var d = it.designId ? DS.get(it.designId) : null;
    if (d) return { st: d.state, d: d };
    if (it.type === 'ready-made' || !it.personalized) return { st: PF.readyState(it.art || 'dunes') };
    return { st: it.template && PF.templateById(it.template) ? PF.newState(it.template) : PF.readyState('dunes') };
  }
  function initCart() {
    var root = $('[data-pf-cart]'); if (!root) return;
    var linesEl = $('[data-pf-cart-lines]', root), empty = $('[data-pf-cart-empty]', root), filled = $('[data-pf-cart-filled]', root), gift = $('[data-pf-giftnote]', root);
    if (gift) { gift.value = read('cc_giftnote', ''); gift.addEventListener('input', function () { write('cc_giftnote', gift.value); }); }
    function render() {
      var cart = read('cc_cart', []), n = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
      $('[data-pf-cart-count]', root).textContent = n + (n === 1 ? ' item' : ' items');
      empty.hidden = !!cart.length; filled.hidden = !cart.length; if (!cart.length) return;
      linesEl.innerHTML = cart.map(function (it, i) {
        var ls = lineState(it), s = sizeOf(it.size), w = it.w || s.w, h = it.h || s.h;
        var thumb = PF.mountedSvg(ls.st, { w: w, h: h, material: it.material || 'canvas', frame: it.frameHex || '#1B1B1F', attrs: ' role="img" aria-label="' + esc(it.name) + ' preview"' });
        var link = ls.d ? '<a href="/pufleg-shop/product/' + it.slug + '/?design=' + encodeURIComponent(ls.d.id) + '&amp;from=cart">Edit design</a>' : '<a href="/pufleg-shop/product/' + it.slug + '/">View product</a>';
        var tags = (it.tags || [it.sizeLabel]).filter(Boolean).map(function (t) { return '<span class="pg-cart-tag">' + esc(t) + '</span>'; }).join('');
        var gone = it.personalized && it.designId && !ls.d ? '<p class="pf-ed-warn">This design was deleted from this browser — open the product to design it again.</p>' : '';
        return '<div class="pg-cart-line"><div class="pg-cart-thumb">' + thumb + '</div>' +
          '<div class="pg-cart-line-info"><b>' + esc(it.name) + '</b><div class="pg-cart-tags">' + tags + '</div>' + gone +
          '<div class="pg-cart-line-actions">' + link + '<button type="button" data-rm="' + i + '">Remove</button></div></div>' +
          '<div class="pg-cart-line-right"><div class="pg-qty"><button type="button" data-dec="' + i + '" aria-label="Decrease quantity">−</button><span>' + (it.qty || 1) + '</span><button type="button" data-inc="' + i + '" aria-label="Increase quantity">+</button></div>' +
          '<div class="pg-cart-line-price">' + euro((it.price || 0) * (it.qty || 1)) + '</div></div></div>';
      }).join('');
      var sub = cart.reduce(function (s, it) { return s + (it.price || 0) * (it.qty || 1); }, 0), dl = sub >= FREE_OVER ? 0 : DELIVERY_FEE;
      $('[data-pf-subtotal]', root).textContent = euro(sub); $('[data-pf-delivery]', root).textContent = dl ? euro(dl) : 'Free'; $('[data-pf-total]', root).textContent = euro(sub + dl);
      var fn = $('[data-pf-freenote]', root); fn.hidden = !dl; if (dl) fn.textContent = 'Spend ' + euro(FREE_OVER - sub) + ' more for free delivery.';
      function upd(fn2) { return function () { var c = read('cc_cart', []); fn2(c, +this.getAttribute(this.hasAttribute('data-rm') ? 'data-rm' : this.hasAttribute('data-inc') ? 'data-inc' : 'data-dec')); write('cc_cart', c); badge(); render(); }; }
      $$('[data-rm]', linesEl).forEach(function (b) { b.addEventListener('click', upd(function (c, i) { c.splice(i, 1); })); });
      $$('[data-inc]', linesEl).forEach(function (b) { b.addEventListener('click', upd(function (c, i) { c[i].qty = (c[i].qty || 1) + 1; })); });
      $$('[data-dec]', linesEl).forEach(function (b) { b.addEventListener('click', upd(function (c, i) { c[i].qty = (c[i].qty || 1) - 1; if (c[i].qty < 1) c.splice(i, 1); })); });
    }
    var ap = $('[data-pf-promo-apply]', root), pm = $('[data-pf-promo-msg]', root);
    if (ap) ap.addEventListener('click', function () { var code = ($('[data-pf-promo]', root).value || '').trim(); pm.hidden = false; pm.textContent = code ? 'Sorry, “' + code + '” isn’t a valid code.' : 'Enter a promo code to apply.'; });
    render();
  }

  /* ---------------- saved designs page ---------------- */
  function initSaved() {
    var root = $('[data-pf-saved]'); if (!root) return;
    var grid = $('[data-pf-saved-grid]', root), empty = $('[data-pf-saved-empty]', root);
    function render() {
      var list = DS.list(); empty.hidden = !!list.length; grid.hidden = !list.length;
      grid.innerHTML = list.map(function (d) {
        var s = sizeOf(d.size || PF.typeSpec(d.type).defaultSize), base = '/pufleg-shop/product/' + d.slug + '/?design=' + encodeURIComponent(d.id);
        return '<article class="pg-saved-card"><a class="pg-saved-art" href="' + base + '&amp;view=1">' + PF.cardSvg(d.state, { ratio: s.w / s.h, attrs: ' role="img" aria-label="' + esc(d.name) + '"' }) + '</a>' +
          '<div class="pg-saved-body"><b>' + esc(d.name) + '</b><small>' + esc((d.templateName ? d.templateName + ' · ' : '') + s.w + '×' + s.h + ' cm · saved ' + new Date(d.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) + '</small>' +
          '<div class="pg-saved-act"><a class="btn btn-accent" href="' + base + '&amp;view=1">Order</a><a class="btn btn-ghost" href="' + base + '">Edit</a><button type="button" class="pf-linkbtn" data-del="' + esc(d.id) + '">Delete</button></div></div></article>';
      }).join('');
      $$('[data-del]', grid).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del');
          var c = modal('pf-confirm pf-confirm-sm', '<div class="pf-confirm-card"><div class="pf-pv-head"><div><b>Delete this design?</b><span>It’s removed from this browser. Cart items using it will lose their preview.</span></div><button type="button" class="pf-x" data-close aria-label="Close">' + X + '</button></div><div class="pf-confirm-actions"><button type="button" class="btn btn-ghost" data-close>Keep it</button><button type="button" class="btn btn-accent" data-yes data-autofocus>Delete</button></div></div>', { label: 'Delete design' });
          $('[data-yes]', c.el).addEventListener('click', function () { DS.remove(id); c.close(); render(); });
        });
      });
    }
    render();
  }

  /* ---------------- templates gallery filters ---------------- */
  function initGallery() {
    var root = $('[data-pf-gallery]'); if (!root) return;
    function set(type) {
      $$('[data-gal-type]', root).forEach(function (b) { var on = b.getAttribute('data-gal-type') === type; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      $$('[data-gal-card]', root).forEach(function (c) { c.hidden = type !== 'all' && c.getAttribute('data-gal-card') !== type; });
    }
    $$('[data-gal-type]', root).forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-gal-type')); if (history.replaceState) history.replaceState(null, '', b.getAttribute('data-gal-type') === 'all' ? location.pathname : '?type=' + b.getAttribute('data-gal-type')); }); });
    set(qs('type') || 'all');
  }

  badge();
  initProduct();
  initCart();
  initSaved();
  initGallery();
})();
