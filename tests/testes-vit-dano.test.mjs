import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    MENTAL,
    VIT_STATUS_TYPES,
    cdVitFromText,
    damageTestPlan,
    halveSonoro,
    sonoroCd,
} from '../module/core/damage-tests.mjs';
import { buildDamageCard, readDamageCard, validateDamageRequest, relayLedgerKey } from '../module/core/damage-relay.mjs';
import { statusBlock, expiringAtTurnStart, TURN_START_EXPIRY } from '../module/core/status-rules.mjs';

// Tipos de Dano.md:95-116 (Fogo, Congelante, Colapso, Elétrico, Venenoso, Impacto) e :108 (Mental). A CD é sempre da
// fonte: sem CD não há teste e não há status (Tipos de Dano:87).

test('CD de VIT só vem do texto da fonte; sem CD escrita, é null', () => {
    assert.equal(cdVitFromText('Teste de VIT CD 14: falha = Em Chamas.'), 14);
    assert.equal(cdVitFromText('**VIT (CD 12)** para não sofrer Hipotermia'), 12);
    assert.equal(cdVitFromText('Causa Fogo e algum calor.'), null);
    assert.equal(cdVitFromText('Teste de SAB CD 10'), null, 'CD de outro atributo não serve');
});

test('plano de Fogo: VIT com a CD da fonte; status Em Chamas na falha', () => {
    const plan = damageTestPlan(['fogo'], { amount: 8, cd: 14 });
    assert.deepEqual(plan, [{ tipo: 'fogo', kind: 'vit', label: 'Fogo', cd: 14, status: 'em_chamas', manual: '' }]);
});

test('sem CD da fonte: o teste fica sem CD (null), nada é inventado', () => {
    const [p] = damageTestPlan(['congelante'], { amount: 5, cd: null });
    assert.equal(p.kind, 'vit');
    assert.equal(p.cd, null);
    assert.equal(p.status, VIT_STATUS_TYPES.congelante.status);
});

test('Colapso e Congelante aplicam os status da fonte; Elétrico tira a Reação', () => {
    assert.equal(damageTestPlan(['colapso'], { amount: 3, cd: 15 })[0].status, 'colapso');
    assert.equal(damageTestPlan(['congelante'], { amount: 3, cd: 12 })[0].status, 'hipotermia');
    assert.equal(damageTestPlan(['eletrico'], { amount: 3, cd: 12 })[0].status, 'sem_reacao');
});

test('Impacto: a falha deixa o atacante escolher Atordoado ou Derrubado', () => {
    const [p] = damageTestPlan(['impacto'], { amount: 4, cd: 13 });
    assert.equal(p.kind, 'choice');
    assert.deepEqual(p.choice, ['atordoado', 'derrubado']);
});

test('Venenoso: VIT, mas o status é o que a fonte indica (sem escolha automática)', () => {
    const [p] = damageTestPlan(['venenoso'], { amount: 4, cd: 12 });
    assert.equal(p.status, null);
    assert.match(p.manual, /Sangramento, Hemorragia ou Envenenamento/);
});

test('Mental não tem VIT na fonte: só o limiar INT × 3, e o dano precisa passar dele', () => {
    assert.equal(MENTAL.limiarPor, 3);
    assert.deepEqual(damageTestPlan(['mental'], { amount: 12, intAlvo: 4 }), [], 'limiar 12: não supera');
    const [p] = damageTestPlan(['mental'], { amount: 13, intAlvo: 4 });
    assert.equal(p.kind, 'limiar');
    assert.equal(p.limiar, 12);
    assert.deepEqual(p.choice, ['atordoado', 'confuso']);
});

test('dano contínuo (tick) e dano zero não rolam teste', () => {
    assert.deepEqual(damageTestPlan(['fogo'], { amount: 5, cd: 12, tick: true }), []);
    assert.deepEqual(damageTestPlan(['fogo'], { amount: 0, cd: 12 }), []);
});

test('tipo sem teste (cortante) não gera passo', () => {
    assert.deepEqual(damageTestPlan(['cortante', 'perfurante'], { amount: 9, cd: 12 }), []);
});

test('Sonoro: sucesso reduz só a parte sonora à metade (arredonda para baixo); falha não muda nada', () => {
    const comps = [
        { amount: 9, types: ['sonoro'] },
        { amount: 6, types: ['cortante'] },
    ];
    assert.deepEqual(halveSonoro(comps, true), [
        { amount: 4, types: ['sonoro'] },
        { amount: 6, types: ['cortante'] },
    ]);
    assert.equal(halveSonoro(comps, false), comps);
});

test('CD do Sonoro = 10 + DEX + FDV do causador', () => {
    assert.equal(sonoroCd(3, 4), 17);
    assert.equal(sonoroCd(0, 0), 10);
});

test('o card guarda a CD da fonte e a do Sonoro; o relay as lê de volta', () => {
    const card = buildDamageCard({ total: 10, parts: [{ amount: 10, types: ['fogo'] }], cd: 14, sonoroCd: 17 });
    assert.equal(card.damage.cd, 14);
    assert.equal(card.damage.sonoroCd, 17);
    assert.equal(card.half.cd, 14);
    const lido = readDamageCard(card);
    assert.equal(lido.damage.cd, 14);
    assert.equal(lido.damage.sonoroCd, 17);
});

test('CD inválida no card (fora de 1..40 ou texto) vira null, não passa adiante', () => {
    const card = buildDamageCard({ total: 4, parts: [{ amount: 4, types: ['fogo'] }] });
    card.damage.cd = 999;
    card.damage.sonoroCd = 'x';
    const lido = readDamageCard(card);
    // Sem CD válida o campo some do card lido (forma de card sem CD), o que equivale a null para quem consome.
    assert.equal(lido.damage.cd ?? null, null);
    assert.equal(lido.damage.sonoroCd ?? null, null);
});

test('o plano do relay leva a CD para o aplicador', () => {
    const card = buildDamageCard({ total: 6, parts: [{ amount: 6, types: ['colapso'] }], cd: 15 });
    const verdict = validateDamageRequest({
        request: { type: 'damage-request', id: 'abcdefgh12', kind: 'damage', messageId: 'msg12345', targetUuid: 'Actor.abcdefghij' },
        senderId: 'jogador1',
        relayEnabled: true,
        message: { id: 'msg12345', authorId: 'jogador1', card },
        target: { type: 'slayer', onScene: true, key: 'Actor.abcdefghij' },
        ledger: {},
    });
    assert.equal(verdict.ok, true);
    assert.equal(verdict.plan.cd, 15);
    assert.equal(verdict.plan.sonoroCd, null);
    assert.equal(relayLedgerKey('msg12345', 'dano', 'Actor.abcdefghij').startsWith('msg12345|'), true);
});

test('Sem Reação (Elétrico): bloqueia Reação e some no início do próximo turno do alvo', () => {
    const set = new Set(['sem_reacao']);
    assert.match(statusBlock(set, 'reacao') ?? '', /Sem Reação/);
    assert.equal(statusBlock(set, 'ataque'), null, 'só Reação');
    assert.ok(TURN_START_EXPIRY.includes('sem_reacao'));
    assert.deepEqual(expiringAtTurnStart(set), ['sem_reacao']);
});
