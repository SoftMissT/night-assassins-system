/**
 * Custos que antes não eram automáticos (decisão do operador, 2026-12-28). Cada teste cita a linha da ficha em
 * plans/docs-sistema/03 - Respirações/. Stubs de Foundry (tests/helpers/foundry-stubs.mjs) e Itens reais do snapshot
 * tests/fixtures/formas-43.json: rodam sem a pasta de fichas e sem o pacote montado.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { item43, ITEMS_43 } from './helpers/formas-43.mjs';
import { log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { custoComTeste, investLimit, levelOptions, resolveLevel } from '../module/core/forms-exec.mjs';
import { checkLevel } from '../module/core/forms-item.mjs';
import { PERGAMINHO_FLAG_KEY, PERGAMINHO_FLAG_SCOPE } from '../module/core/pergaminhos.mjs';

const { useFormItem } = await import('../module/apps/form-item-use.mjs');
const { registerCombatAutomation } = await import('../module/apps/combat-actions.mjs');
registerCombatAutomation();

// IDs do snapshot (nome -> _id), conferidos em tests/fixtures/formas-43.json.
const IRIS = '6c65f77b414232af'; // 12ª Forma - Íris do Céu Noturno (lua_12), Reação
const BRILHO = 'dea8b094898d6da7'; // 4ª Forma - Brilho Distante (lua_04), Única
const CIPO = '6208dd095ff1bf4a'; // 1º Estilo - Sementes / Cipó Florido (flores_01), Especial
const VICIO = '8f9bf403feafd666'; // 8ª Hora - Vício do Relógio (tempo_08), Passiva
const NOSTALGIA = '6ee2fbb21a8860fa'; // 5º Estilo - Nostalgia (grama_05), Completa

const itemPorId = (id) => {
    const j = item43(id);
    assert.ok(j, `sem Item ${id} no snapshot`);
    return { id: j._id, name: j.name, type: j.type, system: j.system };
};

const ATRIBUTOS = { vit: 2, dex: 2, for: 3, car: 1, fdv: 4, int: 1, sab: 1 };
// Formas de Pergaminho (Lua proibidas, Vício do Relógio) já aprendidas: o gate de acesso é do pergaminho, não do custo.
const APRENDIDAS = {
    [PERGAMINHO_FLAG_SCOPE]: {
        [PERGAMINHO_FLAG_KEY]: {
            lua_04: { fragmentos: 3, compreendidos: 3, aprendida: true },
            lua_12: { fragmentos: 3, compreendidos: 3, aprendida: true },
            tempo_08: { fragmentos: 3, compreendidos: 3, aprendida: true },
        },
    },
};
const TODAS_ACOES = { unica: false, ataque: false, especial: false, movimento: false, reacao: false };

/** Ator com a Respiração do Item, Nível de Respiração e PDR escolhidos pelo teste. */
const atorDe = (breathing, { nivel = 4, pdr = 50, recursos = {} } = {}) =>
    makeActor({
        flags: structuredClone(APRENDIDAS),
        system: {
            level: 20,
            actions: { ...TODAS_ACOES },
            derived: {
                breathingLevel: nivel,
                breathing: { key: breathing },
                attributes: { ...ATRIBUTOS },
            },
            resources: { pdr: { value: pdr, max: 50 }, pdv: { value: 50, max: 50 } },
            breathingResources: { ...recursos },
            passives: {},
        },
    });

const atualizouPdr = (actor) => actor.updates.map((u) => u['system.resources.pdr.value']).filter((v) => v !== undefined);
const cartao = () => log.cards.findLast((c) => c.includes('nas-chat-card--form')) ?? '';
const rolagens = () => log.rolls.filter((f) => f.startsWith('1d20'));

