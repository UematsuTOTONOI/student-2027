/* TOTONOI LP 計測
   送信先：GA4（下の GA4_ID）。GTM コンテナ GTM-TM92SBCV が読み込む Google タグ経由で送信します。
   CLARITY_ID / META_PIXEL_ID は空欄の間は何も読み込みません。IDを入れると有効になります。 */
(function () {
  var GA4_ID = 'G-Y8CE68WYFG';
  var CLARITY_ID = '';     // Microsoft Clarity（ヒートマップ・録画）のプロジェクトID
  var META_PIXEL_ID = '';  // Meta（Facebook / Instagram）広告のピクセルID

  var w = window, d = document, q = new URLSearchParams(location.search), t0 = Date.now();
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  var file = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  var market = file === 'tw' || q.has('tw') ? 'tw' : 'hk';
  var base = {
    send_to: GA4_ID, campaign_name: 'student2027', market: 'student',
    lp_page: file === 'tw' ? 'index' : file, variant: 'student',
    device: innerWidth < 821 ? 'mobile' : 'desktop'
  };
  if (q.get('debug') === '1') base.debug_mode = true;
  var count = 0;
  function send(name, more) {
    if (++count > 400) return;
    var p = {}, k;
    for (k in base) p[k] = base[k];
    for (k in more) p[k] = typeof more[k] === 'string' ? more[k].slice(0, 100) : more[k];
    p.sec_from_start = Math.round((Date.now() - t0) / 1000);
    gtag('event', name, p);
    if (q.get('debug') === '1') console.log('[track]', name, p);
  }
  w.track = send;
  var once = {};
  function first(key, name, more) { if (!once[key]) { once[key] = 1; send(name, more); } }

  /* 外部ツール（ID入力時のみ） */
  if (CLARITY_ID) {
    w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
    var c = d.createElement('script'); c.async = true; c.src = 'https://www.clarity.ms/tag/' + CLARITY_ID; d.head.appendChild(c);
    w.clarity('set', 'market', market); w.clarity('set', 'variant', base.variant);
  }
  if (META_PIXEL_ID) {
    var f = w.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    var m = d.createElement('script'); m.async = true; m.src = 'https://connect.facebook.net/en_US/fbevents.js'; d.head.appendChild(m);
    f('init', META_PIXEL_ID); f('track', 'PageView');
  }

  /* 予約プランの判別 */
  var PLAN = {1140902: ['standard', 'two_meals'], 1140903: ['dogrun', 'two_meals'], 1140904: ['connect', 'two_meals'], 1140905: ['cottage', 'two_meals'],
              1140906: ['standard', 'room_only'], 1140907: ['dogrun', 'room_only'], 1140908: ['connect', 'room_only'], 1140909: ['cottage', 'room_only']};
  function cta(a) {
    var id = (a.href.match(/detail\/(\d+)/) || [])[1], p = PLAN[id] || ['none', 'none'];
    var pos = a.dataset.cta || (a.closest('.mobile-offer') ? 'sticky' : a.closest('header') ? 'header' : a.closest('.cta') ? 'final' : 'body');
    return {cta_position: pos, room_type: p[0], meal_plan: p[1]};
  }
  var lastSection = 'none', maxDepth = 0, active = 0, clicks = 0;

  /* クリック */
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a,button,summary'); if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/489ban\.net/.test(h)) {
      var x = cta(a); x.section = lastSection; x.scroll_percent = maxDepth; clicks++;
      send(/availability/.test(h) ? 'click_calendar' : 'click_booking', x);
      if (w.fbq) w.fbq('track', 'InitiateCheckout', {content_name: x.room_type, content_category: x.meal_plan});
      if (w.clarity) w.clarity('event', 'click_booking');
    } else if (/instagram\.com|ig\.me/.test(h)) send('click_instagram', {section: lastSection});
    else if (/google\.com\/maps/.test(h)) send('click_reviews', {section: lastSection});
    else if (a.dataset.market) send('switch_market', {to_market: a.dataset.market});
    else if (a.closest('[data-menu]') && h) send('click_menu', {menu_item: h});
    else if (/^(rooms|meal|access)\.html/.test(h)) send('click_detail', {detail_page: h.split('.')[0], section: lastSection});
    else if (a.classList.contains('vid')) first('v' + a.dataset.id, 'play_video', {video_id: a.dataset.id});
    else if (a.id === 'copy') send('copy_coupon', {section: 'coupon'});
    else if (a.id === 'burger') { if (a.getAttribute('aria-expanded') === 'true') send('open_menu', {}); }
    else if (a.tagName === 'SUMMARY') { if (!a.parentNode.open) send('open_faq', {question: a.textContent.trim()}); }
  });

  function ready() {
    /* セクション到達（画面の4割以上、または中央を通過） */
    var names = {sky: 'fuji', facts: 'facts', fire: 'fire', food: 'food', stay: 'rooms', dawn: 'morning', voice: 'reviews', plans: 'price', coupon: 'coupon', access: 'access', faq: 'faq', end: 'final'};
    var secs = [].slice.call(d.querySelectorAll('main > section'));
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var n = e.target.dataset.sec; lastSection = n;
        first('s' + n, 'view_section', {section: n, section_index: +e.target.dataset.i});
        if (n === 'price') first('price', 'view_price', {});
      });
    }, {rootMargin: '-50% 0px -50% 0px'});
    secs.forEach(function (s, i) {
      var k = '';
      s.dataset.sec = s.dataset.name || 'section_' + (i + 1); s.dataset.i = i + 1; io.observe(s);
    });

    /* 予約ボタンの表示回数（クリック率の分母） */
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; bo.unobserve(e.target);
        var x = cta(e.target); first('b' + x.cta_position, 'view_cta', x);
      });
    }, {threshold: .6});
    d.querySelectorAll('a[href*="489ban.net"]').forEach(function (a) { bo.observe(a); });

    /* 7品スライド */
    var st = d.getElementById('strip');
    if (st) st.addEventListener('scroll', function () {
      var n = Math.min(7, Math.round((st.scrollLeft + st.clientWidth) / (st.scrollWidth / 7)));
      if (n >= 5) first('d5', 'swipe_menu', {dishes_seen: 5}); if (st.scrollLeft + st.clientWidth > st.scrollWidth - 40) first('d7', 'swipe_menu', {dishes_seen: 7});
    }, {passive: true});
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', ready); else ready();

  /* スクロール深度 */
  addEventListener('scroll', function () {
    var p = Math.round((scrollY + innerHeight) / d.documentElement.scrollHeight * 100);
    if (p <= maxDepth) return; maxDepth = Math.min(100, p);
    [10, 25, 50, 75, 90].forEach(function (n) { if (maxDepth >= n) first('p' + n, 'scroll_depth', {percent: n}); });
  }, {passive: true});

  /* 実際に見ている時間（タブが前面のときだけ加算） */
  setInterval(function () {
    if (d.visibilityState !== 'visible') return; active++;
    if ([10, 30, 60, 120, 180, 300].indexOf(active) > -1) send('engaged_time', {seconds: active, section: lastSection});
  }, 1000);

  /* 表示速度（Core Web Vitals） */
  var lcp = 0, cls = 0, inp = 0;
  function po(type, fn, o) { try { new PerformanceObserver(function (l) { l.getEntries().forEach(fn); }).observe(Object.assign({type: type, buffered: true}, o)); } catch (e) {} }
  po('largest-contentful-paint', function (e) { lcp = e.startTime; });
  po('layout-shift', function (e) { if (!e.hadRecentInput) cls += e.value; });
  po('event', function (e) { if (e.interactionId) inp = Math.max(inp, e.duration); }, {durationThreshold: 40});

  /* 離脱時のまとめ */
  function bye() {
    if (once.bye) return; once.bye = 1;
    send('page_summary', {max_scroll: maxDepth, active_seconds: active, last_section: lastSection, booking_clicks: clicks});
    send('web_vitals', {lcp_ms: Math.round(lcp), cls_x1000: Math.round(cls * 1000), inp_ms: Math.round(inp)});
  }
  addEventListener('pagehide', bye);
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') bye(); });

  /* 表示エラー */
  addEventListener('error', function (e) { if (e.message) first('e' + e.message, 'js_error', {message: e.message, line: e.lineno || 0}); });

  send('lp_view', {referrer_host: d.referrer ? new URL(d.referrer).host : 'direct', utm_content: q.get('utm_content') || 'none'});
})();
