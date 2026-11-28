# Fiado API

**O caderno de fiado da mercearia, agora digital.**

Projeto de estudo que reúne uma API REST em Java/Spring Boot e uma interface web
em português para registrar clientes, compras fiadas e pagamentos de uma mercearia
de bairro. O foco é transformar uma rotina real em regras de negócio claras.

![Visão geral do Fiado, com saldo a receber, notinhas e pendências](docs/images/dashboard.png)

*Interface real com dados fictícios de demonstração. Nenhum desses clientes é
inserido automaticamente no banco.*

## O que o projeto faz

- Cadastra clientes com ID e nome, sem exigir CPF, telefone ou endereço.
- Permite que o próprio cliente defina e confirme um PIN de seis dígitos.
- Registra notinhas com descrição, quantidade e preço unitário de cada produto.
- Confirma o recebimento dos produtos mediante o PIN do cliente.
- Bloqueia o cadastro após três erros consecutivos de PIN; um acerto zera o contador.
- Desbloqueia o cliente, exigindo um novo PIN diferente do anterior.
- Registra pagamento integral por notinha ou quitação conjunta da conta do cliente.
- Permite cancelar uma compra enquanto ela ainda aguarda confirmação.
- Oferece no web busca, filtros, histórico por cliente, indicadores e exportação CSV.

Os valores monetários do backend usam `BigDecimal`. O saldo a receber considera
apenas compras confirmadas; valores aguardando PIN são apresentados separadamente.
Os indicadores do web usam todo o histórico disponível, sem recorte por período.

## Regras do caderno

| Cadastro do cliente | Significado |
| --- | --- |
| `PENDENTE_PIN` | Cadastro criado ou desbloqueado, aguardando um novo PIN |
| `ATIVO` | Pode registrar e confirmar novas compras |
| `BLOQUEADO` | Três tentativas consecutivas de PIN incorreto |

| Situação da notinha | Próxima operação permitida |
| --- | --- |
| `AGUARDANDO_CONFIRMACAO` | Confirmar com PIN ou cancelar |
| `CONFIRMADA` | Registrar o pagamento integral |
| `PAGA` | Consultar o histórico |
| `CANCELADA` | Consultar o histórico |

O pagamento registra um valor já recebido pela mercearia. Não há integração
bancária, pagamento parcial, estorno ou vencimento de notinhas.

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Backend | Java 21, Spring Boot 4.1.2, Spring MVC, Jakarta Bean Validation |
| Persistência | Spring Data JPA / Hibernate, H2 em memória |
| Web | HTML, CSS e JavaScript com módulos nativos |
| Servidor do web | Node.js 22 ou superior, sem dependências de execução |
| Testes | JUnit, Spring Boot Test, H2, Node Test Runner e Playwright |
| Organização | Maven Wrapper, Git e GitHub Issues |

## Como executar

Pré-requisitos: **JDK 21** e **Node.js 22+**. O Maven Wrapper acompanha o projeto.

```bash
git clone https://github.com/gabrlcant/fiado-api.git
cd fiado-api
```

### Iniciar a API

No Windows / PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

No Linux / macOS:

```bash
./mvnw spring-boot:run
```

A API atende em **http://localhost:8080**.

### Iniciar o web

Em outro terminal, dentro do repositório:

```bash
cd web
npm start
```

Abra **http://localhost:5173**. O servidor Node encaminha `/api/*` para a API na
porta 8080. Não é necessário instalar dependências npm para executar a interface;
`npm ci` é usado para instalar as ferramentas de teste.

O banco começa vazio. Cadastre um cliente, defina seu PIN, registre uma notinha,
confirme a compra com o PIN e, quando receber o valor, registre o pagamento.

Configuração de portas e endereço da API: [README do web](web/README.md).

### Console H2 para desenvolvimento

Acesse http://localhost:8080/h2-console com os dados abaixo:

| Campo | Valor |
| --- | --- |
| JDBC URL | `jdbc:h2:mem:fiadodb` |
| Usuário | `sa` |
| Senha | Em branco |

**O banco é temporário: reiniciar o backend apaga os registros.**

## API e quitação conjunta

A [referência dos endpoints](docs/API.md) contém os contratos de clientes,
notinhas, PIN e pagamentos, com exemplos de requisição e resposta.

