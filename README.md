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
- **Spring Boot 4.1.2** (Spring Web MVC, Spring Data JPA / Hibernate, Validation, Actuator)
- **H2 Database** (banco em memória para ambiente de desenvolvimento)
- **Maven**

## Arquitetura do Projeto

O projeto segue a arquitetura em camadas no pacote base `com.mercearia.fiado_api`:
- **`model`**: Entidades JPA (`Cliente`, `Notinha`, `ItemNotinha`) e enums de estado (`StatusCliente`, `StatusNotinha`).
- **`repository`**: Interfaces de persistência com Spring Data JPA (`JpaRepository`).
- **`service`**: Regras de negócio (validação de PIN, controle de 3 tentativas, bloqueio/desbloqueio, cálculo de valores).
- **`controller`**: Endpoints REST (`@RestController`) e contratos de entrada/saída (DTOs).

## Como executar localmente

### Pré-requisitos
- JDK 21 instalado
- Maven (ou utilizar o wrapper `./mvnw` / `mvnw.cmd` incluso no projeto)

### Passos
```bash
# Clonar o repositório
git clone https://github.com/gabrlcant/fiado-api.git

# Entrar na pasta do projeto
cd fiado-api

# Executar a aplicação
./mvnw spring-boot:run
```

No Windows (PowerShell/CMD):
```powershell
.\mvnw.cmd spring-boot:run
```

A aplicação iniciará por padrão em `http://localhost:8080`.

### Console do Banco H2 (Desenvolvimento)
Com a aplicação em execução, acesse `http://localhost:8080/h2-console`:
- **JDBC URL:** `jdbc:h2:mem:fiadodb`
- **User Name:** `sa`
- **Password:** *(em branco)*

## Roadmap / Backlog de Issues

- [x] **Issue #1:** Estrutura inicial do projeto (Spring Boot 4 + Java 21 + Git Flow com `main` e `develop`)
- [x] **Issue #2:** Configuração do H2 em memória e implementação da entidade `Cliente` e enum `StatusCliente`
- [ ] **Issue #3:** Criar interface `ClienteRepository` com Spring Data JPA
- [ ] **Issue #4:** Implementar camada `ClienteService` (cadastro de cliente, definição de PIN de 6 dígitos com confirmação, bloqueio após 3 falhas e desbloqueio exigindo novo PIN)
- [ ] **Issue #5:** Implementar `ClienteController` e DTOs com Bean Validation
- [ ] **Issue #6:** Modelar entidades `Notinha`, `ItemNotinha` e enum `StatusNotinha` (uso de `BigDecimal`) + `NotinhaRepository`
- [ ] **Issue #7:** Implementar `NotinhaService` e `NotinhaController` (criação de notinha, confirmação por PIN do cliente, pagamento e cancelamento)
- [ ] **Issue #8:** Tratamento global de exceções (`@RestControllerAdvice`) e testes automatizados
- [ ] **Issue #9:** Autenticação e autorização por papéis (`ADMIN` e `CLIENTE`) com Spring Security
