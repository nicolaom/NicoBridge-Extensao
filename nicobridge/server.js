const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5000;

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NicoBridge - Chrome Extension</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #0e1a36 0%, #26348c 100%);
      min-height: 100vh;
      padding: 40px 20px;
      color: #0e1a36;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.4);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #26348c 0%, #3a81f5 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .header h1 { font-size: 2.5em; margin-bottom: 10px; }
    .header p { opacity: 0.9; font-size: 1.1em; }
    .content { padding: 40px; background: #f1effa; }
    .status {
      background: #d4edda;
      border: 1px solid #c3e6cb;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 30px;
      text-align: center;
    }
    .status h2 { color: #155724; margin-bottom: 10px; }
    .status p { color: #155724; }
    h3 { color: #3a81f5; margin: 30px 0 15px; font-size: 1.3em; }
    ol, ul { margin-left: 25px; line-height: 1.8; }
    li { margin: 8px 0; }
    code {
      background: white;
      padding: 2px 8px;
      border-radius: 4px;
      font-family: Monaco, monospace;
      font-size: 0.9em;
      border: 1px solid #e8e6f0;
    }
    pre {
      background: #0e1a36;
      color: #f1effa;
      padding: 20px;
      border-radius: 8px;
      overflow-x: auto;
      margin: 15px 0;
      font-size: 0.9em;
    }
    .files {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 10px;
      margin: 20px 0;
    }
    .file {
      background: white;
      padding: 12px;
      border-radius: 6px;
      font-family: Monaco, monospace;
      font-size: 0.85em;
      display: flex;
      align-items: center;
      gap: 8px;
      border: 1px solid #e8e6f0;
    }
    .file::before {
      content: "📄";
    }
    .folder::before {
      content: "📁";
    }
    .download-section {
      background: white;
      border-radius: 8px;
      padding: 20px;
      margin-top: 30px;
      text-align: center;
      border: 1px solid #e8e6f0;
    }
    .download-section p {
      margin-bottom: 15px;
    }
    .btn {
      display: inline-block;
      background: #3a81f5;
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 500;
      transition: background 0.2s;
    }
    .btn:hover { background: #26348c; }
    a { color: #3a81f5; }
    a:hover { color: #26348c; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>NicoBridge</h1>
      <p>Extensao Chrome para capturar JSON de workflows</p>
    </div>
    <div class="content">
      <div class="status">
        <h2>✅ Extensao pronta para uso!</h2>
        <p>Todos os arquivos foram criados com sucesso</p>
      </div>

      <h3>📂 Estrutura do Projeto</h3>
      <div class="files">
        <div class="file">manifest.json</div>
        <div class="file">background.js</div>
        <div class="file">content.js</div>
        <div class="file">inject.js</div>
        <div class="file">popup.html</div>
        <div class="file">popup.js</div>
        <div class="file folder">adapters/</div>
        <div class="file folder">core/</div>
        <div class="file folder">icons/</div>
      </div>

      <h3>🚀 Como Instalar no Chrome</h3>
      <ol>
        <li>Baixe a pasta <code>nicobridge</code> deste projeto para seu computador</li>
        <li>Abra o Chrome e acesse <code>chrome://extensions</code></li>
        <li>Ative o <strong>Modo do desenvolvedor</strong> (canto superior direito)</li>
        <li>Clique em <strong>Carregar sem compactacao</strong></li>
        <li>Selecione a pasta <code>nicobridge</code></li>
      </ol>

      <h3>🧪 Como Testar</h3>
      <ol>
        <li>Apos instalar, abra o <a href="https://app.manychat.com" target="_blank">ManyChat</a></li>
        <li>Faca login no seu workspace</li>
        <li>Abra qualquer flow no editor</li>
        <li>Clique no icone da extensao NicoBridge</li>
        <li>O JSON do flow deve aparecer no popup!</li>
      </ol>

      <h3>📋 Funcionalidades</h3>
      <ul>
        <li>Captura automatica de JSON ao abrir flows</li>
        <li>Historico das ultimas 10 capturas</li>
        <li>Copiar JSON para clipboard</li>
        <li>Baixar JSON como arquivo</li>
        <li>Arquitetura modular para multiplas plataformas</li>
      </ul>

      <h3>➕ Adicionar Novas Plataformas</h3>
      <p>A arquitetura modular permite adicionar novos adaptadores facilmente:</p>
      <pre>// adapters/novaferramenta.js
const NovaFerramentaAdapter = {
  id: 'novaferramenta',
  name: 'Nova Ferramenta',
  matches: ['app.novaferramenta.com'],
  
  isTargetRequest(url) {
    return url.includes('/api/getFlow');
  },
  
  parseCapture({ payload }) {
    return {
      platform: this.id,
      flowId: payload.id,
      flowName: payload.name,
      raw: payload
    };
  }
};

export default NovaFerramentaAdapter;</pre>

      <div class="download-section">
        <p>Para usar a extensao, baixe os arquivos e carregue no Chrome</p>
        <p><small>Nota: Extensoes Chrome precisam ser carregadas localmente no navegador</small></p>
      </div>
    </div>
  </div>
</body>
</html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/html',
    'Cache-Control': 'no-cache'
  });
  res.end(html);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('[NicoBridge] Documentation server running at http://0.0.0.0:' + PORT);
  console.log('[NicoBridge] Extension files are ready in the nicobridge/ folder');
});
