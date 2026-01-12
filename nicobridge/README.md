# NicoBridge

Extensao Chrome (Manifest V3) para capturar e exportar JSON de fluxos/workflows de ferramentas como ManyChat.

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
│   └── manychat.js        # Adaptador ManyChat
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

1. Apos instalar, abra o [ManyChat](https://app.manychat.com)
2. Faca login no seu workspace
3. Abra qualquer flow no editor
4. Clique no icone da extensao NicoBridge
5. O JSON do flow deve aparecer no popup

## Formato de Captura

Todas as capturas sao salvas no formato normalizado:

```json
{
  "version": "nicobridge.capture.v1",
  "capturedAt": 1768222445000,
  "source": {
    "platform": "manychat",
    "host": "app.manychat.com",
    "pageUrl": "https://...",
    "requestUrl": "https://..."
  },
  "flow": {
    "id": "content20260112...",
    "name": "Meu Flow"
  },
  "data": { ... }
}
```

## Como Adicionar Novo Adaptador

1. Crie um arquivo em `adapters/novoservico.js`:

```javascript
const NovoServicoAdapter = {
  id: 'novoservico',
  name: 'Novo Servico',
  matches: ['app.novoservico.com'],

  isFlowPage(pageUrl) {
    // Retorna true se a URL e uma pagina de flow
    return pageUrl.includes('/flow/');
  },

  isTargetRequest(requestUrl, method, headers) {
    // Retorna true se a request deve ser capturada
    return requestUrl.includes('/api/getFlow');
  },

  parseCapture({ pageUrl, requestUrl, payload }) {
    // Extrai e retorna dados normalizados
    return {
      platform: this.id,
      host: 'app.novoservico.com',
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
  ],
  "content_scripts": [
    {
      "matches": [
        "https://app.manychat.com/*",
        "https://app.novoservico.com/*"
      ],
      ...
    }
  ],
  "web_accessible_resources": [
    {
      "resources": ["inject.js"],
      "matches": [
        "https://app.manychat.com/*",
        "https://app.novoservico.com/*"
      ]
    }
  ]
}
```

4. Recarregue a extensao no Chrome

## Funcionalidades

- Captura automatica de JSON ao abrir flows
- Historico das ultimas 10 capturas
- Copiar JSON para clipboard
- Baixar JSON como arquivo
- Preview do JSON no popup
- Suporte a multiplas plataformas (modular)

## Seguranca

- Todos os dados sao processados localmente
- Nenhuma informacao e enviada para servidores externos
- A extensao apenas observa respostas que o navegador ja recebe
- Permissoes minimas necessarias

## Licenca

MIT
