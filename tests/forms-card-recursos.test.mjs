/**
 * Linha de recurso no cartão da Forma tipada (F): o delta sai sempre com sinal ("Energia (+1)", "Gotas (-2)").
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { linhaDeRecurso } from '../module/core/forms-exec.mjs';

test('ganho sai com sinal de mais, perda com menos, zero sem sinal', () => {
    assert.equal(linhaDeRecurso({ name: 'Energia', delta: 1 }), 'Energia (+1)');
    assert.equal(linhaDeRecurso({ name: 'Gotas de Vida', delta: -2 }), 'Gotas de Vida (-2)');
    assert.equal(linhaDeRecurso({ name: 'Congelar', delta: 0 }), 'Congelar (0)');
});
