(function() {
  'use strict';

  const MESSAGE_TYPE = '__NB_CAPTURE__';

  function injectScript() {
    try {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('inject.js');
      script.onload = function() {
        this.remove();
      };
      (document.head || document.documentElement).appendChild(script);
    } catch (error) {
      console.error('[NicoBridge] Error injecting script:', error);
    }
  }

  window.addEventListener('message', function(event) {
    if (event.source !== window) return;
    if (!event.data || event.data.type !== MESSAGE_TYPE) return;

    try {
      chrome.runtime.sendMessage({
        type: MESSAGE_TYPE,
        pageUrl: window.location.href,
        requestUrl: event.data.requestUrl,
        payload: event.data.payload
      });
    } catch (error) {
      console.error('[NicoBridge] Error forwarding message:', error);
    }
  });

  injectScript();
  console.log('[NicoBridge] Content script loaded');
})();
