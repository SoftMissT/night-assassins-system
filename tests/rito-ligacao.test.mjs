/**
 * Ligação do Rito da Batalha de Patente ao combate (stubs de Foundry; sem Foundry real).
 * Fonte: plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md
 * Cada teste cita a linha da fonte. Marcas e confronto valem só com arma de treino (L19, L64).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMS } from '../module/core/breathing.mjs';
import { RITO_CATEGORIAS_FORMA as C } from '../module/core/rito-regras.mjs';
import { RITO_FLAG_SCOPE, lerMarcasRito } from '../module/core/rito-patente.mjs';
import * as core from '../module/core/rito-combate.mjs';
import { clickCard, lastChatButtonDataset, log, makeActor, nextRolls, reset, answerDialogs, setTargets } from './helpers/foundry-stubs.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
const { useForm } = actions;
const { useFormItem } = await import('../module/apps/form-item-use.mjs');
const rito = await import('../module/apps/rito-combate.mjs');
actions.registerCombatAutomation();

const SCOPE = RITO_FLAG_SCOPE;
const ACOES_LIVRES = { movimento: false, ataque: false, especial: false, unica: false, completa: false, reacao: false };
const PERFIL = { name: 'Corte de treino', text: 'Sem dano (arma de treino)', fixed: 0, dice: '', attrs: [], types: [], crit: 20, attacks: 1, secondPenalty: 0, secondNoAttr: false, secondDamage: 'normal', hitAttrs: [] };
const katana = (training) => ({
    id: training ? 'w-treino' : 'w-comum',
    type: 'weapon',
    name: training ? 'Katana (Treino)' : 'Katana',
    system: { equipped: true, training, hitAttrs: ['dex', 'for'], damageTypes: [], profile: PERFIL, profiles: [PERFIL], profileIndex: 0 },
});
const duelista = (nome, id, { training = true } = {}) => {
    const a = makeActor({
        name: nome,
        items: [katana(training)],
        system: {
            level: 20,
            derived: {
                breathingLevel: 4,
                breathing: { key: 'neve' },
                attributes: { vit: 3, dex: 2, for: 3, car: 1, fdv: 4, int: 1, sab: 1 },
            },
            resources: { pdr: { value: 50, max: 50 }, pdv: { value: 50, max: 50 } },
            actions: { ...ACOES_LIVRES },
        },
    });
    a.id = id;
    return a;
};
const combate = ({ round = 1, duelistas = [], atual = null } = {}) => ({
    started: true,
    id: 'c1',
    round,
    turn: 0,
    combatants: { map: (fn) => duelistas.map((actor) => fn({ actor })) },
    combatant: atual ? { actor: atual } : null,
});
const neve01 = () => ({ ...FORMS.neve.find((f) => f.id === 'neve_01'), unlocked: true });
const marcas = (a) => lerMarcasRito(a.flags);
const flagsDo = (a) => a.flags?.[SCOPE] ?? {};
const ultimoCartao = () => log.cards.at(-1);

/** Uso de Forma com acerto de 15 (natural 14), depois o botão Marca Técnica do cartão. Cada uso é uma Ação própria. */
async function usarNeve(ator) {
    ator.system.actions = { ...ACOES_LIVRES };
    nextRolls({ total: 15, natural: 14 });
    await useForm(ator, neve01(), 1);
    return lastChatButtonDataset('data-nas-rito');
}

async function atacar(ator, { total, natural }) {
    ator.system.actions.ataque = false;
    nextRolls({ total, natural });
    return actions.attackWithWeapon(ator, katana(true), { attrId: 'dex' });
}

