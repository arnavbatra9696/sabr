/* sabr tree-ring mark: hand-cut rings, drawn in code so every size stays crisp.
   <span data-mark="4" data-core="lamp|ink|none"></span> */
(function () {
  function wob(t, s) {
    return 0.55 * Math.sin(3 * t + s) + 0.3 * Math.sin(7 * t + 2.1 * s) + 0.15 * Math.sin(13 * t + 3.7 * s);
  }
  function ringPath(r, amp, s) {
    var n = 120, d = '';
    for (var i = 0; i <= n; i++) {
      var t = (i / n) * Math.PI * 2, rr = r + amp * wob(t, s);
      d += (i ? 'L' : 'M') + (50 + rr * Math.cos(t)).toFixed(2) + ' ' + (50 + rr * Math.sin(t)).toFixed(2);
    }
    return d + 'Z';
  }
  window.sabrMark = function (el) {
    var rings = +el.dataset.mark || 4, core = el.dataset.core || 'ink';
    var out = 47, step = (out - 9) / rings, sw = 4.6, p = '';
    for (var i = 0; i < rings; i++) {
      var r = out - i * step, dash = i === 0 ? '' : i % 2 ? ' stroke-dasharray=".9 .1"' : ' stroke-dasharray=".78 .06 .12 .04"';
      p += '<path d="' + ringPath(r, 1.15 - i * 0.12, i * 1.7 + 0.4) + '" pathLength="1"' + dash +
        ' fill="none" stroke="currentColor" stroke-width="' + (sw - i * 0.35).toFixed(2) + '" stroke-linejoin="round" stroke-linecap="round"/>';
    }
    if (core !== 'none') p += '<circle cx="50" cy="50" r="3.6" fill="' + (core === 'lamp' ? 'var(--lamp)' : 'currentColor') + '"/>';
    el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + p + '</svg>';
  };
  function init() { document.querySelectorAll('[data-mark]').forEach(window.sabrMark); }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
})();
