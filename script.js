(function () {
  'use strict';
  var hasIO = 'IntersectionObserver' in window;
  // 遅延読み込みの画像は、セクションに近づいた時点でまとめて読み込む
  // （横に流れるカルーセルは画面の横にあるため、Safari では流れてくるまで読み込まれず空白になるのを防ぐ）
  var lazySecs = Array.prototype.filter.call(document.querySelectorAll('.sec'), function (s) {
    return s.querySelector('img[loading="lazy"]');
  });
  function eagerAll(sec) {
    Array.prototype.forEach.call(sec.querySelectorAll('img[loading="lazy"]'), function (img) { img.loading = 'eager'; });
  }
  if (hasIO) {
    var lo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { eagerAll(e.target); lo.unobserve(e.target); } });
    }, { rootMargin: '800px 0px' });
    lazySecs.forEach(function (s) { lo.observe(s); });
  } else {
    lazySecs.forEach(eagerAll);
  }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 楽しみな日の前の晩に：動画は近づいてから読み込み、消音で自動再生（ボードと同じ動き）
  // SP（nightVideo）と PC（pcNightVideo）の2つがある。表示されていない方は画面に入らないため読み込まれない
  [['nightVideo', 'nightMute'], ['pcNightVideo', 'pcNightMute']].forEach(function (ids) {
    var video = document.getElementById(ids[0]);
    var muteBtn = document.getElementById(ids[1]);
    if (!video) return;
    function loadVideo() {
      if (video.getAttribute('src')) return;
      video.src = video.getAttribute('data-src');
      video.defaultMuted = true;
      video.muted = true;
      video.preload = 'auto';
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    // ページの読み込みが終わってから見張り始める（FVの画像・フォントと通信を取り合わないように）
    function watchVideo() {
      if (hasIO) {
        var vo = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { loadVideo(); vo.disconnect(); }
          });
        }, { rootMargin: '600px 0px' });
        vo.observe(video);
      } else if (video.offsetParent !== null) {
        loadVideo();
      }
    }
    if (document.readyState === 'complete') watchVideo();
    else window.addEventListener('load', watchVideo);
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        loadVideo();
        var next = !video.muted;
        video.muted = next;
        if (!next) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        muteBtn.setAttribute('aria-label', next ? '音声をオンにする' : '音声をオフにする');
        muteBtn.setAttribute('aria-pressed', next ? 'false' : 'true');
        var on = muteBtn.querySelector('.mute-on'), off = muteBtn.querySelector('.mute-off');
        if (on) on.hidden = !next;
        if (off) off.hidden = next;
      });
    }
  });

  // 買う前に知っておきたいこと（qa-）・よくある質問（fq-）：1つずつ開く（ボードと同じ動き）
  // 枠の中スクロールはやめ、開いた分だけセクションが伸びる
  // SP と PC にそれぞれ1つずつあるため、すべての枠に付ける
  [['.qa-root', 'qa'], ['.fq-root', 'fq']].forEach(function (pair) {
    Array.prototype.forEach.call(document.querySelectorAll(pair[0]), function (root) { setupAcc(root, pair[1]); });
  });
  function setupAcc(root, p) {
    var lis = root.querySelectorAll('.' + p + '-li');
    Array.prototype.forEach.call(root.querySelectorAll('.' + p + '-q'), function (btn) {
      btn.addEventListener('click', function () {
        var li = btn.closest('.' + p + '-li');
        var opening = !li.classList.contains('is-open');
        Array.prototype.forEach.call(lis, function (o) {
          o.classList.remove('is-open');
          var q = o.querySelector('.' + p + '-q');
          if (q) q.setAttribute('aria-expanded', 'false');
        });
        if (opening) {
          li.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  // 追従バー：FVと最終CTAのボタンが画面にない間だけ表示（SP と PC それぞれ）
  // 中間CTA（CtaMid1・CtaMid2）のボタンが見えている間も追従バーを隠す（2026-12-18 利用者指示・スマホ/PC共通）
  [['.sticky-wrap', 'fvBtn', 'finalBtn', '.page'], ['.pc-sticky', 'p-fvBtn', 'p-finalBtn', '.pcpage']].forEach(function (set) {
    var sticky = document.querySelector(set[0]);
    var watched = [document.getElementById(set[1]), document.getElementById(set[2])].filter(Boolean);
    var root = document.querySelector(set[3]);
    if (root) Array.prototype.forEach.call(root.querySelectorAll('[data-board*="CtaMid"] a[href*="amenity-lab.shop"]'), function (a) { watched.push(a); });
    if (sticky && watched.length && hasIO) {
      var visible = new Set();
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
        });
        sticky.classList.toggle('is-on', visible.size === 0);
      });
      watched.forEach(function (el) { so.observe(el); });
    } else if (sticky) {
      sticky.classList.add('is-on');
    }
  });
})();

