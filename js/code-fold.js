/* Fluid code folding: preserve the rendered code, highlight spans and gutters. */
(function () {
  'use strict';

  var FOLD_AFTER = 10;
  var nextId = 0;

  function codeText(code) {
    var copy = code.cloneNode(true);
    copy.querySelectorAll('.line-numbers-rows, .code-widget').forEach(function (node) {
      node.remove();
    });
    copy.querySelectorAll('br').forEach(function (br) {
      br.replaceWith(document.createTextNode('\n'));
    });
    return copy.textContent.replace(/\r\n?/g, '\n');
  }

  function enhance(pre) {
    if (pre.closest('.code-fold, .gutter') || pre.querySelector('code.mermaid') ||
        pre.classList.contains('mermaid')) return;

    var code = pre.querySelector('code');
    if (!code) return;

    var block = pre.closest('figure.highlight, .code-wrapper') || pre;
    var text = codeText(code);
    // Fluid emits a trailing <br> for every row; it is not an extra line.
    var gutterLines = block.querySelectorAll('td.gutter .line').length;
    var lines = gutterLines || Math.max(1, text.replace(/\n$/, '').split('\n').length);
    var languageClass = Array.from(code.classList).find(function (name) {
      return name !== 'hljs' && name !== 'line-numbers' && name !== 'line-numbers-code';
    });
    var language = (pre.getAttribute('data-language') || languageClass || 'TEXT')
      .replace(/^language-/, '').toUpperCase();

    var wrapper = document.createElement('div');
    wrapper.className = 'code-fold';
    wrapper.dataset.lines = String(lines);
    var header = document.createElement('div');
    header.className = 'code-fold-header';
    var label = document.createElement('span');
    label.className = 'code-fold-language';
    label.textContent = language;
    header.appendChild(label);

    // A toolbar copy control can copy the entire code even while the body is hidden.
    // Leave Fluid's original widget and all rendered code nodes intact below.
    if (window.ClipboardJS && (!window.CONFIG || window.CONFIG.copy_btn)) {
      var copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'code-fold-copy';
      copyButton.title = '复制代码';
      copyButton.setAttribute('aria-label', '复制完整代码');
      copyButton.innerHTML = '<i class="iconfont icon-copy" aria-hidden="true"></i>';
      header.appendChild(copyButton);
      var clipboard = new window.ClipboardJS(copyButton, {
        text: function () { return codeText(code); }
      });
      clipboard.on('success', function (event) {
        event.clearSelection();
        copyButton.title = '已复制';
        copyButton.setAttribute('aria-label', '已复制完整代码');
        copyButton.firstElementChild.className = 'iconfont icon-success';
        window.setTimeout(function () {
          copyButton.title = '复制代码';
          copyButton.setAttribute('aria-label', '复制完整代码');
          copyButton.firstElementChild.className = 'iconfont icon-copy';
        }, 2000);
      });
      clipboard.on('error', function () {
        copyButton.title = '复制失败，请展开后手动复制';
        copyButton.setAttribute('aria-label', copyButton.title);
      });
    }

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'code-fold-toggle';
    toggle.innerHTML = '<span class="code-fold-arrow" aria-hidden="true"></span>';
    var body = document.createElement('div');
    body.className = 'code-fold-body';
    do { body.id = 'code-fold-body-' + (++nextId); }
    while (document.getElementById(body.id));
    toggle.setAttribute('aria-controls', body.id);
    header.appendChild(toggle);

    block.parentNode.insertBefore(wrapper, block);
    body.appendChild(block);
    wrapper.append(header, body);

    function setExpanded(expanded) {
      body.hidden = !expanded;
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', (expanded ? '折叠' : '展开') + '代码');
      toggle.title = expanded ? '折叠代码' : '展开代码';
    }
    setExpanded(lines <= FOLD_AFTER);
    toggle.addEventListener('click', function () {
      setExpanded(body.hidden);
      // Let Fluid's scroll/TOC listeners recalculate after the height changes.
      window.dispatchEvent(new Event('scroll'));
    });
  }

  function init() {
    document.querySelectorAll('.markdown-body pre').forEach(enhance);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