describe('Íris do Céu Noturno (lua_12): investimento com teto fixo por nível', () => {
    test('L394-L400: teto 2/3/4/5 PDR por nível e mínimo 1 (interpretação de "até")', () => {
        const sys = itemPorId(IRIS).system;
        const teto = sys.levels.map((l) => investLimit(l.cost.pdrVariable, {}).max);
        assert.deepEqual(teto, [2, 3, 4, 5]);
        assert.equal(investLimit(sys.levels[0].cost.pdrVariable, {}).min, 1);
    });

    test('L394: investir acima do teto do nível 1 (3 > 2) recusa antes de gastar PDR', async () => {
        reset();
        const actor = atorDe('lua');
        const plan = await useFormItem(actor, itemPorId(IRIS), { level: 1, invest: 3 });
        assert.ok(!plan, 'recusa antes de gastar');
        assert.deepEqual(atualizouPdr(actor), [], 'nenhum PDR debitado');
        assert.equal(log.rolls.length, 0, 'nenhuma rolagem');
        assert.match(log.warns.join(' | '), /máximo é 2 PDR/);
    });

    test('L396: nível 2 aceita 3 PDR, mas recusa 4 (teto 3)', async () => {
        reset();
        const recusado = atorDe('lua');
        assert.ok(!(await useFormItem(recusado, itemPorId(IRIS), { level: 2, invest: 4 })), 'recusa antes de gastar');
        assert.deepEqual(atualizouPdr(recusado), []);
        reset();
        const ok = atorDe('lua');
        const plan = await useFormItem(ok, itemPorId(IRIS), { level: 2, invest: 3 });
        assert.ok(plan, 'nível 2 com 3 PDR executa');
        assert.deepEqual(atualizouPdr(ok), [47], 'debita os 3 PDR investidos (50 - 3)');
    });

    test('L394: investir 0 (abaixo do mínimo 1) recusa antes de gastar', async () => {
        reset();
        const actor = atorDe('lua');
        assert.ok(!(await useFormItem(actor, itemPorId(IRIS), { level: 1, invest: 0 })), 'recusa antes de gastar');
        assert.deepEqual(atualizouPdr(actor), []);
        assert.match(log.warns.join(' | '), /mínimo é 1 PDR/);
    });

    test('L394: sem valor de investimento o custo não vira zero em silêncio', async () => {
        reset();
        const actor = atorDe('lua');
        assert.ok(!(await useFormItem(actor, itemPorId(IRIS), { level: 1 })), 'recusa antes de gastar');
        assert.deepEqual(atualizouPdr(actor), []);
    });

    test('L394: investir 2 no nível 1 debita 2 PDR, mesmo na falha (o débito é incondicional)', async () => {
        reset();
        const actor = atorDe('lua');
        const plan = await useFormItem(actor, itemPorId(IRIS), { level: 1, invest: 2 });
        assert.ok(plan, 'executa');
        assert.deepEqual(atualizouPdr(actor), [48]);
    });

    test('L394-L400: o diálogo mostra o intervalo do nível (mín. e máx.) e o custo variável', () => {
        const sys = itemPorId(IRIS).system;
        const opcoes = levelOptions(sys, { breathingLevel: 4, pdrAvail: 50 });
        assert.equal(opcoes.find((o) => o.level === 4).pdrVariable.max, 5);
        assert.equal(opcoes.find((o) => o.level === 1).cost, 1, 'custo do diálogo = mínimo (pagável)');
    });
});

