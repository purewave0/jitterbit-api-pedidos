/** Setup e teardown executados antes e depois de todos os testes. */

import '../src/config/carregar-env.js';

import pool from '../src/db/pool.js';
import db from '../src/db/pedidos.js';

/**
 * Inicializar tabelas.
 */
export async function globalSetup() {
    await db.inicializarTabelas();
}

/**
 * Encerrar conexões com o banco de dados.
 */
export async function globalTeardown() {
    await pool.end();
}
