/** Endpoints da API para gerenciar pedidos. */

import express from 'express';

import db from '../db/pedidos.js';

const router = express.Router();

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
 * Retornar uma resposta HTTP de erro devido a um campo do JSON recebido.
 *
 * @param {express.Response} res - O objeto de resposta.
 * @param {string} tipoErro - Código descrevendo que erro ocorreu (campo ausente,
 *     inválido, etc)
 * @param {string} nomeCampo - Nome do campo que causou o erro.
 * @returns {express.Response}
 */
function erroCampo(res, tipoErro, nomeCampo) {
    return res.status(400).json({ erro: tipoErro, campo: nomeCampo });
}

router.post('/', async (req, res) => {
    if (!req.body) {
        return res.status(400).json({ erro: 'json_faltando' });
    }
    const idPedidoBruto = req.body.numeroPedido;
    if (idPedidoBruto === undefined) {
        return erroCampo(res, 'campo_faltando', 'numeroPedido');
    }
    const idPedido = String(idPedidoBruto);
    if (!validarIdPedido(idPedido)) {
        return erroCampo(res, 'campo_invalido', 'numeroPedido');
    }

    const valorTotalBruto = req.body.valorTotal;
    if (valorTotalBruto === undefined) {
        return erroCampo(res, 'campo_faltando', 'valorTotal');
    }
    const valorTotal = Number(valorTotalBruto);
    if (isNaN(valorTotal) || valorTotal < 0) {
        return erroCampo(res, 'campo_invalido', 'valorTotal');
    }

    let dataCriacaoBruta = req.body.dataCriacao;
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
            return erroCampo(res, 'campo_invalido', 'dataCriacao');
        }
    }

    const itensBruto = req.body.items;
    if (itensBruto === undefined) {
        return erroCampo(res, 'campo_faltando', 'items');
    }
    // TODO: extrair para uma função de validar itens de pedido?
    if (!Array.isArray(itensBruto)) {
        return erroCampo(res, 'campo_invalido', 'items');
    }
    for (const [indice, item] of itensBruto.entries()) {
        const idItemBruto = item.idItem;
        if (idItemBruto === undefined) {
            return erroCampo(res, 'campo_faltando', `items[${indice}].idItem`);
        }
        // o idItem é recebido como String. validá-lo como número
        const idItem = Number(idItemBruto);
        if (!Number.isInteger(idItem) || idItem < 0) {
            return erroCampo(res, 'campo_invalido', `items[${indice}].idItem`);
        }

        const quantidadeBruto = item.quantidadeItem;
        if (quantidadeBruto === undefined) {
            return erroCampo(
                res,
                'campo_faltando',
                `items[${indice}].quantidadeItem`,
            );
        }
        const quantidade = Number(quantidadeBruto);
        if (!Number.isInteger(quantidade) || quantidade < 1) {
            return erroCampo(
                res,
                'campo_invalido',
                `items[${indice}].quantidadeItem`,
            );
        }

        const valorBruto = item.valorItem;
        if (valorBruto === undefined) {
            return erroCampo(
                res,
                'campo_faltando',
                `items[${indice}].valorItem`,
            );
        }
        const valor = Number(valorBruto);
        if (isNaN(valor) || valor <= 0) {
            return erroCampo(
                res,
                'campo_invalido',
                `items[${indice}].valorItem`,
            );
        }
    }

    const itens = itensBruto.map((item) => {
        return {
            idItem: item.idItem,
            quantidade: item.quantidadeItem,
            valor: item.valorItem,
        };
    });

    // rejeitar pedidos repetidos (ou seja, de mesmo ID)
    if (await db.pedidoExiste(idPedido)) {
        return res.status(400).json({ erro: 'pedido_ja_existe', id: idPedido });
    }

    try {
        await db.criarPedido(idPedido, valorTotal, dataCriacao, itens);
    } catch (erro) {
        console.error('erro ao criar pedido:', erro);
        /* pra evitar vazar informações, não vamos expor ao usuário o tipo
           e motivo específicos do Error */
        return res.status(500).json({ erro: 'erro_servidor' });
    }

    // TODO: além de definir o Location, retornar também o pedido recém-criado em JSON?

    // um ID podem ter caracteres como a barra '/'. como ele vai aparecer na URL,
    // codificá-lo para evitar problemas
    return res
        .location(`/order/${encodeURIComponent(idPedido)}`)
        .status(201)
        .send();
});

router.get('/list', async (req, res) => {
    // TODO: ordenar e paginar de acordo com query strings
    let pedidos;
    try {
        pedidos = await db.obterPedidos();
    } catch (erro) {
        console.error('erro ao buscar pedidos:', erro);
        return res.status(500).json({ erro: 'erro_servidor' });
    }

    return res.json(pedidos);
});

