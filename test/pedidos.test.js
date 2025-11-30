import carregarEnv from '../src/config/carregar-env.js';

import test, { describe } from 'node:test';
import assert from 'node:assert/strict';

import pool from '../src/config/db.js';
import db from '../src/db/pedidos.js';

// antes da suíte inteira
test.before(async () => {
    await db.inicializarTabelas();
});

// após cada teste
test.afterEach(async () => {
    // resetar todas tabelas, incluindo IDs primários seriais
    await pool.query(
        'TRUNCATE TABLE "Items", "Order" RESTART IDENTITY CASCADE',
    );
});

// após a suíte inteira
test.after(async () => {
    await pool.end();
});

test('se criarPedido cria o pedido e seus itens', async () => {
    const pedido = {
        idPedido: 'v10089123vdb',
        valorTotal: 1368,
        dataCriacao: new Date('2025-11-29T11:22:34.567Z'),
        itens: [
            {
                idItem: 9876,
                quantidade: 5,
                valor: 123,
            },
            {
                idItem: 1,
                quantidade: 10,
                valor: 456,
            },
            {
                idItem: 5432,
                quantidade: 3,
                valor: 789,
            },
        ],
    };

    await db.criarPedido(
        pedido.idPedido,
        pedido.valorTotal,
        pedido.dataCriacao,
        pedido.itens,
    );

    // agora, obter os dados inseridos para compará-los

    const resultadoPedido = await pool.query(
        `SELECT orderId, value, creationDate FROM "Order"`,
    );
    const pedidoRetornado = resultadoPedido.rows[0];
    assert.equal(pedidoRetornado.orderid, pedido.idPedido);
    assert.equal(pedidoRetornado.value, pedido.valorTotal);
    assert.equal(
        pedidoRetornado.creationdate.getTime(),
        pedido.dataCriacao.getTime(),
    );

    const resultadoItens = await pool.query(
        `SELECT orderId, productId, quantity, price FROM "Items"`,
    );
    const itensRetornados = resultadoItens.rows;
    assert.equal(
        pedido.itens.length,
        itensRetornados.length,
        'deve ter a mesma quantidade de itens',
    );

    // cada item foi inserido com valores corretos e na ordem correta?
    for (let i = 0; i < pedido.itens.length; i++) {
        const itemRetornado = itensRetornados[i];
        const itemEsperado = pedido.itens[i];
        assert.equal(itemRetornado.orderid, pedido.idPedido);
        assert.equal(itemRetornado.productid, itemEsperado.idItem);
        assert.equal(itemRetornado.quantity, itemEsperado.quantidade);
        assert.equal(itemRetornado.price, itemEsperado.valor);
    }
});
