/** Funções para criar, ler, alterar e deletar pedidos e seus itens. */

import pool from '../config/db.js';

/** Criar as tabelas (Order, Items) caso não existam. */
async function inicializarTabelas() {
    // um ID (por exemplo v10089015vdb-01) tem 15 caracteres, mas escolhemos 20 caso
    // ele venha a crescer de tamanho
    // TODO: mudar essas operações para transaction
    await pool.query(`
        -- Pedidos feitos.
        CREATE TABLE IF NOT EXISTS "Order" (  -- aspas porque Order é palavra reservada
            id SERIAL PRIMARY KEY,
            -- ID textual do pedido
            orderId VARCHAR(20) UNIQUE NOT NULL,
            -- valor do pedido
            value INT NOT NULL,
            -- quando o pedido foi criado
            creationDate TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await pool.query(`
        -- Itens de pedidos.
        CREATE TABLE IF NOT EXISTS "Items" (
            id SERIAL PRIMARY KEY,
            -- ID textual do pedido ao qual este item pertence
            orderId VARCHAR(20) NOT NULL REFERENCES "Order"(orderId),
            -- ID do produto
            productId INT NOT NULL,
            -- quantidade pedida
            quantity INT NOT NULL,
            -- preço unitário
            price INT NOT NULL
        )
    `);
}

/**
 * Cria o pedido e seus itens no banco de dados.
 *
 * @param {string} idPedido - ID textual único do pedido.
 * @param {number} valorTotal - Valor total do pedido.
 * @param {string|Date} dataCriacao - Data de criação do pedido.
 * @param {Array<Object>} itens - Lista de itens do pedido.
 *
 * Cada item deve ser um objeto contendo os seguintes campos:
 * @param {string|number} itens[].idItem - ID do produto.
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

export default {
    inicializarTabelas,
    criarPedido,
};
