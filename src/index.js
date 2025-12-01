import app from './app.js';

const PORTA = process.env.PORTA || 3000;

app.listen(PORTA, () => {
    const url = `http://localhost:${PORTA}`;
    console.log(
        `rodando na porta ${PORTA}.`,
        `\n- documentação em ${url}/docs`,
        `\n- raíz da API em ${url}/order. veja rotas na documentação`,
    );
});
