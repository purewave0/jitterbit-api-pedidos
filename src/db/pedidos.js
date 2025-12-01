/** Funções para criar, ler, atualizar e deletar pedidos e seus itens. */

import pool from './pool.js';

/**
 * Criar as tabelas Order e Items caso não existam.
 *
 * @returns {Promise<void>}
 * @throws Lança erro e dá ROLLBACK caso a transação falhe.
 */
async function inicializarTabelas() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query(`
            -- Pedidos feitos.
            CREATE TABLE IF NOT EXISTS "Order" (  -- aspas porque Order é palavra reservada
                id SERIAL PRIMARY KEY,
                /* ID textual do pedido. um ID (por exemplo v10089015vdb-01) tem 15
                   caracteres, mas escolhemos 20 caso ele venha a crescer de tamanho */
                orderId VARCHAR(20) UNIQUE NOT NULL,
                -- valor do pedido
                value INT NOT NULL,
                -- quando o pedido foi criado
                creationDate TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);
        await client.query(`
            -- Itens de pedidos.
            CREATE TABLE IF NOT EXISTS "Items" (
                id SERIAL PRIMARY KEY,
                /* ID textual do pedido ao qual este item pertence. se o pedido for
                deletado, seus itens serão deletados também */
                orderId VARCHAR(20) NOT NULL REFERENCES "Order"(orderId) ON DELETE CASCADE,
                -- ID do produto
                productId INT NOT NULL,
                -- quantidade pedida
                quantity INT NOT NULL,
                -- preço unitário
                price INT NOT NULL
            )
        `);
        await client.query('COMMIT');
    } catch (erro) {
        await client.query('ROLLBACK');
        throw erro;
    } finally {
        client.release();
    }
}

/**
 * Criar o pedido e seus itens no banco de dados.
 *
 * @param {string} idPedido - ID textual único do pedido.
 * @param {number} valorTotal - Valor total do pedido.
 * @param {Date} dataCriacao - Data de criação do pedido.
 * @param {Array<Object>} itens - Lista de itens do pedido.
 *
 * Cada item deve ser um objeto contendo os seguintes campos:
 * @param {number} itens[].idItem - ID do produto.
 * @param {number} itens[].quantidade - Quantidade do produto.
 * @param {number} itens[].valor - Preço do produto.
 *
 * @returns {Promise<void>}
 *
 * @throws Lança erro e dá ROLLBACK caso a transação falhe.
 */
async function criarPedido(idPedido, valorTotal, dataCriacao, itens) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        await client.query(
            `INSERT INTO "Order" (
                orderId, value, creationDate
            ) VALUES (
                $1, $2, $3
            )`,
            [idPedido, valorTotal, dataCriacao],
        );

        for (const item of itens) {
            await client.query(
                `INSERT INTO "Items" (
                    orderId, productId, quantity, price
                ) VALUES (
                    $1, $2, $3, $4
                )`,
                [idPedido, item.idItem, item.quantidade, item.valor],
            );
        }

        await client.query('COMMIT');
    } catch (erro) {
        await client.query('ROLLBACK');
        throw erro;
    } finally {
        client.release();
    }
}

/**
 * Um item de um pedido.
 * @typedef {Object} ItemPedido
 * @property {number} productId - ID do produto.
 * @property {number} quantity - Quantidade do produto.
 * @property {number} price - Preço do produto.
 */

/**
 * @typedef {Object} Pedido
 * @property {string} orderId - ID textual único do pedido.
 * @property {number} value - Valor total do pedido.
 * @property {string} creationDate - Data de criação do pedido no formato ISO utilizado
 * pelo JavaScript: YYYY-MM-DDTHH:mm:ss.sssZ.
 * @property {Array<ItemPedido>} items - Lista de itens do pedido.
 */

/**
 * Retornar o pedido desejado ou null.
 *
 * @param {string} idPedido - ID textual do pedido a procurar.
 * @returns {Promise<Pedido|null>} O Pedido desejado, ou null se não existir.
 * @throws Lança erro caso a busca falhe.
 */
async function obterPedidoPorId(idPedido) {
    const resultadoPedido = await pool.query(
        `SELECT orderId, value, creationDate FROM "Order" WHERE orderId = $1`,
        [idPedido],
    );
    if (resultadoPedido.rowCount === 0) {
        // não encontrado.
        return null;
    }

    const pedido = resultadoPedido.rows[0];

    const resultadoItens = await pool.query(
        `SELECT productId, quantity, price FROM "Items" WHERE orderId = $1`,
        [idPedido],
    );
    const itens = resultadoItens.rows;

    return {
        orderId: pedido.orderid,
        value: pedido.value,
        creationDate: pedido.creationdate.toISOString(),
        items: itens.map((item) => {
            return {
                productId: item.productid,
                quantity: item.quantity,
                price: item.price,
            };
        }),
    };
}

/**
 * Retorna true se o pedido desejado existir no banco de dados.
 *
 * @property {string} idPedido - ID do pedido a ser buscado.
 * @returns {Promise<boolean>}
 * @throws Lança erro caso a busca falhe.
 */
async function pedidoExiste(idPedido) {
    const resultadoPedido = await pool.query(
        `SELECT EXISTS(SELECT 1 FROM "Order" where orderId = $1)`,
        [idPedido],
    );
    const existe = resultadoPedido.rows[0].exists;
    return existe;
}

/**
 * Atualizar o pedido desejado com os dados fornecidos.
 * Se o pedido não existir, não faz nada.
 *
 * @param {string} idPedido - ID textual do pedido a ser atualizado.
 * @param {number} valorTotal - Novo valor total do pedido.
 * @param {Date} dataCriacao - Nova data de criação.
 * @param {Array<Object>} itens - Nova lista de itens do pedido.
 *
 * Cada item deve ser um objeto contendo os seguintes campos:
 * @param {number} itens[].idItem - ID do produto.
 * @param {number} itens[].quantidade - Quantidade do produto.
 * @param {number} itens[].valor - Preço do produto.

 * @returns {Promise<void>}
 * @throws Lança erro e dá ROLLBACK caso a transação falhe.
 */
async function atualizarPedidoPorId(idPedido, valorTotal, dataCriacao, itens) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        await client.query('UPDATE "Order" SET value=$1, creationDate=$2', [
            valorTotal,
            dataCriacao,
        ]);

        // deletar os itens deste pedido...
        await client.query('DELETE FROM "Items" where orderId=$1', [idPedido]);
        // ...para substituí-los pelos novos
        for (const item of itens) {
            await client.query(
                `INSERT INTO "Items" (
                    orderId, productId, quantity, price
                ) VALUES (
                    $1, $2, $3, $4
                )`,
                [idPedido, item.idItem, item.quantidade, item.valor],
            );
        }

        await client.query('COMMIT');
    } catch (erro) {
        await client.query('ROLLBACK');
        throw erro;
    } finally {
        client.release();
    }
}

/**
 * Deleta o pedido desejado, juntamente com todos seus itens.
 * Se o pedido não existir, não faz nada.
 *
 * @param {string} idPedido - ID textual do pedido a ser deletado.
 * @returns {Promise<void>}
 * @throws Lança erro e dá ROLLBACK caso a transação falhe.
 */
async function deletarPedidoPorId(idPedido) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        await client.query(`DELETE FROM "Order" WHERE orderId = $1`, [
            idPedido,
        ]);
        // o ON DELETE CASCADE fará com que todos seus itens sejam deletados também

        await client.query('COMMIT');
    } catch (erro) {
        await client.query('ROLLBACK');
        throw erro;
    } finally {
        client.release();
    }
}

/**
 * Como ordenar o resultado ao obter vários pedidos.
 */
const OrdemPedidos = {
    /** Do mais recente ao mais antigo. */
    DATA_DESC: 'date-desc',
    /** Do mais antigo ao mais recente. */
    DATA_ASC: 'date-asc',
    /** Do mais caro ao mais barato. */
    VALOR_DESC: 'valor-desc',
    /** Do mais barato ao mais caro. */
    VALOR_ASC: 'valor-asc',
};

/**
 * Retorna o pedido e seus itens fornecidos (no formato retornado pelo banco de dados)
 * como um pedido no formato do desafio, pronto para ser retornado pela API.
 *
 * @param {object} pedido - O pedido no formato retornado pelo banco de dados (nomes de
 *     colunas todos minúsculos)
 * @param {object} itens - Os itens no formato retornado pelo banco de dados (nomes de
 *     colunas todos minúsculos)
 * @returns {Pedido} O pedido mapeado.
 */
function mapearPedidoDB(pedido, itens) {
    return {
        orderId: pedido.orderid,
        value: pedido.value,
        creationDate: pedido.creationdate.toISOString(),
        items: itens.map((item) => {
            return {
                productId: item.productid,
                quantity: item.quantity,
                price: item.price,
            };
        }),
    };
}

/**
 * Retornar todos os pedidos de acordo com a ordem fornecida.
 *
 * @param {string} [ordem=OrdemPedidos.DATA_DESC] - A ordem para classificar os pedidos.
 *     Deve ser um dos valores de OrdemPedidos.
 * @returns {Promise<array[Pedido]>} Todos os pedidos ordenados.
 * @throws Lança erro caso a busca falhe.
 */
async function obterPedidos(ordem = OrdemPedidos.DATA_DESC) {
    let ordenacaoSQL;

    switch (ordem) {
        case OrdemPedidos.VALOR_DESC:
            ordenacaoSQL = 'p.value DESC';
            break;
        case OrdemPedidos.VALOR_ASC:
            ordenacaoSQL = 'p.value ASC';
            break;
        case OrdemPedidos.DATA_ASC:
            ordenacaoSQL = 'p.creationDate ASC';
            break;
        case OrdemPedidos.DATA_DESC: // padrão
        default:
            ordenacaoSQL = 'p.creationDate DESC';
            break;
    }

    const resultado = await pool.query(
        `
         SELECT
             p.orderId, p.value, p.creationDate,
             i.productId, i.quantity, i.price
         FROM "Order" p
         LEFT JOIN "Items" i ON p.orderId = i.orderId
         ORDER BY ${ordenacaoSQL}
         `,
    );
    const pedidosComItens = resultado.rows;
    // o resultado contém uma linha para cada item. como um pedido pode ter vários
    // itens, haverá dados de pedidos duplicados. assim, precisamos agrupar os itens
    // com seus pedidos

    // map de idPedido para pedido
    const pedidosMap = new Map();
    for (const pedidoComItem of pedidosComItens) {
        const adicionouEstePedido = pedidosMap.has(pedidoComItem.orderid);
        if (!adicionouEstePedido) {
            pedidosMap.set(pedidoComItem.orderid, {
                orderid: pedidoComItem.orderid,
                value: pedidoComItem.value,
                creationdate: pedidoComItem.creationdate,
                items: [],
            });
        }

        // ligar o item ao seu pedido
        const item = {
            productid: pedidoComItem.productid,
            quantity: pedidoComItem.quantity,
            price: pedidoComItem.price,
        };
        pedidosMap.get(pedidoComItem.orderid).items.push(item);
    }

    const pedidosDB = Array.from(pedidosMap.values());
    const pedidos = pedidosDB.map((pedido) =>
        mapearPedidoDB(pedido, pedido.items),
    );
    return pedidos;
}

export default {
    inicializarTabelas,
    criarPedido,
    obterPedidoPorId,
    pedidoExiste,
    atualizarPedidoPorId,
    deletarPedidoPorId,
    obterPedidos,
    OrdemPedidos,
};
