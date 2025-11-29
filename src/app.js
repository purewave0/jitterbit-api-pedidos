import express from 'express';

const app = express();
app.use(express.json());

// TODO: rotas
app.get('/', (req, res) => {
    res.json({ mensagem: 'olá, mundo!' });
});

export default app;