router.get('/:idPedido', async (req, res) => {
    const idPedido = req.params.idPedido;
    if (!validarIdPedido(idPedido)) {
        // se não é válido, zero chances do pedido existir
        return res.status(404).json({ erro: 'pedido_inexistente' });
    }

    const pedido = await db.obterPedidoPorId(idPedido);
    if (pedido === null) {
        return res.status(404).json({ erro: 'pedido_inexistente' });
    }

    return res.status(200).json(pedido);
});

router.put('/:idPedido', async (req, res) => {
    if (!req.body) {
        return res.status(400).json({ erro: 'json_faltando' });
    }

    const idPedido = req.params.idPedido;
    if (!validarIdPedido(idPedido)) {
        return res.status(404).json({ erro: 'pedido_inexistente' });
    }

    const existe = await db.pedidoExiste(idPedido);
    if (!existe) {
        return res.status(404).json({ erro: 'pedido_inexistente' });
    }

    const valorTotalBruto = req.body.valorTotal;
    if (valorTotalBruto === undefined) {
        return erroCampo(res, 'campo_faltando', 'valorTotal');
    }
    const valorTotal = Number(valorTotalBruto);
    if (isNaN(valorTotal)) {
        return erroCampo(res, 'campo_invalido', 'valorTotal');
    }

    const dataCriacaoBruta = req.body.dataCriacao;
    if (dataCriacaoBruta === undefined) {
        // ao atualizar o pedido, todos os campos modificáveis são obrigatórios.
        // a dataCriacao é modificável, então aqui ela é obrigatória (diferentemente
        // da criação de pedidos, onde ela é opcional)
        return erroCampo(res, 'campo_faltando', 'dataCriacao');
    }
    const dataCriacao = new Date(dataCriacaoBruta);
    const enviouDataValida = !isNaN(dataCriacao);
    if (!enviouDataValida) {
        return erroCampo(res, 'campo_invalido', 'dataCriacao');
    }

    const itensBruto = req.body.items;
    if (itensBruto === undefined) {
        return erroCampo(res, 'campo_faltando', 'items');
    }
    if (!Array.isArray(itensBruto)) {
        return erroCampo(res, 'campo_invalido', 'items');
    }
    for (const [indice, item] of itensBruto.entries()) {
        const idItemBruto = item.idItem;
        if (idItemBruto === undefined) {
            return erroCampo(res, 'campo_faltando', `items[${indice}].idItem`);
        }
        const idItem = Number(idItemBruto);
        if (!Number.isInteger(idItem) || idItem < 0) {
            return erroCampo(res, 'campo_invalido', `items[${indice}].idItem`);
        }

        const quantidadeBruto = item.quantidadeItem;
        if (quantidadeBruto === undefined) {
            return erroCampo(
                res,
                'campo_faltando',
                `items[${indice}].quantidadeItem`,
            );
        }
        const quantidade = Number(quantidadeBruto);
        if (!Number.isInteger(quantidade) || quantidade < 1) {
            return erroCampo(
                res,
                'campo_invalido',
                `items[${indice}].quantidadeItem`,
            );
        }

        const valorBruto = item.valorItem;
        if (valorBruto === undefined) {
            return erroCampo(
                res,
                'campo_faltando',
                `items[${indice}].valorItem`,
            );
        }
        const valor = Number(valorBruto);
        if (isNaN(valor) || valor <= 0) {
            return erroCampo(
                res,
                'campo_invalido',
                `items[${indice}].valorItem`,
            );
        }
    }

    const itens = itensBruto.map((item) => {
        return {
            idItem: item.idItem,
            quantidade: item.quantidadeItem,
            valor: item.valorItem,
        };
    });

    try {
        await db.atualizarPedidoPorId(idPedido, valorTotal, dataCriacao, itens);
    } catch (erro) {
        return res.status(500).json({ erro: 'erro_servidor' });
    }

    return res.sendStatus(204);
});

router.delete('/:idPedido', async (req, res) => {
    const idPedido = req.params.idPedido;
    if (!validarIdPedido(idPedido)) {
        return res.status(404).json({ erro: 'pedido_inexistente' });
    }

    const existe = await db.pedidoExiste(idPedido);
    if (!existe) {
        return res.status(404).json({ erro: 'pedido_inexistente' });
    }

    try {
        await db.deletarPedidoPorId(idPedido);
    } catch (erro) {
        return res.status(500).json({ erro: 'erro_servidor' });
    }

    return res.sendStatus(204);
});

export default router;
