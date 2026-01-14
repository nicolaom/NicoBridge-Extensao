Vamos criar um README.md completo para o projeto NicoBridge, cobrindo todos os pontos necessários de uso, transparência, limitações e responsabilidade, mantendo um tom técnico, claro e defensivo, sem linguagem sensacionalista.

O README deve conter obrigatoriamente as seções abaixo, nessa ordem:

1) Visão geral
- Explicar o que é o NicoBridge.
- Deixar claro que é uma extensão Chrome (Manifest V3).
- Explicar que o objetivo é exportar/backup/migrar fluxos de automação a partir de dados que o próprio navegador do usuário já recebe.
- Informar que tudo acontece localmente no navegador, sem envio de dados para servidores externos.

2) Plataformas suportadas
- Listar explicitamente:
  - ManyChat (flows, availableFields, tags)
  - BotConversa (flows)
- Informar que a arquitetura é baseada em adaptadores e novas plataformas podem ser adicionadas.

3) Como funciona (técnico, mas simples)
- Explicar que a extensão:
  - Injeta um script no contexto da página
  - Observa respostas HTTP (fetch e XMLHttpRequest)
  - Identifica endpoints específicos de cada plataforma
  - Normaliza e armazena os JSONs localmente
- Deixar explícito que:
  - A extensão não cria requests próprias
  - Não acessa cookies
  - Não manipula autenticação
  - Apenas observa responses já recebidas pelo navegador

4) Instalação (modo desenvolvedor)
- Passo a passo:
  1) Clonar ou baixar o projeto
  2) Abrir chrome://extensions
  3) Ativar modo desenvolvedor
  4) Carregar sem compactação
  5) Selecionar a pasta do projeto
- Informar que não há versão publicada na Chrome Web Store (se aplicável).

5) Como usar
- ManyChat:
  - Abrir https://app.manychat.com
  - Entrar no workspace
  - Abrir um flow no editor (isso dispara /flow/getFlowData)
  - Abrir ações/condições para carregar tags e availableFields
  - Abrir o popup da extensão para exportar os JSONs
- BotConversa:
  - Abrir https://app.botconversa.com.br
  - Abrir um fluxo no editor
  - Aguardar o carregamento do flow
  - Abrir o popup da extensão para exportar o JSON

6) O que é exportado
- Detalhar claramente:
  - ManyChat:
    - Flow JSON (/flow/getFlowData)
    - Available Fields (/subscribers/availableFields)
    - Tags (/tags/list)
  - BotConversa:
    - Flow JSON (/api/v1/blocks/flow/:id)
- Explicar o formato normalizado (NicoBridge Capture v1) em alto nível.

7) Limitações conhecidas
- A extensão depende da interface web das plataformas.
- Mudanças internas nas plataformas podem quebrar capturas.
- Nem todos os recursos ou metadados podem estar presentes nos JSONs.
- A extensão não garante compatibilidade futura.

8) Responsabilidade e uso adequado (MUITO IMPORTANTE)
- Deixar explícito que:
  - O usuário só deve usar a extensão em contas e dados aos quais tem acesso legítimo.
  - O usuário é responsável por cumprir os termos de uso das plataformas integradas.
  - O NicoBridge não se responsabiliza pelo uso indevido dos dados exportados.
- Linguagem clara, sem juridiquês pesado.

9) Privacidade
- Afirmar explicitamente:
  - Nenhum dado é enviado para servidores externos.
  - Nenhum dado é compartilhado.
  - Nenhum dado é coletado para analytics.
  - Todos os dados permanecem no navegador do usuário.

10) Licença / Aviso legal
- Informar a licença do projeto (ex: MIT, se aplicável).
- Aviso curto:
  - Este projeto não é afiliado, endossado ou mantido por ManyChat ou BotConversa.
  - Todas as marcas pertencem aos seus respectivos donos.

11) Contribuições (opcional)
- Explicar como adicionar novos adaptadores.
- Referenciar a pasta adapters/ e o padrão esperado.

Tom e estilo
- Técnico, claro, profissional.
- Evitar palavras como “hack”, “scraping”, “reverse engineering”.
- Usar termos como “export”, “backup”, “migration”, “local processing”.

Agora escreva o README.md completo seguindo exatamente essas instruções, em português, com Markdown bem estruturado e pronto para uso no repositório.