// アニメーション：参考ページ（amenity-lab.shop/pages/injection）と同じ動きにする（2026-12-18 利用者「アニメーションこんな感じにしたい」「全部変えて」）
// 同日「もう少しゆっくりふわっと」：1秒→1.4秒・ずらし0.11秒→0.15秒・浮き上がる幅を少し大きく（スマホ16→24px、PC20→30px）。Q&Aも同じ割合でゆっくりに
// ・スクロールで表示：セクションの上の端が画面の下から10%の位置まで来たら、そのセクションの中身を上から順に自動でふわっと出す
//   （1つ1秒・0.11秒ずつずらす・最後でも1.6秒まで）。背景のような大きな要素は浮き上がらず、薄い→濃いだけ
// ・Q&A（買う前に知っておきたいこと）：Qごとに、カードが左から入り → Q番号がぽんと弾んで出て → 質問 → ＋のアイコンの順
// ・金色のグラデーション文字：ゆっくり光が流れる（CSSの .gold-shine）
// FV（最初の画面）と追従ボタンは対象外（FVはCSSで読み込み直後に再生）。動きを減らす設定の端末では何もしない
// iPhoneのSafariではCSSの切り替えだけだと「ふわっ」が飛ばされることがあるため、参考ページと同じく動きはJSから直接再生する
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 金色のグラデーション文字（文字の形に切り抜いたグラデーション）に光を流す
  Array.prototype.forEach.call(document.querySelectorAll('.sec [style*="background-clip: text"]'), function (el) {
    if (/linear-gradient/.test(el.getAttribute('style'))) el.classList.add('gold-shine');
  });
  // チャットの吹き出し（楽しみな日の前の晩に）：セクションが画面の下から15%の位置まで来たら、ゆっくり順番に出す（2026-12-18 利用者の依頼）
  // それまでは止めておく（nb-wait）。読み込み時にすでに見えているときは、そのまま再生する
  (function () {
    var secs = [].filter.call(document.querySelectorAll('[data-board$="02dNightBefore"]'), function (s) { return s.offsetHeight; });
    var h = window.innerHeight || document.documentElement.clientHeight;
    secs = secs.filter(function (s) { if (s.getBoundingClientRect().top > h * 0.85) { s.classList.add('nb-wait'); return true; } return false; });
    if (!secs.length) return;
    var go = function () {
      var line = (window.innerHeight || document.documentElement.clientHeight) * 0.85;
      secs = secs.filter(function (s) { if (s.getBoundingClientRect().top < line) { s.classList.remove('nb-wait'); return false; } return true; });
      if (!secs.length) window.removeEventListener('scroll', go);
    };
    window.addEventListener('scroll', go, { passive: true });
  })();
  if (reduce || !(document.body && document.body.animate)) return;
  // 動かす要素：見出し・文章・画像・動画・ボタンなど（SEL）に加えて、それ以外の箱（div・span）に入った文字や画像も拾う
  // （2026-12-18 利用者「ほんとにアニメーション全部ついてる？」→ 比べる表・使用後のカード・購入ボタン上の「定期購入なし」などが動いていなかったため）
  var SEL = 'h2,h3,p,li,img,figure,a,button,table,picture,video,blockquote';
  var SKIP = { V2Sp01FvB: 1, V2SpB13Sticky: 1, V2Pc01FvB: 1, V2PcB13Sticky: 1 };
  var OWN = '[aria-hidden="true"], .qa-body, .fq-body, [data-board$="B04bReviews"] .v-track, .nb-row, .infl-rail';
  var STEP = 150, MAX_DELAY = 2200, EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var vh = function () { return window.innerHeight || document.documentElement.clientHeight; };
  var shown = function (el) { var r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  var leafOf = function (el) {                             // 文字を直接持つ要素・画像・動画
    if (/^(IMG|VIDEO)$/.test(el.tagName)) return true;
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.textContent.trim()) return true;
    return false;
  };
  var groups = [];
  Array.prototype.forEach.call(document.querySelectorAll('.sec[data-board]'), function (sec) {
    if (SKIP[sec.getAttribute('data-board')]) return;
    if (!sec.offsetHeight) return;                       // 表示していない方（スマホ表示中のPC版など）は対象外
    var sr = sec.getBoundingClientRect();
    var inner = sec.firstElementChild, wrap = inner && inner.querySelector(':scope > section');
    var qa = /02cFaq$/.test(sec.getAttribute('data-board'));
    var picked = [], qas = [];
    var covered = function (el) { for (var p = el; p && p !== sec; p = p.parentElement) if (p.__rv) return true; return false; };
    var add = function (el) { el.__rv = 1; picked.push(el); };
    Array.prototype.forEach.call(sec.querySelectorAll(SEL), function (el) {
      if (el.closest(OWN)) return;
      if (qa && el.closest('.qa-li')) { if (el.classList.contains('qa-li')) qas.push(el); return; }
      if (covered(el) || !shown(el)) return;
      add(el);
    });
    // まだ動かない文字・画像：いちばん近い「箱」（文字の途中の span などは除く）ごと動かす。すでに動く要素を含む箱は選ばない
    Array.prototype.forEach.call(sec.querySelectorAll('*'), function (el) {
      if (!leafOf(el) || el.closest(OWN) || (qa && el.closest('.qa-li')) || covered(el) || !shown(el)) return;
      var box = el;
      while (box.parentElement && box.parentElement !== sec && box.parentElement !== inner && box.parentElement !== wrap &&
             getComputedStyle(box).display === 'inline') box = box.parentElement;
      if (box === sec || box === inner || box === wrap || covered(box)) return;
      if (box.querySelector('.rv-picked')) return;
      add(box);
    });
    picked.forEach(function (el) { el.classList.add('rv-picked'); });
    picked = picked.filter(function (el) { for (var p = el.parentElement; p && p !== sec; p = p.parentElement) if (p.classList.contains('rv-picked')) return false; return true; });
    var items = picked.map(function (el) { var r = el.getBoundingClientRect(); return { el: el, top: r.top, left: r.left, big: r.width >= sr.width * 0.95 && r.height >= sr.height * 0.5 }; });
    items.sort(function (a, b) { return a.top - b.top || a.left - b.left; });
    var h = vh();
    if (sr.top < h * 0.92) {
      // 読み込み時にすでに一部が見えているセクション：見えている要素は隠さず、まだ下にある要素だけを、それぞれ画面に入るときに出す
      // （同日、利用者「セクションに到達したら、そのセクションの下まで自動で表示」）下にある要素も、開いた直後に自動で順に出す
      var low = items.filter(function (o) { return o.top >= h * 0.92; }), lowQ = qas.filter(function (li) { return li.getBoundingClientRect().top >= h * 0.92; });
      low.forEach(function (o) { o.el.classList.add(o.big ? 'rv-bg' : 'rv'); });
      lowQ.forEach(mark);
      if (low.length || lowQ.length) groups.push({ trig: document.documentElement, items: low, qas: lowQ });   // すぐに出す
      return;
    }
    // 要素ごとに、その要素が画面に入ったときに出す（2026-12-18 利用者「次世代の導入技術のセクション、アニメーションおかしい」）
    // それまではセクションの上の端が入った時点で中身を全部出していたため、縦に長いカード（STEP1〜3）は、下の2枚が画面の外で出終わっていて、
    // 見えているカードだけが大きな塊で一度に動いていた。同じタイミングで入った要素どうしは、上から順に0.15秒ずつずらす
    // 同日、利用者「セクションに到達したら、自動的にそのセクションの下までふわっと表示」（途中でスクロールを止めても、下が真っ白に見えないように）
    // → セクションの上の端が入ったら、セクションの中身を下の方まで全部、上から順に自動で出す（画面の外の要素も、待たずに出す）
    var head = items;
    items.forEach(function (o) { o.el.classList.add(o.big ? 'rv-bg' : 'rv'); });
    qas.forEach(mark);
    if (head.length || qas.length) groups.push({ trig: sec, items: head, qas: qas });
  });
  function mark(li) {
    li.classList.add('rv-l');
    var q = li.querySelector('.qa-q');
    if (!q) return;
    var k = q.children;
    if (k[0]) k[0].classList.add('rv-pop');
    if (k[1]) k[1].classList.add('rv-l');
    if (k[2]) k[2].classList.add('rv-l');
  }
  // 現行LPから持ってきた部分（次世代の導入技術・光を纏う肌へ・中間CTAなど）には、現行LPの動き用のクラス（reveal-up など）が残っていて、
  // そのクラスに「いつも表示（opacity: 1 !important）」の指定が付いているため、ふわっと（薄い→濃い）が効かず、位置だけ動いていた（2026-12-18 利用者の指摘）
  // → 動かす要素からはそのクラスを外す（見た目の指定はなく、動き用だけのクラス）
  Array.prototype.forEach.call(document.querySelectorAll('.rv, .rv-bg, .rv-l, .rv-pop'), function (el) {
    el.classList.remove('reveal', 'reveal-up');
    if (el.parentElement && el.parentElement.classList.contains('text-reveal')) el.parentElement.classList.remove('text-reveal');
  });
  if (!groups.length) return;
  document.documentElement.classList.add('anim');
  var pc = function (el) { return !!el.closest('.pcpage'); };
  var play = function (el, cls, parts) {
    el.classList.remove(cls);
    parts.forEach(function (p) { try { el.animate(p.k, { duration: p.d, delay: p.delay || 0, easing: p.e, fill: 'backwards' }); } catch (err) {} });
  };
  var rise = function (el, delay) {                     // 見出し・写真・文章：1秒でふわっと上がる
    var y = pc(el) ? 30 : 24;
    play(el, 'rv', [
      { k: [{ opacity: 0 }, { opacity: 1 }], d: 1400, e: 'ease', delay: delay },
      { k: [{ translate: '0 ' + y + 'px' }, { translate: '0 0' }], d: 1400, e: EASE_OUT, delay: delay }
    ]);
  };
  var fadeBg = function (el, delay) { play(el, 'rv-bg', [{ k: [{ opacity: 0 }, { opacity: 1 }], d: 1400, e: 'ease', delay: delay }]); };
  var fromLeft = function (el, delay) {                 // Q&A：左から入る
    var x = pc(el) ? -23 : -18;
    play(el, 'rv-l', [
      { k: [{ opacity: 0 }, { opacity: 1 }], d: 1000, e: 'ease', delay: delay },
      { k: [{ translate: x + 'px 0' }, { translate: '0 0' }], d: 1000, e: EASE_OUT, delay: delay }
    ]);
  };
  var pop = function (el, delay) {                      // Q番号：ぽんと弾んで出る
    play(el, 'rv-pop', [
      { k: [{ opacity: 0 }, { opacity: 1 }], d: 400, e: 'ease', delay: delay },
      { k: [{ scale: '0.4' }, { scale: '1' }], d: 600, e: 'cubic-bezier(0.34, 1.8, 0.64, 1)', delay: delay }
    ]);
  };
  var reveal = function (g) {
    var n = 0;
    g.items.forEach(function (o) {
      if (o.big) { fadeBg(o.el, 0); return; }
      rise(o.el, Math.min(n * STEP, MAX_DELAY)); n += 1;
    });
    var start = Math.min(n * STEP, MAX_DELAY);
    g.qas.forEach(function (li, i) {
      var t = start + i * 520, k = (li.querySelector('.qa-q') || {}).children || [];
      fromLeft(li, t);
      if (k[0]) pop(k[0], t + 130);
      if (k[1]) fromLeft(k[1], t + 250);
      if (k[2]) fromLeft(k[2], t + 450);
    });
  };
  var check = function () {
    var line = vh() * 0.9, rest = [];
    // いちばん下までスクロールしたら、まだ出ていない要素（フッターの一番下の文字など、それ以上上がってこないもの）も出す
    var de = document.documentElement;
    if ((window.pageYOffset || de.scrollTop) + vh() >= de.scrollHeight - 4) line = Infinity;
    var due = { items: [], qas: [] };
    groups.forEach(function (g) { if (g.trig.getBoundingClientRect().top < line) { due.items = due.items.concat(g.items); due.qas = due.qas.concat(g.qas); } else rest.push(g); });
    if (due.items.length || due.qas.length) reveal(due);
    groups = rest;
    if (!groups.length) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); }
  };
  var ticking = false;
  var onScroll = function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; check(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  requestAnimationFrame(check);
})();

