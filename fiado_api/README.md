# Mercearia Fiado API (`fiado-api`)

API REST em desenvolvimento para gerenciamento de contas fiadas ("notinhas") de uma mercearia de bairro, utilizando Java e Spring Boot.

## Objetivo do Projeto

Substituir o controle manual em papel por um fluxo simples, seguro e com minimização de dados (LGPD):
- **Admin (Dono da Mercearia):** cadastra clientes apenas com ID único e nome, monta notinhas individuais por compra (descrição do produto, quantidade e valor do dia), registra pagamentos e desbloqueia clientes quando necessário.
- **Cliente:** define seu próprio PIN de 6 dígitos no primeiro acesso e utiliza esse PIN para confirmar o recebimento dos produtos da notinha.

## Regras de Negócio Principais

- **Privacidade (LGPD):** clientes são identificados por ID único e nome, sem exigência de CPF.
- **Cadastro de PIN:** após criado pelo Admin (`PENDENTE_PIN`), o cliente cadastra e confirma seu PIN de 6 dígitos para ativar a conta (`ATIVO`).
- **Segurança contra tentativas:** ao confirmar uma notinha, o cliente possui até 3 tentativas. Na 3ª falha consecutiva, a conta é bloqueada (`BLOQUEADO`). Se acertar antes do bloqueio, o contador de falhas é zerado.
- **Desbloqueio:** apenas o Admin pode desbloquear um cliente, exigindo que o cliente cadastre um novo PIN diferente do anterior.
- **Ciclo de vida da Notinha:** `AGUARDANDO_CONFIRMACAO` → `CONFIRMADA` → `PAGA` (ou `CANCELADA` antes da confirmação).

## Tecnologias

- **Java 21 (LTS)**
- **Spring Boot** (Spring Web, Spring Data JPA, Validation)
- **H2 Database** (ambiente inicial de desenvolvimento)
- **Maven**

## Como executar localmente

### Pré-requisitos
- JDK 21 instalado
- Maven (ou utilizar o wrapper `./mvnw` / `mvnw.cmd` incluso no projeto)

### Passos
```bash
# Clonar o repositório
git clone <URL_DO_SEU_REPOSITORIO>

# Entrar na pasta do projeto
cd <NOME_DA_PASTA>

# Executar a aplicação
./mvnw spring-boot:run
```

No Windows (PowerShell/CMD):
```powershell
.\mvnw.cmd spring-boot:run
```

A aplicação iniciará por padrão em `http://localhost:8080`.

## Roadmap de Desenvolvimento

- [x] Estrutura inicial do projeto (Spring Initializr + Git)
- [ ] Modelagem das entidades (`Cliente`, `Notinha`, `ItemNotinha`) e persistência com H2
- [ ] Fluxo de cadastro de PIN, criação e confirmação de notinhas
- [ ] Tratamento global de exceções e testes automatizados
- [ ] Autenticação e autorização por papéis (`ADMIN` e `CLIENTE`) com Spring Security