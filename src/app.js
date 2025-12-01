import './config/carregar-env.js'; // env tem que ser carregado antes de tudo
import express from 'express';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import db from './db/pedidos.js';
import rotasApi from './routes/api.js';

const app = express();
app.use(express.json());

try {
    await db.inicializarTabelas();
} catch (erro) {
    console.error('não foi possível inicializar as tabelas:', erro);
    process.exit(1);
}

// -- swagger --
const opcoes = {
    definition: {
        openapi: '3.1.1',
        info: {
            title: 'API de Pedidos · Desafio Jitterbit',
            version: '1.0.0',
            description:
                'API em Node.js para gerenciar pedidos, permitindo criar, ler,'
                + ' atualizar e excluir pedidos.',
            contact: {
                name: 'Willian (pw0)',
                url: 'https://github.com/purewave0/',
            },
        },
        servers: [{ url: `http://localhost:${process.env.PORTA}` }],
    },
    apis: ['./src/routes/api.js'], // rotas documentadas
};
const specs = swaggerJsdoc(opcoes);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs));

// fazer a documentação servir de página inicial
app.get('/', (req, res) => {
    return res.redirect('/docs');
});

// -- rotas API --
app.use('/order', rotasApi);

export default app;
