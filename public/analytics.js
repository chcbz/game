'use strict';
(() => {
  const key = 'shelf-ga-consent-v1';
  const origin = 'https://metrics.chcbz.net';
  const lang = document.documentElement.lang;
  if (location.origin !== 'https://skill.chcbz.net' ||
      location.pathname !== (lang === 'en' ? '/' : '/zh/') ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const label = document.createElement('label');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  label.append(toggle, lang === 'en'
    ? 'Allow Google Analytics cookies to count page views. Searches and saved skills stay on this device.'
    : '允许 Google Analytics 使用 Cookie 统计页面访问。搜索词和收藏仅保存在本机。');
  document.querySelector('footer').append(label);
  let frame;
  function update() {
    if (!toggle.checked) {
      frame?.remove();
      frame = null;
    } else if (!frame) {
      frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = 'Google Analytics';
      frame.referrerPolicy = 'no-referrer';
      frame.onload = () => frame?.contentWindow.postMessage(lang, origin);
      frame.src = origin + '/skill/frame.html';
      document.body.append(frame);
    }
  }
  function restore() {
    try { toggle.checked = localStorage.getItem(key) === 'yes'; }
    catch { toggle.checked = false; }
    update();
  }
  toggle.onchange = () => {
    try { localStorage.setItem(key, toggle.checked ? 'yes' : 'no'); } catch {}
    update();
  };
  addEventListener('storage', event => { if (!event.key || event.key === key) restore(); });
  addEventListener('pageshow', restore);
  restore();
})();
