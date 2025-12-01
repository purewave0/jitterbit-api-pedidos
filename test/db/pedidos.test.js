/** Testagem das funções do banco de dados. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import pool from '../../src/config/db.js';
import db from '../../src/db/pedidos.js';
import fixtures from './fixtures.mjs';

const { pedidoExemplo, pedidosExemplo } = fixtures;

describe('testes dos pedidos no banco de dados', () => {
    // antes de cada teste
    test.beforeEach(async () => {
        // resetar todas as tabelas, incluindo IDs primários seriais
        await pool.query(
            `TRUNCATE TABLE "Order", "Items" RESTART IDENTITY CASCADE;`,
        );
    });

    test('se criarPedido cria o pedido e seus itens', async () => {
        await db.criarPedido(
            pedidoExemplo.idPedido,
            pedidoExemplo.valorTotal,
            pedidoExemplo.dataCriacao,
            pedidoExemplo.itens,
        );

        // agora, obter os dados inseridos para compará-los

        const resultadoPedido = await pool.query(
            `SELECT orderId, value, creationDate FROM "Order"`,
        );
        const pedidoRetornado = resultadoPedido.rows[0];
        assert.equal(pedidoRetornado.orderid, pedidoExemplo.idPedido);
        assert.equal(pedidoRetornado.value, pedidoExemplo.valorTotal);
        assert.equal(
            pedidoRetornado.creationdate.getTime(),
            pedidoExemplo.dataCriacao.getTime(),
        );

        const resultadoItens = await pool.query(
            `SELECT orderId, productId, quantity, price FROM "Items"`,
        );
        const itensRetornados = resultadoItens.rows;
        assert.equal(
            pedidoExemplo.itens.length,
            itensRetornados.length,
            'deve ter a mesma quantidade de itens',
        );

        // cada item foi inserido com valores corretos e na ordem correta?
        for (let i = 0; i < pedidoExemplo.itens.length; i++) {
            const itemRetornado = itensRetornados[i];
            const itemEsperado = pedidoExemplo.itens[i];
            assert.equal(itemRetornado.orderid, pedidoExemplo.idPedido);
            assert.equal(itemRetornado.productid, itemEsperado.idItem);
            assert.equal(itemRetornado.quantity, itemEsperado.quantidade);
            assert.equal(itemRetornado.price, itemEsperado.valor);
        }
    });

    test('se obterPedidoPorId retorna o pedido e seus itens obedecendo o modelo do desafio', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemplo.idPedido,
                pedidoExemplo.valorTotal,
                pedidoExemplo.dataCriacao,
            ],
        );

        for (const item of pedidoExemplo.itens) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemplo.idPedido,
                    item.idItem,
                    item.quantidade,
                    item.valor,
                ],
            );
        }

        const pedido = await db.obterPedidoPorId(pedidoExemplo.idPedido);
        assert.equal(pedido.orderId, pedidoExemplo.idPedido);
        assert.equal(pedido.value, pedidoExemplo.valorTotal);
        assert.equal(
            pedido.creationDate,
            pedidoExemplo.dataCriacao.toISOString(),
        );

        // cada item foi retornado com valores corretos e na ordem correta?
        for (let i = 0; i < pedidoExemplo.itens.length; i++) {
            const itemRetornado = pedido.items[i];
            const itemEsperado = pedidoExemplo.itens[i];
            assert.equal(itemRetornado.productId, itemEsperado.idItem);
            assert.equal(itemRetornado.quantity, itemEsperado.quantidade);
            assert.equal(itemRetornado.price, itemEsperado.valor);
        }
    });

    test('se obterPedidoPorId retorna null quando o ID não existe', async () => {
        const pedido = await db.obterPedidoPorId('v12345678vdb');
        assert.equal(pedido, null);
    });

    test('se pedidoExiste retorna true quando o pedido existe', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemplo.idPedido,
                pedidoExemplo.valorTotal,
                pedidoExemplo.dataCriacao,
            ],
        );

        const existe = await db.pedidoExiste(pedidoExemplo.idPedido);
        assert(existe, 'pedido deve existir');
    });

    test('se pedidoExiste retorna false quando o pedido não existe', async () => {
        const existe = await db.pedidoExiste('v12345678vdb');
        assert(!existe, 'pedido não deve existir');
    });

    test('se deletarPedidoPorId deleta o pedido e seus itens', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemplo.idPedido,
                pedidoExemplo.valorTotal,
                pedidoExemplo.dataCriacao,
            ],
        );

        for (const item of pedidoExemplo.itens) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemplo.idPedido,
                    item.idItem,
                    item.quantidade,
                    item.valor,
                ],
            );
        }

        await db.deletarPedidoPorId(pedidoExemplo.idPedido);

        // agora, ver se foram mesmo deletados

        const resultadoPedido = await pool.query(
            `SELECT orderId FROM "Order" WHERE orderId = $1`,
            [pedidoExemplo.idPedido],
        );
        assert.equal(resultadoPedido.rowCount, 0);

        const resultadoItens = await pool.query(
            `SELECT orderId FROM "Items" WHERE orderId = $1`,
            [pedidoExemplo.idPedido],
        );
        assert.equal(resultadoItens.rowCount, 0);
    });

    test('se obterPedidos retorna todos os pedidos', async () => {
        for (const pedido of pedidosExemplo) {
            await pool.query(
                `INSERT INTO "Order" (orderId, value, creationDate)
                VALUES ($1, $2, $3)`,
                [pedido.idPedido, pedido.valorTotal, pedido.dataCriacao],
            );

            for (const item of pedido.itens) {
                await pool.query(
                    `INSERT INTO "Items" (orderId, productId, quantity, price)
                    VALUES ($1, $2, $3, $4)`,
                    [pedido.idPedido, item.idItem, item.quantidade, item.valor],
                );
            }
        }

        const todosPedidos = await db.obterPedidos();

        const dataPrimeiroPedido = new Date(todosPedidos[0].creationDate);
        const dataUltimoPedido = new Date(
            todosPedidos[todosPedidos.length - 1].creationDate,
        );
        assert(
            dataPrimeiroPedido > dataUltimoPedido,
            'deve estar ordenado do mais recente ao mais antigo',
        );

        // cada pedido foi retornado com valores corretos e na ordem correta?
        for (let i = 0; i < pedidosExemplo.length; i++) {
            const pedidoRetornado = todosPedidos[i];
            const pedidoEsperado = pedidosExemplo[i];

            assert.equal(pedidoRetornado.orderId, pedidoEsperado.idPedido);
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
            assert.equal(
                pedidoRetornado.creationDate,
                pedidoEsperado.dataCriacao.toISOString(),
            );
            assert.equal(
                pedidoRetornado.items.length,
                pedidoEsperado.itens.length,
                'deve ter a mesma quantidade de itens',
            );

            // cada item do pedido foi retornado com valores corretos e na ordem correta?
            for (let j = 0; j < pedidoEsperado.itens.length; j++) {
                const itemRetornado = pedidoRetornado.items[j];
                const itemEsperado = pedidoEsperado.itens[j];
                assert.equal(itemRetornado.productId, itemEsperado.idItem);
                assert.equal(itemRetornado.quantity, itemEsperado.quantidade);
                assert.equal(itemRetornado.price, itemEsperado.valor);
            }
        }
    });

    test('se obterPedidos ordenado por data retorna todos os pedidos na ordem correta', async () => {
        for (const pedido of pedidosExemplo) {
            await pool.query(
                `INSERT INTO "Order" (orderId, value, creationDate)
                VALUES ($1, $2, $3)`,
                [pedido.idPedido, pedido.valorTotal, pedido.dataCriacao],
            );
        }

        // -- decrescente --
        // ordenar o exemplo para compararmos
        const esperadosDataDecrescente = [...pedidosExemplo].sort(
            (a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao),
        );

        const retornadosDataDecrescente = await db.obterPedidos(
            db.OrdemPedidos.DATA_DESC,
        );

        // os pedidos foram retornados na ordem correta?
        for (let i = 0; i < esperadosDataDecrescente.length; i++) {
            const pedidoRetornado = retornadosDataDecrescente[i];
            const pedidoEsperado = esperadosDataDecrescente[i];

            // basta testar o valor, já que é a chave de ordenação
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }

        // -- crescente --
        const esperadosDataCrescente = esperadosDataDecrescente.reverse();

        const retornadosDataCrescente = await db.obterPedidos(
            db.OrdemPedidos.DATA_ASC,
        );

        for (let i = 0; i < esperadosDataCrescente.length; i++) {
            const pedidoRetornado = retornadosDataCrescente[i];
            const pedidoEsperado = esperadosDataCrescente[i];
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }
    });

    test('se obterPedidos ordenado por valor retorna todos os pedidos na ordem correta', async () => {
        for (const pedido of pedidosExemplo) {
            await pool.query(
                `INSERT INTO "Order" (orderId, value, creationDate)
                VALUES ($1, $2, $3)`,
                [pedido.idPedido, pedido.valorTotal, pedido.dataCriacao],
            );
        }

        // -- decrescente --
        // ordenar o exemplo para compararmos
        const esperadosValorDecrescente = [...pedidosExemplo].sort(
            (a, b) => b.valorTotal - a.valorTotal,
        );

        const retornadosValorDecrescente = await db.obterPedidos(
            db.OrdemPedidos.VALOR_DESC,
        );

        // os pedidos foram retornados na ordem correta?
        for (let i = 0; i < esperadosValorDecrescente.length; i++) {
            const pedidoRetornado = retornadosValorDecrescente[i];
            const pedidoEsperado = esperadosValorDecrescente[i];

            // basta testar o valor, já que é a chave de ordenação
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }

        // -- crescente --
        const esperadosValorCrescente = esperadosValorDecrescente.reverse();

        const retornadosValorCrescente = await db.obterPedidos(
            db.OrdemPedidos.VALOR_ASC,
        );

        for (let i = 0; i < esperadosValorCrescente.length; i++) {
            const pedidoRetornado = retornadosValorCrescente[i];
            const pedidoEsperado = esperadosValorCrescente[i];

            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }
    });

    test('se atualizarPedidoPorId atualiza o pedido e seus itens', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemplo.idPedido,
                pedidoExemplo.valorTotal,
                pedidoExemplo.dataCriacao,
            ],
        );

        for (const item of pedidoExemplo.itens) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemplo.idPedido,
                    item.idItem,
                    item.quantidade,
                    item.valor,
                ],
            );
        }

        const novaDataCriacao = '2025-02-03T01:02:03.7654321+00:00';
        const novoValorTotal = 555;
        const novosItens = [
            {
                idItem: 1000,
                quantidade: 500,
                valor: 111,
            },
            {
                idItem: 2,
                quantidade: 1,
                valor: 444,
            },
        ];

        await db.atualizarPedidoPorId(
            pedidoExemplo.idPedido,
            novoValorTotal,
            novaDataCriacao,
            novosItens,
        );

        // agora, obter os dados armazenados para compará-los

        const resultadoPedido = await pool.query(
            `SELECT orderId, value, creationDate FROM "Order" WHERE orderId=$1`,
            [pedidoExemplo.idPedido],
        );
        const pedidoRetornado = resultadoPedido.rows[0];
        assert.equal(
            pedidoRetornado.value,
            novoValorTotal,
            'deve ter atualizado o valor total',
        );

        const resultadoItens = await pool.query(
            `SELECT orderId, productId, quantity, price FROM "Items" WHERE orderId=$1`,
            [pedidoExemplo.idPedido],
        );
        const itensRetornados = resultadoItens.rows;
        assert.equal(
            itensRetornados.length,
            novosItens.length,
            'deve ter a mesma quantidade de itens',
        );

        // cada item foi atualizado com valores corretos e na ordem correta?
        for (let i = 0; i < novosItens.length; i++) {
            const itemRetornado = itensRetornados[i];
            const itemEsperado = novosItens[i];
            assert.equal(itemRetornado.orderid, pedidoExemplo.idPedido);
            assert.equal(itemRetornado.productid, itemEsperado.idItem);
            assert.equal(itemRetornado.quantity, itemEsperado.quantidade);
            assert.equal(itemRetornado.price, itemEsperado.valor);
        }
    });
});
