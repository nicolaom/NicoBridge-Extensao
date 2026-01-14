# NicoBridge

Extensao Chrome (Manifest V3) para capturar e exportar JSON de fluxos/workflows de ferramentas como ManyChat e BotConversa.

## Plataformas Suportadas

| Plataforma | Host | Endpoints |
|------------|------|-----------|
| ManyChat | app.manychat.com | Flow, Fields, Tags |
| BotConversa | app.botconversa.com.br | Flow |

## Arquitetura

```
nicobridge/
├── manifest.json          # Configuracao do Manifest V3
├── background.js          # Service worker (processa capturas)
├── content.js             # Injeta script na pagina
├── inject.js              # Intercepta fetch/XHR
├── popup.html             # Interface do popup
├── popup.js               # Logica do popup
├── adapters/
│   ├── index.js           # Registro de adaptadores
│   ├── manychat.js        # Adaptador ManyChat
│   └── botconversa.js     # Adaptador BotConversa
├── core/
│   ├── constants.js       # Constantes globais
│   ├── normalize.js       # Normalizacao de capturas
│   ├── router.js          # Roteamento de adaptadores
│   └── storage.js         # Gerenciamento de storage
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## Como Instalar

1. Abra o Chrome e navegue para `chrome://extensions`
2. Ative o **Modo do desenvolvedor** (canto superior direito)
3. Clique em **Carregar sem compactacao**
4. Selecione a pasta `nicobridge`

## Como Testar

### ManyChat
1. Apos instalar, abra o [ManyChat](https://app.manychat.com)
2. Faca login no seu workspace
3. Abra qualquer flow no editor
4. Clique no icone da extensao NicoBridge
5. O JSON do flow deve aparecer no popup!

### BotConversa
1. Apos instalar, abra o [BotConversa](https://app.botconversa.com.br)
2. Faca login no seu bot
3. Abra qualquer fluxo no editor
4. Clique no icone da extensao NicoBridge
5. O JSON do flow deve aparecer no popup!

## Endpoints Capturados

### ManyChat

A extensao captura automaticamente os seguintes endpoints:

| Tipo | Endpoint | Descricao |
|------|----------|-----------|
| Flow | `/flow/getFlowData` | JSON completo do fluxo |
| Available Fields | `/subscribers/availableFields` | Campos disponiveis para subscribers |
| Tags | `/tags/list` | Lista de tags do workspace |

### BotConversa

| Tipo | Endpoint | Descricao |
|------|----------|-----------|
| Flow | `/api/v1/blocks/flow/<flow_id>/` | JSON completo do fluxo |

## Formato de Exportacao

### Bundle Unificado (nicobridge.bundle.v1)
Ao clicar em "Copiar Tudo" ou "Baixar Tudo", a extensao exporta um JSON unificado contendo flow + availableFields + tags:

```json
{
  "version": "nicobridge.bundle.v1",
  "exportedAt": 1768222445000,
  "workspace": {
    "id": "fb797887",
    "platform": "manychat"
  },
  "captures": {
    "flow": {
      "status": "captured",
      "capturedAt": 1768222445000,
      "flowId": "content20260112...",
      "flowName": "Meu Flow",
      "requestUrl": "https://...",
      "data": { ... }
    },
    "availableFields": {
      "status": "captured",
      "capturedAt": 1768222445000,
      "data": { ... }
    },
    "tags": {
      "status": "captured",
      "capturedAt": 1768222445000,
      "data": { ... }
    }
  }
}
```

**Nota:** Se availableFields ou tags ainda nao foram capturados, o status sera `"missing"` e data sera `null`.

### Exportacao em Massa (nicobridge.bulk.v1)
Na secao "Exportar em Massa", voce pode selecionar varios flows para exportar em um unico JSON:

```json
{
  "version": "nicobridge.bulk.v1",
  "exportedAt": 1768222445000,
  "totalFlows": 5,
  "workspaces": {
    "fb797887": {
      "availableFields": { "status": "captured", "capturedAt": ..., "data": {...} },
      "tags": { "status": "captured", "capturedAt": ..., "data": {...} }
    }
  },
  "flows": [
    {
      "flowId": "content20260112...",
      "flowName": "Meu Flow",
      "capturedAt": 1768222445000,
      "workspaceId": "fb797887",
      "platform": "manychat",
      "requestUrl": "https://...",
      "data": { ... }
    }
  ]
}
```

### Armazenamento Interno
Os dados sao armazenados separadamente no chrome.storage.local:
- `lastCapture` / `captureHistory` - Flows capturados (sem duplicatas por ID)
- `manychatWorkspaceCache` - Cache de availableFields e tags por workspace

## Funcionalidades

- Captura automatica de Flow JSON ao abrir flows
- Captura automatica de Available Fields e Tags ao navegar
- **Sem duplicatas**: Ao recapturar um flow, atualiza o existente em vez de criar novo
- Cache por workspace para dados auxiliares
- Historico dos ultimos 100 flows unicos
- **Exportacao em massa**: Selecione multiplos flows para exportar em JSON unico
- Copiar/Baixar JSON de flows, fields e tags
- Arquitetura modular para multiplas plataformas

## Como Adicionar Novo Adaptador

1. Crie um arquivo em `adapters/novoservico.js`:

```javascript
const NovoServicoAdapter = {
  id: 'novoservico',
  name: 'Novo Servico',
  matches: ['app.novoservico.com'],

  isFlowPage(pageUrl) {
    return pageUrl.includes('/flow/');
  },

  isTargetRequest(requestUrl, method, headers) {
    return requestUrl.includes('/api/getFlow');
  },

  classifyRequest(requestUrl) {
    if (requestUrl.includes('/api/getFlow')) return 'flow';
    return null;
  },

  extractWorkspaceId(pageUrl) {
    // Extrair workspace ID do path
    return null;
  },

  parseCapture({ pageUrl, requestUrl, payload }) {
    return {
      platform: this.id,
      kind: 'novoservico.flow',
      host: 'app.novoservico.com',
      workspaceId: this.extractWorkspaceId(pageUrl),
      flowId: payload.id,
      flowName: payload.name,
      raw: payload
    };
  }
};

export default NovoServicoAdapter;
```

2. Registre em `adapters/index.js`:

```javascript
import ManyChatAdapter from './manychat.js';
import NovoServicoAdapter from './novoservico.js';

const adapters = [
  ManyChatAdapter,
  NovoServicoAdapter
];

export default adapters;
```

3. Adicione o host em `manifest.json`:

```json
{
  "host_permissions": [
    "https://app.manychat.com/*",
    "https://app.novoservico.com/*"
  ]
}
```

4. Recarregue a extensao no Chrome

## Seguranca

- Todos os dados sao processados localmente
- Nenhuma informacao e enviada para servidores externos
- A extensao apenas observa respostas que o navegador ja recebe
- Nao le cookies nem replica requests
- Permissoes minimas necessarias

## Licenca

MIT
