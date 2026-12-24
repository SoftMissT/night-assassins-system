import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    autoCritFrom,
    autoFailTest,
    confusionActive,
    defenseWithoutBonus,
    expiringAtTurnStart,
    healingReceived,
    isVulnerable,
    movementAfterStatuses,
    removedByDamage,
    statusBlock,
    statusModifiers,
    targetRollFlags,
} from '../module/core/status-rules.mjs';

const total = (ids, opts) => statusModifiers(ids, opts).total;

test('modificadores por canal: Desorientado, Tontura, Encorajado, defesas', () => {
    assert.equal(total(['desorientado'], { channel: 'acerto' }), -2);
    assert.equal(total(['tontura', 'encorajado'], { channel: 'acerto' }), 0);
    assert.equal(total(['encorajado'], { channel: 'esquiva' }), 1);
    assert.equal(total(['encorajado'], { channel: 'bloqueio' }), 0);
    assert.equal(
        total(['desequilibrado', 'flanqueado', 'diminuicao_defesas'], { channel: 'bloqueio' }),
        -6
    );
    assert.equal(total(['desorientado'], { channel: 'bloqueio' }), 0);
});

test('Cegueira: Total substitui a Parcial e entra uma vez só por rolagem', () => {
    assert.equal(total(['cegueira_parcial'], { channel: 'acerto', attrId: 'dex' }), -2);
    assert.equal(
        total(['cegueira_parcial', 'cegueira_total'], { channel: 'acerto', attrId: 'dex' }),
        -5
    );
    assert.equal(total(['cegueira_total'], { attrId: 'dex' }), -5);
    assert.equal(total(['cegueira_total'], { attrId: 'vit' }), 0);
});

test('Fratura: -2 em teste de FOR, não na rolagem de acerto', () => {
    assert.equal(total(['fratura'], { attrId: 'for' }), -2);
    assert.equal(total(['fratura'], { attrId: 'for', channel: 'acerto' }), 0);
});

test('Derrubado: -2 só corpo a corpo; alcance desconhecido vira aviso', () => {
    assert.equal(total(['derrubado'], { channel: 'acerto', melee: true }), -2);
    assert.equal(total(['derrubado'], { channel: 'acerto', melee: false }), 0);
    const unknown = statusModifiers(['derrubado'], { channel: 'acerto' });
    assert.equal(unknown.total, 0);
    assert.equal(unknown.notes.length, 1);
});

test('Desnorteado tira os bônus da Defesa; Paralisia falha FOR/DEX fora de defesa e ataque', () => {
    assert.equal(defenseWithoutBonus(['desnorteado'], 'esquiva'), true);
    assert.equal(defenseWithoutBonus(['desnorteado'], 'acerto'), false);
    assert.equal(autoFailTest(['paralisado'], { attrId: 'dex' }), true);
    assert.equal(autoFailTest(['paralisado'], { attrId: 'dex', channel: 'esquiva' }), false);
    assert.equal(autoFailTest(['paralisado'], { attrId: 'vit' }), false);
});

test('travas: Atordoado perde o turno mas ainda se defende; Sonhando e Inconsciente não', () => {
    const st = new Set(['atordoado']);
    for (const kind of ['agir', 'ataque', 'tecnica', 'manobra', 'movimento', 'item', 'habilidade'])
        assert.match(statusBlock(st, kind), /Atordoado/);
    for (const kind of ['esquiva', 'bloqueio', 'pdr']) assert.equal(statusBlock(st, kind), null);
    assert.match(statusBlock(['suprimido'], 'ataque'), /Suprimido/);
    assert.match(statusBlock(['sonhando'], 'esquiva'), /Sonhando/);
    assert.match(statusBlock(['inconsciente'], 'bloqueio'), /Inconsciente/);
});

test('travas específicas: Silenciado, Restrição, sem Reação, Supressão de Kekkijutsu', () => {
    assert.match(statusBlock(['silenciado'], 'tecnica'), /Silenciado/);
    assert.equal(statusBlock(['silenciado'], 'ataque'), null);
    assert.match(statusBlock(['restricao'], 'movimento'), /Restrição/);
    for (const id of ['desorientado', 'desnorteado', 'distraido', 'frenesi']) {
        assert.ok(statusBlock([id], 'reacao'), id);
        assert.equal(statusBlock([id], 'esquiva'), null, id);
    }
    assert.ok(statusBlock(['supressao_kekkijutsu'], 'kekkijutsu'));
    assert.equal(statusBlock(['colapso'], 'agir'), null);
});

