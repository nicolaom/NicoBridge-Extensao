const BOTCONVERSA_APP_HOSTS = [
  'app.botconversa.com.br',
  'app.chatpro.digital'
];

const BOTCONVERSA_BACKEND_HOSTS = [
  'backend.botconversa.com.br',
  'backend.chatpro.digital'
];

const BotConversaAdapter = {
  id: 'botconversa',
  name: 'BotConversa',
  matches: [...BOTCONVERSA_APP_HOSTS, ...BOTCONVERSA_BACKEND_HOSTS],

  isFlowPage(pageUrl) {
    try {
      const url = new URL(pageUrl);
      return BOTCONVERSA_APP_HOSTS.includes(url.hostname);
    } catch {
      return false;
    }
  },

  isTargetRequest(requestUrl, method, headers, pageUrl) {
    try {
      const url = new URL(requestUrl);
      const isKnownBackend = BOTCONVERSA_BACKEND_HOSTS.includes(url.hostname);
      const isFlowPath = url.pathname.startsWith('/api/v1/blocks/flow/');

      if (isKnownBackend) return isFlowPath;

      // Whitelabels: aceita qualquer backend se a página for de um host conhecido
      if (pageUrl) {
        try {
          const pageHostname = new URL(pageUrl).hostname;
          const isWhitelabelPage = BOTCONVERSA_APP_HOSTS.includes(pageHostname);
          if (isWhitelabelPage && isFlowPath) return true;
        } catch {}
      }

      return false;
    } catch {
      return false;
    }
  },

  classifyRequest(requestUrl) {
    try {
      const url = new URL(requestUrl);
      if (url.pathname.startsWith('/api/v1/blocks/flow/')) {
        return 'flow';
      }
    } catch {
    }
    return null;
  },

  extractWorkspaceId(pageUrl, requestUrl) {
    try {
      const url = new URL(requestUrl);
      const botId = url.searchParams.get('bot_id');
      if (botId) return botId;
    } catch {
    }
    return null;
  },

  extractFlowId(requestUrl) {
    try {
      const url = new URL(requestUrl);
      const match = url.pathname.match(/\/api\/v1\/blocks\/flow\/([^/?]+)/);
      if (match && match[1]) {
        return match[1];
      }
    } catch {
    }
    return null;
  },

  parseCapture({ pageUrl, requestUrl, payload }) {
    try {
      const requestType = this.classifyRequest(requestUrl);
      
      if (requestType === 'flow') {
        return this.parseFlowCapture({ pageUrl, requestUrl, payload });
      }

      return null;
    } catch (error) {
      console.error('[NicoBridge] BotConversa parseCapture error:', error);
      return null;
    }
  },

  parseFlowCapture({ pageUrl, requestUrl, payload }) {
    const workspaceId = this.extractWorkspaceId(pageUrl, requestUrl);
    const flowId = this.extractFlowId(requestUrl);
    const flowName = payload?.flow_name || payload?.name || 'Untitled';

    let host = 'backend.botconversa.com.br';
    try {
      host = new URL(requestUrl).hostname;
    } catch {}

    return {
      platform: this.id,
      kind: 'botconversa.flow',
      host,
      workspaceId,
      flowId: flowId || 'unknown',
      flowName,
      raw: payload
    };
  }
};

export default BotConversaAdapter;
