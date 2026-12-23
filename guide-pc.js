/* «افتح على الكمبيوتر» — بند زيادة في الدليل، في ملف لوحده عشان كود التطبيق الأساسي يفضل زي ما هو. */
(function () {
  'use strict';
  var LINK = 'https://is.gd/eiyxPo';
  var TXT = {
    ar: {
      title: '💻 افتح على الكمبيوتر',
      line: 'انسخ اللينك ده وابعته لنفسك على واتساب أو إيميل، افتحه على الكمبيوتر في كروم، وبعدين اضغط زرار التثبيت اللي في المتصفح.',
      copy: 'نسخ اللينك',
      done: 'اتنسخ',
      fail: 'مش قادر أنسخ. حدد اللينك بإيدك وانسخه.'
    },
    en: {
      title: '💻 Open it on the computer',
      line: 'Copy the link and send it to yourself on WhatsApp or by email, open it on the computer in Chrome, then use the install button in the browser.',
      copy: 'Copy link',
      done: 'Copied',
      fail: 'Could not copy. Select the link and copy it by hand.'
    },
    it: {
      title: '💻 Aprilo sul computer',
      line: 'Copia il link e mandalo a te stesso su WhatsApp o per email, aprilo sul computer in Chrome, poi usa il pulsante Installa del browser.',
      copy: 'Copia link',
      done: 'Copiato',
      fail: 'Non riesco a copiare. Seleziona il link e copialo a mano.'
    }
  };

  function txt() {
    var l = (typeof LANG !== 'undefined' && LANG) ? LANG : 'ar';
    return TXT[l] || TXT.ar;
  }

  function copyLink(btn) {
    var x = txt();
    function ok() {
      btn.textContent = x.done;
      setTimeout(function () { btn.textContent = x.copy; }, 2000);
    }
    function fb() {
      try {
        var ta = document.createElement('textarea');
        ta.value = LINK;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        var done = document.execCommand('copy');
        ta.remove();
        if (done) ok(); else alert(x.fail);
      } catch (e) { alert(x.fail); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(LINK).then(ok, fb);
    } else { fb(); }
  }

  function build() {
    var x = txt();
    var d = document.createElement('details');
    d.className = 'gd';
    d.id = 'guidePc';
    var s = document.createElement('summary');
    s.textContent = x.title;
    var ol = document.createElement('ol');
    var li1 = document.createElement('li');
    li1.textContent = x.line;
    var li2 = document.createElement('li');
    li2.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
    var code = document.createElement('code');
    code.dir = 'ltr';
    code.textContent = LINK;
    code.style.cssText = 'background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:4px 8px;font-size:13px;user-select:all;word-break:break-all';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn sm';
    b.textContent = x.copy;
    b.addEventListener('click', function () { copyLink(b); });
    li2.appendChild(code);
    li2.appendChild(b);
    ol.appendChild(li1);
    ol.appendChild(li2);
    d.appendChild(s);
    d.appendChild(ol);
    return d;
  }

  function inject() {
    var lists = document.querySelectorAll('#modalRoot .gdl');
    for (var i = 0; i < lists.length; i++) {
      var g = lists[i];
      if (g.querySelector('#guidePc')) continue;
      g.appendChild(build());
    }
  }

  function start() {
    inject();
    var root = document.getElementById('modalRoot');
    if (!root || !window.MutationObserver) return;
    new MutationObserver(inject).observe(root, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