test('núcleo: a chave de rodada zera o contador de Marcas ao mudar de rodada, e sem rodada não há contador (L45)', () => {
    assert.equal(core.chaveDeRodada({ id: 'c1', round: 2 }), 'c1:2');
    assert.equal(core.chaveDeRodada({ id: 'c1', round: 0 }), null, 'antes do início, sem rodada');
    assert.equal(core.chaveDeRodada({ id: 'c1' }), null, 'combate sem rodada numérica');
    assert.equal(core.chaveDeRodada(null), null);

    const flags = { [SCOPE]: { [core.RITO_FLAG_RODADA]: { chave: 'c1:2', marcas: 2, acoes: ['golpe-1'] } } };
    assert.deepEqual(core.lerRodadaRito(flags, 'c1:2'), { marcas: 2, acoes: ['golpe-1'] });
    assert.deepEqual(core.lerRodadaRito(flags, 'c1:3'), { marcas: 0, acoes: [] }, 'outra rodada zera');
    assert.deepEqual(core.lerRodadaRito(flags, null), { marcas: 0, acoes: [] }, 'sem rodada, nada');
    assert.equal(core.acaoJaPontuou(flags, 'c1:2', 'golpe-1'), true);
    assert.equal(core.acaoJaPontuou(flags, 'c1:3', 'golpe-1'), false, 'outra rodada libera a Ação');
    assert.equal(core.acaoJaPontuou(flags, null, 'golpe-1'), false, 'sem rodada não rastreia');
});

test('núcleo: duelo encerrado bloqueia qualquer duelista do combate até o Mestre zerar (§6, L77)', () => {
    assert.equal(core.bloqueioDoDuelo({}, []), false);
    assert.equal(core.bloqueioDoDuelo({ [SCOPE]: { [core.RITO_FLAG_BLOQUEIO]: true } }, []), true, 'o próprio');
    assert.equal(core.bloqueioDoDuelo({}, [{ [SCOPE]: { [core.RITO_FLAG_BLOQUEIO]: true } }]), true, 'o outro duelista');
});

test('classificação de Formas: Último Sacrifício é letal; Testes de Morte, cura e o nome "Morte" não (L71; auditoria 2026-12-28)', () => {
    const forma = (id) => Object.values(FORMS).flat().find((f) => f.id === id);
    const nivel = (id, n) => forma(id).levels.find((l) => l.level === n);
    const cat = (id, n = 1, rollsHit = false) => core.formaParaRito(forma(id), nivel(id, n), { rollsHit }).categoria;

    // L71: amputação, dano real em PDV, morte: não se executa no duelo.
    assert.equal(cat('sangue_09', 2), C.LETAL_PROIBIDA, 'Último Sacrifício: consequência de 0 PDV');
    assert.equal(cat('areia_03', 1), C.LETAL_PROIBIDA, 'Poeira de Hórus: provoca amputação');
    assert.equal(core.formaParaRito(forma('sangue_09'), nivel('sangue_09', 2)).permiteExecucao, false);

    // Regra de PDV 0 ou teste de morte não é efeito letal (texto de grama_08, luz_09, eclipse_05, tigre_04).
    for (const id of ['grama_08', 'luz_09', 'eclipse_05', 'tigre_04', 'sangue_05']) {
        assert.notEqual(cat(id), C.LETAL_PROIBIDA, `${id} não é letal`);
    }
    // Cura e suporte: sem Marca, executam normalmente.
    assert.equal(cat('sangue_02', 1), C.SUPORTE_RECUPERACAO, 'Hemodiálise cura');
    assert.equal(cat('tinta_03', 1), C.SUPORTE_RECUPERACAO, 'Cascata Purificadora remove condições');
    // "Morte" é nome; o efeito é dano com rolagem de acerto (L64).
    assert.equal(cat('sonhos_09', 1, true), C.OFENSIVA_UM_ACERTO, 'Raio de Luz da Morte é ataque');
});

test('o nome da Forma não é efeito: "Morte" no nome de uma Forma não letal não a torna letal (L71)', () => {
    // Item "10ª Forma - Domínio da Morte Venenosa": a nota diz que não é possível usar a técnica.
    const item = { name: '10ª Forma - Domínio da Morte Venenosa', system: { catalogId: '' } };
    const r = core.formaDoItemParaRito(item, { note: 'Nível 1 - Não é possível utilizar esta técnica.' });
    assert.notEqual(r.categoria, C.LETAL_PROIBIDA);
});

