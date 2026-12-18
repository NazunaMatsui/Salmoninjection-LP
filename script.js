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

// スクロールで現れるアニメーション：見出し・文章・カード・画像・ボタンが、画面に入るときに下からふわっと現れる
// FV（最初の画面）と追従バーは対象外（表示速度に影響させないため）。動きを減らす設定の端末では何もしない
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = 'h2,h3,p,li,img,figure,a,button,table,picture';
  var SKIP = { V2Sp01FvB: 1, V2SpB13Sticky: 1, V2Pc01FvB: 1, V2PcB13Sticky: 1 };
  var items = [];
  Array.prototype.forEach.call(document.querySelectorAll('.sec[data-board]'), function (sec) {
    if (SKIP[sec.getAttribute('data-board')]) return;
    Array.prototype.forEach.call(sec.querySelectorAll(SEL), function (el) {
      // ご愛用者様の声（流れる口コミカード）の中身は動かさない（2026-12-18 利用者「この中身はアニメーションつけなくていい」）
      if (el.closest('[aria-hidden="true"], .qa-body, .fq-body, [data-board$="B04bReviews"] .v-track')) return;
      for (var p = el.parentElement; p && p !== sec; p = p.parentElement) if (p.__rv) return;
      el.__rv = 1;
      items.push(el);
    });
  });
  if (!items.length) return;
  var vh = function () { return window.innerHeight || document.documentElement.clientHeight; };
  // 読み込み時にすでに画面内にあるものは隠さない
  items = items.filter(function (el) { return el.getBoundingClientRect().top > vh() * 0.92; });
  items.forEach(function (el) { el.classList.add('rv'); });
  document.documentElement.classList.add('anim');
  var done = function (el) {
    el.classList.remove('rv', 'in');
    el.style.transitionDelay = '';
  };
  var check = function () {
    var limit = vh() * 0.9, n = 0, rest = [];
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      if (el.getBoundingClientRect().top < limit) {
        el.style.transitionDelay = Math.min(n++, 5) * 0.07 + 's';
        el.classList.add('in');
        (function (e) { setTimeout(function () { done(e); }, 1300); })(el);
      } else rest.push(el);
    }
    items = rest;
    if (!items.length) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); }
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

/* マウスに少しついてくるボタン：現行LPと同じ動き（2026-12-18 利用者「ボタンのアニメーションは現行LPと同じに」）
   現行LPと同じく、ボタンの中心からのずれの0.15倍だけ動かし、少し持ち上げる。マウスが離れたら元に戻す */
(function () {
  var btns = document.querySelectorAll('.magnetic-btn, #fvBtn, #p-fvBtn');
  [].forEach.call(btns, function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var r = btn.getBoundingClientRect();
      var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      btn.style.transform = 'translate(' + x * 0.15 + 'px, ' + y * 0.15 + 'px) translateY(-3px)';
    });
    btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
  });
})();
