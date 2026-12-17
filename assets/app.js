(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Mobile drawer ---------- */
  var drawer = $('[data-drawer]');
  function setMenuAria(open) { $$('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); }); }
  function openDrawer() { if (drawer) { drawer.hidden = false; drawer.classList.add('is-open'); document.body.style.overflow = 'hidden'; setMenuAria(true); } }
  function closeDrawer() { if (drawer) { drawer.hidden = true; drawer.classList.remove('is-open', 'search-focused'); document.body.style.overflow = ''; setMenuAria(false); $$('[data-m-search]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); } }
  $$('[data-menu-open]').forEach(function (b) { b.addEventListener('click', openDrawer); });
  $$('[data-drawer-close]').forEach(function (b) { b.addEventListener('click', closeDrawer); });

  /* ---------- Mobile search: open the drawer with the search field focused
       (matches the original's search state, which is the slide-in menu). ---------- */
  function openSearch() {
    openDrawer();
    drawer && drawer.classList.add('search-focused');
    $$('[data-m-search]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    setTimeout(function () { var i = $('.m-search input'); if (i) i.focus(); }, 50);
  }
  $$('[data-m-search]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); openSearch(); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  /* ---------- Help menu ---------- */
  var helpBtn = $('[data-help-btn]');
  var helpMenu = $('[data-help-menu]');
  if (helpBtn && helpMenu) {
    helpBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !helpMenu.hidden;
      helpMenu.hidden = open;
      helpBtn.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', function (e) {
      if (!helpMenu.hidden && !helpMenu.contains(e.target) && e.target !== helpBtn) {
        helpMenu.hidden = true; helpBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- FAQ: items open/close independently (native disclosure) ---------- */

  /* ---------- Store helpers (localStorage) ---------- */
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  /* ---------- Cart badge ---------- */
  function refreshCartBadge() {
    var cart = read('cc_cart');
    var n = cart.reduce(function (s, i) { return s + (i.qty || 1); }, 0);
    $$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.hidden = n === 0; });
    return cart;
  }

  /* ---------- Saved hearts ---------- */
  function refreshHearts() {
    var saved = read('cc_saved');
    $$('.save-heart').forEach(function (h) {
      var card = h.closest('.product-card');
      var name = card ? (card.querySelector('.pc-title') || {}).textContent : '';
      h.classList.toggle('is-saved', saved.indexOf(name) !== -1);
    });
  }
  $$('.save-heart').forEach(function (h) {
    h.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var card = h.closest('.product-card');
      var name = card ? (card.querySelector('.pc-title') || {}).textContent : '';
      var saved = read('cc_saved');
      var i = saved.indexOf(name);
      if (i === -1) saved.push(name); else saved.splice(i, 1);
      write('cc_saved', saved);
      refreshHearts();
    });
  });

  /* ---------- Size chips (generic single-select within group) ---------- */
  $$('.size-chips, .cz-sizes').forEach(function (group) {
    $$('.size-chip', group).forEach(function (chip) {
      chip.addEventListener('click', function () {
        $$('.size-chip', group).forEach(function (c) { c.classList.remove('is-selected'); });
        chip.classList.add('is-selected');
        if (group.classList.contains('cz-sizes')) updateCzTotal();
      });
    });
  });

  /* ---------- Customizer ---------- */
  var czCanvas = $('[data-canvas]');
  function updateCzTotal() {
    var sel = $('.cz-sizes .size-chip.is-selected');
    var price = sel ? parseFloat(sel.getAttribute('data-price')) : 0;
    var t = $('[data-total]'); if (t) t.textContent = '$' + price.toFixed(2);
  }
  if (czCanvas) {
    // text binding
    ['line1', 'line2', 'line3'].forEach(function (k) {
      var input = $('[data-input="' + k + '"]');
      var out = $('[data-' + k + ']');
      if (input && out) input.addEventListener('input', function () { out.textContent = input.value; });
    });
    // design selection -> tint motif
    $$('[data-design]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('[data-design]').forEach(function (b) { b.classList.remove('is-selected'); });
        btn.classList.add('is-selected');
        var motif = $('[data-motif]');
        var hue = btn.getAttribute('data-hue');
        var mono = btn.getAttribute('data-mono');
        if (motif) {
          motif.style.background = mono
            ? 'linear-gradient(135deg,#e9e7e4,#8a8785)'
            : 'linear-gradient(135deg,hsl(' + hue + ' 40% 72%),hsl(' + ((+hue + 40) % 360) + ' 45% 48%))';
        }
      });
    });
    // photo upload
    var fileInput = $('[data-file]');
    var photo = $('[data-photo]');
    var removeBtn = $('[data-remove-photo]');
    if (fileInput && photo) {
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        var url = URL.createObjectURL(f);
        photo.src = url; photo.hidden = false;
        czCanvas.classList.add('has-photo');
        if (removeBtn) removeBtn.hidden = false;
      });
    }
    if (removeBtn) removeBtn.addEventListener('click', function () {
      photo.hidden = true; photo.removeAttribute('src');
      czCanvas.classList.remove('has-photo');
      removeBtn.hidden = true; if (fileInput) fileInput.value = '';
    });
    // add to cart
    var addBtn = $('[data-add-to-cart]');
    if (addBtn) addBtn.addEventListener('click', function () {
      var sel = $('.cz-sizes .size-chip.is-selected');
      var design = $('[data-design].is-selected');
      var cart = read('cc_cart');
      cart.push({
        name: design ? design.getAttribute('data-name') : 'Custom Canvas',
        size: sel ? (sel.querySelector('b') || {}).textContent : '',
        price: sel ? parseFloat(sel.getAttribute('data-price')) : 0,
        qty: 1
      });
      write('cc_cart', cart);
      refreshCartBadge();
      var added = $('[data-added]'); if (added) { added.hidden = false; setTimeout(function () { added.hidden = true; }, 2500); }
    });
    updateCzTotal();
  }

  /* ---------- Toast "added to cart" helper ---------- */
  function flashAdded(el) { if (el) { el.hidden = false; setTimeout(function () { el.hidden = true; }, 2500); } }

  /* ---------- Product page (PDP) ---------- */
  $$('[data-pdp-form]').forEach(function (form) {
    function selected(group) { return group ? $('.is-selected', group) : null; }
    function sizePrice() {
      var s = $('[data-sizes] [data-size].is-selected', form);
      return s ? parseFloat(s.getAttribute('data-price')) : 0;
    }
    function optsTotal() {
      var sum = 0;
      $$('[data-opt]', form).forEach(function (g) {
        var c = selected(g);
        if (c) sum += parseFloat(c.getAttribute('data-delta')) || 0;
      });
      return sum;
    }
    function optsSummary() {
      var parts = [];
      $$('[data-opt]', form).forEach(function (g) {
        var c = selected(g);
        if (c) parts.push(c.textContent.replace(/\s*\+[€$].*$/, '').trim());
      });
      return parts.join(' · ');
    }
    function recalc() {
      var t = sizePrice() + optsTotal();
      var out = $('[data-pdp-total]', form);
      if (out) out.textContent = '€' + t.toFixed(2);
      return t;
    }
    function wireGroup(group) {
      $$('[data-size],[data-choice]', group).forEach(function (chip) {
        chip.addEventListener('click', function (e) {
          e.preventDefault();
          var sibs = chip.parentNode.children;
          for (var i = 0; i < sibs.length; i++) sibs[i].classList.remove('is-selected');
          chip.classList.add('is-selected');
          recalc();
        });
      });
    }
    var sizes = $('[data-sizes]', form); if (sizes) wireGroup(sizes);
    $$('[data-opt] .pf-opt-choices', form).forEach(wireGroup);
    var add = $('[data-pdp-add]', form);
    if (add) add.addEventListener('click', function () {
      var size = $('[data-sizes] [data-size].is-selected', form);
      var cart = read('cc_cart');
      cart.push({
        slug: form.getAttribute('data-slug'),
        name: form.getAttribute('data-name'),
        size: (size ? (size.querySelector('b') || {}).textContent : '') + (optsSummary() ? ' · ' + optsSummary() : ''),
        price: recalc(), qty: 1
      });
      write('cc_cart', cart); refreshCartBadge();
      flashAdded($('[data-pdp-added]', form));
    });
    // gallery thumbnails
    var main = $('[data-pdp-main] img', form.closest('.pf-pdp-grid') || document);
    $$('.pf-pdp-thumb').forEach(function (th) {
      th.addEventListener('click', function () {
        $$('.pf-pdp-thumb').forEach(function (t) { t.classList.remove('is-selected'); });
        th.classList.add('is-selected');
        var bg = th.style.backgroundImage.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        if (main && bg) main.src = bg;
      });
    });
    recalc();
  });

  /* ---------- Pufleg customizer ---------- */
  var czStage = $('[data-cz-stage]');
  var czDataEl = $('#pf-cz-data');
  if (czStage && czDataEl) {
    var PRODUCTS = [];
    try { PRODUCTS = JSON.parse(czDataEl.textContent); } catch (e) { PRODUCTS = []; }
    var sel = $('[data-cz-product]');
    var sizesWrap = $('[data-cz-sizes]');
    var optsWrap = $('[data-cz-options]');
    var totalEl = $('[data-cz-total]');
    var frame = $('[data-cz-frame]');
    var photo = $('[data-cz-photo]');
    var emptyEl = $('[data-cz-empty]');
    var fileInput = $('[data-cz-file]');
    var removeBtn = $('[data-cz-remove]');
    var current = null;

    PRODUCTS.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p.slug; o.textContent = p.name + ' — ' + p.category;
      sel.appendChild(o);
    });

    function priceNow() {
      var s = $('[data-size].is-selected', sizesWrap);
      var base = s ? parseFloat(s.getAttribute('data-price')) : 0;
      var sum = 0;
      $$('.pf-opt-choices', optsWrap).forEach(function (g) {
        var c = $('.is-selected', g);
        if (c) sum += parseFloat(c.getAttribute('data-delta')) || 0;
      });
      return base + sum;
    }
    function updateTotal() { if (totalEl) totalEl.textContent = '€' + priceNow().toFixed(2); }

    function singleSelect(group, chip) {
      $$('button', group).forEach(function (b) { b.classList.remove('is-selected'); });
      chip.classList.add('is-selected');
    }

    function renderControls(p) {
      sizesWrap.innerHTML = p.sizes.map(function (s, i) {
        return '<button type="button" class="pf-size-chip' + (i === 0 ? ' is-selected' : '') + '" data-size data-price="' + s.price + '"><b>' + s.label + '</b><span>€' + s.price.toFixed(2) + '</span></button>';
      }).join('');
      $$('[data-size]', sizesWrap).forEach(function (chip) {
        chip.addEventListener('click', function () { singleSelect(sizesWrap, chip); updateTotal(); });
      });
      optsWrap.innerHTML = p.options.map(function (g) {
        return '<div class="pf-opt"><span class="pf-opt-label">' + g.label + '</span><div class="pf-opt-choices">'
          + g.choices.map(function (c, i) {
            return '<button type="button" class="pf-opt-chip' + (i === 0 ? ' is-selected' : '') + '" data-delta="' + c.delta + '">' + c.label + (c.delta ? ' <small>+€' + c.delta + '</small>' : '') + '</button>';
          }).join('') + '</div></div>';
      }).join('');
      $$('.pf-opt-choices', optsWrap).forEach(function (group) {
        $$('button', group).forEach(function (chip) {
          chip.addEventListener('click', function () { singleSelect(group, chip); updateTotal(); });
        });
      });
    }

    function selectProduct(slug) {
      var p = PRODUCTS.filter(function (x) { return x.slug === slug; })[0] || PRODUCTS[0];
      if (!p) return;
      current = p;
      sel.value = p.slug;
      frame.style.setProperty('--cz-tint', 'url("' + p.art + '")');
      renderControls(p);
      updateTotal();
    }

    sel.addEventListener('change', function () { selectProduct(sel.value); });

    if (fileInput && photo) {
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        var url = URL.createObjectURL(f);
        photo.src = url; photo.hidden = false;
        frame.classList.add('has-photo');
        if (emptyEl) emptyEl.hidden = true;
        if (removeBtn) removeBtn.hidden = false;
      });
    }
    if (removeBtn) removeBtn.addEventListener('click', function () {
      photo.hidden = true; photo.removeAttribute('src');
      frame.classList.remove('has-photo');
      if (emptyEl) emptyEl.hidden = false;
      removeBtn.hidden = true; if (fileInput) fileInput.value = '';
    });

    var czAdd = $('[data-cz-add]');
    if (czAdd) czAdd.addEventListener('click', function () {
      if (!current) return;
      var s = $('[data-size].is-selected', sizesWrap);
      var opts = [];
      $$('.pf-opt-choices', optsWrap).forEach(function (g) {
        var c = $('.is-selected', g);
        if (c) opts.push(c.textContent.replace(/\s*\+[€$].*$/, '').trim());
      });
      var cart = read('cc_cart');
      cart.push({
        slug: current.slug,
        name: current.name,
        size: (s ? (s.querySelector('b') || {}).textContent : '') + (opts.length ? ' · ' + opts.join(' · ') : '') + (photo && !photo.hidden ? ' · with photo' : ''),
        price: priceNow(), qty: 1
      });
      write('cc_cart', cart); refreshCartBadge();
      flashAdded($('[data-cz-added]'));
    });

    var hash = (location.hash || '').replace('#', '');
    selectProduct(hash || (PRODUCTS[0] && PRODUCTS[0].slug));
  }

  /* ---------- Cart page render ---------- */
  var DELIVERY_FEE = 4.95, FREE_OVER = 50;
  function cartTotals(cart) {
    var sub = cart.reduce(function (s, it) { return s + (it.price || 0) * (it.qty || 1); }, 0);
    var delivery = (sub === 0 || sub >= FREE_OVER) ? 0 : DELIVERY_FEE;
    return { sub: sub, delivery: delivery, total: sub + delivery };
  }
  function euro(n) { return '€' + n.toFixed(2); }

  var cartLines = $('[data-cart-lines]');
  if (cartLines) {
    var emptyEl = $('[data-cart-empty]');
    var filledEl = $('[data-cart-filled]');
    var label = $('[data-cart-items-label]');

    function renderCart() {
      var cart = read('cc_cart');
      var n = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
      if (label) label.textContent = n + (n === 1 ? ' item' : ' items');
      if (!cart.length) {
        if (emptyEl) emptyEl.hidden = false;
        if (filledEl) filledEl.hidden = true;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      if (filledEl) filledEl.hidden = false;
      cartLines.innerHTML = cart.map(function (it, idx) {
        var hue = (it.name ? it.name.length * 23 : 40) % 360;
        var edit = it.slug ? '/pufleg-shop/customize/#' + it.slug : '/pufleg-shop/customize/';
        return '<div class="cart-line">'
          + '<div class="cart-line-art" style="background:linear-gradient(135deg,hsl(' + hue + ' 70% 72%),hsl(' + ((hue + 45) % 360) + ' 72% 52%))"></div>'
          + '<div class="cart-line-info"><b>' + it.name + '</b><span>' + (it.size || '') + '</span>'
          + '<div class="cart-line-actions"><a href="' + edit + '">Edit design</a><button type="button" class="cart-line-remove" data-remove="' + idx + '">Remove</button></div></div>'
          + '<div class="cart-line-right">'
          + '<div class="cart-qty"><button type="button" data-dec="' + idx + '" aria-label="Decrease quantity">−</button><span>' + (it.qty || 1) + '</span><button type="button" data-inc="' + idx + '" aria-label="Increase quantity">+</button></div>'
          + '<div class="cart-line-price">' + euro((it.price || 0) * (it.qty || 1)) + '</div></div></div>';
      }).join('');
      var t = cartTotals(cart);
      var sEl = $('[data-cart-subtotal]'); if (sEl) sEl.textContent = euro(t.sub);
      var dEl = $('[data-cart-delivery]'); if (dEl) dEl.textContent = t.delivery === 0 ? 'Free' : euro(t.delivery);
      var tEl = $('[data-cart-total]'); if (tEl) tEl.textContent = euro(t.total);
      var note = $('[data-cart-freenote]');
      if (note) {
        if (t.delivery === 0) { note.hidden = true; }
        else { note.hidden = false; note.textContent = 'Spend ' + euro(FREE_OVER - t.sub) + ' more for free delivery.'; }
      }
      $$('[data-remove]', cartLines).forEach(function (b) {
        b.addEventListener('click', function () { var c = read('cc_cart'); c.splice(+b.getAttribute('data-remove'), 1); write('cc_cart', c); refreshCartBadge(); renderCart(); });
      });
      $$('[data-inc]', cartLines).forEach(function (b) {
        b.addEventListener('click', function () { var c = read('cc_cart'); var i = +b.getAttribute('data-inc'); c[i].qty = (c[i].qty || 1) + 1; write('cc_cart', c); refreshCartBadge(); renderCart(); });
      });
      $$('[data-dec]', cartLines).forEach(function (b) {
        b.addEventListener('click', function () { var c = read('cc_cart'); var i = +b.getAttribute('data-dec'); c[i].qty = (c[i].qty || 1) - 1; if (c[i].qty < 1) c.splice(i, 1); write('cc_cart', c); refreshCartBadge(); renderCart(); });
      });
    }
    renderCart();
  }

  /* ---------- Checkout page ---------- */
  var coSummary = $('[data-co-lines]');
  if (coSummary) {
    var ccart = read('cc_cart');
    if (!ccart.length) {
      var coEmpty = $('[data-co-empty]'); if (coEmpty) coEmpty.hidden = false;
      var coMain = $('[data-co-main]'); if (coMain) coMain.hidden = true;
    } else {
      coSummary.innerHTML = ccart.map(function (it) {
        return '<div class="co-line"><span class="co-line-name">' + it.name + ' <small>×' + (it.qty || 1) + '</small><br><em>' + (it.sizeLabel || it.size || '') + '</em></span><span class="co-line-price">' + euro((it.price || 0) * (it.qty || 1)) + '</span></div>';
      }).join('');
      var ct = cartTotals(ccart);
      var cs = $('[data-co-subtotal]'); if (cs) cs.textContent = euro(ct.sub);
      var cd = $('[data-co-delivery]'); if (cd) cd.textContent = ct.delivery === 0 ? 'Free' : euro(ct.delivery);
      var ctot = $('[data-co-total]'); if (ctot) ctot.textContent = euro(ct.total);
    }
    var payBtn = $('[data-co-pay]');
    var coForm = $('[data-co-form]');
    if (payBtn && coForm) {
      payBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (!coForm.checkValidity()) { coForm.reportValidity(); return; }
        var msg = $('[data-co-msg]');
        if (msg) { msg.hidden = false; msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      });
    }
  }

  /* ---------- Contact form ---------- */
  var contactForm = $('[data-contact-form]');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!contactForm.checkValidity()) { contactForm.reportValidity(); return; }
      var sent = $('[data-contact-sent]');
      if (sent) sent.hidden = false;
      contactForm.reset();
    });
  }

  /* ---------- Saved page render ---------- */
  var savedGrid = $('[data-saved-grid]');
  if (savedGrid) {
    var saved = read('cc_saved');
    if (saved.length) {
      $('[data-saved-empty]').hidden = true;
      savedGrid.hidden = false;
      savedGrid.innerHTML = saved.map(function (n, i) {
        return '<div class="card product-card"><div class="card-media"><div class="art" style="background:linear-gradient(135deg,hsl(' + (i * 37 % 360) + ' 42% 80%),hsl(' + ((i * 37 + 40) % 360) + ' 48% 60%))"></div></div>'
          + '<div class="card-body"><b class="pc-title">' + n + '</b><span class="price">From $49.95</span></div></div>';
      }).join('');
    }
  }

  refreshCartBadge();
  refreshHearts();

  /* ================= Templates page: category tabs ================= */
  var tplGrid = $('[data-tpl-grid]');
  if (tplGrid) {
    $$('.tpl-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var cat = tab.getAttribute('data-cat');
        $$('.tpl-tab').forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        $$('.tpl-card', tplGrid).forEach(function (card) {
          card.hidden = !(cat === 'All' || card.getAttribute('data-card-cat') === cat);
        });
      });
    });
  }

  /* ================= Template editor ================= */
  var edCanvas = $('[data-ed-canvas]');
  if (edCanvas) initEditor(edCanvas);

  function initEditor(canvas) {
    var dataEl = $('#tpl-data');
    var data = {};
    try { data = JSON.parse(dataEl.textContent); } catch (e) { return; }
    var fonts = data.fonts || {};
    var icons = data.svgIcons || {};
    var params = new URLSearchParams(location.search);
    var id = params.get('t');
    var tpl = (data.templates || []).filter(function (t) { return t.id === id; })[0];
    var emptyEl = $('[data-ed-empty]');
    var controlsEl = $('[data-ed-controls]');
    var actionsEl = $('[data-ed-actions]');
    if (!tpl) { if (emptyEl) emptyEl.hidden = false; return; }
    if (emptyEl) emptyEl.hidden = true;
    if (actionsEl) actionsEl.hidden = false;

    tpl = JSON.parse(JSON.stringify(tpl)); // deep copy; edits don't touch the shared template

    var nameEl = $('[data-ed-name]'); if (nameEl) nameEl.textContent = tpl.name;
    var sizeEl = $('[data-ed-size]');

    function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function escAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;'); }
    function toHex(c) {
      if (/^#[0-9a-f]{6}$/i.test(c)) return c;
      if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return '#ffffff';
    }
    function loadImg(src) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = src; }); }

    /* ---------- Invoice mode ---------- */
    if (tpl.invoice) { initInvoice(); return; }

    /* ---------- Frames (single design or presentation slides) ---------- */
    var frames = (tpl.slides && tpl.slides.length) ? tpl.slides : [{ background: tpl.background, layers: tpl.layers }];
    var cur = 0;
    function frame() { return frames[cur]; }
    function layerEl(lid) { return canvas.querySelector('[data-layer="' + lid + '"]'); }

    function bleedHtml() {
      if (!tpl.print) return '';
      var px = 3 / 25.4 * 300, ix = px / tpl.size.w * 100, iy = px / tpl.size.h * 100;
      return '<div class="tpl-bleed" style="left:' + ix.toFixed(3) + '%;top:' + iy.toFixed(3) + '%;width:' + (100 - 2 * ix).toFixed(3) + '%;height:' + (100 - 2 * iy).toFixed(3) + '%"></div>';
    }
    function layerHtml(l) {
      var pos = 'left:' + l.x + '%;top:' + l.y + '%;width:' + l.w + '%;';
      if (l.type === 'text') {
        var st = pos + 'font-family:' + (fonts[l.font] || 'sans-serif') + ';font-size:' + l.size + 'cqw;font-weight:' + (l.weight || 400)
          + ';color:' + l.color + ';text-align:' + (l.align || 'left') + ';' + (l.italic ? 'font-style:italic;' : '') + 'line-height:1.1;white-space:pre-line;';
        return '<div class="tpl-layer tpl-text" style="' + st + '" data-layer="' + l.id + '">' + escHtml(String(l.text).replace(/\\n/g, '\n')) + '</div>';
      }
      if (l.type === 'image') {
        var ist = pos + 'height:' + l.h + '%;border-radius:' + l.radius + 'px;';
        var imgTag = l.src ? '<img class="tpl-image-src" alt="" src="' + l.src + '" />' : '<img class="tpl-image-src" alt="" hidden />';
        var lab = l.src ? '<span class="tpl-image-label" hidden>' : '<span class="tpl-image-label">';
        return '<div class="tpl-layer tpl-image" style="' + ist + '" data-layer="' + l.id + '">' + imgTag + lab + escHtml(l.label || 'Image') + '</span></div>';
      }
      if (l.type === 'icon') {
        var kst = pos + 'height:' + l.h + '%;';
        return '<div class="tpl-layer tpl-icon" style="' + kst + '" data-layer="' + l.id + '"><svg viewBox="0 0 100 100" fill="' + l.color + '" style="width:100%;height:100%;display:block">' + (icons[l.icon] || '') + '</svg></div>';
      }
      var sst = pos + 'height:' + l.h + '%;';
      if (l.color && l.color !== 'transparent') sst += 'background:' + l.color + ';';
      if (l.border) sst += 'border:' + (l.borderW || 1) + 'px solid ' + l.border + ';';
      if (l.shape === 'circle') sst += 'border-radius:50%;';
      else if (l.shape === 'line') sst += 'border-radius:2px;';
      else sst += 'border-radius:' + (l.radius || 0) + 'px;';
      return '<div class="tpl-layer tpl-shape" style="' + sst + '" data-layer="' + l.id + '"></div>';
    }
    function framesHtml(f) { return (f.layers || []).map(layerHtml).join(''); }

    function renderCanvas() {
      var f = frame();
      var transparent = f.background === 'transparent';
      canvas.style.cssText = 'aspect-ratio:' + tpl.size.w + '/' + tpl.size.h + ';' + (transparent ? '' : 'background:' + f.background + ';');
      canvas.classList.toggle('is-transparent', transparent);
      canvas.innerHTML = framesHtml(f) + bleedHtml();
    }

    function updateSizeNote() {
      if (!sizeEl) return;
      sizeEl.textContent = (frames.length > 1 ? 'Slide ' + (cur + 1) + ' of ' + frames.length + ' · ' : '') + 'Canvas ' + tpl.size.w + '×' + tpl.size.h;
    }

    /* ---------- Slide strip ---------- */
    var slidesEl = $('[data-ed-slides]');
    var stripEl = $('[data-ed-slides-strip]');
    function renderSlides() {
      if (!tpl.slides) { if (slidesEl) slidesEl.hidden = true; return; }
      slidesEl.hidden = false;
      stripEl.innerHTML = frames.map(function (f, i) {
        return '<button type="button" class="ed-slide-thumb' + (i === cur ? ' is-active' : '') + '" data-slide="' + i + '">'
          + '<span class="ed-slide-num">' + (i + 1) + '</span>'
          + '<div class="tpl-canvas ed-thumb-canvas' + (f.background === 'transparent' ? ' is-transparent' : '') + '" style="aspect-ratio:' + tpl.size.w + '/' + tpl.size.h + ';' + (f.background === 'transparent' ? '' : 'background:' + f.background) + '">' + framesHtml(f) + '</div></button>';
      }).join('');
      $$('[data-slide]', stripEl).forEach(function (b) {
        b.addEventListener('click', function () { cur = +b.getAttribute('data-slide'); renderAll(); });
      });
    }
    function renderAll() { renderCanvas(); buildControls(); renderSlides(); updateSizeNote(); }

    if (slidesEl && tpl.slides) {
      $('[data-slide-add]').addEventListener('click', function () {
        frames.splice(cur + 1, 0, { background: frame().background, layers: [{ type: 'text', id: 'nt' + Date.now(), text: 'New slide', x: 8, y: 44, w: 84, align: 'center', size: 6, weight: 700, color: '#ffffff', font: 'Poppins' }] });
        cur++; renderAll();
      });
      $('[data-slide-dup]').addEventListener('click', function () {
        frames.splice(cur + 1, 0, JSON.parse(JSON.stringify(frame()))); cur++; renderAll();
      });
      $('[data-slide-del]').addEventListener('click', function () {
        if (frames.length <= 1) return;
        frames.splice(cur, 1); if (cur >= frames.length) cur = frames.length - 1; renderAll();
      });
      $('[data-slide-left]').addEventListener('click', function () {
        if (cur === 0) return; var t = frames[cur]; frames[cur] = frames[cur - 1]; frames[cur - 1] = t; cur--; renderAll();
      });
      $('[data-slide-right]').addEventListener('click', function () {
        if (cur >= frames.length - 1) return; var t = frames[cur]; frames[cur] = frames[cur + 1]; frames[cur + 1] = t; cur++; renderAll();
      });
    }

    /* ---------- Controls for the current frame ---------- */
    function buildControls() {
      if (controlsEl) controlsEl.hidden = false;
      var f = frame();
      var html = '<div class="ed-group"><span class="ed-group-title">Background</span>'
        + '<label class="ed-color"><input type="color" data-bg value="' + toHex(f.background) + '" /><span>Fill colour</span></label></div>';
      f.layers.forEach(function (l, i) {
        if (l.type === 'text') {
          var opts = (data.fontList || []).map(function (ff) { return '<option value="' + ff + '"' + (ff === l.font ? ' selected' : '') + '>' + ff + '</option>'; }).join('');
          html += '<div class="ed-group"><span class="ed-group-title">Text</span>'
            + '<label class="ed-field"><span>Words</span><input type="text" data-layer-text="' + i + '" value="' + escAttr(String(l.text).replace(/\\n/g, ' ')) + '" /></label>'
            + '<div class="ed-row"><label class="ed-field"><span>Font</span><select data-layer-font="' + i + '">' + opts + '</select></label>'
            + '<label class="ed-color ed-color-sm"><input type="color" data-layer-color="' + i + '" value="' + toHex(l.color) + '" /><span>Colour</span></label></div></div>';
        } else if (l.type === 'image') {
          html += '<div class="ed-group"><span class="ed-group-title">' + escHtml(l.label || 'Image') + '</span>'
            + '<label class="ed-upload"><input type="file" accept="image/*" data-layer-img="' + i + '" hidden /><span>Upload image</span></label>'
            + '<button type="button" class="ed-img-remove link-accent" data-layer-img-remove="' + i + '" hidden>Remove</button></div>';
        }
      });
      controlsEl.innerHTML = html;

      var bg = $('[data-bg]', controlsEl);
      if (bg) bg.addEventListener('input', function () { f.background = bg.value; canvas.style.background = bg.value; canvas.classList.remove('is-transparent'); renderSlides(); });

      $$('[data-layer-text]', controlsEl).forEach(function (inp) {
        inp.addEventListener('input', function () {
          var l = f.layers[+inp.getAttribute('data-layer-text')]; l.text = inp.value;
          var el = layerEl(l.id); if (el) el.textContent = inp.value; renderSlides();
        });
      });
      $$('[data-layer-font]', controlsEl).forEach(function (sel) {
        sel.addEventListener('change', function () {
          var l = f.layers[+sel.getAttribute('data-layer-font')]; l.font = sel.value;
          var el = layerEl(l.id); if (el) el.style.fontFamily = fonts[sel.value] || 'sans-serif'; renderSlides();
        });
      });
      $$('[data-layer-color]', controlsEl).forEach(function (c) {
        c.addEventListener('input', function () {
          var l = f.layers[+c.getAttribute('data-layer-color')]; l.color = c.value;
          var el = layerEl(l.id); if (el) el.style.color = c.value; renderSlides();
        });
      });
      $$('[data-layer-img]', controlsEl).forEach(function (fi) {
        fi.addEventListener('change', function () {
          var file = fi.files && fi.files[0]; if (!file) return;
          var l = f.layers[+fi.getAttribute('data-layer-img')];
          var reader = new FileReader();
          reader.onload = function () {
            l.src = reader.result;
            var el = layerEl(l.id); if (el) { var img = el.querySelector('.tpl-image-src'); var lab = el.querySelector('.tpl-image-label'); img.src = l.src; img.hidden = false; if (lab) lab.hidden = true; }
            var rm = $('[data-layer-img-remove="' + fi.getAttribute('data-layer-img') + '"]', controlsEl); if (rm) rm.hidden = false;
            renderSlides();
          };
          reader.readAsDataURL(file);
        });
      });
      $$('[data-layer-img-remove]', controlsEl).forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = b.getAttribute('data-layer-img-remove'); var l = f.layers[+idx]; delete l.src;
          var el = layerEl(l.id); if (el) { var img = el.querySelector('.tpl-image-src'); var lab = el.querySelector('.tpl-image-label'); img.hidden = true; img.removeAttribute('src'); if (lab) lab.hidden = false; }
          var inp = $('[data-layer-img="' + idx + '"]', controlsEl); if (inp) inp.value = '';
          b.hidden = true; renderSlides();
        });
      });
    }

    /* ---------- Rasterise + export ---------- */
    function paintBg(ctx, W, H, bg, whiteFirst) {
      if (whiteFirst && (!bg || bg === 'transparent')) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); return; }
      if (!bg || bg === 'transparent') return;
      var g = bg.match(/^linear-gradient\(([^,]+),\s*(#[0-9a-fA-F]{3,6}|[a-z]+)[^,]*,\s*(#[0-9a-fA-F]{3,6}|[a-z]+)/);
      if (g) {
        var ang = parseFloat(g[1]) || 135, a = ang * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(W * dx) + Math.abs(H * dy);
        var grad = ctx.createLinearGradient(W / 2 - dx * len / 2, H / 2 - dy * len / 2, W / 2 + dx * len / 2, H / 2 + dy * len / 2);
        grad.addColorStop(0, g[2]); grad.addColorStop(1, g[3]); ctx.fillStyle = grad;
      } else { ctx.fillStyle = bg; }
      ctx.fillRect(0, 0, W, H);
    }
    function drawLayer(ctx, l, W, H) {
      if (l.type === 'text') {
        var px = l.size / 100 * W;
        ctx.font = (l.italic ? 'italic ' : '') + (l.weight || 400) + ' ' + px + 'px ' + (fonts[l.font] || 'sans-serif');
        ctx.fillStyle = l.color; ctx.textBaseline = 'top'; ctx.textAlign = l.align || 'left';
        var bx = l.x / 100 * W, bw = l.w / 100 * W, ax = l.align === 'center' ? bx + bw / 2 : (l.align === 'right' ? bx + bw : bx);
        var y = l.y / 100 * H;
        String(l.text).replace(/\\n/g, '\n').split('\n').forEach(function (ln) { ctx.fillText(ln, ax, y); y += px * 1.1; });
        return;
      }
      if (l.type === 'shape') {
        var x = l.x / 100 * W, y2 = l.y / 100 * H, w = l.w / 100 * W, h = l.h / 100 * H;
        ctx.beginPath();
        if (l.shape === 'circle') ctx.ellipse(x + w / 2, y2 + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); else ctx.rect(x, y2, w, h);
        if (l.color && l.color !== 'transparent') { ctx.fillStyle = l.color; ctx.fill(); }
        if (l.border) { ctx.lineWidth = (l.borderW || 1) / 100 * W; ctx.strokeStyle = l.border; ctx.stroke(); }
        return;
      }
      if (l.type === 'icon') {
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="' + l.color + '">' + (icons[l.icon] || '') + '</svg>';
        return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)).then(function (im) { ctx.drawImage(im, l.x / 100 * W, l.y / 100 * H, l.w / 100 * W, l.h / 100 * H); });
      }
      if (l.type === 'image' && l.src) {
        return loadImg(l.src).then(function (im) { ctx.drawImage(im, l.x / 100 * W, l.y / 100 * H, l.w / 100 * W, l.h / 100 * H); }).catch(function () {});
      }
    }
    function rasterize(f, whiteBg) {
      var W = tpl.size.w, H = tpl.size.h, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      paintBg(ctx, W, H, f.background, whiteBg);
      return (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
        var chain = Promise.resolve();
        (f.layers || []).forEach(function (l) { chain = chain.then(function () { return drawLayer(ctx, l, W, H); }); });
        return chain;
      }).then(function () { return cv; });
    }
    function slug() { return (tpl.name || 'design').replace(/[^a-z0-9]+/gi, '-').toLowerCase(); }
    function downloadBytes(bytes, name, mime) {
      var blob = new Blob([bytes], { type: mime }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    function canvasToBlob(cv, type, q) { return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, type, q); }); }

    function busy(btn, promise) {
      if (!btn) return promise;
      btn.disabled = true; var orig = btn.textContent; btn.textContent = 'Preparing…';
      return promise.then(function () { btn.textContent = orig; btn.disabled = false; }, function () { btn.textContent = orig; btn.disabled = false; });
    }

    var addBtn = $('[data-ed-add]');
    if (addBtn) addBtn.addEventListener('click', function () {
      var cart = read('cc_cart');
      cart.push({ name: tpl.name + ' (custom)', size: tpl.size.w + '×' + tpl.size.h, price: 49.95, qty: 1 });
      write('cc_cart', cart); refreshCartBadge();
      var added = $('[data-ed-added]'); if (added) { added.hidden = false; setTimeout(function () { added.hidden = true; }, 2500); }
    });
    var pngBtn = $('[data-ed-export]');
    if (pngBtn) pngBtn.addEventListener('click', function () {
      busy(pngBtn, rasterize(frame(), false).then(function (cv) { return canvasToBlob(cv, 'image/png'); })
        .then(function (b) { return b.arrayBuffer(); })
        .then(function (ab) { downloadBytes(new Uint8Array(ab), slug() + (frames.length > 1 ? '-slide' + (cur + 1) : '') + '.png', 'image/png'); }));
    });
    var pdfBtn = $('[data-ed-pdf]');
    if (pdfBtn) pdfBtn.addEventListener('click', function () {
      var dpi = tpl.presentation ? 96 : 300;
      var list = tpl.presentation ? frames : [frame()];
      var chain = Promise.resolve([]);
      list.forEach(function (f) {
        chain = chain.then(function (acc) {
          return rasterize(f, true).then(function (cv) { return canvasToBlob(cv, 'image/jpeg', 0.92); })
            .then(function (b) { return b.arrayBuffer(); })
            .then(function (ab) { acc.push({ jpeg: new Uint8Array(ab), w: tpl.size.w, h: tpl.size.h, dpi: dpi }); return acc; });
        });
      });
      busy(pdfBtn, chain.then(function (pages) { downloadBytes(buildPdf(pages), slug() + '.pdf', 'application/pdf'); }));
    });

    renderAll();

    /* ---------- Invoice editor ---------- */
    function drawInvoice(ctx, d) {
      var W = 2480, H = 3508, M = 190, accent = '#1f7a8c', cur = d.currency || '$';
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      ctx.fillStyle = '#141414'; ctx.font = '700 86px ' + (fonts.Poppins || 'sans-serif'); ctx.fillText(d.company || '', M, M);
      ctx.fillStyle = '#555'; ctx.font = '400 34px ' + (fonts.Inter || 'sans-serif');
      (d.companyInfo || '').split('\n').forEach(function (ln, i) { ctx.fillText(ln, M, M + 120 + i * 44); });
      ctx.textAlign = 'right'; ctx.fillStyle = accent; ctx.font = '700 110px ' + (fonts.Poppins || 'sans-serif'); ctx.fillText('INVOICE', W - M, M);
      ctx.fillStyle = '#555'; ctx.font = '400 36px ' + (fonts.Inter || 'sans-serif');
      ctx.fillText('No. ' + (d.number || ''), W - M, M + 160);
      ctx.fillText('Date: ' + (d.date || ''), W - M, M + 210);
      ctx.fillText('Due: ' + (d.due || ''), W - M, M + 260);
      ctx.textAlign = 'left'; ctx.fillStyle = '#999'; ctx.font = '700 30px ' + (fonts.Montserrat || 'sans-serif'); ctx.fillText('BILL TO', M, 640);
      ctx.fillStyle = '#141414'; ctx.font = '700 44px ' + (fonts.Poppins || 'sans-serif'); ctx.fillText(d.client || '', M, 690);
      ctx.fillStyle = '#555'; ctx.font = '400 34px ' + (fonts.Inter || 'sans-serif');
      (d.clientInfo || '').split('\n').forEach(function (ln, i) { ctx.fillText(ln, M, 755 + i * 44); });
      var tableTop = 1000, colQty = W - 820, colUnit = W - 460, colAmt = W - M;
      ctx.fillStyle = accent; ctx.fillRect(M, tableTop, W - 2 * M, 72);
      ctx.fillStyle = '#fff'; ctx.font = '700 32px ' + (fonts.Montserrat || 'sans-serif'); ctx.textBaseline = 'middle';
      ctx.textAlign = 'left'; ctx.fillText('DESCRIPTION', M + 30, tableTop + 36);
      ctx.textAlign = 'center'; ctx.fillText('QTY', colQty, tableTop + 36);
      ctx.textAlign = 'right'; ctx.fillText('UNIT', colUnit, tableTop + 36); ctx.fillText('AMOUNT', colAmt - 30, tableTop + 36);
      var y = tableTop + 72, sub = 0;
      ctx.font = '400 34px ' + (fonts.Inter || 'sans-serif');
      (d.items || []).forEach(function (it, i) {
        var rowH = 92, amt = (+it.qty || 0) * (+it.price || 0); sub += amt;
        if (i % 2) { ctx.fillStyle = '#f5f8f8'; ctx.fillRect(M, y, W - 2 * M, rowH); }
        ctx.fillStyle = '#222'; ctx.textAlign = 'left'; ctx.fillText(it.desc || '', M + 30, y + rowH / 2);
        ctx.textAlign = 'center'; ctx.fillText(String(it.qty || 0), colQty, y + rowH / 2);
        ctx.textAlign = 'right'; ctx.fillText(cur + (+it.price || 0).toFixed(2), colUnit, y + rowH / 2); ctx.fillText(cur + amt.toFixed(2), colAmt - 30, y + rowH / 2);
        y += rowH;
      });
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
      var tax = sub * (+d.taxRate || 0) / 100, total = sub + tax, lx = W - 820;
      y += 60; ctx.textAlign = 'left'; ctx.fillStyle = '#555'; ctx.font = '400 36px ' + (fonts.Inter || 'sans-serif'); ctx.fillText('Subtotal', lx, y);
      ctx.textAlign = 'right'; ctx.fillStyle = '#141414'; ctx.fillText(cur + sub.toFixed(2), colAmt - 30, y);
      y += 58; ctx.textAlign = 'left'; ctx.fillStyle = '#555'; ctx.fillText('Tax (' + (+d.taxRate || 0) + '%)', lx, y);
      ctx.textAlign = 'right'; ctx.fillStyle = '#141414'; ctx.fillText(cur + tax.toFixed(2), colAmt - 30, y);
      y += 70; ctx.fillStyle = accent; ctx.fillRect(lx, y - 6, colAmt - lx, 4);
      y += 24; ctx.textAlign = 'left'; ctx.fillStyle = '#141414'; ctx.font = '700 50px ' + (fonts.Poppins || 'sans-serif'); ctx.fillText('Total', lx, y);
      ctx.textAlign = 'right'; ctx.fillStyle = accent; ctx.fillText(cur + total.toFixed(2), colAmt - 30, y);
      ctx.textAlign = 'left'; ctx.fillStyle = '#777'; ctx.font = '400 32px ' + (fonts.Inter || 'sans-serif'); ctx.textBaseline = 'top';
      (d.note || '').split('\n').forEach(function (ln, i) { ctx.fillText(ln, M, H - 260 + i * 42); });
    }
    function initInvoice() {
      var d = tpl.invoiceData;
      var wrap = $('[data-ed-invoice]'), cEl = $('[data-ed-invoice-canvas]'), formEl = $('[data-ed-invoice-form]');
      canvas.style.display = 'none'; if (wrap) wrap.hidden = false;
      if (controlsEl) controlsEl.hidden = true; if (formEl) formEl.hidden = false;
      if (sizeEl) sizeEl.textContent = 'Invoice · A4 (2480×3508) · totals update live';
      cEl.width = 2480; cEl.height = 3508;
      var ctx = cEl.getContext('2d');
      function redraw() { drawInvoice(ctx, d); }
      function field(label, key, ta) {
        return '<label class="ed-field"><span>' + label + '</span>' + (ta ? '<textarea rows="3" data-inv="' + key + '">' + escHtml(d[key] || '') + '</textarea>' : '<input type="text" data-inv="' + key + '" value="' + escAttr(d[key] || '') + '" />') + '</label>';
      }
      function itemsHtml() {
        return d.items.map(function (it, i) {
          return '<div class="inv-item"><input type="text" data-inv-desc="' + i + '" value="' + escAttr(it.desc || '') + '" placeholder="Description" />'
            + '<input type="number" min="0" data-inv-qty="' + i + '" value="' + (it.qty || 0) + '" />'
            + '<input type="number" min="0" step="0.01" data-inv-price="' + i + '" value="' + (it.price || 0) + '" />'
            + '<button type="button" class="inv-del" data-inv-del="' + i + '" aria-label="Remove">×</button></div>';
        }).join('');
      }
      function build() {
        formEl.innerHTML = '<div class="ed-group"><span class="ed-group-title">From</span>' + field('Company', 'company') + field('Details', 'companyInfo', true) + '</div>'
          + '<div class="ed-group"><span class="ed-group-title">Bill to</span>' + field('Client', 'client') + field('Details', 'clientInfo', true) + '</div>'
          + '<div class="ed-group"><span class="ed-group-title">Invoice</span><div class="ed-row">' + field('Number', 'number') + field('Currency', 'currency') + '</div><div class="ed-row">' + field('Date', 'date') + field('Due', 'due') + '</div>' + field('Tax %', 'taxRate') + '</div>'
          + '<div class="ed-group"><span class="ed-group-title">Items</span><div class="inv-items">' + itemsHtml() + '</div><button type="button" class="ed-inv-add" data-inv-add>+ Add item</button></div>'
          + '<div class="ed-group"><span class="ed-group-title">Note</span>' + field('Footer note', 'note', true) + '</div>';
        $$('[data-inv]', formEl).forEach(function (el) { el.addEventListener('input', function () { d[el.getAttribute('data-inv')] = el.value; redraw(); }); });
        $$('[data-inv-desc]', formEl).forEach(function (el) { el.addEventListener('input', function () { d.items[+el.getAttribute('data-inv-desc')].desc = el.value; redraw(); }); });
        $$('[data-inv-qty]', formEl).forEach(function (el) { el.addEventListener('input', function () { d.items[+el.getAttribute('data-inv-qty')].qty = +el.value; redraw(); }); });
        $$('[data-inv-price]', formEl).forEach(function (el) { el.addEventListener('input', function () { d.items[+el.getAttribute('data-inv-price')].price = +el.value; redraw(); }); });
        $$('[data-inv-del]', formEl).forEach(function (el) { el.addEventListener('click', function () { d.items.splice(+el.getAttribute('data-inv-del'), 1); build(); redraw(); }); });
        var add = $('[data-inv-add]', formEl); if (add) add.addEventListener('click', function () { d.items.push({ desc: 'New item', qty: 1, price: 0 }); build(); redraw(); });
      }
      build();
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(redraw);
      redraw();
      var aBtn = $('[data-ed-add]'); if (aBtn) aBtn.addEventListener('click', function () { var c = read('cc_cart'); c.push({ name: tpl.name, size: 'A4', price: 0, qty: 1 }); write('cc_cart', c); refreshCartBadge(); var a = $('[data-ed-added]'); if (a) { a.hidden = false; setTimeout(function () { a.hidden = true; }, 2500); } });
      var pBtn = $('[data-ed-export]'); if (pBtn) pBtn.addEventListener('click', function () { busy(pBtn, canvasToBlob(cEl, 'image/png').then(function (b) { return b.arrayBuffer(); }).then(function (ab) { downloadBytes(new Uint8Array(ab), 'invoice.png', 'image/png'); })); });
      var dBtn = $('[data-ed-pdf]'); if (dBtn) dBtn.addEventListener('click', function () { busy(dBtn, canvasToBlob(cEl, 'image/jpeg', 0.92).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { downloadBytes(buildPdf([{ jpeg: new Uint8Array(ab), w: 2480, h: 3508, dpi: 300 }]), 'invoice.pdf', 'application/pdf'); })); });
      function busy(btn, promise) { if (!btn) return promise; btn.disabled = true; var o = btn.textContent; btn.textContent = 'Preparing…'; return promise.then(function () { btn.textContent = o; btn.disabled = false; }, function () { btn.textContent = o; btn.disabled = false; }); }
    }
  }

  // Minimal multi-page PDF (one JPEG image per page) — no libraries.
  function buildPdf(pages) {
    function enc(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
    function pad(n) { n = String(n); while (n.length < 10) n = '0' + n; return n; }
    var chunks = [], len = 0, offsets = {};
    function push(x) { var b = typeof x === 'string' ? enc(x) : x; chunks.push(b); len += b.length; }
    push('%PDF-1.3\n');
    var N = pages.length, kids = [];
    for (var i = 0; i < N; i++) kids.push((3 + i * 3) + ' 0 R');
    offsets[1] = len; push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = len; push('2 0 obj\n<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>\nendobj\n');
    pages.forEach(function (p, i) {
      var pageN = 3 + i * 3, contentN = 4 + i * 3, imgN = 5 + i * 3;
      var ptW = (p.w / p.dpi * 72), ptH = (p.h / p.dpi * 72);
      offsets[pageN] = len; push(pageN + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + ptW.toFixed(2) + ' ' + ptH.toFixed(2) + '] /Resources << /XObject << /Im0 ' + imgN + ' 0 R >> >> /Contents ' + contentN + ' 0 R >>\nendobj\n');
      var content = 'q ' + ptW.toFixed(2) + ' 0 0 ' + ptH.toFixed(2) + ' 0 0 cm /Im0 Do Q';
      offsets[contentN] = len; push(contentN + ' 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');
      offsets[imgN] = len; push(imgN + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>\nstream\n');
      push(p.jpeg); push('\nendstream\nendobj\n');
    });
    var xrefOff = len, maxObj = 2 + N * 3, xref = 'xref\n0 ' + (maxObj + 1) + '\n0000000000 65535 f \n';
    for (var n = 1; n <= maxObj; n++) xref += pad(offsets[n]) + ' 00000 n \n';
    push(xref);
    push('trailer\n<< /Size ' + (maxObj + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefOff + '\n%%EOF');
    var out = new Uint8Array(len), o = 0; chunks.forEach(function (c) { out.set(c, o); o += c.length; });
    return out;
  }

  /* ================= Admin dashboard ================= */
  var admShell = $('.adm-shell');
  if (admShell) initAdmin();

  /* ================= Admin dashboard ================= */
  var admShell = $('.adm-shell');
  if (admShell) initAdmin();

  function initAdmin() {
    var seedEl = $('#adm-seed');
    var seed = {};
    try { seed = JSON.parse(seedEl.textContent); } catch (e) { seed = { products: [], designs: [], categories: [] }; }

    function get(key, fallback) {
      var raw = localStorage.getItem(key);
      if (raw === null) { localStorage.setItem(key, JSON.stringify(fallback)); return fallback; }
      try { return JSON.parse(raw); } catch (e) { return fallback; }
    }
    function set(key, v) { localStorage.setItem(key, JSON.stringify(v)); }
    function money(n) { return '$' + (Number(n) || 0).toFixed(2); }

    var products = get('cc_admin_products', seed.products);
    var designsData = get('cc_admin_designs', seed.designs);
    var cats = get('cc_admin_categories', seed.categories);
    var orders = get('cc_orders', []);
    var settings = get('cc_settings', { storeName: 'Pufleg', currency: 'EUR €', email: '', freeShip: 0 });

    /* ---- Panel switching ---- */
    function showPanel(id) {
      $$('[data-panel-view]').forEach(function (p) { p.hidden = p.getAttribute('data-panel-view') !== id; });
      $$('.adm-nav-link').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-panel') === id); });
      var t = $('[data-topbar-title]'); var active = $('.adm-nav-link.is-active span');
      if (t && active) t.textContent = active.textContent;
      admShell.classList.remove('nav-open');
    }
    $$('.adm-nav-link').forEach(function (b) { b.addEventListener('click', function () { showPanel(b.getAttribute('data-panel')); }); });
    var admMenu = $('[data-adm-menu]');
    if (admMenu) admMenu.addEventListener('click', function () { admShell.classList.toggle('nav-open'); });

    /* ---- Overview ---- */
    function renderOverview() {
      var revenue = orders.reduce(function (s, o) { return s + (o.total || 0); }, 0);
      var cart = read('cc_cart');
      var byStat = { products: products.length, orders: orders.length, revenue: money(revenue), cart: cart.length };
      Object.keys(byStat).forEach(function (k) { var el = $('[data-stat="' + k + '"]'); if (el) el.textContent = byStat[k]; });
      var recent = $('[data-recent-orders]');
      if (recent) {
        if (!orders.length) recent.innerHTML = '<p class="adm-empty">No orders yet. Orders placed from the store cart will appear here.</p>';
        else recent.innerHTML = orders.slice(-5).reverse().map(function (o) {
          return '<div class="adm-recent-row"><b>' + o.id + '</b><span>' + o.items + ' item(s)</span><span>' + money(o.total) + '</span></div>';
        }).join('');
      }
      var bars = $('[data-cat-breakdown]');
      if (bars) {
        var counts = {}; products.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
        var max = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }).concat([1]));
        bars.innerHTML = Object.keys(counts).map(function (k) {
          return '<div class="adm-bar-row"><span>' + k + '</span><div class="adm-bar"><i style="width:' + Math.round(counts[k] / max * 100) + '%"></i></div><b>' + counts[k] + '</b></div>';
        }).join('');
      }
    }

    /* ---- Products ---- */
    var prodRows = $('[data-product-rows]');
    var prodForm = $('[data-product-form]');
    function renderProducts() {
      if (!prodRows) return;
      if (!products.length) { prodRows.innerHTML = '<tr><td colspan="6" class="adm-empty">No products yet.</td></tr>'; return; }
      prodRows.innerHTML = products.map(function (p) {
        return '<tr><td>' + p.name + '</td><td>' + (p.sku || '') + '</td><td>' + p.category + '</td><td>' + money(p.price)
          + '</td><td><span class="adm-badge adm-badge-' + (p.status || 'Active').toLowerCase() + '">' + (p.status || 'Active') + '</span></td>'
          + '<td class="adm-row-actions"><button type="button" data-edit="' + p.id + '">Edit</button><button type="button" class="adm-del" data-del="' + p.id + '">Delete</button></td></tr>';
      }).join('');
      $$('[data-edit]', prodRows).forEach(function (b) { b.addEventListener('click', function () { openProductForm(b.getAttribute('data-edit')); }); });
      $$('[data-del]', prodRows).forEach(function (b) { b.addEventListener('click', function () {
        if (!confirm('Delete this product?')) return;
        products = products.filter(function (p) { return p.id !== b.getAttribute('data-del'); });
        set('cc_admin_products', products); renderProducts(); renderOverview();
      }); });
    }
    function field(name) { return $('[data-field="' + name + '"]', prodForm); }
    function openProductForm(id) {
      var p = id ? products.filter(function (x) { return x.id === id; })[0] : null;
      $('[data-form-title]', prodForm).textContent = p ? 'Edit product' : 'Add product';
      field('id').value = p ? p.id : '';
      field('name').value = p ? p.name : '';
      field('sku').value = p ? (p.sku || '') : '';
      field('category').value = p ? p.category : (cats[0] || '');
      field('price').value = p ? p.price : '';
      field('status').value = p ? (p.status || 'Active') : 'Active';
      prodForm.hidden = false;
    }
    var addBtn = $('[data-add-product]'); if (addBtn) addBtn.addEventListener('click', function () { openProductForm(null); });
    var cancelBtn = $('[data-cancel-product]'); if (cancelBtn) cancelBtn.addEventListener('click', function () { prodForm.hidden = true; });
    if (prodForm) prodForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = field('id').value;
      var rec = { name: field('name').value, sku: field('sku').value, category: field('category').value, price: parseFloat(field('price').value) || 0, status: field('status').value };
      if (id) { products = products.map(function (p) { return p.id === id ? Object.assign(p, rec) : p; }); }
      else { rec.id = 'p' + Date.now(); products.push(rec); }
      set('cc_admin_products', products); prodForm.hidden = true; renderProducts(); renderOverview();
    });

    /* ---- Orders ---- */
    var orderRows = $('[data-order-rows]');
    function renderOrders() {
      if (!orderRows) return;
      if (!orders.length) { orderRows.innerHTML = '<tr><td colspan="5" class="adm-empty">No orders yet.</td></tr>'; return; }
      orderRows.innerHTML = orders.slice().reverse().map(function (o) {
        return '<tr><td>' + o.id + '</td><td>' + o.items + '</td><td>' + money(o.total) + '</td>'
          + '<td><span class="adm-badge adm-badge-' + (o.status || 'new').toLowerCase() + '">' + (o.status || 'New') + '</span></td>'
          + '<td class="adm-row-actions"><button type="button" data-ship="' + o.id + '">Mark fulfilled</button><button type="button" class="adm-del" data-order-del="' + o.id + '">Delete</button></td></tr>';
      }).join('');
      $$('[data-ship]', orderRows).forEach(function (b) { b.addEventListener('click', function () {
        orders = orders.map(function (o) { return o.id === b.getAttribute('data-ship') ? Object.assign(o, { status: 'Fulfilled' }) : o; });
        set('cc_orders', orders); renderOrders(); renderOverview();
      }); });
      $$('[data-order-del]', orderRows).forEach(function (b) { b.addEventListener('click', function () {
        orders = orders.filter(function (o) { return o.id !== b.getAttribute('data-order-del'); });
        set('cc_orders', orders); renderOrders(); renderOverview();
      }); });
    }
    var importBtn = $('[data-import-cart]');
    if (importBtn) importBtn.addEventListener('click', function () {
      var cart = read('cc_cart');
      if (!cart.length) { alert('The store cart is empty.'); return; }
      var total = cart.reduce(function (s, it) { return s + (it.price || 0) * (it.qty || 1); }, 0);
      orders.push({ id: '#' + (1000 + orders.length + 1), items: cart.length, total: total, status: 'New' });
      set('cc_orders', orders);
      renderOrders(); renderOverview();
    });

    /* ---- Designs ---- */
    var designGrid = $('[data-design-grid]');
    function renderDesigns() {
      if (!designGrid) return;
      designGrid.innerHTML = designsData.map(function (d) {
        return '<label class="adm-design' + (d.enabled ? '' : ' is-off') + '"><div><b>' + d.title + '</b><span>' + (d.sub || '') + '</span></div>'
          + '<input type="checkbox" data-design-toggle="' + d.id + '"' + (d.enabled ? ' checked' : '') + ' /></label>';
      }).join('');
      $$('[data-design-toggle]', designGrid).forEach(function (c) { c.addEventListener('change', function () {
        designsData = designsData.map(function (d) { return d.id === c.getAttribute('data-design-toggle') ? Object.assign(d, { enabled: c.checked }) : d; });
        set('cc_admin_designs', designsData); renderDesigns();
      }); });
    }

    /* ---- Categories ---- */
    var catList = $('[data-cat-list]');
    var catForm = $('[data-cat-form]');
    function renderCats() {
      if (!catList) return;
      catList.innerHTML = cats.map(function (c) {
        var n = products.filter(function (p) { return p.category === c; }).length;
        return '<li><span>' + c + '</span><small>' + n + ' product(s)</small><button type="button" class="adm-del" data-cat-del="' + c + '">Remove</button></li>';
      }).join('');
      $$('[data-cat-del]', catList).forEach(function (b) { b.addEventListener('click', function () {
        cats = cats.filter(function (c) { return c !== b.getAttribute('data-cat-del'); });
        set('cc_admin_categories', cats); renderCats();
      }); });
    }
    if (catForm) catForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('[data-cat-input]', catForm); var v = input.value.trim();
      if (v && cats.indexOf(v) === -1) { cats.push(v); set('cc_admin_categories', cats); renderCats(); }
      input.value = '';
    });

    /* ---- Settings ---- */
    var setForm = $('[data-settings-form]');
    if (setForm) {
      $$('[data-setting]', setForm).forEach(function (el) { if (settings[el.getAttribute('data-setting')] != null) el.value = settings[el.getAttribute('data-setting')]; });
      setForm.addEventListener('submit', function (e) {
        e.preventDefault();
        $$('[data-setting]', setForm).forEach(function (el) { settings[el.getAttribute('data-setting')] = el.value; });
        set('cc_settings', settings);
        var note = $('[data-settings-saved]'); if (note) { note.hidden = false; setTimeout(function () { note.hidden = true; }, 2000); }
      });
      var resetBtn = $('[data-reset-data]');
      if (resetBtn) resetBtn.addEventListener('click', function () {
        if (!confirm('Reset products, designs, categories and orders to the demo data?')) return;
        ['cc_admin_products', 'cc_admin_designs', 'cc_admin_categories', 'cc_orders'].forEach(function (k) { localStorage.removeItem(k); });
        products = get('cc_admin_products', seed.products);
        designsData = get('cc_admin_designs', seed.designs);
        cats = get('cc_admin_categories', seed.categories);
        orders = get('cc_orders', []);
        renderProducts(); renderOrders(); renderDesigns(); renderCats(); renderOverview();
      });
    }

    renderOverview(); renderProducts(); renderOrders(); renderDesigns(); renderCats();
  }
})();