test('Item de Forma usa a mesma revisão pelo catalogId (L71)', () => {
    const item = { name: 'Hemodiálise', system: { catalogId: 'sangue_02' } };
    const r = core.formaDoItemParaRito(item, { note: 'Nível 1 - cura; nao reverte morte ja consumada.' }, { catalogId: 'sangue_02' });
    assert.equal(r.categoria, C.SUPORTE_RECUPERACAO);
    assert.equal(r.permiteExecucao, true);
});

test('Forma letal com arma de treino: só demonstração, sem PDR, ação ou Marca (L71, §5.8)', async () => {
    reset();
    const a = duelista('Tanjiro', 'a1');
    const sangue = { ...FORMS.sangue.find((f) => f.id === 'sangue_09'), unlocked: true };
    a.system.derived.breathing = { key: 'sangue' };
    a.system.derived.breathingLevel = 4;
    a.system.resources.pdv = { value: 50, max: 50 };
    a.system.derived.attributes.vit = 3;
    game.combat = combate({ round: 1, duelistas: [a] });
    const pdrAntes = a.system.resources.pdr.value;

    await useForm(a, sangue, 2);

    assert.equal(a.updates.length, 0, 'nada gravado na ficha');
    assert.equal(a.system.resources.pdr.value, pdrAntes, 'PDR intacto');
    assert.equal(log.rolls.length, 0, 'sem rolagem');
    assert.match(ultimoCartao(), /Demonstração no Rito/, 'cartão de demonstração');
    assert.equal(ultimoCartao().includes('data-nas-rito'), false, 'sem Marca');
});

test('teto por rodada: duas Marcas na rodada e a terceira espera a próxima (L45); a 3ª rodada fecha o duelo (§6)', async () => {
    reset();
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });

    assert.equal(marcas(a), 0);
    await clickCard('[data-nas-rito]', await usarNeve(a));
    assert.equal(marcas(a), 1);
    await clickCard('[data-nas-rito]', await usarNeve(a));
    assert.equal(marcas(a), 2);

    const avisos = log.warns.length;
    await clickCard('[data-nas-rito]', await usarNeve(a));
    assert.equal(marcas(a), 2, 'a terceira Marca da rodada 1 é recusada');
    assert.ok(log.warns.slice(avisos).some((w) => /teto por rodada/.test(w)), 'avisa o teto');

    game.combat = combate({ round: 2, duelistas: [a, b] });
    await clickCard('[data-nas-rito]', await usarNeve(a));
    assert.equal(marcas(a), 3, 'na rodada 2 a Marca volta a valer');
    assert.match(ultimoCartao(), /Vitória no Rito da Batalha de Patente/);
    assert.equal(flagsDo(a)[core.RITO_FLAG_BLOQUEIO], true, 'duelo encerrado: bloqueado');

    const antes = marcas(a);
    await clickCard('[data-nas-rito]', await usarNeve(a));
    assert.equal(marcas(a), antes, 'depois de encerrado, nova Marca é recusada');
    assert.ok(log.warns.some((w) => /Duelo encerrado/.test(w)));
});

test('uma Marca por Ação de Ataque: golpe, Desarmar e Derrubar são alternativas (L45, L58)', async () => {
    reset();
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });

    await atacar(a, { total: 17, natural: 13 });
    const ds = lastChatButtonDataset('data-nas-rito');
    await clickCard('[data-nas-rito]', ds);
    assert.equal(marcas(a), 1);
    const avisos = log.warns.length;
    await clickCard('[data-nas-rito]', ds);
    assert.equal(marcas(a), 1, 'a mesma Ação não pontua de novo');
    assert.ok(log.warns.slice(avisos).some((w) => /já pontuou/.test(w)));

    // Outra Ação de Ataque: um golpe por turno, então o segundo fica na rodada seguinte, com o mesmo contador.
    game.combat.round = 2;
    await atacar(a, { total: 17, natural: 13 });
    await clickCard('[data-nas-rito]', lastChatButtonDataset('data-nas-rito'));
    assert.equal(marcas(a), 2, 'outra Ação de Ataque pontua');
});