test('Exaustão deriva travas do nível: 3 sem Movimento, 7 perde o turno', () => {
    assert.equal(statusBlock([], 'movimento', { exhaustion: 2 }), null);
    assert.match(statusBlock([], 'movimento', { exhaustion: 3 }), /Enraizamento/);
    assert.equal(statusBlock([], 'ataque', { exhaustion: 6 }), null);
    assert.match(statusBlock([], 'ataque', { exhaustion: 7 }), /Atordoamento/);
    assert.equal(statusBlock([], 'esquiva', { exhaustion: 7 }), null);
    assert.equal(statusBlock([], 'pdr', { exhaustion: 7 }), null);
});

test('lado do alvo: Vantagem e Desvantagem com o nome do status', () => {
    assert.deepEqual(targetRollFlags(['paralisado', 'distraido', 'flanqueado']).advantageFrom, [
        'Paralisado',
        'Distraído',
        'Flanqueado',
    ]);
    assert.equal(targetRollFlags(['derrubado'], { melee: true }).advantage, true);
    assert.equal(targetRollFlags(['derrubado'], { melee: false }).disadvantage, true);
    const unknown = targetRollFlags(['derrubado']);
    assert.equal(unknown.advantage || unknown.disadvantage, false);
    assert.equal(unknown.notes.length, 1);
});

test('crítico automático só corpo a corpo contra Paralisado ou Sonhando', () => {
    assert.equal(autoCritFrom(['paralisado'], { melee: true }), 'Paralisado');
    assert.equal(autoCritFrom(['sonhando'], { melee: true }), 'Sonhando');
    assert.equal(autoCritFrom(['paralisado'], { melee: false }), null);
    assert.equal(autoCritFrom(['paralisado']), null);
});

test('Vulnerável: status ou Exaustão 6 em diante', () => {
    assert.equal(isVulnerable(['vulneravel']), true);
    assert.equal(isVulnerable([], 5), false);
    assert.equal(isVulnerable([], 6), true);
});

test('dano remove Distraído e Sonhando; Confuso só por dano não Mental; Congelante apaga chamas', () => {
    assert.deepEqual(removedByDamage(['distraido', 'sonhando'], ['cortante']), [
        'distraido',
        'sonhando',
    ]);
    assert.deepEqual(removedByDamage(['confuso'], ['mental']), []);
    assert.deepEqual(removedByDamage(['confuso'], ['cortante']), ['confuso']);
    assert.deepEqual(removedByDamage(['em_chamas'], ['congelante']), ['em_chamas']);
    assert.deepEqual(removedByDamage(['em_chamas'], ['fogo']), []);
});

test('cura: supressão zera, Corrupção divide uma vez, Regeneração Suprimida só no Oni', () => {
    assert.equal(healingReceived(9, ['supressao_cura']).amount, 0);
    assert.equal(healingReceived(9, ['corrupcao']).amount, 4);
    assert.equal(
        healingReceived(9, ['corrupcao', 'regeneracao_suprimida'], { oni: true }).amount,
        4
    );
    assert.equal(healingReceived(9, ['regeneracao_suprimida']).amount, 9);
    assert.equal(healingReceived(9, [], { oni: true, exhaustion: 8 }).amount, 0);
    assert.equal(healingReceived(9, []).amount, 9);
});

test('início do turno: expiram Desequilibrado, Distraído e Desnorteado', () => {
    assert.deepEqual(expiringAtTurnStart(['distraido', 'desequilibrado', 'desorientado']), [
        'desequilibrado',
        'distraido',
    ]);
    assert.equal(confusionActive(['confuso']), true);
    assert.equal(confusionActive(['confuso', 'encorajado']), false);
});

test('deslocamento: Restrição e Exaustão 3 zeram; Fratura metade; Hipotermia -3 m com piso 1,5', () => {
    assert.equal(movementAfterStatuses(9, []), 9);
    assert.equal(movementAfterStatuses(9, ['restricao']), 0);
    assert.equal(movementAfterStatuses(9, [], { exhaustion: 3 }), 0);
    assert.equal(movementAfterStatuses(9, ['fratura']), 4.5);
    assert.equal(movementAfterStatuses(9, ['hipotermia']), 6);
    assert.equal(movementAfterStatuses(9, ['fratura', 'hipotermia']), 1.5);
});
