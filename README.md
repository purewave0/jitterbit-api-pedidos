Esta é a minha resolução do desafio para o processo seletivo da Jitterbit.


TODO: documentar setup, linkar docs

# O Desafio

*(adaptado do enunciado original)*

Desenvolver uma API simples em Node.js para gerenciar pedidos. A API deve permitir a
criação, leitura, atualização e exclusão de pedidos.

## Endpoints esperados

|Rota|Método|Descrição|
|-|-|-|
|`/order`|POST|criar um novo pedido|
|`/order/list`|GET|obter todos os pedidos|
|`/order/ID_PEDIDO`|GET|obter o pedido pelo seu ID|
|`/order/ID_PEDIDO`|PUT|atualizar o pedido pelo seu ID|
|`/order/ID_PEDIDO`|DELETE|deletar o pedido pelo seu ID|

## Dados

O endpoint de criação receberá o seguinte JSON:

```json
{
  "numeroPedido": "v10089015vdb-01",
  "valorTotal": 10000,
  "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
  "items": [
    {
      "idItem": "2434",
      "quantidadeItem": 1,
      "valorItem": 1000
    }
  ]
}
```

Depois, armazenar o mesmo no PostgreSQL, que deve conter as seguintes tabelas:

- Order
  - orderId
  - value
  - creationDate

- Items
  - orderId
  - productId
  - quantity
  - price
  
  
Ao ser retornado por endpoints, o pedido deve ser mapeado para o seguinte objeto:

```json
{
  "orderId": "v10089016vdb",
  "value": 10000,
  "creationDate": "2023-07-19T12:24:11.529Z",
  "items": [
    {
      "productId": 2434,
      "quantity": 1,
      "price": 1000
    }
  ]
}
```

## Autenticação

Utilizar JWTs.

## Documentação

Utilizar o Swagger para documentar endpoints.

---

## Focos

- Funcionalidade completa
- Código organizado e comentado, obedecendo convenções de nomenclatura
- Tratamento de erros com mensagens compreensíveis
- Utilização de respostas HTTP adequadas
- Commits organizados
