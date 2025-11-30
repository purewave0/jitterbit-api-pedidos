/** Pedidos-exemplo a serem utilizados para testar a API. */

/** Pedido com 3 itens no formato que a API espera. */
const pedidoExemploAPI = {
    numeroPedido: 'v10089015vdb-01',
    valorTotal: 1368,
    dataCriacao: '2023-07-19T12:24:11.5299601+00:00',
    items: [
        {
            idItem: '9876',
            quantidadeItem: 5,
            valorItem: 123,
        },
        {
            idItem: '1',
            quantidadeItem: 10,
            valorItem: 456,
        },
        {
            idItem: '5432',
            quantidadeItem: 3,
            valorItem: 789,
        },
    ],
};

/**
 * Retorna uma array com `quantidade` pedidos-exemplo no formato esperado pela API.
 */
function gerarPedidosExemploAPI(quantidade) {
    const pedidos = [];

    for (let i = 0; i < quantidade; i++) {
        // o número no ID do pedido. exemplo: v*00001234*vdb-01. sempre de tamanho 8
        const componenteNumericoIdPedido = String(i).padStart(8, '0');
        // juntando o componente numérico com os demais caracteres, o id sempre
        // obedecerá o tamanho mínimo de 15 caracteres
        const idPedido = `v${componenteNumericoIdPedido}vdb-01`;

        const pedido = {
            numeroPedido: idPedido,
            valorTotal: 1368,
            dataCriacao: '2023-07-19T12:24:11.5299601+00:00',
            items: [
                {
                    idItem: '9876',
                    quantidadeItem: 5,
                    valorItem: 123,
                },
                {
                    idItem: '1',
                    quantidadeItem: 10,
                    valorItem: 456,
                },
                {
                    idItem: '5432',
                    quantidadeItem: 3,
                    valorItem: 789,
                },
            ],
        };
        pedidos.push(pedido);
    }

    // inverter para obedecer a ordem de mais recente para antigo
    return pedidos.reverse();
}

/** 20 pedidos-exemplo no formato que a API espera. */
const pedidosExemploAPI = gerarPedidosExemploAPI(20);

export default {
    pedidoExemploAPI,
    pedidosExemploAPI,
};
