/** Endpoints da API para gerenciar pedidos. */

import express from 'express';

import db from '../db/pedidos.js';
import { ErroCampoAusente, ErroCampoInvalido } from './erros.js';

const router = express.Router();

/**
 * @swagger
 * components:
 *  schemas:
 *    ItemPedido:
 *      type: object
 *      required:
 *        - productId
 *        - quantity
 *        - price
 *      properties:
 *        productId:
 *          type: integer
 *          description: ID do produto.
 *          example: 123
 *        quantity:
 *          type: integer
 *          description: Quantidade do produto.
 *          example: 2
 *        price:
 *          type: integer
 *          description: Preço unitário do produto.
 *          example: 50
 *
 *    Pedido:
 *      type: object
 *      required:
 *        - orderId
 *        - value
 *        - creationDate
 *        - items
 *      properties:
 *        orderId:
 *          type: string
 *          description: ID textual único do pedido.
 *          example: "v10089016vdb-01"
 *        value:
 *          type: integer
 *          description: Valor total do pedido.
 *          example: 200
 *        creationDate:
 *          type: string
 *          format: date-time
 *          description: Data de criação no formato ISO 8601 (YYYY-MM-DDTHH:mm:ss.sssZ).
 *          example: "2025-12-01T09:30:00.000Z"
 *        items:
 *          type: array
 *          description: Lista de itens do pedido.
 *          items:
 *            $ref: '#/components/schemas/ItemPedido'
 */

/**
 * Retornar true se o ID fornecido for uma string dentro dos limites de tamanho
 * (15-20 caracteres).
 *
 * @returns {boolean}
 */
function validarIdPedido(idPedido) {
    return idPedido.length >= 15 && idPedido.length <= 20;
}

/**
 * Retornar `itensAPI` (originalmente no formato aceito pela API) mapeado para o
 * formato aceito pelo parâmetro 'itens' do db.criarPedido e db.atualizarPedido.
 *
 * @throws ErroCampoAusente se algum campo obrigatório estiver ausente.
 * @throws ErroCampoInvalido se algum campo estiver inválido.
 */
function mapearItensAPI(itensAPI) {
    if (itensAPI === undefined) {
        throw new ErroCampoAusente('items');
    }

    if (!Array.isArray(itensAPI)) {
        throw new ErroCampoInvalido('items');
    }

    for (const [indice, item] of itensAPI.entries()) {
        const idItemBruto = item.idItem;
        if (idItemBruto === undefined) {
            throw new ErroCampoAusente(`items[${indice}].idItem`);
        }
        // o idItem é recebido como String. validá-lo como número
        const idItem = Number(idItemBruto);
        if (!Number.isInteger(idItem) || idItem < 0) {
            throw new ErroCampoInvalido(`items[${indice}].idItem`);
        }

        const quantidadeBruto = item.quantidadeItem;
        if (quantidadeBruto === undefined) {
            throw new ErroCampoAusente(`items[${indice}].quantidadeItem`);
        }
        const quantidade = Number(quantidadeBruto);
        if (!Number.isInteger(quantidade) || quantidade < 1) {
            throw new ErroCampoInvalido(`items[${indice}].quantidadeItem`);
        }

        const valorBruto = item.valorItem;
        if (valorBruto === undefined) {
            throw new ErroCampoAusente(`items[${indice}].valorItem`);
        }
        const valor = Number(valorBruto);
        if (isNaN(valor) || valor <= 0) {
            throw new ErroCampoInvalido(`items[${indice}].valorItem`);
        }
    }

    const itens = itensAPI.map((item) => {
        return {
            idItem: item.idItem,
            quantidade: item.quantidadeItem,
            valor: item.valorItem,
        };
    });

    return itens;
}

/**
 * Retornar `pedidoAPI` (originalmente no formato aceito pela API) mapeado para o
 * formato aceito pelo db.criarPedido.
 *
 * @throws ErroCampoAusente se algum campo obrigatório estiver ausente.
 * @throws ErroCampoInvalido se algum campo estiver inválido.
 */