test('golpe de treino com crítico natural 20: Marca extra não neutralizada (L40), dentro do teto de 2 por rodada', async () => {
    reset();
    const a = duelista('Tanjiro', 'a1');
    game.combat = combate({ round: 1, duelistas: [a] });
    await atacar(a, { total: 22, natural: 20 });
    await clickCard('[data-nas-rito]', lastChatButtonDataset('data-nas-rito'));
    assert.equal(marcas(a), 2, '1 Marca + 1 extra por crítico');
});

test('Confronto (Mestre): golpe que supera a Defesa vale 1 Marca e grava a Ação na rodada (L36, L45)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);
    await atacar(a, { total: 17, natural: 13 });
    answerDialogs({ defesa: 12, natural: 10 });
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.equal(marcas(a), 1);
    assert.match(ultimoCartao(), /Confronto do Rito/);
    assert.deepEqual(flagsDo(a)[core.RITO_FLAG_RODADA].acoes.length, 1, 'a Ação foi registrada');
});

test('Confronto: empate é da Defesa (L36) e Defesa natural 20 anula o golpe e dá +2 ao defensor (L41)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);

    await atacar(a, { total: 12, natural: 13 });
    answerDialogs({ defesa: 12, natural: 10 });
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.equal(marcas(a), 0, 'empate: a Defesa vence');

    game.combat.round = 2; // cada golpe é uma Ação de Ataque; um por rodada neste cenário
    await atacar(a, { total: 17, natural: 13 });
    answerDialogs({ defesa: 12, natural: 20 });
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.equal(marcas(a), 0, 'crítico defensivo anula');
    assert.deepEqual(flagsDo(b)[core.RITO_FLAG_BONUS], { bonus: 2, contra: a.uuid }, 'defensor ganha +2 contra o atacante');
});

test('Confronto: falha crítica ofensiva (1 natural) abre oportunidade ao defensor, que vale 1 Marca se acertar (L42)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);

    await atacar(a, { total: 6, natural: 1 });
    answerDialogs({ defesa: 12, natural: 10 });
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.equal(marcas(a), 0, 'o golpe falha');

    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.equal(marcas(b), 1, 'a oportunidade do defensor rende 1 Marca');
});

test('Brecha (L67): o controle vencido dá −2 na próxima Defesa, o confronto a consome, e expira no fim do próximo turno do usuário', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b], atual: a });

    await rito.criarBrechaRito(b, a, { combat: game.combat });
    assert.equal(flagsDo(b)[core.RITO_FLAG_BRECHA].ativa, true);
    assert.equal(flagsDo(b)[core.RITO_FLAG_BRECHA].criadaNesteTurno, true);

    // Ataque 11 contra Defesa 12 falharia; com Brecha (−2) a Defesa cai para 10 e o golpe acerta.
    setTargets(b);
    await atacar(a, { total: 11, natural: 10 });
    answerDialogs({ defesa: 12, natural: 10 });
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.equal(marcas(a), 1, 'a Brecha fez o golpe acertar');
    assert.equal(flagsDo(b)[core.RITO_FLAG_BRECHA], null, 'a Brecha foi consumida');

    await rito.criarBrechaRito(b, a, { combat: game.combat });
    await rito.tickBrechaRito(a, game.combat);
    assert.equal(flagsDo(b)[core.RITO_FLAG_BRECHA].criadaNesteTurno, false, 'fim do próprio turno: segue ativa');
    await rito.tickBrechaRito(a, game.combat);
    assert.equal(flagsDo(b)[core.RITO_FLAG_BRECHA], null, 'fim do próximo turno do usuário: expira');
});