describe('Sementes Acopladas (flores_01): 1 PDR por semente ativada', () => {
    test('L72: N sementes custam N PDR; 3 sementes com 3 PDR debitam 3 (50 - 3)', async () => {
        reset();
        const actor = atorDe('flores');
        const plan = await useFormItem(actor, itemPorId(CIPO), { level: 3 });
        assert.ok(plan, 'executa');
        assert.equal(plan.cost.pdr, 3);
        assert.deepEqual(atualizouPdr(actor), [47]);
    });

    test('L62 e L72: a quantidade de sementes não é Nível de Respiração (Respiração 1 usa 4 sementes)', async () => {
        reset();
        const actor = atorDe('flores', { nivel: 1 });
        const plan = await useFormItem(actor, itemPorId(CIPO), { level: 4 });
        assert.ok(plan, 'o Nível de Respiração 1 não barra 4 sementes');
        assert.deepEqual(atualizouPdr(actor), [46]);
    });

    test('L62: outra Forma continua barrada pelo Nível de Respiração (regressão)', async () => {
        reset();
        const actor = atorDe('lua', { nivel: 1 });
        assert.ok(!(await useFormItem(actor, itemPorId(IRIS), { level: 2, invest: 2 })), 'recusa antes de gastar');
        assert.deepEqual(atualizouPdr(actor), []);
        assert.match(log.warns.join(' | '), /Nível de Respiração 1 não alcança o nível 2/);
    });

    test('L68: o limite de quatro sementes por inimigo aparece no cartão, sem fingir que o motor conta por alvo', async () => {
        reset();
        await useFormItem(atorDe('flores'), itemPorId(CIPO), { level: 2 });
        assert.match(cartao(), /Limite de quatro sementes por inimigo: conferir no alvo/);
    });

    test('L72: sementes com PDR insuficiente recusam antes de gastar (4 PDR com 3 disponíveis)', async () => {
        reset();
        const actor = atorDe('flores', { pdr: 3 });
        assert.ok(!(await useFormItem(actor, itemPorId(CIPO), { level: 4 })), 'recusa antes de gastar');
        assert.deepEqual(atualizouPdr(actor), []);
    });
});

describe('Vício do Relógio (tempo_08): custo opcional de 2 PDR nos Níveis 3 e 4', () => {
    test('L203 e L217: o custo opcional é 2 PDR e não é debitado na execução', async () => {
        reset();
        const sys = itemPorId(VICIO).system;
        assert.equal(sys.levels[2].cost.pdrCondition, 'opcional');
        assert.equal(sys.levels[2].cost.pdr, 2);
        const actor = atorDe('tempo');
        const plan = await useFormItem(actor, itemPorId(VICIO), { level: 3 });
        assert.ok(plan, 'executa');
        assert.equal(plan.cost.pdr, 0);
        assert.equal(plan.cost.pdrOpcional, 2);
        assert.deepEqual(atualizouPdr(actor), [50], 'o PDR não sai na execução (segue 50)');
        assert.match(cartao(), /Custo opcional:<\/strong> até 2 PDR/);
    });

    test('L201: o Nível 1 não tem custo opcional (sem linha da ficha para 2 PDR)', () => {
        const sys = itemPorId(VICIO).system;
        assert.equal(sys.levels[0].cost.pdrCondition, 'sempre');
        assert.equal(sys.levels[0].cost.pdr, null);
    });
});

describe('4ª Forma - Brilho Distante (lua_04): teste de FDV CD 14 antes do débito (N4)', () => {
    const N4 = () => itemPorId(BRILHO);

    test('L186: sem o teste, o Nível 4 custa 3 PDR (falha ou não testar)', async () => {
        reset();
        const actor = atorDe('lua');
        const plan = await useFormItem(actor, N4(), { level: 4 });
        assert.ok(plan, 'executa');
        assert.deepEqual(atualizouPdr(actor), [47]);
        assert.equal(rolagens().length, 0, 'sem teste não rola');
    });

    test('L186: sucesso no FDV CD 14 (16 ≥ 14) debita 2 PDR, com a rolagem 1d20 + FDV do ator', async () => {
        reset();
        nextRolls({ total: 16, natural: 12 });
        const actor = atorDe('lua');
        const plan = await useFormItem(actor, N4(), { level: 4, testeFdv: true });
        assert.ok(plan, 'executa');
        assert.deepEqual(rolagens(), ['1d20 + 4'], 'FDV 4 do ator');
        assert.deepEqual(atualizouPdr(actor), [48], 'debita 2 PDR (50 - 2)');
        assert.match(cartao(), /Teste de FDV:<\/strong> 16 contra CD 14: sucesso, custo de 2 PDR/);
    });

    test('L186: falha no FDV (10 < 14) debita 3 PDR', async () => {
        reset();
        nextRolls({ total: 10, natural: 6 });
        const actor = atorDe('lua');
        await useFormItem(actor, N4(), { level: 4, testeFdv: true });
        assert.deepEqual(atualizouPdr(actor), [47]);
        assert.match(cartao(), /falha, custo de 3 PDR/);
    });

    test('L186: com 2 PDR o teste é recusado antes de rolar (o custo de falha é 3)', async () => {
        reset();
        const actor = atorDe('lua', { pdr: 2 });
        assert.ok(!(await useFormItem(actor, N4(), { level: 4, testeFdv: true })), 'recusa antes de gastar');
        assert.equal(rolagens().length, 0, 'nenhuma rolagem antes da recusa');
        assert.deepEqual(atualizouPdr(actor), []);
    });

    test('custoComTeste: sucesso vale pdrSucesso, falha vale pdr, e sem custo condicional vale pdr', () => {
        const cost = { pdr: 3, pdrSucesso: 2, pdrCondition: 'sucesso-teste' };
        assert.equal(custoComTeste(cost, true), 2);
        assert.equal(custoComTeste(cost, false), 3);
        assert.equal(custoComTeste({ pdr: 4, pdrCondition: 'sempre' }, true), 4);
    });
});