function mapearPedidoAPI(pedidoAPI) {
    const idPedidoBruto = pedidoAPI.numeroPedido;
    if (idPedidoBruto === undefined) {
        throw new ErroCampoAusente('numeroPedido');
    }
    const idPedido = String(idPedidoBruto);
    if (!validarIdPedido(idPedido)) {
        throw new ErroCampoInvalido('numeroPedido');
    }

    const valorTotalBruto = pedidoAPI.valorTotal;
    if (valorTotalBruto === undefined) {
        throw new ErroCampoAusente('valorTotal');
    }
    const valorTotal = Number(valorTotalBruto);
    if (isNaN(valorTotal) || valorTotal < 0) {
        throw new ErroCampoInvalido('valorTotal');
    }

    const dataCriacaoBruta = pedidoAPI.dataCriacao;
    let dataCriacao;
    if (dataCriacaoBruta === undefined) {
        // por conveniência, se a dataCriacao estiver ausente, presumimos que seja
        // a data de agora
        dataCriacao = new Date();
    } else {
        // o exemplo usou uma data com milissegundos de 7 dígitos e com offset de fuso
        // horário. embora dê para restringir as datas aceitas a *apenas* aquele
        // formato, processá-las com o Date() é mais prático e mais amigável para os
        // usuários
        dataCriacao = new Date(dataCriacaoBruta);
        const enviouDataValida = !isNaN(dataCriacao);
        if (!enviouDataValida) {
            throw new ErroCampoInvalido('dataCriacao');
        }
    }

    const itensBruto = pedidoAPI.items;
    const itens = mapearItensAPI(itensBruto);

    return {
        idPedido,
        valorTotal,
        dataCriacao,
        itens,
    };
}

/**
 * Retornar `atualizacaoPedidoAPI` (originalmente no formato aceito pela API) mapeado
 * para o formato aceito pelo db.atualizarPedido.
 *
 * @throws ErroCampoAusente se algum campo obrigatório estiver ausente.
 * @throws ErroCampoInvalido se algum campo estiver inválido.
 */
function mapearAtualizacaoPedidoAPI(atualizacaoPedidoAPI) {
    const valorTotalBruto = atualizacaoPedidoAPI.valorTotal;
    if (valorTotalBruto === undefined) {
        throw new ErroCampoAusente('valorTotal');
    }
    const valorTotal = Number(valorTotalBruto);
    if (isNaN(valorTotal) || valorTotal < 0) {
        throw new ErroCampoInvalido('valorTotal');
    }

    const dataCriacaoBruta = atualizacaoPedidoAPI.dataCriacao;
    if (dataCriacaoBruta === undefined) {
        // ao atualizar o pedido, todos os campos modificáveis são obrigatórios.
        // a dataCriacao é modificável, então aqui ela é obrigatória (diferentemente
        // da criação de pedidos, onde ela é opcional)
        throw new ErroCampoAusente('dataCriacao');
    }
    const dataCriacao = new Date(dataCriacaoBruta);
    const enviouDataValida = !isNaN(dataCriacao);
    if (!enviouDataValida) {
        throw new ErroCampoInvalido('dataCriacao');
    }

    const itensBruto = atualizacaoPedidoAPI.items;
    const itens = mapearItensAPI(itensBruto);

    return {
        valorTotal,
        dataCriacao,
        itens,
    };
}

/**
 * @openapi
 * /order:
 *   post:
 *     summary: Cria um novo pedido.
 *     description: >
 *       Cria um pedido com os dados recebidos (`numeroPedido`, `valorTotal`,
 *       `dataCriacao` opcional e `items`).
 *     tags:
 *       - Pedidos
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - numeroPedido
 *               - valorTotal
 *               - items
 *             properties:
 *               numeroPedido:
 *                 type: string
 *                 description: ID textual do pedido.
 *                 example: "v10089016vdb-01"
 *               valorTotal:
 *                 type: integer
 *                 description: Valor total do pedido.
 *                 example: 200
 *               dataCriacao:
 *                 type: string
 *                 format: date-time
 *                 description: >
 *                   Data de criação em formato ISO. Se omitida, será a data atual.
 *                 example: "2025-12-01T11:22:33.5040301+00:00"
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - idItem
 *                     - quantidadeItem
 *                     - valorItem
 *                   properties:
 *                     idItem:
 *                       type: string
 *                       description: ID do item.
 *                       example: "2434"
 *                     quantidadeItem:
 *                       type: integer
 *                       description: Quantidade do item.
 *                       example: 1
 *                     valorItem:
 *                       type: integer
 *                       description: Valor do item.
 *                       example: 1000
 *     responses:
 *       '201':
 *         description: >
 *           Pedido criado com sucesso.
 *         headers:
 *           Location:
 *             description: URL do recurso criado.
 *             schema:
 *               type: string
 *               example: "/order/v10089016vdb-01"
 *       '400':
 *         description: Pedido inválido (campo ausente, inválido ou ID repetido).
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "campoAusente"
 *                 campo:
 *                   type: string
 *                   nullable: true
 *                   example: "valorTotal"
 *                 id:
 *                   type: string
 *                   nullable: true
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "erroServidor"
 */
