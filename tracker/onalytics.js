(function () {
  var script = document.currentScript || document.querySelector('script[src*="onalytics"]');
  var siteId = script.getAttribute('data-site');
  if (!siteId) return;

  var serverUrl = (script.getAttribute('data-host') || '').replace(/\/$/, '');

  function getDevice() {
    var w = window.innerWidth;
    if (w <= 768) return 'mobile';
    if (w <= 1024) return 'tablet';
    return 'desktop';
  }

  function getBrowser() {
    var ua = navigator.userAgent;
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Edg')) return 'Edge';
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Safari')) return 'Safari';
    return 'Other';
  }

  function getOS() {
    var ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac OS')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
    return 'Other';
  }

  function sendPageview() {
    var data = {
      site_id: siteId,
      path: window.location.pathname + window.location.search,
      referrer: document.referrer || '',
      country: '',
      device: getDevice(),
      browser: getBrowser(),
      os: getOS()
    };

    fetch(serverUrl + '/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      keepalive: true
    }).catch(function () {});
  }

  // Initial pageview
  sendPageview();

  // SPA support: track pushState changes
  var origPushState = history.pushState;
  history.pushState = function () {
    origPushState.apply(this, arguments);
    sendPageview();
  };

  var origReplaceState = history.replaceState;
  history.replaceState = function () {
    origReplaceState.apply(this, arguments);
    sendPageview();
  };

  // Track back/forward navigation
  window.addEventListener('popstate', sendPageview);
})();
