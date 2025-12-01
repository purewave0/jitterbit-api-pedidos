/** Erros que podem ser lançados ao processar campos JSON. */

/**
 * Um campo obrigatório do JSON está ausente.
 * @param {string} campoAusente - O nome do campo que está ausente.
 * @extends Error
 */
export class ErroCampoAusente extends Error {
    constructor(campoAusente) {
        super(`${campoAusente} está ausente`);
        this.name = 'ErroCampoAusente';
        /**
         * O nome do campo que está ausente.
         * @type {string}
         */
        this.campo = campoAusente;
    }
}

/**
 * Um campo do JSON está com valor inválido.
 * @param {string} campoInvalido - O nome do campo que está inválido.
 * @extends Error
 */
export class ErroCampoInvalido extends Error {
    constructor(campoInvalido) {
        super(`${campoInvalido} está inválido`);
        this.name = 'ErroCampoInvalido';
        /**
         * O nome do campo que está com valor inválido.
         * @type {string}
         */
        this.campo = campoInvalido;
    }
}