router.post('/', async (req, res) => {
    if (!req.body) {
        return res.status(400).json({ erro: 'jsonAusente' });
    }

    let pedido;
    try {
        pedido = mapearPedidoAPI(req.body);
    } catch (erro) {
        if (erro instanceof ErroCampoAusente) {
            return res
                .status(400)
                .json({ erro: 'campoAusente', campo: erro.campo });
        } else if (erro instanceof ErroCampoInvalido) {
            return res
                .status(400)
                .json({ erro: 'campoInvalido', campo: erro.campo });
        } else {
            console.error('erro ao mapear pedido', erro);
            return res.status(400).json({ erro: 'pedidoInvalido' });
        }
    }

    // rejeitar pedidos repetidos (ou seja, de mesmo ID)
    if (await db.pedidoExiste(pedido.idPedido)) {
        return res
            .status(400)
            .json({ erro: 'pedidoJaExiste', id: pedido.idPedido });
    }

    try {
        await db.criarPedido(
            pedido.idPedido,
            pedido.valorTotal,
            pedido.dataCriacao,
            pedido.itens,
        );
    } catch (erro) {
        console.error('erro ao criar pedido:', erro);
        /* pra evitar vazar informações, não vamos expor ao usuário o tipo
           e motivo específicos do Error */
        return res.status(500).json({ erro: 'erroServidor' });
    }

    // um ID podem ter caracteres como a barra '/'. como ele vai aparecer na URL,
    // codificá-lo para evitar problemas
    return res
        .location(`/order/${encodeURIComponent(pedido.idPedido)}`)
        .status(201)
        .send();
});

const valoresOrdemPedidos = Object.values(db.OrdemPedidos);

/**
 * @openapi
 * /order/list:
 *   get:
 *     summary: Lista todos os pedidos.
 *     description: Retorna uma lista de pedidos ordenada pelo parâmetro `sort`.
 *     tags:
 *       - Pedidos
 *     parameters:
 *       - in: query
 *         name: sort
 *         required: false
 *         schema:
 *           type: string
 *           enum: [date-desc, date-asc, value-desc, value-asc]
 *         description: "Ordem de retorno dos pedidos.
 *           `date-desc` e `date-asc` ordenam por data de criação.
 *           `value-desc` e `value-asc` ordenam por valor.
 *           \n\n
 *           Se otimida, será `date-desc`."
 *         example: date-desc
 *     responses:
 *       '200':
 *         description: Lista de pedidos.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Pedido'
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "erroServidor"
 */
router.get('/list', async (req, res) => {
    // TODO: paginar de acordo com query strings
    const ordemQuery = req.query.sort;
    const ordem = valoresOrdemPedidos.includes(ordemQuery)
        ? ordemQuery
        : db.OrdemPedidos.DATA_DESC;

    let pedidos;
    try {
        pedidos = await db.obterPedidos(ordem);
    } catch (erro) {
        console.error('erro ao buscar pedidos:', erro);
        return res.status(500).json({ erro: 'erroServidor' });
    }

    return res.json(pedidos);
});

/**
 * @openapi
 * /order/{idPedido}:
 *   get:
 *     summary: Obtém um pedido pelo ID.
 *     description: Retorna um pedido.
 *     tags:
 *       - Pedidos
 *     parameters:
 *       - in: path
 *         name: idPedido
 *         required: true
 *         schema:
 *           type: string
 *         description: ID textual do pedido.
 *         example: "v10089016vdb-01"
 *     responses:
 *       '200':
 *         description: Pedido encontrado.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Pedido'
 *       '404':
 *         description: Pedido não encontrado.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "pedidoInexistente"
 */
router.get('/:idPedido', async (req, res) => {
    const idPedido = req.params.idPedido;
    if (!validarIdPedido(idPedido)) {
        // se não é válido, zero chances do pedido existir
        return res.status(404).json({ erro: 'pedidoInexistente' });
    }

    const pedido = await db.obterPedidoPorId(idPedido);
    if (pedido === null) {
        return res.status(404).json({ erro: 'pedidoInexistente' });
    }

    return res.status(200).json(pedido);
});

