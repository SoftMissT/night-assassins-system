import test from 'node:test';
import assert from 'node:assert/strict';
import { fireHook, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { addTick, isOpenTick, ticksNext } from '../module/core/status-ticks.mjs';
import {
    acertoStatusTotal,
    acidCorrodeRd,
    autoFailTest,
    expiringAtTurnEnd,
    statusModifiers,
    expiringAtTurnStart,
    targetRollFlags,
    untestedDamageLabels,
    vulnerableScale,
} from '../module/core/status-rules.mjs';

// Status com efeito ligado ao fluxo de combate (combat-actions.mjs), rodados com os stubs de Foundry.
// Cada teste cita a linha da fonte em plans/docs-sistema/06 - Status e Condições/Tipos de Status.md (Status:N).
const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const hit = (actor, amount, types, opts = {}) =>
    actions.applyToActor(actor, amount, false, types, { components: [{ amount, types }], ...opts });
const pdv = (a) => a.system.resources.pdv.value;

/** Combate mínimo: troca de vez como o Foundry dispara combatTurnChange (mesma forma dos outros testes). */
function combatOf(...actors) {
    const byId = new Map(actors.map((a) => [`c-${a.uuid}`, { actor: a, id: `c-${a.uuid}` }]));
    return {
        combatants: { get: (id) => byId.get(id), map: (f) => [...byId.values()].map(f) },
        turns: actors.map((a) => ({ actor: a, id: `c-${a.uuid}` })),
        combatant: null,
        round: 1,
        setCurrent(a) {
            this.combatant = { actor: a, id: `c-${a.uuid}` };
            return this;
        },
    };
}
async function passTurn(combat, from, to) {
    const fromIndex = combat.turns.findIndex((t) => t.actor === from);
    const toIndex = combat.turns.findIndex((t) => t.actor === to);
    const round = combat.round;
    const nextRound = toIndex > fromIndex ? round : round + 1;
    combat.round = nextRound;
    combat.setCurrent(to);
    await fireHook(
        'combatTurnChange',
        combat,
        { round, turn: fromIndex, combatantId: `c-${from.uuid}` },
        { round: nextRound, turn: toIndex, combatantId: `c-${to.uuid}` }
    );
}

/* ---------------------------------------------------- Regras puras ---------------------------------------------------- */

test('Corroído e Em Chamas: duração aberta não gasta turnos e o empilhamento não a encurta (Status:74-82, 84-92)', () => {
    const acid = addTick([], 'corroido', { formula: '1d4', turns: null });
    assert.equal(isOpenTick(acid[0]), true);
    const stacked = addTick(acid, 'corroido', { formula: '1d4', turns: null });
    assert.deepEqual(stacked, [{ id: 'corroido', formula: '1d4 + 1d4', turns: null, source: '' }]);
    assert.deepEqual(ticksNext(stacked), stacked);
    // Duração finita continua contando como antes.
    assert.deepEqual(ticksNext([{ id: 'sangramento', formula: '1d4', turns: 2 }]), [
        { id: 'sangramento', formula: '1d4', turns: 1 },
    ]);
});

test('Desorientado sai no fim do turno do afetado; Desequilibrado, Distraído e Desnorteado no início (Status:318-328, 343-348)', () => {
    assert.deepEqual(expiringAtTurnEnd(['desorientado', 'distraido']), ['desorientado']);
    assert.deepEqual(expiringAtTurnStart(['desorientado', 'desequilibrado', 'desnorteado']), [
        'desequilibrado',
        'desnorteado',
    ]);
});

test('Penalidades de Acerto: Cegueira Total com DEX conta uma vez; Desorientado é −2 (Status:307-328, 383-385)', () => {
    assert.equal(statusModifiers(['cegueira_total'], { channel: 'acerto', attrId: 'dex' }).total, -5);
    assert.equal(statusModifiers(['desorientado'], { channel: 'acerto' }).total, -2);
    assert.equal(statusModifiers(['cegueira_total'], { channel: 'esquiva', attrId: 'dex' }).total, -5);
});

test('Vulnerável e Exaustão 6 dobram o dano; sem eles, ×1 (Status:151-153, 510)', () => {
    assert.equal(vulnerableScale(['vulneravel']), 2);
    assert.equal(vulnerableScale([], 6), 2);
    assert.equal(vulnerableScale([], 5), 1);
});

test('Ácido corrói 1 de RD por acerto, até 0 (Tipos de Dano:90)', () => {
    assert.deepEqual(acidCorrodeRd({ amount: 2, turns: 2, types: [], source: 'x' }), {
        amount: 1,
        turns: 2,
        types: [],
        source: 'x',
    });
    assert.equal(acidCorrodeRd({ amount: 1 }).amount, 0);
    assert.equal(acidCorrodeRd({ amount: 0 }), null);
    assert.equal(acidCorrodeRd(undefined), null);
});

test('Tipos que dependem de teste ou escolha do atacante não aplicam status sozinhos (Tipos de Dano:98-123)', () => {
    assert.deepEqual(untestedDamageLabels(['cortante']), []);
    assert.equal(untestedDamageLabels(['fogo', 'impacto']).length, 2);
    assert.match(untestedDamageLabels(['fogo'])[0], /Em Chamas/);
});

/* ---------------------------------------------------- Bloqueios (Y1, Y5, Y7) ---------------------------------------------------- */

test('Atordoado perde o turno: bloqueia ataque, Forma e Movimento, mas não Esquiva (Status:205-207)', () => {
    reset();
    const a = makeActor({ statuses: ['atordoado'] });
    assert.equal(actions.blockedByDeath(a, 'ataque'), true);
    assert.match(log.warns.at(-1), /Atordoado: não pode atacar/);
    assert.equal(actions.blockedByDeath(a, 'tecnica'), true);
    assert.equal(actions.blockedByDeath(a, 'movimento'), true);
    assert.equal(actions.blockedByDeath(a, 'esquiva'), false);
});

test('Silenciado bloqueia só Respiração/Forma; Restrição bloqueia só Movimento (Status:431-435, 157-159)', () => {
    reset();
    const s = makeActor({ statuses: ['silenciado'] });
    assert.equal(actions.blockedByDeath(s, 'tecnica'), true);
    assert.equal(actions.blockedByDeath(s, 'ataque'), false);
    const r = makeActor({ statuses: ['restricao'] });
    assert.equal(actions.blockedByDeath(r, 'movimento'), true);
    assert.equal(actions.blockedByDeath(r, 'ataque'), false);
});

test('Paralisado não bloqueia ação: a fonte dá penalidades de teste, não perda de turno (Status:209-220)', () => {
    reset();
    const p = makeActor({ statuses: ['paralisado'] });
    assert.equal(actions.blockedByDeath(p, 'ataque'), false);
    assert.equal(actions.blockedByDeath(p, 'movimento'), false);
});

test('Exaustão 3 bloqueia Movimento; 6 não bloqueia ação; 7 é Atordoamento (Status:507-511)', () => {
    reset();
    const e3 = makeActor({ system: { death: { exhaustion: 3 } } });
    assert.equal(actions.blockedByDeath(e3, 'movimento'), true);
    assert.match(log.warns.at(-1), /Enraizamento/);
    assert.equal(actions.blockedByDeath(e3, 'ataque'), false);
    const e6 = makeActor({ system: { death: { exhaustion: 6 } } });
    assert.equal(actions.blockedByDeath(e6, 'ataque'), false);
    const e7 = makeActor({ system: { death: { exhaustion: 7 } } });
    assert.equal(actions.blockedByDeath(e7, 'ataque'), true);
    assert.equal(actions.blockedByDeath(e7, 'esquiva'), false);
});

test('Reação: Desorientado bloqueia; Atordoado não (Status:328, 205-207)', () => {
    reset();
    assert.equal(actions.blockedByDeath(makeActor({ statuses: ['desorientado'] }), 'reacao'), true);
    assert.equal(actions.blockedByDeath(makeActor({ statuses: ['atordoado'] }), 'reacao'), false);
});

/* ---------------------------------------------------- Dano e cura (Y3, Y4, Y8) ---------------------------------------------------- */

test('Vulnerável dobra o dano de ataque; dano contínuo (tick) não é ataque (Status:153)', async () => {
    reset();
    const v = makeActor({ statuses: ['vulneravel'] });
    await hit(v, 5, ['cortante']);
    assert.equal(pdv(v), 40);
    const t = makeActor({ statuses: ['vulneravel'] });
    await actions.applyToActor(t, 5, false, ['sangramento'], { tick: true });
    assert.equal(pdv(t), 45);
});

test('Supressão de Cura zera a cura; Corrupção mete a metade (Status:396-399, 412-414)', async () => {
    reset();
    const s = makeActor({ statuses: ['supressao_cura'], system: { resources: { pdv: { value: 20, max: 50 } } } });
    await actions.applyToActor(s, 10, true);
    assert.equal(pdv(s), 20);
    assert.match(log.warns.at(-1), /Supressão de Cura/);
    const c = makeActor({ statuses: ['corrupcao'], system: { resources: { pdv: { value: 20, max: 50 } } } });
    await actions.applyToActor(c, 10, true);
    assert.equal(pdv(c), 25);
});

test('Ácido: Corroído com duração aberta e corrói 1 de RD (Tipos de Dano:90)', async () => {
    reset();
    const a = makeActor({ system: { passives: { formRd: { amount: 2, turns: 2, types: [], source: 'x' } } } });
    await hit(a, 4, ['acido']);
    assert.equal(a.statuses.has('corroido'), true);
    assert.equal(a.system.ticks.at(-1).turns, null);
    assert.equal(a.system.passives.formRd.amount, 1);
});

test('Fogo sem CD de VIT na fonte: não acende Em Chamas e avisa que o Mestre define o teste (Tipos de Dano:101-103, 87)', async () => {
    reset();
    const a = makeActor();
    await hit(a, 4, ['fogo']);
    assert.equal(a.statuses.has('em_chamas'), false);
    assert.ok(log.cards.some((c) => /A fonte não traz CD de VIT/.test(c)));
});

test('Fogo com CD de VIT na fonte: rola VIT e só acende Em Chamas na falha (Tipos de Dano:101-103)', async () => {
    reset();
    const a = makeActor({ system: { derived: { attributes: { vit: 0 } } } });
    // Dado forçado: 1d20 = 2 (falha contra CD 14). O primeiro rolls é o teste de VIT.
    nextRolls({ total: 2 });
    await hit(a, 4, ['fogo'], { cd: 14 });
    // Os testes de VIT rodam fora da fila do relay (dispararTestesDeDano): espera o disparo terminar antes de olhar.
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(a.statuses.has('em_chamas'), true);
});

test('Congelante apaga Em Chamas e o tick junto (Status:91)', async () => {
    reset();
    const a = makeActor({
        statuses: ['em_chamas'],
        system: { ticks: [{ id: 'em_chamas', formula: '1d4', turns: null, source: '' }] },
    });
    await hit(a, 3, ['congelante']);
    assert.equal(a.statuses.has('em_chamas'), false);
    assert.equal(a.system.ticks.some((t) => t.id === 'em_chamas'), false);
});

test('Distraído sai com qualquer dano real (Status:343-348)', async () => {
    reset();
    const a = makeActor({ statuses: ['distraido'] });
    await hit(a, 2, ['cortante']);
    assert.equal(a.statuses.has('distraido'), false);
});

/* ---------------------------------------------------- Turnos e dano contínuo (Y6, Y8) ---------------------------------------------------- */

test('Desequilibrado sai no início do próprio turno; Desorientado sai no fim do turno do afetado (Status:318-328)', async () => {
    reset();
    const a = makeActor({ statuses: ['desorientado'] });
    const b = makeActor({ statuses: ['desequilibrado'] });
    const combat = combatOf(a, b);
    combat.setCurrent(a);
    await passTurn(combat, a, b);
    assert.equal(a.statuses.has('desorientado'), false, 'fim do turno de a');
    assert.equal(b.statuses.has('desequilibrado'), false, 'início do turno de b');
});

test('Corroído: dano a cada início de turno até o status sair; depois o tick cai (Status:74-82)', async () => {
    reset();
    const s = makeActor({
        statuses: ['corroido'],
        system: { ticks: [{ id: 'corroido', formula: '1d4', turns: null, source: '' }] },
    });
    const outro = makeActor();
    const combat = combatOf(outro, s);
    nextRolls({ total: 2 });
    await passTurn(combat, outro, s);
    assert.equal(pdv(s), 48);
    assert.equal(s.system.ticks[0].turns, null, 'aberto: não gasta turnos');
    // Água ou tratamento tira o status: o próximo início de turno não causa dano e o tick cai.
    s.statuses.delete('corroido');
    s.system.ticks = [{ id: 'corroido', formula: '1d4', turns: null, source: '' }];
    await passTurn(combat, s, outro);
    await passTurn(combat, outro, s);
    assert.equal(pdv(s), 48);
});

/* ---------------------------------------------------- Revisão do advisor: regressões e lacunas ---------------------------------------------------- */

test('Caído (À Beira da Morte) continua sem Reação e sem Kekkijutsu: as travas de Vida e Morte §1 valem para os dois (Vida e Morte §1)', () => {
    reset();
    const down = makeActor({ statuses: ['beira_da_morte'] });
    assert.equal(actions.blockedByDeath(down, 'reacao'), true, 'Reação de quem está caído');
    assert.equal(actions.blockedByDeath(down, 'kekkijutsu'), true);
    assert.equal(actions.blockedByDeath(makeActor({ statuses: ['morto'] }), 'reacao'), true);
    assert.equal(actions.blockedByDeath(makeActor(), 'reacao'), false, 'sem status, Reação livre');
});

test('Em Chamas posta à mão (só o ícone) causa 1d4 no início do turno, aberta (Tipos de Status:88-89)', async () => {
    reset();
    const a = makeActor({ statuses: ['em_chamas'] });
    const outro = makeActor();
    const combat = combatOf(outro, a);
    nextRolls({ total: 3 });
    await passTurn(combat, outro, a);
    assert.equal(pdv(a), 47);
    assert.equal(a.system.ticks.some((t) => t.id === 'em_chamas' && t.turns === null), true, 'tick aberto persistido');
});

test('Paralisado: FOR ou DEX que não sejam de defesa falham sozinhos, sem rolar (Status:215-217)', async () => {
    reset();
    const p = makeActor({ statuses: ['paralisado'] });
    const r = await actions.rollCheck(p, { label: 'Teste de Força', attrId: 'for' });
    assert.equal(r, null);
    assert.ok(log.cards.some((c) => c.includes('Falha automática')));
    assert.equal(autoFailTest(['paralisado'], { attrId: 'for', channel: 'esquiva' }), false, 'defesa não falha sozinha');
});

test('Fratura pesa em teste puro de FOR (−2), e Desorientado é −2 no Acerto (Status:328, 365-369, 175-186)', () => {
    assert.equal(statusModifiers(['fratura'], { channel: '', attrId: 'for' }).total, -2);
    assert.equal(acertoStatusTotal(['desorientado']), -2);
    assert.equal(acertoStatusTotal([]), 0);
});

test('Alvo Paralisado, Distraído ou Flanqueado dá Vantagem ao atacante (Status:140-142)', () => {
    assert.equal(targetRollFlags(['paralisado']).advantage, true);
    assert.equal(targetRollFlags(['distraido']).advantage, true);
    assert.equal(targetRollFlags([]).advantage, false);
});
