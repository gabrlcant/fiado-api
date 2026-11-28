# Fiado: caderno da mercearia

Interface local e independente, guiada por Frontend Design (Anthropic) e UI/UX Pro Max.

## Contexto e direção

Uso no balcão de uma mercearia de bairro: encontrar um cliente, registrar a compra,
entregar o teclado ao cliente para confirmar com PIN e registrar o pagamento integral.
Sem cadastro de CPF, telefone, credenciais fictícias ou dados de exemplo na API.

O elemento de identidade é a notinha: recibo com borda serrilhada no detalhe e no
resumo de compra. Todo o restante privilegia leitura, ações explícitas e valores.

## Tokens

- Verde da marca: #174C3C; verde de ação: #216447.
- Fundo: #F5F7F6; superfície: #FFFFFF.
- Texto: #24352D; secundário: #617067.
- Acento de pendência: âmbar #96600B sobre #FFF4DB.
- Tipografia: Manrope (local, se disponível), com fallback Segoe UI e sans-serif.
- Valores com números tabulares. Escala de espaço: 4, 8, 12, 16, 24, 32, 48px.

## Layout

Alinhamento à esquerda, navegação lateral no desktop e superior no celular.

```text
Navegação | Título e ação principal
          | Saldo confirmado / Recebido / A confirmar / Clientes
          | Notinhas recentes                 | Resumo do caderno
          | Tabela com status e valores      | Pendências e atalhos
```

Alternativa considerada: painel com gráficos como destaque. Descartada porque o
balcão precisa primeiro encontrar compras e agir. Não há vencimento nem pagamento
parcial na API; o web não inventa atrasos, tendências, limites ou parcelamento.

## Revisão das recomendações

Consultas UI/UX: `grocery credit management dashboard`, depois
`small business finance dashboard`, e `error summary validation --domain ux`.
A segunda consulta retornou Data-Dense Dashboard, útil para tabelas, filtros e
leitura de valores. Os padrões comerciais de landing page não correspondem ao
produto; cores e tipografia foram adaptadas à mercearia pela direção criativa.
Sem correspondência verificada para um sistema completo de mercearia, as demais
decisões usam as diretrizes gerais de acessibilidade e interação da skill.

Foco visível, diálogo nativo, labels, estados vazios, erros recuperáveis, controle
de envio duplicado, respeito a movimento reduzido e navegação por teclado.
PINs nunca ficam em armazenamento local, logs ou parâmetros de URL.