/**
 * @openapi
 * /order/{idPedido}:
 *   put:
 *     summary: Atualiza um pedido.
 *     description: >
 *       Atualiza os campos editáveis de um pedido (`valorTotal`, `dataCriacao` e
 *       `items`).
 *     tags:
 *       - Pedidos
 *     parameters:
 *       - in: path
 *         name: idPedido
 *         required: true
 *         schema:
 *           type: string
 *         description: ID textual do pedido a ser atualizado.
 *         example: "v10089016vdb-01"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - valorTotal
 *               - dataCriacao
 *               - items
 *             properties:
 *               valorTotal:
 *                 type: number
 *                 description: Novo valor total do pedido.
 *                 example: 512
 *               dataCriacao:
 *                 type: string
 *                 format: date-time
 *                 description: Nova data de criação.
 *                 example: "2026-01-01T11:22:33.4444444+00:00"
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - idItem
 *                     - quantidadeItem
 *                     - valorItem
 *                   properties:
 *                     idItem:
 *                       type: string
 *                       description: ID do item.
 *                       example: "4321"
 *                     quantidadeItem:
 *                       type: integer
 *                       description: Quantidade do item.
 *                       example: 5
 *                     valorItem:
 *                       type: integer
 *                       description: Valor do item.
 *                       example: 200
 *     responses:
 *       '204':
 *         description: Pedido atualizado com sucesso.
 *       '400':
 *         description: Atualização inválida (campo ausente ou inválido).
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "campoAusente"
 *                 campo:
 *                   type: string
 *                   nullable: true
 *                   example: "dataCriacao"
 *       '404':
 *         description: Pedido não encontrado.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "pedidoInexistente"
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "erroServidor"
 */
router.put('/:idPedido', async (req, res) => {
    if (!req.body) {
        return res.status(400).json({ erro: 'jsonAusente' });
    }

    const idPedido = req.params.idPedido;
    if (!validarIdPedido(idPedido)) {
        return res.status(404).json({ erro: 'pedidoInexistente' });
    }

    const existe = await db.pedidoExiste(idPedido);
    if (!existe) {
        return res.status(404).json({ erro: 'pedidoInexistente' });
    }

    let atualizacaoPedido;
    try {
        atualizacaoPedido = mapearAtualizacaoPedidoAPI(req.body);
    } catch (erro) {
        if (erro instanceof ErroCampoAusente) {
            return res
                .status(400)
                .json({ erro: 'campoAusente', campo: erro.campo });
        } else if (erro instanceof ErroCampoInvalido) {
            return res
                .status(400)
                .json({ erro: 'campoInvalido', campo: erro.campo });
        } else {
            console.error('erro ao mapear atualização do pedido', erro);
            return res.status(400).json({ erro: 'pedidoInvalido' });
        }
    }

    try {
        await db.atualizarPedidoPorId(
            idPedido,
            atualizacaoPedido.valorTotal,
            atualizacaoPedido.dataCriacao,
            atualizacaoPedido.itens,
        );
    } catch (erro) {
        console.error('erro ao atualizar pedido', erro);
        return res.status(500).json({ erro: 'erroServidor' });
    }

    return res.sendStatus(204);
});

/**
 * @openapi
 * /order/{idPedido}:
 *   delete:
 *     summary: Deleta um pedido pelo ID.
 *     description: Deleta um pedido existente. Retorna 204 se removido com sucesso.
 *     tags:
 *       - Pedidos
 *     parameters:
 *       - in: path
 *         name: idPedido
 *         required: true
 *         schema:
 *           type: string
 *         description: ID textual do pedido a ser deletado.
 *         example: "v10089016vdb-01"
 *     responses:
 *       '204':
 *         description: Pedido deletado com sucesso.
 *       '404':
 *         description: Pedido não encontrado.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "pedidoInexistente"
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 erro:
 *                   type: string
 *                   example: "erroServidor"
 */
router.delete('/:idPedido', async (req, res) => {
    const idPedido = req.params.idPedido;
    if (!validarIdPedido(idPedido)) {
        return res.status(404).json({ erro: 'pedidoInexistente' });
    }

    const existe = await db.pedidoExiste(idPedido);
    if (!existe) {
        return res.status(404).json({ erro: 'pedidoInexistente' });
    }

    try {
        await db.deletarPedidoPorId(idPedido);
    } catch (erro) {
        return res.status(500).json({ erro: 'erroServidor' });
    }

    return res.sendStatus(204);
});

export default router;
