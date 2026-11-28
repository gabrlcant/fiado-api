# Fiado web

Interface em português para a Mercearia Fiado API, executada em uma pasta independente.
HTML, CSS e JavaScript com módulos nativos;
servidor local Node.js sem dependências de execução. Node.js 22 ou superior.

## Executar

Na raiz do repositório, inicie a API:

```powershell
.\mvnw.cmd spring-boot:run
```

Em outro terminal:

```powershell
cd web
npm start
```

Abra **http://localhost:5173**. Não abra `index.html` diretamente.
O servidor web encaminha `/api/*` para `http://127.0.0.1:8080`, preservando os
contratos dos controllers. Não é necessário alterar CORS ou o Spring Boot.

Para outro endereço de API ou porta do web:

```powershell
$env:FIADO_API_URL = 'http://127.0.0.1:8080'
$env:PORT = '5173'
npm start
```

Essas variáveis são lidas do ambiente do terminal, sem carregamento de `.env`.
O servidor escuta somente em `127.0.0.1` e serve apenas a interface. Não há
publicação externa automática. Mantenha o servidor Node entre o navegador e a API
caso adapte este frontend para outro ambiente.

## Funcionalidades

- Visão geral com valores confirmados a receber, recebidos e aguardando PIN.
- Cadastro de cliente apenas com nome, ficha e histórico de compras.
- Definição e confirmação de PIN, contador de tentativas e desbloqueio.
- Notinhas com vários produtos, quantidades inteiras e preços em reais.
- Confirmação de recebimento com PIN e atualização do bloqueio mesmo em erro HTTP.
- Pagamento integral com confirmação explícita e cancelamento antes da confirmação.
- Busca sem distinção de acentos, filtros por situação e paginação.
- Exportação das notinhas filtradas em CSV, com proteção contra fórmulas em nomes.
- Layout responsivo, foco visível, diálogos nativos e suporte a movimento reduzido.
- Estados de carregamento, caderno vazio e conexão indisponível com nova tentativa.

Os totais incluem todo o histórico disponível; a API não tem filtro de período.
“A receber” inclui apenas `CONFIRMADA`. Valores aguardando PIN ficam separados.
Não há dados de demonstração misturados à API nem simulação de autenticação.
Os perfis ADMIN/CLIENTE ainda não são implementados no backend; quem acessa esta
interface local tem acesso às operações disponibilizadas por ele.
PINs não são gravados no armazenamento do navegador, URL ou logs do web.
O tratamento e armazenamento de PIN no backend permanecem como já implementados.
O H2 atual está em memória: reiniciar a API apaga seus registros.

## Validação

Para instalar somente as ferramentas de teste:

```powershell
npm ci
npm run check
npm test
npx playwright install chromium
npm run test:e2e
```

Os testes de unidade cobrem valores monetários, itens, totais e escape de conteúdo.
O teste do servidor verifica arquivos permitidos e encaminhamento da API.
O teste de navegador com dados isolados cobre telas em 375, 768, 1024 e 1440px,
filtros, teclado e recuperação de conexão. As imagens ficam em `test-results/`.

**O primeiro teste de navegador usa a API real em execução** e cria um cliente
com nome `Cliente teste <timestamp>` e duas notinhas. Execute contra uma instância
de desenvolvimento descartável (H2), nunca com dados de produção. Ele testa três
falhas de PIN, bloqueio, desbloqueio, rejeição do PIN anterior, pagamento e cancelamento.
Os demais testes interceptam HTTP no navegador sem gravar na API.
Para executar somente os testes isolados:

```powershell
npm run test:e2e -- --grep "layout|falha de conexão"
```

## Referências de design

- [Frontend Design, da Anthropic](https://github.com/anthropics/skills/tree/main/skills/frontend-design).
- [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill).
- Decisões visuais e adaptação das recomendações em [DESIGN.md](DESIGN.md).
- Fonte Manrope incluída localmente; licença em `assets/Manrope-OFL.txt`.
