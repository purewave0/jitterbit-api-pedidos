/** Configuração do pool do banco de dados. */

import pg from 'pg';

const { Pool } = pg;

const configuracao = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
};
const emTestes = process.env.NODE_ENV === 'test';
if (emTestes) {
    // por padrão o Pool deixa conexões abertas por um tempo, causando uma demora
    // de 10 segundos entre cada suíte de testes (que aguardam o Pool fechar).
    // definir um timeout curto apenas para os testes soluciona isso
    configuracao.idleTimeoutMillis = 500;
}

const pool = new Pool(configuracao);

export default pool;
