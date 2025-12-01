# Jitterbit · API de gerenciamento de pedidos

Esta é a minha resolução do desafio para o processo seletivo da Jitterbit.

## Funcionalidades extras

Implementei funcionalidades adicionais para aumentar a robustez e usabilidade da API,
mantendo todos os requisitos mínimos e complementando o projeto sem invalidar a
especificação original.

- Testagem compreensiva das funções do banco de dados, verificando resultados,
persistência e ordem.
- Testagem compreensiva dos endpoints da API, verificando resultados, persistência,
ordem e erros.
- Integração contínua via GitHub Actions. (TODO)
- Permitir ordenar os pedidos retornados por data ou por valor, em ordem crescente ou
decrescente.
- Mensagens de erro detalhadas nas rotas, indicando exatamente qual campo está ausente
ou inválido nos dados recebidos.
- Aceitar formatos de data como ISO 8601 na API para maior flexibilidade e praticidade.
- Suportar IDs de pedido maiores caso venham a aumentar de tamanho.

## Projeto 

### Setup

Primeiramente, certifique-se de que o PostgreSQL está instalado, em execução e com o
banco de dados criado.
[Veja a página de downloads](https://www.postgresql.org/download/).

1. Clone o repositório:
    ```sh
    git clone git@github.com:purewave0/jitterbit-api-pedidos.git
    cd jitterbit-api-pedidos
    ```

2. Instale as dependências:
    ```sh
    npm install
    ```

3. Crie um arquivo `.env` na raiz do projeto com a seguinte configuração de exemplo:
    ```properties
    PORTA=3000
    DB_HOST=localhost
    DB_NAME=jitterbit
    DB_PORT=5432
    DB_USER=usuario
    DB_PASSWORD=senha
    ```

  Altere valores conforme necessário.

### Utilização

Para rodar o projeto, execute:
```sh
npm start
```

A API estará disponível em `http://localhost:3000/order`.

### Documentação

![Print da documentação](img/swagger-print.png)

Com o projeto rodando, visite `http://localhost:3000/docs` para explorar a documentação
dos endpoints.

### Testes

O projeto usa um arquivo de ambiente separado para executar os testes.

1. Crie um arquivo `.env.test` na raiz do projeto com a seguinte configuração de exemplo:
    ```properties
    DB_HOST=localhost
    DB_NAME=test_jitterbit
    DB_PORT=5432
    DB_USER=usuario
    DB_PASSWORD=senha
    ```

    Altere valores conforme necessário.
    
2. Execute os testes:
    ```sh
    npm test
    ```
  
---

## O Desafio

*(adaptado do enunciado original)*

Desenvolver uma API simples em Node.js para gerenciar pedidos. A API deve permitir a
criação, leitura, atualização e exclusão de pedidos.

### Endpoints esperados

|Rota|Método|Descrição|
|-|-|-|
|`/order`|POST|criar um novo pedido|
|`/order/list`|GET|obter todos os pedidos|
|`/order/ID_PEDIDO`|GET|obter o pedido pelo seu ID|
|`/order/ID_PEDIDO`|PUT|atualizar o pedido pelo seu ID|
|`/order/ID_PEDIDO`|DELETE|deletar o pedido pelo seu ID|

### Dados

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

### Documentação

Utilizar o Swagger para documentar endpoints.

### Focos

- Funcionalidade completa
- Código organizado e comentado, obedecendo convenções de nomenclatura
- Tratamento de erros com mensagens compreensíveis
- Utilização de respostas HTTP adequadas
- Commits organizados
