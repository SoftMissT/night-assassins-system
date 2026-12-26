/**
 * Respirações com transcrição tipada (fase 3). Chave = a da lista BATCH_ALL (tools/lib/formas.mjs).
 * As demais seguem a fase 2 e passam por legacyItems (texto literal em unresolved).
 */
import * as VENTO from './vento.mjs';
import * as CHAMAS from './chamas.mjs';
import * as NEVE from './neve.mjs';
import * as NEVASCA from './nevasca.mjs';
import * as PEDRA from './pedra.mjs';
import * as METAL from './metal.mjs';
import * as SANGUE from './sangue.mjs';
import * as NEVOA from './nevoa.mjs';
import * as TROVAO from './trovao.mjs';

export const TYPED = Object.freeze({
    vento: VENTO,
    chamas: CHAMAS,
    neve: NEVE,
    nevasca: NEVASCA,
    pedra: PEDRA,
    metal: METAL,
    sangue: SANGUE,
    nevoa: NEVOA,
    trovao: TROVAO,
});
