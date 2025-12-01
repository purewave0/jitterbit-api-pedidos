/** Pedidos-exemplo a serem utilizados para testar funções do banco de dados. */

/** Pedido com 3 itens. */
const pedidoExemplo = {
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

/**
 * Retorna uma array com `quantidade` pedidos-exemplo, do mais recente ao mais antigo.
 * Haverá um intervalo de 1 minuto entre a data de criação de cada pedido.
 */
function gerarPedidosExemplo(quantidade) {
    const UM_MIN_EM_MILISSEGUNDOS = 1 * 60 * 1000;
    const dataInicial = new Date('2025-11-29T11:22:34.567Z');
    const pedidos = [];

    for (let i = 0; i < quantidade; i++) {
        const pedido = {
            idPedido: String(i),
            valorTotal: 1368 + i,
            dataCriacao: new Date(
                dataInicial.getTime() + UM_MIN_EM_MILISSEGUNDOS * i,
            ),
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
        pedidos.push(pedido);
    }

    // inverter para obedecer a ordem de mais recente para antigo
    return pedidos.reverse();
}

/** 20 pedidos-exemplo. */
const pedidosExemplo = gerarPedidosExemplo(20);

export default {
    pedidoExemplo,
    pedidosExemplo,
};
