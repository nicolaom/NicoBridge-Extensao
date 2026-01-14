# NicoBridge

Extensão Chrome (Manifest V3) para exportação, backup e migração de fluxos de automação a partir de plataformas de chatbot e marketing automation.

O NicoBridge observa dados que o navegador do usuário já recebe das plataformas suportadas, normaliza esses dados em um formato unificado e os armazena localmente para exportação. **Nenhum dado é enviado para servidores externos** — todo o processamento acontece inteiramente no navegador do usuário.

---

## Plataformas Suportadas

| Plataforma | Dados Capturados |
|------------|------------------|
| **ManyChat** | Flows, Available Fields, Tags |
| **BotConversa** | Flows |

A arquitetura do NicoBridge é baseada em **adaptadores modulares**. Novas plataformas podem ser adicionadas criando um novo adaptador na pasta `adapters/`.

---

## Como Funciona

O NicoBridge utiliza uma arquitetura de três camadas para capturar dados:

1. **Inject Script** (`inject.js`): Injeta um script no contexto da página que observa respostas HTTP de chamadas `fetch` e `XMLHttpRequest`.

2. **Content Script** (`content.js`): Recebe os dados observados pelo inject script e os encaminha para o service worker.

3. **Background Script** (`background.js`): Processa as capturas, identifica a plataforma através de adaptadores, normaliza os dados e os armazena localmente.

### O que a extensão faz:
- Observa respostas HTTP que o navegador já recebe das plataformas
- Identifica endpoints específicos de cada plataforma
- Normaliza os JSONs em um formato padronizado
- Armazena os dados localmente no navegador

### O que a extensão NÃO faz:
- Não cria requests próprias para as plataformas
- Não acessa cookies ou tokens de autenticação
- Não manipula sessões ou credenciais
- Não envia dados para servidores externos

---

## Instalação (Modo Desenvolvedor)

A extensão não está publicada na Chrome Web Store. Para instalar manualmente:

1. **Clone ou baixe** o repositório do projeto
2. Abra o Chrome e navegue para `chrome://extensions`
3. Ative o **Modo do desenvolvedor** (toggle no canto superior direito)
4. Clique em **Carregar sem compactação**
5. Selecione a pasta `nicobridge` do projeto

A extensão aparecerá na barra de extensões do Chrome.

---

## Como Usar

### ManyChat