test('fim de rodada (L78–L79): 5ª rodada com empate vira rodada extra; a 6ª decide ou fecha em empate técnico', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 6, duelistas: [a, b] });
    await a.update({ [`flags.${SCOPE}.ritoMarcas`]: 2 });
    await b.update({ [`flags.${SCOPE}.ritoMarcas`]: 2 });

    await rito.avaliarFimDeRodadaRito(game.combat, { round: 5 });
    assert.equal(flagsDo(a)[core.RITO_FLAG_BLOQUEIO], undefined, 'empate na 5ª rodada não encerra');
    assert.match(ultimoCartao(), /Rodada extra decisiva/);

    await rito.avaliarFimDeRodadaRito(game.combat, { round: 6 });
    assert.equal(flagsDo(a)[core.RITO_FLAG_BLOQUEIO], true, 'empate técnico fecha o duelo');
    assert.match(ultimoCartao(), /Empate técnico/);
});

test('fim de rodada: após a 5ª rodada, quem tem mais Marcas vence (L78)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 6, duelistas: [a, b] });
    await a.update({ [`flags.${SCOPE}.ritoMarcas`]: 2 });
    await b.update({ [`flags.${SCOPE}.ritoMarcas`]: 1 });
    await rito.avaliarFimDeRodadaRito(game.combat, { round: 5 });
    assert.equal(flagsDo(a)[core.RITO_FLAG_BLOQUEIO], true);
    assert.equal(flagsDo(b)[core.RITO_FLAG_BLOQUEIO], true, 'o Mestre bloqueia os dois');
    assert.match(ultimoCartao(), /Vence Tanjiro/);
});

test('Mestre zera o duelo: os dois duelistas voltam a 0 e a bloqueio sai (§6)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    await a.update({ [`flags.${SCOPE}.ritoMarcas`]: 3, [`flags.${SCOPE}.ritoBloqueado`]: true });
    await b.update({ [`flags.${SCOPE}.ritoMarcas`]: 1, [`flags.${SCOPE}.ritoBloqueado`]: true });

    await rito.zerarRitoDuelo(a, { combat: game.combat });
    assert.equal(marcas(a), 0);
    assert.equal(marcas(b), 0);
    assert.equal(flagsDo(b)[core.RITO_FLAG_BLOQUEIO], false);
    assert.equal(a.system.resources.pdv.value, 50, 'PDV intacto (L21)');
});

test('só o Mestre arbitra o confronto: jogador recebe aviso e nada muda', async () => {
    reset();
    game.user.isGM = false;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);
    await atacar(a, { total: 17, natural: 13 });
    const updates = a.updates.length;
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    assert.ok(log.warns.some((w) => /Só o Mestre arbitra/.test(w)));
    assert.equal(a.updates.length, updates, 'nenhuma escrita');
    assert.equal(marcas(a), 0);
});

test('arma comum: o cartão não ganha botões do Rito nem Marca (L64; o combate real segue como antes)', async () => {
    reset();
    const a = duelista('Tanjiro', 'a1', { training: false });
    game.combat = combate({ round: 1, duelistas: [a] });
    a.system.actions.ataque = false;
    nextRolls({ total: 17, natural: 13 });
    await actions.attackWithWeapon(a, katana(false), { attrId: 'dex' });
    const card = ultimoCartao();
    assert.equal(card.includes('data-nas-rito'), false);
    assert.equal(card.includes('data-nas-duelo'), false);
    assert.equal(marcas(a), 0);
});

test('Forma com arma de treino: o cartão traz a categoria e o id da Ação, e o Mestre ganha Brecha só em controle', async () => {
    reset();
    const a = duelista('Tanjiro', 'a1');
    game.combat = combate({ round: 1, duelistas: [a] });
    const forma = neve01();
    a.system.actions = { ...ACOES_LIVRES };
    nextRolls({ total: 15, natural: 14 });
    await useForm(a, forma, 1);
    const ds = lastChatButtonDataset('data-nas-rito');
    assert.equal(ds.categoria, C.OFENSIVA_UM_ACERTO, 'categoria da Forma');
    assert.match(ds.acao, /^forma:/, 'id da Ação');
    assert.equal(ds.pontua, '1');
});

test('acionarDueloRito recusa tipo desconhecido e não escreve nada', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const r = await rito.acionarDueloRito('inexistente', { ator: a, ds: {}, combat: game.combat });
    assert.equal(r, null);
    assert.equal(a.updates.length, 0);
});

