# Referência da API

Endereço local: `http://localhost:8080`. Corpos de requisição e resposta usam JSON;
envie `Content-Type: application/json` nas operações com corpo. As rotas ainda não
exigem autenticação. O endpoint de validação isolada do PIN retorna texto.

## Clientes

| Método | Caminho | Operação |
| --- | --- | --- |
| GET | `/clientes` | Listar clientes |
| GET | `/clientes/{id}` | Consultar um cliente |
| POST | `/clientes` | Cadastrar um cliente |
| POST | `/clientes/{id}/definir-pin` | Definir e confirmar PIN |
| POST | `/clientes/{id}/validar-pin` | Validar PIN e atualizar contador de tentativas |
| POST | `/clientes/{id}/desbloquear-pin` | Desbloquear e exigir novo PIN |

### Cadastrar

```http
POST /clientes
Content-Type: application/json

{"nome": "Maria de Oliveira"}
```

Resposta:

```json
{
  "id": 1,
  "nome": "Maria de Oliveira",
  "status": "PENDENTE_PIN",
  "tentativasFalhasPin": 0
}
```

O nome é obrigatório. O cliente é identificado pelo ID; nomes não são únicos.
O DTO de resposta nunca inclui o PIN atual nem o anterior.

### Definir PIN

```http
POST /clientes/1/definir-pin
Content-Type: application/json

{"pin": "123456", "confirmacaoPin": "123456"}
```

Os dois campos devem conter seis dígitos e ser iguais. O cadastro precisa estar
`PENDENTE_PIN`. Se houve desbloqueio, o novo PIN não pode ser igual ao anterior.
A resposta segue o DTO de cliente, agora com estado `ATIVO`.
Os PINs deste documento são exemplos de teste.

### Validar PIN

```http
POST /clientes/1/validar-pin
Content-Type: application/json

{"pinDigitado": "123456"}
```

Sucesso retorna o texto `PIN validado com sucesso.` e zera as falhas consecutivas.
Erros incrementam o contador, e o terceiro bloqueia o cliente. **Uma resposta de
erro pode alterar o cadastro**: recarregue o estado do cliente depois da tentativa.
A confirmação de notinhas já valida o PIN internamente; não chame a validação
isolada antes dela, para evitar contar a mesma tentativa duas vezes.

### Desbloquear

`POST /clientes/{id}/desbloquear-pin`, sem corpo, exige estado `BLOQUEADO`.
Guarda o PIN anterior, limpa o atual, zera as falhas e retorna o cliente em
`PENDENTE_PIN`. Depois, o cliente precisa definir um novo PIN.

## Notinhas

| Método | Caminho | Operação |
| --- | --- | --- |
| GET | `/notinhas` | Listar todas |
| GET | `/notinhas/{id}` | Consultar uma notinha |
| GET | `/notinhas/cliente/{clienteId}` | Consultar o histórico de um cliente |
| POST | `/notinhas` | Criar uma compra |
| POST | `/notinhas/{id}/confirmar` | Confirmar recebimento com PIN |
| POST | `/notinhas/{id}/pagar` | Registrar pagamento integral de uma notinha |
| POST | `/notinhas/{id}/cancelar` | Cancelar antes da confirmação |
| POST | `/notinhas/cliente/{clienteId}/pagar` | Quitar todas as confirmadas do cliente |

### Criar uma compra

```http
POST /notinhas
Content-Type: application/json

{
  "clienteId": 1,
  "itens": [
    {"descricao": "Arroz 5 kg", "quantidade": 2, "valorUnitario": 25.90},
    {"descricao": "Feijão 1 kg", "quantidade": 1, "valorUnitario": 8.20}
  ]
}
```

O cliente precisa estar `ATIVO`, a lista deve conter itens, a descrição é
obrigatória e a quantidade precisa ser um inteiro positivo. O frontend também
exige preço positivo com até duas casas decimais; no backend atual,
`valorUnitario` tem validação de não nulo, sem uma restrição de sinal ou escala.
Essa é uma validação ainda a reforçar no servidor.

Resposta de exemplo:

```json
{
  "id": 3,
  "cliente": {
    "id": 1,
    "nome": "Maria de Oliveira",
    "status": "ATIVO",
    "tentativasFalhasPin": 0
  },
  "itens": [
    {"id": 5, "descricao": "Arroz 5 kg", "quantidade": 2, "valorUnitario": 25.90},
    {"id": 6, "descricao": "Feijão 1 kg", "quantidade": 1, "valorUnitario": 8.20}
  ],
  "valorTotal": 60.00,
  "status": "AGUARDANDO_CONFIRMACAO",
  "dataCriacao": "2026-11-27T10:00:00",
  "dataConfirmacao": null,
  "dataPagamento": null
}
```

O servidor calcula o total a partir dos itens; o cliente HTTP não informa
`valorTotal`. Os horários usam `LocalDateTime`, sem offset de fuso no contrato.
Os endpoints GET retornam esse DTO ou uma lista dele. A API não possui paginação
ou filtros de situação no servidor; o web faz essas operações sobre as listas.

### Confirmar recebimento

```http
POST /notinhas/3/confirmar
Content-Type: application/json

{"pinDigitado": "123456"}
```

Exige `AGUARDANDO_CONFIRMACAO`. Em caso de sucesso, retorna a notinha em
`CONFIRMADA`, com `dataConfirmacao`. O contador de erros e o bloqueio seguem as
regras do cliente. A notinha continua pendente se a validação do PIN falhar.

### Pagar ou cancelar uma notinha

Sem corpo:

```http
POST /notinhas/3/pagar
```

Exige `CONFIRMADA` e retorna o DTO em `PAGA`, com `dataPagamento` preenchida.

```http
POST /notinhas/3/cancelar
```

Exige `AGUARDANDO_CONFIRMACAO` e retorna o DTO em `CANCELADA`.

### Quitar a conta do cliente

Sem corpo:

```http
POST /notinhas/cliente/1/pagar
```

Soma exclusivamente as notinhas `CONFIRMADA` daquele cliente e paga todas com
a mesma data, em uma única transação. Compras pendentes, canceladas, já pagas e
de outros clientes ficam fora da operação. O bloqueio do PIN não impede quitar
compras já confirmadas, seguindo a regra do pagamento individual.

```json
{
  "clienteId": 1,
  "quantidadeNotinhas": 2,
  "valorTotalPago": 89.90,
  "dataPagamento": "2026-11-27T11:00:00",
  "notinhasPagas": [3, 5]
}
```

Se a transação falha, as alterações são revertidas. As consultas de pagamento
usam bloqueio de escrita, inclusive na quitação individual, para coordenar pedidos
concorrentes sobre as mesmas notinhas. Repetir o pedido quando já não há saldo
retorna erro; o endpoint não aceita uma chave de idempotência.

## Respostas e erros

As operações bem-sucedidas retornam HTTP **200**, inclusive os cadastros.
Validações de DTO e erros de negócio tratados retornam HTTP **400**, com:

```json
{"erro": "O cliente não possui notinhas em aberto para pagamento."}
```

Cliente ou notinha inexistente também retorna 400 no contrato atual.
O handler de validação apresenta a primeira mensagem encontrada. Falhas de
infraestrutura ou exceções não tratadas podem retornar 500; isso não equivale a
uma falha de PIN e não deve incrementar tentativas no frontend.

## Limites de uso

Os pagamentos registram recebimentos externos; não movimentam dinheiro.
Autenticação, autorização por perfis, hash do PIN e configuração de produção são
pendências do projeto. Use dados fictícios em demonstrações e testes.
