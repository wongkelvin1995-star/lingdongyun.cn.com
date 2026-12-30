/* 灵动云 · 水墨画卷展开：滚动到每一「卷」时自左向右展开 */
(function () {
  var doc = document.documentElement;

  // 0) 旧版首页的 #privacy / #terms 面板已升级为独立页面，旧链接自动转过去
  if (location.pathname === '/' && /^#(privacy|terms)$/.test(location.hash)) {
    location.replace('/' + location.hash.slice(1) + '/');
    return;
  }

  // 1) 画卷展开
  if ('IntersectionObserver' in window) {
    doc.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('open'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.02 });
    document.querySelectorAll('.juan').forEach(function (s) { io.observe(s); });
  }

  // 2) 付费周期切换（价格同时以文字列在每张卡片里，不依赖脚本）
  var unit = { m: '/月', q: '/季', h: '/半年', y: '/年' };
  var months = { m: 1, q: 3, h: 6, y: 12 };
  var buttons = document.querySelectorAll('.cycle button');
  function setCycle(c) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === c)); });
    document.querySelectorAll('.plan[data-m]').forEach(function (p) {
      var v = Number(p.dataset[c]);
      p.querySelector('.n').textContent = String(v);
      p.querySelector('.u').textContent = unit[c];
      var eq = p.querySelector('.eq');
      if (c === 'm') { eq.textContent = '按月订阅，随时调整档位'; }
      else {
        var per = Math.round((v / months[c]) * 100) / 100;
        var save = Math.round((Number(p.dataset.m) * months[c] - v) * 100) / 100;
        eq.textContent = '折合 ¥' + per + '/月，比逐月付省 ¥' + save;
      }
    });
  }
  buttons.forEach(function (b) { b.addEventListener('click', function () { setCycle(b.dataset.c); }); });

  // 3) 当前栏目在横向导航里滚动到可见位置
  var cur = document.querySelector('.rail a[aria-current]');
  if (cur) {
    var rail = cur.parentNode, rb = rail.getBoundingClientRect(), cb = cur.getBoundingClientRect();
    if (cb.left < rb.left || cb.right > rb.right) rail.scrollLeft += cb.left - rb.left - (rb.width - cb.width) / 2;
  }

  // 4) 移动端底部开通条：首页滑过首屏后出现，其他页面直接显示
  var dock = document.querySelector('.dock'), hero = document.querySelector('.hero');
  if (dock) {
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { dock.classList.toggle('show', !en[0].isIntersecting); }, { threshold: 0.15 }).observe(hero);
    } else { dock.classList.add('show'); }
  }
})();
