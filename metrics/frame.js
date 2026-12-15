'use strict';
(() => {
  const id = 'G-DBN1QGWT8V';
  if (!/^G-[A-Z0-9]{10}$/.test(id) || window === parent ||
      location.origin !== 'https://metrics.chcbz.net') return;

  addEventListener('message', function receive(event) {
    if (event.origin !== 'https://skill.chcbz.net' || event.source !== parent ||
        !['en', 'zh-CN'].includes(event.data)) return;
    removeEventListener('message', receive);
    const zh = event.data === 'zh-CN';
    window.dataLayer = [];
    function gtag() { window.dataLayer.push(arguments); }
    const settings = {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_prefix: 'skillshelf',
      page_location: event.origin + (zh ? '/zh/' : '/'),
      page_title: zh ? 'Skill Shelf · Agent 工作技能库' : 'Skill Shelf · Agent Skills for Work',
      page_referrer: ''
    };
    // Apply the canonical URL before the container processes its initial page view.
    gtag('set', settings);
    gtag('js', new Date());
    gtag('config', id, settings);
    gtag('event', 'page_view', {send_to: id, page_location: settings.page_location, page_title: settings.page_title, page_referrer: ''});
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  });
})();