Para quitar todas as notinhas confirmadas de um cliente, envie uma requisição sem corpo:

```http
POST /notinhas/cliente/1/pagar
```

A operação soma as compras elegíveis com `BigDecimal`, marca todas como `PAGA`
com a mesma data e conclui em uma única transação. Bloqueios de escrita coordenam
pagamentos individuais e conjuntos concorrentes. A resposta inclui total pago,
quantidade de notinhas e IDs quitados.

A quitação conjunta está disponível pela API. A interface web atual apresenta
confirmação de pagamento por notinha.

## Estrutura

```text
src/main/java/com/mercearia/fiado_api/
  controller/    Endpoints HTTP e tratamento global de exceções
  dto/           Contratos de entrada e saída
  model/         Entidades JPA e estados de clientes e notinhas
  repository/    Persistência e consultas
  service/       Regras de negócio e transações
src/test/        Testes do backend
web/             Interface, servidor local e testes do web
docs/            Referência da API e imagens de demonstração
```

O backend usa injeção de dependência por construtor e separa regras de negócio,
transporte HTTP e persistência. Os DTOs de resposta de clientes não expõem o PIN.
As decisões visuais do frontend estão em [web/DESIGN.md](web/DESIGN.md).

## Testes

Backend, na raiz do projeto:

```powershell
.\mvnw.cmd test
```

No Linux / macOS, use `./mvnw test`.

Web:

```bash
cd web
npm ci
npm run check
npm test
npx playwright install chromium
npm run test:e2e -- --grep "layout|falha de conexão"
```

Os testes isolados do navegador cobrem navegação, busca, filtros, recuperação de
conexão e telas em 375, 768, 1024 e 1440 pixels.

Para executar também o ciclo de compra com a API real, mantenha uma instância de
desenvolvimento em execução e rode `npm run test:e2e`. Esse teste **cria registros**
com nomes de teste; use um banco descartável. Consulte [web/README.md](web/README.md).

Os testes do pagamento conjunto verificam somatório, seleção por cliente e estado,
repetição, concorrência, reversão transacional e contrato HTTP.

## Estado atual e limites

Este projeto é um ambiente de estudo e desenvolvimento. Os fluxos de cadastro,
PIN, notinhas, pagamentos e a interface web estão implementados.

- A autenticação e a autorização por perfis `ADMIN` e `CLIENTE` ainda não existem;
  as operações estão disponíveis a quem alcançar a API.
- O PIN é armazenado em texto no modelo atual. Hash de PIN e endurecimento de
  segurança são próximos passos antes de um uso com clientes reais.
- O H2 em memória e seu console destinam-se ao desenvolvimento.
- As rotas atuais permitem CORS aberto. Configuração de produção, HTTPS e
  restrição de acesso ainda precisam ser definidas.
- A coleta reduzida de dados é uma escolha de modelagem; não representa uma
  declaração de conformidade integral com a LGPD.

Vídeos, apresentações, dependências, relatórios de teste, arquivos do editor,
logs e configurações locais ficam fora do versionamento pelo `.gitignore`.
Somente uma imagem de demonstração selecionada acompanha esta documentação.

## A experiência de aprendizado

O backend inicial nasceu de uma experiência de **14 dias**, com a IA atuando como
professora e revisora de código. Naquela etapa, a regra era escrever o código à
mão e usar a IA para explicações, perguntas e code review.

Segundo o relato do autor, foram **oito aulas, 17 arquivos Java escritos à mão** e
uma banca de seis questões sem consulta, com nota **8,6/10**. O aprendizado passou
por modelagem, POO, coleções, interfaces, exceções, JPA, DTOs e arquitetura em camadas.

Depois dessa etapa, a interface web, a quitação conjunta e os testes associados
foram desenvolvidos com assistência de IA. O histórico registra a evolução do
projeto, distinguindo o exercício inicial das melhorias posteriores.

## Próximos passos

- [ ] Autenticação e autorização por perfis.
- [ ] Hash do PIN e revisão do tratamento de dados sensíveis.
- [ ] Banco persistente e migrações.
- [ ] Ampliar a cobertura dos fluxos de PIN e notinhas no backend.
- [ ] Disponibilizar a quitação conjunta na interface web.
