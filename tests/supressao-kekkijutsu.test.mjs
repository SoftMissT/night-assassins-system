/**
 * Supressão de Kekkijutsu (decisão 2 da rodada 3, Tipos de Status.md:445-447): padrão = até o fim do turno de combate em
 * que foi aplicada (contador 0, sai no próximo fim de turno de combate); Eclipse = fim do próximo turno do alvo (1);
 * NR4 com falha no FDV = dois turnos (2). Valores calculados à mão a partir dessas regras.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    duracaoSupressaoKekkijutsu,
    expiraSupressaoPadrao,
    timersAtTurnEnd,
} from '../module/core/status-rules.mjs';

const SUP = 'supressao_kekkijutsu';

test('padrão: sem flag de duração, o contador é 0 (até o fim do turno de combate da aplicação)', () => {
    assert.equal(duracaoSupressaoKekkijutsu(undefined), 0);
    assert.equal(duracaoSupressaoKekkijutsu(''), 0);
});

test('Eclipse: flag "alvo-1" = 1 (fim do próximo turno do alvo); "alvo-2" = 2 (NR4)', () => {
    assert.equal(duracaoSupressaoKekkijutsu('alvo-1'), 1);
    assert.equal(duracaoSupressaoKekkijutsu('alvo-2'), 2);
});

test('fim do turno do afetado NÃO encerra a supressão padrão (contador 0 fica)', () => {
    const r = timersAtTurnEnd({ [SUP]: 0 }, [SUP]);
    assert.deepEqual(r.expired, []);
    assert.deepEqual(r.next, { [SUP]: 0 });
});

test('Eclipse (contador 1) sai no fim do turno do afetado', () => {
    const r = timersAtTurnEnd({ [SUP]: 1 }, [SUP]);
    assert.deepEqual(r.expired, [SUP]);
    assert.deepEqual(r.next, {});
});

test('Eclipse NR4 (contador 2) passa a 1 no primeiro fim de turno e sai no segundo', () => {
    const primeiro = timersAtTurnEnd({ [SUP]: 2 }, [SUP]);
    assert.deepEqual(primeiro.next, { [SUP]: 1 });
    assert.deepEqual(primeiro.expired, []);
    const segundo = timersAtTurnEnd(primeiro.next, [SUP]);
    assert.deepEqual(segundo.expired, [SUP]);
});

test('expiraSupressaoPadrao só vale para o contador 0 com o status ativo', () => {
    assert.equal(expiraSupressaoPadrao({ [SUP]: 0 }, [SUP]), true);
    assert.equal(expiraSupressaoPadrao({ [SUP]: 1 }, [SUP]), false, 'Eclipse não sai no fim de turno de combate');
    assert.equal(expiraSupressaoPadrao({ [SUP]: 0 }, []), false, 'sem o status ativo, nada a encerrar');
    assert.equal(expiraSupressaoPadrao({}, [SUP]), false);
});
