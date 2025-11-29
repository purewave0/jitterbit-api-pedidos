/** Funções para criar, ler, alterar e deletar pedidos e seus itens. */

import pool from '../config/db.js';

/** Criar as tabelas (Order, Items) caso não existam. */
async function inicializarTabelas() {
    // um ID (por exemplo v10089015vdb-01) tem 15 caracteres, mas escolhemos 20 caso
    // ele venha a crescer de tamanho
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

export default {
    inicializarTabelas,
};
