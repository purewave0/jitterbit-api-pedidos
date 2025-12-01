/** Endpoints da API para gerenciar pedidos. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import pool from '../../src/config/db.js';
import app from '../../src/app.js';
import fixtures from './fixtures.mjs';

const { pedidoExemploAPI, pedidosExemploAPI } = fixtures;

describe('testes da API', () => {
    // antes de cada teste
    test.beforeEach(async () => {
        // resetar todas as alterações feitas
        await pool.query(
            `TRUNCATE TABLE "Order", "Items" RESTART IDENTITY CASCADE;`,
        );
    });

    test('se POST em /order cria o pedido e retorna sua Location que inclui o ID codificado', async () => {
        const resposta = await request(app)
            .post('/order')
            .send(pedidoExemploAPI)
            .expect(201);

        const locationEsperada = `/order/${encodeURIComponent(pedidoExemploAPI.numeroPedido)}`;
        assert.equal(
            resposta.headers.location,
            locationEsperada,
            'o cabeçalho Location deve apontar para /order/ + o ID codificado do pedido',
        );

        // agora, obter os dados inseridos para compará-los

        const resultadoPedido = await pool.query(
            `SELECT orderId, value, creationDate FROM "Order" WHERE orderId=$1`,
            [pedidoExemploAPI.numeroPedido],
        );
        const pedidoRetornado = resultadoPedido.rows[0];
        assert.equal(pedidoRetornado.orderid, pedidoExemploAPI.numeroPedido);
        assert.equal(pedidoRetornado.value, pedidoExemploAPI.valorTotal);
        assert.equal(
            pedidoRetornado.creationdate.getTime(),
            new Date(pedidoExemploAPI.dataCriacao).getTime(),
        );

        const resultadoItens = await pool.query(
            `SELECT orderId, productId, quantity, price FROM "Items" WHERE orderId=$1`,
            [pedidoExemploAPI.numeroPedido],
        );
        const itensRetornados = resultadoItens.rows;
        assert.equal(
            itensRetornados.length,
            pedidoExemploAPI.items.length,
            'deve ter a mesma quantidade de itens',
        );

        // cada item foi inserido com valores corretos e na ordem correta?
        for (let i = 0; i < pedidoExemploAPI.items.length; i++) {
            const itemRetornado = itensRetornados[i];
            const itemEsperado = pedidoExemploAPI.items[i];
            assert.equal(itemRetornado.orderid, pedidoExemploAPI.numeroPedido);
            assert.equal(String(itemRetornado.productid), itemEsperado.idItem);
            assert.equal(itemRetornado.quantity, itemEsperado.quantidadeItem);
            assert.equal(itemRetornado.price, itemEsperado.valorItem);
        }
    });

    test('se POST em /order sem passar os campos necessários retorna os erros apropriados', async () => {
        // a ausência de qualquer um desses campos na requisição deve ocasionar um erro
        // indicando qual campo obrigatório está ausente
        const camposObrigatorios = ['numeroPedido', 'valorTotal', 'items'];

        // para cada campo obrigatório, vamos tentar criar um pedido sem ele
        for (const campo of camposObrigatorios) {
            const pedidoSemEsteCampo = structuredClone(pedidoExemploAPI);
            delete pedidoSemEsteCampo[campo];

            const resposta = await request(app)
                .post('/order')
                .send(pedidoSemEsteCampo)
                .expect(400);
            const erro = resposta.body;
            assert.equal(erro.erro, 'campo_ausente');
            assert.equal(
                erro.campo,
                campo,
                'o erro deve indicar esse campo como ausente',
            );
        }
    });

    test('se POST em /order passando valores inválidos retorna os erros apropriados', async () => {
        // mapeamento entre um campo e um valor seu que seria considerado inválido
        const campoParaValorInvalido = {
            numeroPedido: -123, // só aceitaria string de tamanho específico
            valorTotal: 'abc', // só aceitaria número igual ou maior que 0
            dataCriacao: 'abc', // só aceitaria o que o Date() aceitaria
            items: 123, // só aceitaria array, opcionalmente com itens
        };
        const campos = Object.keys(campoParaValorInvalido);

        // para cada campo, vamos tentar criar um pedido com tal campo inválido
        for (const campo of campos) {
            const pedidoComEsteCampoInvalido =
                structuredClone(pedidoExemploAPI);
            pedidoComEsteCampoInvalido[campo] = campoParaValorInvalido[campo];

            const resposta = await request(app)
                .post('/order')
                .send(pedidoComEsteCampoInvalido)
                .expect(400);
            const erro = resposta.body;
            assert.equal(erro.erro, 'campo_invalido');
            assert.equal(
                erro.campo,
                campo,
                'o erro deve indicar esse campo como inválido',
            );
        }
    });

    test('se GET em /order/list retorna todos os pedidos inseridos no formato do desafio', async () => {
        for (const pedido of pedidosExemploAPI) {
            await pool.query(
                `INSERT INTO "Order" (orderId, value, creationDate)
                VALUES ($1, $2, $3)`,
                [
                    pedido.numeroPedido,
                    pedido.valorTotal,
                    new Date(pedido.dataCriacao),
                ],
            );

            for (const item of pedido.items) {
                await pool.query(
                    `INSERT INTO "Items" (orderId, productId, quantity, price)
                    VALUES ($1, $2, $3, $4)`,
                    [
                        pedido.numeroPedido,
                        Number(item.idItem),
                        item.quantidadeItem,
                        item.valorItem,
                    ],
                );
            }
        }

        const resposta = await request(app).get('/order/list').expect(200);
        const todosPedidos = resposta.body;

        // cada pedido foi retornado com valores corretos e na ordem correta?
        for (let i = 0; i < pedidosExemploAPI.length; i++) {
            const pedidoRetornado = todosPedidos[i];
            const pedidoEsperado = pedidosExemploAPI[i];

            assert.equal(pedidoRetornado.orderId, pedidoEsperado.numeroPedido);
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
            assert.equal(
                new Date(pedidoRetornado.creationDate).getTime(),
                new Date(pedidoEsperado.dataCriacao).getTime(),
            );
            assert.equal(
                pedidoRetornado.items.length,
                pedidoEsperado.items.length,
                'deve ter a mesma quantidade de itens',
            );

            // cada item do pedido foi retornado com valores corretos e na ordem correta?
            for (let j = 0; j < pedidoEsperado.items.length; j++) {
                const itemRetornado = pedidoRetornado.items[j];
                const itemEsperado = pedidoEsperado.items[j];
                assert.equal(
                    itemRetornado.productId,
                    Number(itemEsperado.idItem),
                );
                assert.equal(
                    itemRetornado.quantity,
                    itemEsperado.quantidadeItem,
                );
                assert.equal(itemRetornado.price, itemEsperado.valorItem);
            }
        }
    });

    test('se GET em /order/list ordenado por data retorna todos os pedidos na ordem correta', async () => {
        for (const pedido of pedidosExemploAPI) {
            await pool.query(
                `INSERT INTO "Order" (orderId, value, creationDate)
                VALUES ($1, $2, $3)`,
                [
                    pedido.numeroPedido,
                    pedido.valorTotal,
                    new Date(pedido.dataCriacao),
                ],
            );
        }

        // -- decrescente --
        // ordenar o exemplo para compararmos
        const esperadosDataDecrescente = [...pedidosExemploAPI].sort(
            (a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao),
        );

        const respostaDataDecrescente = await request(app)
            .get('/order/list?sort=date-desc')
            .expect(200);
        const retornadosDataDecrescente = respostaDataDecrescente.body;

        // os pedidos foram retornados na ordem correta?
        for (let i = 0; i < esperadosDataDecrescente.length; i++) {
            const pedidoRetornado = retornadosDataDecrescente[i];
            const pedidoEsperado = esperadosDataDecrescente[i];

            // basta testar a data, já que é a chave de ordenação
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }

        // -- crescente --
        const esperadosDataCrescente = esperadosDataDecrescente.reverse();

        const respostaDataCrescente = await request(app)
            .get('/order/list?sort=date-asc')
            .expect(200);
        const retornadosDataCrescente = respostaDataCrescente.body;

        for (let i = 0; i < esperadosDataCrescente.length; i++) {
            const pedidoRetornado = retornadosDataCrescente[i];
            const pedidoEsperado = esperadosDataCrescente[i];

            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }
    });

    test('se GET em /order/list ordenado por valor retorna todos os pedidos na ordem correta', async () => {
        for (const pedido of pedidosExemploAPI) {
            await pool.query(
                `INSERT INTO "Order" (orderId, value, creationDate)
                VALUES ($1, $2, $3)`,
                [
                    pedido.numeroPedido,
                    pedido.valorTotal,
                    new Date(pedido.dataCriacao),
                ],
            );
        }

        // -- decrescente --
        // ordenar o exemplo para compararmos
        const esperadosValorDecrescente = [...pedidosExemploAPI].sort(
            (a, b) => b.valorTotal - a.valorTotal,
        );

        const respostaValorDecrescente = await request(app)
            .get('/order/list?sort=value-desc')
            .expect(200);
        const retornadosValorDecrescente = respostaValorDecrescente.body;

        // os pedidos foram retornados na ordem correta?
        for (let i = 0; i < esperadosValorDecrescente.length; i++) {
            const pedidoRetornado = retornadosValorDecrescente[i];
            const pedidoEsperado = esperadosValorDecrescente[i];

            // basta testar o valor, já que é a chave de ordenação
            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }

        // -- crescente --
        const esperadosValorCrescente = esperadosValorDecrescente.reverse();

        const respostaValorCrescente = await request(app)
            .get('/order/list?sort=value-asc')
            .expect(200);
        const retornadosValorCrescente = respostaValorCrescente.body;

        for (let i = 0; i < esperadosValorCrescente.length; i++) {
            const pedidoRetornado = retornadosValorCrescente[i];
            const pedidoEsperado = esperadosValorCrescente[i];

            assert.equal(pedidoRetornado.value, pedidoEsperado.valorTotal);
        }
    });

    test('se GET em /order/ID_PEDIDO retorna o pedido no formato do desafio', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
        VALUES ($1, $2, $3)`,
            [
                pedidoExemploAPI.numeroPedido,
                pedidoExemploAPI.valorTotal,
                pedidoExemploAPI.dataCriacao,
            ],
        );

        for (const item of pedidoExemploAPI.items) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemploAPI.numeroPedido,
                    item.idItem,
                    item.quantidadeItem,
                    item.valorItem,
                ],
            );
        }

        const resposta = await request(app)
            .get(`/order/${pedidoExemploAPI.numeroPedido}`)
            .expect(200);
        const pedidoRetornado = resposta.body;

        assert.equal(pedidoRetornado.orderId, pedidoExemploAPI.numeroPedido);
        assert.equal(pedidoRetornado.value, pedidoExemploAPI.valorTotal);
        assert.equal(
            new Date(pedidoRetornado.creationDate).getTime(),
            new Date(pedidoExemploAPI.dataCriacao).getTime(),
        );
        assert.equal(
            pedidoRetornado.items.length,
            pedidoExemploAPI.items.length,
            'deve ter a mesma quantidade de itens',
        );

        // cada item do pedido foi retornado com valores corretos e na ordem correta?
        for (let j = 0; j < pedidoExemploAPI.items.length; j++) {
            const itemRetornado = pedidoRetornado.items[j];
            const itemEsperado = pedidoExemploAPI.items[j];
            assert.equal(itemRetornado.productId, Number(itemEsperado.idItem));
            assert.equal(itemRetornado.quantity, itemEsperado.quantidadeItem);
            assert.equal(itemRetornado.price, itemEsperado.valorItem);
        }
    });

    test('se GET em /order/ID_PEDIDO com um ID inexistente retorna HTTP 404 + erro', async () => {
        const resultado = await request(app)
            .get(`/order/v12345678vdb`)
            .expect(404);
        const resposta = resultado.body;
        assert.equal(resposta.erro, 'pedido_inexistente');
    });

    test('se PUT em /order/ID_PEDIDO atualiza o pedido e seus itens', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemploAPI.numeroPedido,
                pedidoExemploAPI.valorTotal,
                pedidoExemploAPI.dataCriacao,
            ],
        );

        for (const item of pedidoExemploAPI.items) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemploAPI.numeroPedido,
                    item.idItem,
                    item.quantidadeItem,
                    item.valorItem,
                ],
            );
        }

        const novaDataCriacao = '2025-02-03T01:02:03.7654321+00:00';
        const novoValorTotal = 555;
        const novosItens = [
            {
                idItem: '1000',
                quantidadeItem: 500,
                valorItem: 111,
            },
            {
                idItem: '2',
                quantidadeItem: 1,
                valorItem: 444,
            },
        ];

        await request(app)
            .put(`/order/${pedidoExemploAPI.numeroPedido}`)
            .send({
                dataCriacao: novaDataCriacao,
                valorTotal: novoValorTotal,
                items: novosItens,
            })
            .expect(204);

        // agora, obter os dados armazenados para compará-los

        const resultadoPedido = await pool.query(
            `SELECT orderId, value, creationDate FROM "Order" WHERE orderId=$1`,
            [pedidoExemploAPI.numeroPedido],
        );
        const pedidoRetornado = resultadoPedido.rows[0];
        assert.equal(
            pedidoRetornado.creationdate.getTime(),
            new Date(novaDataCriacao).getTime(),
            'deve ter atualizado a data de criação',
        );
        assert.equal(
            pedidoRetornado.value,
            novoValorTotal,
            'deve ter atualizado o valor total',
        );

        const resultadoItens = await pool.query(
            `SELECT orderId, productId, quantity, price FROM "Items" WHERE orderId=$1`,
            [pedidoExemploAPI.numeroPedido],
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
            assert.equal(itemRetornado.orderid, pedidoExemploAPI.numeroPedido);
            assert.equal(itemRetornado.productid, Number(itemEsperado.idItem));
            assert.equal(itemRetornado.quantity, itemEsperado.quantidadeItem);
            assert.equal(itemRetornado.price, itemEsperado.valorItem);
        }
    });

    test('se PUT em /order/ID_PEDIDO com um ID inexistente retorna HTTP 404 + erro', async () => {
        const novaDataCriacao = '2025-02-03T01:02:03.7654321+00:00';
        const novoValorTotal = 555;
        const novosItens = [
            {
                idItem: '1000',
                quantidadeItem: 500,
                valorItem: 111,
            },
            {
                idItem: '2',
                quantidadeItem: 1,
                valorItem: 444,
            },
        ];

        const resultado = await request(app)
            .put(`/order/${pedidoExemploAPI.numeroPedido}`)
            .send({
                dataCriacao: novaDataCriacao,
                valorTotal: novoValorTotal,
                items: novosItens,
            })
            .expect(404);
        const resposta = resultado.body;
        assert.equal(resposta.erro, 'pedido_inexistente');
    });

    test('se PUT em /order/ID_PEDIDO sem passar os campos necessários retorna os erros apropriados', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemploAPI.numeroPedido,
                pedidoExemploAPI.valorTotal,
                pedidoExemploAPI.dataCriacao,
            ],
        );

        for (const item of pedidoExemploAPI.items) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemploAPI.numeroPedido,
                    item.idItem,
                    item.quantidadeItem,
                    item.valorItem,
                ],
            );
        }

        const novaDataCriacao = '2025-02-03T01:02:03.7654321+00:00';
        const novoValorTotal = 555;
        const novosItens = [
            {
                idItem: '1000',
                quantidadeItem: 500,
                valorItem: 111,
            },
            {
                idItem: '2',
                quantidadeItem: 1,
                valorItem: 444,
            },
        ];

        const camposObrigatorios = ['valorTotal', 'items'];
        const atualizacaoExemplo = {
            dataCriacao: novaDataCriacao,
            valorTotal: novoValorTotal,
            items: novosItens,
        };

        // para cada campo obrigatório, vamos tentar atualizar um pedido sem ele
        for (const campo of camposObrigatorios) {
            const atualizacaoSemEsteCampo = structuredClone(atualizacaoExemplo);
            delete atualizacaoSemEsteCampo[campo];

            const resposta = await request(app)
                .put(`/order/${pedidoExemploAPI.numeroPedido}`)
                .send(atualizacaoSemEsteCampo)
                .expect(400);
            const erro = resposta.body;
            assert.equal(erro.erro, 'campo_ausente');
            assert.equal(
                erro.campo,
                campo,
                'o erro deve indicar esse campo como ausente',
            );
        }
    });

    test('se PUT em /order/ID_PEDIDO passando valores inválidos retorna os erros apropriados', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
            VALUES ($1, $2, $3)`,
            [
                pedidoExemploAPI.numeroPedido,
                pedidoExemploAPI.valorTotal,
                pedidoExemploAPI.dataCriacao,
            ],
        );

        for (const item of pedidoExemploAPI.items) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemploAPI.numeroPedido,
                    item.idItem,
                    item.quantidadeItem,
                    item.valorItem,
                ],
            );
        }

        const novaDataCriacao = '2025-02-03T01:02:03.7654321+00:00';
        const novoValorTotal = 555;
        const novosItens = [
            {
                idItem: '1000',
                quantidadeItem: 500,
                valorItem: 111,
            },
            {
                idItem: '2',
                quantidadeItem: 1,
                valorItem: 444,
            },
        ];

        const atualizacaoExemplo = {
            dataCriacao: novaDataCriacao,
            valorTotal: novoValorTotal,
            items: novosItens,
        };

        const campoParaValorInvalido = {
            dataCriacao: 'abc', // só aceitaria o que o Date() aceitaria
            valorTotal: 'abc', // só aceitaria número igual ou maior que 0
            items: 123, // só aceitaria array, opcionalmente com itens
        };
        const campos = Object.keys(campoParaValorInvalido);

        // para cada campo, vamos tentar atualizar um pedido com tal campo inválido
        for (const campo of campos) {
            const atualizacaoComEsteCampoInvalido =
                structuredClone(atualizacaoExemplo);
            atualizacaoComEsteCampoInvalido[campo] =
                campoParaValorInvalido[campo];

            const resposta = await request(app)
                .put(`/order/${pedidoExemploAPI.numeroPedido}`)
                .send(atualizacaoComEsteCampoInvalido)
                .expect(400);
            const erro = resposta.body;
            assert.equal(erro.erro, 'campo_invalido');
            assert.equal(
                erro.campo,
                campo,
                'o erro deve indicar esse campo como inválido',
            );
        }
    });

    test('se DELETE em /order/ID_PEDIDO deleta o pedido e seus itens', async () => {
        await pool.query(
            `INSERT INTO "Order" (orderId, value, creationDate)
        VALUES ($1, $2, $3)`,
            [
                pedidoExemploAPI.numeroPedido,
                pedidoExemploAPI.valorTotal,
                pedidoExemploAPI.dataCriacao,
            ],
        );

        for (const item of pedidoExemploAPI.items) {
            await pool.query(
                `INSERT INTO "Items" (orderId, productId, quantity, price)
                VALUES ($1, $2, $3, $4)`,
                [
                    pedidoExemploAPI.numeroPedido,
                    item.idItem,
                    item.quantidadeItem,
                    item.valorItem,
                ],
            );
        }

        await request(app)
            .delete(`/order/${pedidoExemploAPI.numeroPedido}`)
            .expect(204);

        // agora, ver se foram mesmo deletados

        const resultadoPedido = await pool.query(
            `SELECT orderId FROM "Order" WHERE orderId = $1`,
            [pedidoExemploAPI.numeroPedido],
        );
        assert.equal(resultadoPedido.rowCount, 0);

        const resultadoItens = await pool.query(
            `SELECT orderId FROM "Items" WHERE orderId = $1`,
            [pedidoExemploAPI.numeroPedido],
        );
        assert.equal(resultadoItens.rowCount, 0);
    });

    test('se DELETE em /order/ID_PEDIDO com um ID inexistente retorna HTTP 404 + erro', async () => {
        const resultado = await request(app)
            .delete(`/order/v12345678vdb`)
            .expect(404);
        const resposta = resultado.body;
        assert.equal(resposta.erro, 'pedido_inexistente');
    });
});