1. Acesse [https://app.manychat.com](https://app.manychat.com)
2. Faça login e entre no workspace desejado
3. Abra um **flow no editor** (isso dispara a captura do flow via `/flow/getFlowData`)
4. Para capturar **tags e campos disponíveis**:
   - Abra qualquer ação ou condição no flow que carregue esses dados
   - A extensão capturará automaticamente via `/tags/list` e `/subscribers/availableFields`
5. Clique no ícone do **NicoBridge** na barra de extensões
6. Visualize e exporte os JSONs capturados

### BotConversa

1. Acesse [https://app.botconversa.com.br](https://app.botconversa.com.br)
2. Faça login e selecione seu bot
3. Abra qualquer **fluxo no editor**
4. Aguarde o carregamento completo do flow
5. Clique no ícone do **NicoBridge** na barra de extensões
6. Visualize e exporte o JSON capturado

---

## O Que É Exportado

### ManyChat

| Tipo de Dado | Endpoint | Descrição |
|--------------|----------|-----------|
| Flow | `/flow/getFlowData` | JSON completo do fluxo de automação |
| Available Fields | `/subscribers/availableFields` | Campos customizados e de sistema disponíveis para subscribers |
| Tags | `/tags/list` | Lista de tags configuradas no workspace |

### BotConversa

| Tipo de Dado | Endpoint | Descrição |
|--------------|----------|-----------|
| Flow | `/api/v1/blocks/flow/:flow_id/` | JSON completo do fluxo de automação |

### Formato Normalizado

Todos os dados são salvos no formato **NicoBridge Capture v1**, que padroniza as capturas independentemente da plataforma de origem:

```json
{
  "version": "nicobridge.capture.v1",
  "capturedAt": 1768409735000,
  "source": {
    "platform": "manychat",
    "kind": "manychat.flow",
    "host": "app.manychat.com",
    "pageUrl": "https://...",
    "requestUrl": "https://...",
    "workspaceId": "abc123"
  },
  "flow": {
    "id": "content20260114...",
    "name": "Meu Flow"
  },
  "data": { ... }
}
```

### Exportação em Massa

A extensão permite selecionar múltiplos flows para exportar em um único arquivo JSON no formato **nicobridge.bulk.v1**:

```json
{
  "version": "nicobridge.bulk.v1",
  "exportedAt": 1768409735000,
  "totalFlows": 5,
  "workspaces": {
    "abc123": {
      "availableFields": { "status": "captured", "data": {...} },
      "tags": { "status": "captured", "data": {...} }
    }
  },
  "flows": [
    {
      "flowId": "...",
      "flowName": "Meu Flow",
      "platform": "manychat",
      "data": { ... }
    }
  ]
}
```

---

## Limitações Conhecidas

- A extensão depende da **interface web** das plataformas. Mudanças internas nas plataformas (endpoints, estrutura de dados, autenticação) podem interromper as capturas.
- Nem todos os recursos, metadados ou configurações podem estar presentes nos JSONs retornados pelas APIs das plataformas.
- A extensão **não garante compatibilidade futura** com versões das plataformas. Atualizações podem ser necessárias periodicamente.
- A importação de flows exportados de volta para as plataformas **não é suportada** pelo NicoBridge — a extensão é apenas para exportação/backup.
- O histórico local armazena no máximo **100 flows únicos** (sem duplicatas por ID).

---

## Responsabilidade e Uso Adequado

O NicoBridge foi desenvolvido para permitir que usuários façam **backup, exportação e migração** de seus próprios dados de automação.

### Ao utilizar esta extensão, você concorda que:

- Utilizará a extensão **apenas em contas e dados aos quais possui acesso legítimo**.
- É de **sua responsabilidade** verificar e cumprir os termos de uso das plataformas integradas (ManyChat, BotConversa, etc.).
- Os dados exportados são de **sua propriedade e responsabilidade** — você é responsável pelo uso, armazenamento e compartilhamento desses dados.

### O NicoBridge:

- **Não se responsabiliza** pelo uso indevido da extensão ou dos dados exportados.
- **Não se responsabiliza** por violações de termos de uso de terceiros.
- **Não oferece garantias** sobre a integridade, completude ou compatibilidade dos dados exportados.

---

## Privacidade

O NicoBridge foi projetado com foco em privacidade:

- **Nenhum dado é enviado para servidores externos.** Todo o processamento acontece localmente no navegador.
- **Nenhum dado é compartilhado** com terceiros.
- **Nenhum dado é coletado** para fins de analytics, telemetria ou qualquer outro propósito.
- **Todos os dados permanecem exclusivamente no navegador do usuário**, armazenados via `chrome.storage.local`.

A extensão não possui backend, servidores ou qualquer infraestrutura externa.

---

## Licença e Aviso Legal

Este projeto é distribuído sob a licença **MIT**. Consulte o arquivo LICENSE para mais detalhes.

### Aviso Legal

- Este projeto **não é afiliado, endossado, patrocinado ou mantido** por ManyChat, BotConversa ou qualquer outra plataforma mencionada.
- Todas as marcas, nomes e logos mencionados pertencem aos seus respectivos proprietários.
- O uso das APIs e interfaces das plataformas é feito de forma observacional, sem engenharia reversa ou violação de proteções técnicas.

---

## Contribuições

### Como Adicionar um Novo Adaptador

Para adicionar suporte a uma nova plataforma:

1. **Crie o adaptador** em `adapters/novoservico.js`:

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
    const match = pageUrl.match(/\/workspace\/(\w+)/);
    return match ? match[1] : null;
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

2. **Registre o adaptador** em `adapters/index.js`:

```javascript
import ManyChatAdapter from './manychat.js';
import BotConversaAdapter from './botconversa.js';
import NovoServicoAdapter from './novoservico.js';

const adapters = [
  ManyChatAdapter,
  BotConversaAdapter,
  NovoServicoAdapter
];

export default adapters;
```

3. **Adicione permissões** em `manifest.json`:

```json
{
  "host_permissions": [
    "https://app.manychat.com/*",
    "https://app.botconversa.com.br/*",
    "https://backend.botconversa.com.br/*",
    "https://app.novoservico.com/*"
  ]
}
```

4. **Atualize o normalize.js** para reconhecer o novo `kind` (se necessário).

5. **Recarregue a extensão** em `chrome://extensions`.

### Estrutura de Arquivos

```
nicobridge/
├── manifest.json          # Configuração Manifest V3
├── background.js          # Service worker
├── content.js             # Content script
├── inject.js              # Script injetado na página
├── popup.html             # Interface do popup
├── popup.js               # Lógica do popup
├── adapters/
│   ├── index.js           # Registro de adaptadores
│   ├── manychat.js        # Adaptador ManyChat
│   └── botconversa.js     # Adaptador BotConversa
├── core/
│   ├── constants.js       # Constantes globais
│   ├── normalize.js       # Normalização de capturas
│   ├── router.js          # Roteamento de adaptadores
│   └── storage.js         # Gerenciamento de storage
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Suporte

Este é um projeto open source mantido pela comunidade. Para reportar problemas ou sugerir melhorias, utilize o sistema de issues do repositório.
