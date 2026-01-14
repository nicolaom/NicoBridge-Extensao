const BotConversaAdapter = {
  id: 'botconversa',
  name: 'BotConversa',
  matches: ['app.botconversa.com.br', 'backend.botconversa.com.br'],

  isFlowPage(pageUrl) {
    try {
      const url = new URL(pageUrl);
      return url.hostname === 'app.botconversa.com.br';
    } catch {
      return false;
    }
  },

  isTargetRequest(requestUrl, method, headers) {
    try {
      const url = new URL(requestUrl);
      return url.hostname === 'backend.botconversa.com.br' && 
             url.pathname.startsWith('/api/v1/blocks/flow/');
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

    return {
      platform: this.id,
      kind: 'botconversa.flow',
      host: 'backend.botconversa.com.br',
      workspaceId,
      flowId: flowId || 'unknown',
      flowName,
      raw: payload
    };
  }
};

export default BotConversaAdapter;
