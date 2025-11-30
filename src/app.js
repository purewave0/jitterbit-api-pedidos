import './config/carregar-env.js'; // env tem que ser carregado antes de tudo
import express from 'express';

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

app.use('/order', rotasApi);

export default app;