describe('5º Estilo - Nostalgia (grama_05): recuperação ao concluir, ainda não automática', () => {
    test('L132-L142: a recuperação não é creditada no uso (nem em PDR nem em breathingResources)', async () => {
        reset();
        const actor = atorDe('grama');
        const plan = await useFormItem(actor, itemPorId(NOSTALGIA), { level: 2 });
        assert.ok(plan, 'executa');
        assert.deepEqual(atualizouPdr(actor), [50], 'PDR do ator não muda');
        const recursos = actor.updates.map((u) => u['system.breathingResources'] ?? {});
        for (const r of recursos) {
            assert.equal(r.pdr, undefined, 'a chave pdr não vai para breathingResources');
            assert.equal(r.pdv, undefined, 'a chave pdv não vai para breathingResources');
        }
    });

    test('L134: o cartão mostra o valor do nível (+5 PDR e +5 PDV) e avisa que não é automático', async () => {
        reset();
        await useFormItem(atorDe('grama'), itemPorId(NOSTALGIA), { level: 2 });
        assert.match(cartao(), /no início do próximo turno: PDR \+5 · PDV \+5/);
        assert.match(cartao(), /cancela se receber dano antes/);
    });
});

describe('Contrato dos novos campos de custo (checkLevel)', () => {
    const nivelBase = (cost, extra = {}) => ({
        level: 1,
        gap: '',
        mechanic: 'texto',
        source: 'teste:L1',
        cost: { pdr: null, pdrVariable: null, pdrCondition: 'sempre', pdrSucesso: null, extras: [], upkeep: null, pdv: null, ...cost },
        attack: { roll: 'nenhum' },
        damage: [],
        test: null,
        apply: [],
        buff: [],
        resource: [],
        limits: {},
        area: null,
        move: null,
        range: null,
        requires: [],
        choice: [],
        remove: [],
        immunity: [],
        push: null,
        unresolved: ['teste'],
        ...extra,
    });

    test('pdrVariable sem teto (max nem maxAttr) é recusado', () => {
        const problems = [];
        checkLevel(nivelBase({ pdrVariable: { min: 1, maxAttr: '', maxMult: 0, max: null } }), 'x', problems);
        assert.ok(problems.some((p) => /sem teto/.test(p)), problems.join(' | '));
    });

    test('pdrVariable com mínimo acima do teto é recusado', () => {
        const problems = [];
        checkLevel(nivelBase({ pdrVariable: { min: 3, maxAttr: '', maxMult: 0, max: 2 } }), 'x', problems);
        assert.ok(problems.some((p) => /mínimo acima do teto/.test(p)), problems.join(' | '));
    });

    test("pdrCondition 'sucesso-teste' sem pdrSucesso, ou pdrSucesso sem o teste, é recusado", () => {
        const semValor = [];
        checkLevel(nivelBase({ pdr: 3, pdrCondition: 'sucesso-teste', pdrSucesso: null }), 'x', semValor);
        assert.ok(semValor.some((p) => /andam juntos/.test(p)), semValor.join(' | '));
        const semTeste = [];
        checkLevel(nivelBase({ pdr: 3, pdrCondition: 'sucesso-teste', pdrSucesso: 2 }), 'x', semTeste);
        assert.ok(semTeste.some((p) => /sem teste/.test(p)), semTeste.join(' | '));
    });

    test('todos os Itens do snapshot passam no contrato de custo', () => {
        // Qualquer Item com nível tipado precisa de custo coerente com os campos novos.
        const erros = [];
        for (const it of ITEMS_43.filter((i) => i.type === 'form')) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const problems = [];
                checkLevel(l, it.name, problems);
                erros.push(...problems);
            }
        }
        assert.deepEqual(erros, []);
    });
});