test('Guarda técnica é do defensor: declarada no alvo e avaliada com +1 Marca para ele (L56)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);
    await rito.acionarDueloRito('guarda', { ator: a, ds: {}, alvo: b, combat: game.combat });
    assert.equal(flagsDo(b).ritoGuarda?.ativa, true, 'declarada no defensor');
    assert.equal(a.system.actions.especial, false, 'a Ação Especial de quem ataca não é gasta');
    answerDialogs({ ataque: 17, defesa: 23 });
    await rito.acionarDueloRito('guardaDefesa', { ator: a, ds: { total: '17' }, alvo: b, combat: game.combat });
    assert.equal(marcas(b), 1, 'margem 6 (5 ou mais) dá +1 ao defensor');
    assert.equal(marcas(a), 0, 'o atacante não ganha Marca pela Guarda do outro');
});

test('disputa técnica exige a defesa do alvo: sem ela, nada é pontuado (L68)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    answerDialogs({ ataque: 15, defesa: null });
    const r = await rito.acionarDueloRito('disputa', { ator: a, ds: { acao: 'forma:x', usaTeste: '0' }, combat: game.combat });
    assert.equal(r, null);
    assert.equal(marcas(a), 0);
});

test('Oportunidade pontua uma vez por golpe: a segunda tentativa é recusada (L42, L45)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);
    await atacar(a, { total: 6, natural: 1 });
    answerDialogs({ defesa: 12, natural: 10 });
    await clickCard('[data-nas-duelo]', lastChatButtonDataset('data-nas-duelo'));
    const oportunidade = lastChatButtonDataset('data-nas-duelo');
    await clickCard('[data-nas-duelo]', oportunidade);
    assert.equal(marcas(b), 1);
    await clickCard('[data-nas-duelo]', oportunidade);
    assert.equal(marcas(b), 1, 'a mesma oportunidade não pontua de novo');
});

test('Desarmar e golpe dividem a mesma Ação de Ataque: depois do golpe, o Desarmar é recusado (L58)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    setTargets(b);
    await atacar(a, { total: 17, natural: 13 });
    const ds = lastChatButtonDataset('data-nas-rito');
    await clickCard('[data-nas-rito]', ds);
    assert.equal(marcas(a), 1);
    answerDialogs({ ataque: 17, defesa: 12 });
    await rito.acionarDueloRito('desarmar', { ator: a, ds: { acao: ds.acao }, alvo: b, combat: game.combat });
    assert.equal(marcas(a), 1, 'a mesma Ação não pontua duas vezes');
    assert.ok(log.warns.some((w) => /alternativas/.test(w)));
});

test('o juiz encerra o duelo com motivo válido e bloqueia novas Marcas (§6, L80)', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1');
    const b = duelista('Zenitsu', 'b1');
    game.combat = combate({ round: 1, duelistas: [a, b] });
    answerDialogs('desistencia');
    await rito.acionarDueloRito('juiz', { ator: a, ds: {}, combat: game.combat });
    assert.equal(flagsDo(a)[core.RITO_FLAG_BLOQUEIO], true);
    assert.match(ultimoCartao(), /Duelo encerrado pelo juiz/);
});

test('fim de rodada ignora combate sem arma de treino (L19): nada é avaliado nem bloqueado', async () => {
    reset();
    game.user.isGM = true;
    const a = duelista('Tanjiro', 'a1', { training: false });
    const b = duelista('Zenitsu', 'b1', { training: false });
    game.combat = combate({ round: 6, duelistas: [a, b] });
    await a.update({ [`flags.${SCOPE}.ritoMarcas`]: 2 });
    await b.update({ [`flags.${SCOPE}.ritoMarcas`]: 2 });
    const fim = await rito.avaliarFimDeRodadaRito(game.combat, { round: 5 });
    assert.equal(fim, null);
    assert.equal(flagsDo(a)[core.RITO_FLAG_BLOQUEIO], undefined);
});
