/** Carregar as configurações de ambiente. Importar antes dos outros módulos. */

import dotenv from 'dotenv';

const emProducao = process.env.NODE_ENV === 'production';
dotenv.config({
    // carregar configurações distintas dependendo do ambiente. Por exemplo, um banco
    // de dados para prod, outro para teste
    path: emProducao ? '.env' : '.env.test',
});

console.log(`ambiente carregado: ${emProducao ? 'PROD' : 'TEST'}`);

export default true;
