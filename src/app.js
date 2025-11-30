import env from './config/carregar-env.js'; // env tem que ser carregado antes de tudo
import express from 'express';

import db from './db/pedidos.js';

const app = express();
app.use(express.json());

try {
    await db.inicializarTabelas();
} catch (erro) {
    console.error('não foi possível inicializar as tabelas:', erro);
    process.exit(1);
}

// TODO: rotas
app.get('/', (req, res) => {
    res.json({ mensagem: 'olá, mundo!' });
});

export default app;