describe('resolveLevel expõe o que o adaptador precisa', () => {
    test('opcional: pdr 0 e pdrOpcional 2; sucesso-teste: plano guarda pdrSucesso', () => {
        const vicio = itemPorId(VICIO).system.levels[2];
        const r1 = resolveLevel(vicio, { breathingLevel: 4, attrs: ATRIBUTOS });
        assert.equal(r1.plan.cost.pdr, 0);
        assert.equal(r1.plan.cost.pdrOpcional, 2);
        const brilho = itemPorId(BRILHO).system.levels[3];
        const r2 = resolveLevel(brilho, { breathingLevel: 4, attrs: ATRIBUTOS, invest: undefined });
        assert.equal(r2.plan.cost.pdr, 3);
        assert.equal(r2.plan.cost.pdrSucesso, 2);
    });
});

const FLUXO_DEZEMBRO = '07b1af90e2ca315e'; // Fluxo - Dezembro (nevasca), L245: "Custo: 2 Cristais"
const FLUXO_CORRIDA = 'ac3cf7cbb544f3f0'; // Fluxo - Corrida do Luar (nevasca), L299: "Custo: 2 Cristais"
const PRESAS = 'f93db5e0343724df'; // Técnica Combinada - Presas Giratórias (lobo), L151: "Custo: 2 PDR do praticante"

describe('Fluxos (nevasca): 2 Cristais por uso (L245, L299)', () => {
    test('L245: Fluxo - Dezembro debita 2 Cristais do praticante e não toca o PDR', async () => {
        reset();
        const actor = atorDe('nevasca', { recursos: { cristais: 3 } });
        const plan = await useFormItem(actor, itemPorId(FLUXO_DEZEMBRO), { level: 1 });
        assert.ok(plan, 'executa');
        const recursos = actor.updates.map((u) => u['system.breathingResources']).filter(Boolean);
        assert.equal(recursos.at(-1).cristais, 1, '3 - 2 = 1 Cristal');
        assert.deepEqual(atualizouPdr(actor), [50], 'PDR intacto');
    });

    test('L299: Fluxo - Corrida do Luar com 1 Cristal recusa antes de gastar (2 necessários)', async () => {
        reset();
        const actor = atorDe('nevasca', { recursos: { cristais: 1 } });
        assert.ok(!(await useFormItem(actor, itemPorId(FLUXO_CORRIDA), { level: 1 })), 'recusa');
        assert.equal(actor.updates.length, 0, 'nenhum update: nada gasto');
        assert.equal(log.rolls.length, 0, 'nenhuma rolagem');
        assert.match(log.warns.join(' | '), /Cristais insuficiente \(2 necessário\)/);
    });
});

describe('Técnica Combinada - Presas Giratórias (lobo): 2 PDR do praticante (L151)', () => {
    test('L151: Nível 3 debita 2 PDR (50 - 2)', async () => {
        reset();
        const actor = atorDe('lobo');
        const plan = await useFormItem(actor, itemPorId(PRESAS), { level: 3 });
        assert.ok(plan, 'executa');
        assert.equal(plan.cost.pdr, 2);
        assert.deepEqual(atualizouPdr(actor), [48]);
    });

    test('L151: com 1 PDR recusa antes de gastar (2 necessários)', async () => {
        reset();
        const actor = atorDe('lobo', { pdr: 1 });
        assert.ok(!(await useFormItem(actor, itemPorId(PRESAS), { level: 4 })), 'recusa');
        assert.deepEqual(atualizouPdr(actor), []);
        assert.equal(actor.updates.length, 0);
    });
});
