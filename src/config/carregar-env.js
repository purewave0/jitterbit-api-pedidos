/** Carregar as configurações de ambiente. Importar antes dos outros módulos. */

import dotenv from 'dotenv';

const emTestes = process.env.NODE_ENV === 'test';
dotenv.config({
    // carregar configurações distintas dependendo do ambiente. Por exemplo, um banco
    // de dados para desenvolvimento, outro para teste
    path: emTestes ? '.env.test' : '.env',
    quiet: true, // vamos printar a informação do env nós mesmos
});

console.log(`ambiente carregado: ${emTestes ? 'TEST' : 'DEV'}`);

export default true;
