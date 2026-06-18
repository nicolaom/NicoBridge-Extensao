(function() {
  'use strict';

  const MESSAGE_TYPE = '__NB_CAPTURE__';

  function sendCapture(requestUrl, payload) {
    try {
      window.postMessage({
        type: MESSAGE_TYPE,
        requestUrl,
        payload
      }, '*');
    } catch (error) {
      console.error('[NicoBridge] Error sending capture:', error);
    }
  }

  function shouldIntercept(url) {
    try {
      return url.includes('/flow/getFlowData') ||
             url.includes('/subscribers/availableFields') ||
             url.includes('/tags/list') ||
             url.includes('/api/v1/blocks/flow/');
    } catch {
      return false;
    }
  }

  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const response = await originalFetch.apply(this, args);
    
    try {
      const requestUrl = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
      
      if (requestUrl.includes('botconversa') || requestUrl.includes('chatpro')) {
        console.log('[NicoBridge] Fetch detected:', requestUrl);
      }
      
      if (shouldIntercept(requestUrl)) {
        console.log('[NicoBridge] Intercepted fetch:', requestUrl);
        const clonedResponse = response.clone();
        clonedResponse.json().then(payload => {
          console.log('[NicoBridge] Parsed payload, sending capture');
          sendCapture(requestUrl, payload);
        }).catch((err) => {
          console.warn('[NicoBridge] Failed to parse JSON:', err);
        });
      }
    } catch (error) {
      console.error('[NicoBridge] Fetch intercept error:', error);
    }
    
    return response;
  };

  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    this._nbUrl = url;
    this._nbMethod = method;
    return originalXHROpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function(...args) {
    if (this._nbUrl && (this._nbUrl.includes('botconversa') || this._nbUrl.includes('chatpro'))) {
      console.log('[NicoBridge] XHR detected:', this._nbUrl);
    }
    if (this._nbUrl && shouldIntercept(this._nbUrl)) {
      console.log('[NicoBridge] Intercepted XHR:', this._nbUrl);
      this.addEventListener('load', function() {
        try {
          if (this.responseType === '' || this.responseType === 'text') {
            const payload = JSON.parse(this.responseText);
            sendCapture(this._nbUrl, payload);
          } else if (this.responseType === 'json') {
            sendCapture(this._nbUrl, this.response);
          }
        } catch (error) {
          console.error('[NicoBridge] XHR parse error:', error);
        }
      });
    }
    return originalXHRSend.apply(this, args);
  };

  console.log('[NicoBridge] Inject script loaded (v4 - ManyChat + BotConversa + ChatPro)');
})();
