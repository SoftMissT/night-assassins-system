/**
 * Testes do Sistema de Pergaminhos (Lua, Sol, Sombras, Tempo) e penalidades da Respiração da Lua.
 * Fonte: `plans/docs-sistema/03 - Respirações/Respiração da Lua.md` L26-86.
 */
import './helpers/foundry-stubs.mjs';
import { beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { answerDialogs, log, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { hasNorm } from './helpers/norm.mjs';
import {
    DOMINIO_ATRIBUTOS,
    ESTUDO_ATRIBUTOS,
    FORMA_PROIBIDA_LUA_CD_VIT,
    FORMA_PROIBIDA_LUA_PDV_FORMULA,
    FORMA_PROIBIDA_LUA_PENALIDADE_DEX,
    FRAGMENTOS_POR_FORMA,
    MOTIVO_SEM_IDENTIFICACAO,
    LIMITE_FORMAS_HUMANAS_LUA,
    PERGAMINHO_BREATHINGS,
    PERGAMINHO_FLAG_KEY,
    PERGAMINHO_FLAG_SCOPE,
    classificacaoFormaLua,
    concederFragmento,
    ehExterminadorCorrompido,
    ehFormaHumanaLua,
    ehFormaProibidaLua,
    definirCds,
    estadoForma,
    idPergaminhoDoItem,
    penalidadeFormaProibidaLua,
    penalidadeFormasHumanasLua,
    podeUsarForma,
    registrarDominio,
    registrarEstudo,
    registrarFormaHumanaLua,
    resultadoTesteVitFormaProibida,
    seloPergaminho,
} from '../module/core/pergaminhos.mjs';
import { techniqueRows } from '../module/core/forms-rows.mjs';
import { FORM_TYPE } from '../module/core/forms-item.mjs';
import { buildMacroFiles, GM_GUARD } from '../tools/build-macro-sources.mjs';

const { askFormItemLevel, useFormItem } = await import('../module/apps/form-item-use.mjs');
const { catalogExecIdOf, catalogIdOfFormItem } = await import('../module/core/breathing.mjs');
const { SlayerSheet } = await import('../module/sheets/slayer-sheet.mjs');
const { aplicarPenalidadesLua, useForm } = await import('../module/apps/combat-actions.mjs');

const root = new URL('../', import.meta.url);
const moduleBase = new URL('module/', root).href;
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

const atorComFlags = (pergaminhos = {}, { breathing = 'lua', breathingLevel = 4, extra = {} } = {}) => ({
    id: 'slayer-1',
    name: 'Michikatsu',
    type: 'slayer',
    isOwner: true,
    flags: {
        [PERGAMINHO_FLAG_SCOPE]: {
            [PERGAMINHO_FLAG_KEY]: pergaminhos,
        },
    },
    getFlag(scope, key) {
        return this.flags?.[scope]?.[key];
    },
    async setFlag(scope, key, value) {
        this.flags[scope] ??= {};
        this.flags[scope][key] = value;
    },
    system: {
        level: 10,
        resources: { pdr: { value: 20 }, pdv: { value: 30 } },
        actions: { ataque: false, unica: false, especial: false, movimento: false, reacao: false },
        passives: {},
        breathingResources: {},
        breathingStates: [],
        derived: {
            breathing: { key: breathing },
            breathingLevel,
            attributes: { for: 3, dex: 3, vit: 3, int: 3, sab: 3, car: 3 },
            bonuses: { acerto: { total: 0 } },
            alma: { formPdrReduction: 0 },
        },
        ...extra,
    },
    items: [],
    statuses: new Set(),
    async update() {},
});

describe('pergaminhos: regras puras (Respiração da Lua.md L26-60)', () => {
    test('constantes da fonte: 4 Respirações, 3 Fragmentos por Forma, atributos de estudo e domínio', () => {
        assert.deepEqual(PERGAMINHO_BREATHINGS, ['lua', 'sol', 'sombras', 'tempo']);
        assert.equal(FRAGMENTOS_POR_FORMA, 3, 'Respiração da Lua.md L28: 3 Fragmentos por Forma');
        assert.deepEqual(ESTUDO_ATRIBUTOS, ['INT', 'SAB'], 'Respiração da Lua.md L42: INT ou SAB');
        assert.deepEqual(
            DOMINIO_ATRIBUTOS,
            ['FOR', 'DEX', 'VIT'],
            'Respiração da Lua.md L52: FOR, DEX ou VIT'
        );
    });

    test('Forma da Lua sem dados fica bloqueada com motivo "Pergaminho: 0/3 Fragmentos" (L28)', () => {
        const ator = atorComFlags({});
        assert.deepEqual(estadoForma(ator, 'lua_01'), {
            fragmentos: 0,
            compreendidos: 0,
            aprendida: false,
        });
        assert.deepEqual(podeUsarForma(ator, 'lua_01'), {
            ok: false,
            motivo: 'Pergaminho: 0/3 Fragmentos',
        });
    });

    test('concederFragmento é puro, limita em 3 e atualiza o motivo com a contagem (L28)', () => {
        const f0 = {};
        const f1 = concederFragmento(f0, 'lua_01', 1);
        assert.deepEqual(f0, {}, 'não muta o objeto original');
        assert.equal(estadoForma(f1, 'lua_01').fragmentos, 1);
        assert.deepEqual(podeUsarForma(atorComFlags(f1), 'lua_01'), {
            ok: false,
            motivo: 'Pergaminho: 1/3 Fragmentos',
        });

        const f3 = concederFragmento(f1, 'lua_01', 5);
        assert.equal(estadoForma(f3, 'lua_01').fragmentos, 3, 'teto de 3 Fragmentos');
    });

    test('estudo (L38-46) e domínio (L48-56): 3 compreendidos sem domínio continua bloqueada; domínio com sucesso libera', () => {
        let flags = concederFragmento({}, 'lua_01', 3);

        // Falha no estudo não compreende (L46)
        flags = registrarEstudo(flags, 'lua_01', false);
        assert.equal(estadoForma(flags, 'lua_01').compreendidos, 0);

        // 3 sucessos no estudo (L44)
        flags = registrarEstudo(flags, 'lua_01', true);
        flags = registrarEstudo(flags, 'lua_01', true);
        // Domínio antes de compreender os 3 não aprende (L50)
        assert.equal(estadoForma(registrarDominio(flags, 'lua_01', true), 'lua_01').aprendida, false);

        flags = registrarEstudo(flags, 'lua_01', true);
        assert.deepEqual(estadoForma(flags, 'lua_01'), {
            fragmentos: 3,
            compreendidos: 3,
            aprendida: false,
        });

        // 3 compreendidos sem domínio -> bloqueada (L48-54)
        const semDominio = podeUsarForma(atorComFlags(flags), 'lua_01');
        assert.equal(semDominio.ok, false);

        // Falha no domínio -> continua bloqueada (L56)
        flags = registrarDominio(flags, 'lua_01', false);
        assert.equal(estadoForma(flags, 'lua_01').aprendida, false);
        assert.equal(podeUsarForma(atorComFlags(flags), 'lua_01').ok, false);

        // Sucesso no domínio -> aprendida e liberada (L54)
        flags = registrarDominio(flags, 'lua_01', true);
        assert.deepEqual(estadoForma(flags, 'lua_01'), {
            fragmentos: 3,
            compreendidos: 3,
            aprendida: true,
        });
        assert.deepEqual(podeUsarForma(atorComFlags(flags), 'lua_01'), { ok: true });
    });

    test('aprender uma Forma não libera outra (Respiração da Lua.md L58)', () => {
        let flags = concederFragmento({}, 'lua_01', 3);
        flags = registrarEstudo(flags, 'lua_01', true);
        flags = registrarEstudo(flags, 'lua_01', true);
        flags = registrarEstudo(flags, 'lua_01', true);
        flags = registrarDominio(flags, 'lua_01', true);

        const ator = atorComFlags(flags);
        assert.equal(podeUsarForma(ator, 'lua_01').ok, true);
        assert.deepEqual(podeUsarForma(ator, 'lua_02'), {
            ok: false,
            motivo: 'Pergaminho: 0/3 Fragmentos',
        });
    });

    test('Sol, Sombras e Tempo usam a mesma regra de Pergaminhos; Chamas é sempre ok', () => {
        const ator = atorComFlags({});
        for (const id of ['sol_01', 'sombras_01', 'tempo_01']) {
            assert.deepEqual(podeUsarForma(ator, id), {
                ok: false,
                motivo: 'Pergaminho: 0/3 Fragmentos',
            });
        }
        assert.deepEqual(podeUsarForma(ator, 'chamas_01'), { ok: true });
        assert.deepEqual(podeUsarForma(ator, 'nevoa_03'), { ok: true });
    });

    test('requisito de Nível de Respiração continua valendo após aprender a Forma (L54)', () => {
        let flags = concederFragmento({}, 'lua_09', 3);
        flags = registrarEstudo(flags, 'lua_09', true);
        flags = registrarEstudo(flags, 'lua_09', true);
        flags = registrarEstudo(flags, 'lua_09', true);
        flags = registrarDominio(flags, 'lua_09', true);

        // lua_09 exige Respiração Nível 2 no catálogo
        const atorNivel1 = atorComFlags(flags, { breathing: 'lua', breathingLevel: 1 });
        assert.deepEqual(podeUsarForma(atorNivel1, 'lua_09'), {
            ok: false,
            motivo: 'Requer Respiração Nível 2',
        });

        const atorNivel2 = atorComFlags(flags, { breathing: 'lua', breathingLevel: 2 });
        assert.deepEqual(podeUsarForma(atorNivel2, 'lua_09'), { ok: true });
    });
});

describe('penalidades da Respiração da Lua (Respiração da Lua.md L64-86)', () => {
    test('classificação: 1ª-8ª Humanas, 9ª-16ª Proibidas', () => {
        assert.equal(classificacaoFormaLua('lua_01'), 'humana');
        assert.equal(classificacaoFormaLua('lua_08'), 'humana');
        assert.equal(ehFormaHumanaLua('lua_08'), true);
        assert.equal(ehFormaProibidaLua('lua_08'), false);

        assert.equal(classificacaoFormaLua('lua_09'), 'proibida');
        assert.equal(classificacaoFormaLua('lua_16'), 'proibida');
        assert.equal(ehFormaProibidaLua('lua_09'), true);
        assert.equal(ehFormaHumanaLua('lua_09'), false);
        assert.equal(classificacaoFormaLua('chamas_01'), null);
    });

    test('Formas Humanas (L66-72): 3+ diferentes no combate -> 1 Exaustão no fim; Corrompido isento', () => {
        assert.equal(LIMITE_FORMAS_HUMANAS_LUA, 3);

        // Repetir a mesma Forma não soma distintas
        let usadas = registrarFormaHumanaLua([], 'lua_01');
        usadas = registrarFormaHumanaLua(usadas, 'lua_01');
        usadas = registrarFormaHumanaLua(usadas, 'lua_02');
        assert.deepEqual(usadas, ['lua_01', 'lua_02']);
        assert.deepEqual(penalidadeFormasHumanasLua(usadas), {
            aplica: false,
            exaustao: 0,
            distintas: 2,
            isentoCorrompido: false,
        });

        // 3ª Forma Humana diferente -> +1 Exaustão ao final do confronto
        usadas = registrarFormaHumanaLua(usadas, 'lua_03');
        assert.deepEqual(penalidadeFormasHumanasLua(usadas), {
            aplica: true,
            exaustao: 1,
            distintas: 3,
            isentoCorrompido: false,
        });

        // Exterminador Corrompido não sofre essa penalidade específica (L72)
        const corrompido = atorComFlags({}, { extra: { originId: 'exterminador_corrompido' } });
        assert.equal(ehExterminadorCorrompido(corrompido), true);
        assert.deepEqual(
            penalidadeFormasHumanasLua(usadas, { corrompido: ehExterminadorCorrompido(corrompido) }),
            {
                aplica: false,
                exaustao: 0,
                distintas: 3,
                isentoCorrompido: true,
            }
        );
    });

    test('Formas Proibidas 9ª-16ª (L74-86): humano sofre 1 Exaustão + 1d6 PDV sem Resistência + VIT CD 12 (-2 DEX), 1x por execução', () => {
        assert.equal(FORMA_PROIBIDA_LUA_CD_VIT, 12);
        assert.equal(FORMA_PROIBIDA_LUA_PDV_FORMULA, '1d6');
        assert.equal(FORMA_PROIBIDA_LUA_PENALIDADE_DEX, -2);

        const pen = penalidadeFormaProibidaLua('lua_09');
        assert.deepEqual(pen, {
            aplica: true,
            exaustao: 1,
            perdaPdvFormula: '1d6',
            ignoraResistencia: true,
            testeVit: {
                atributo: 'VIT',
                cd: 12,
                falhaPenalidadeDex: -2,
                duracao: 'fim-do-combate',
            },
            vezesPorExecucao: 1,
            corrompido: false,
            ignorada: null,
            precisaEscolha: false,
        });

        assert.deepEqual(resultadoTesteVitFormaProibida(11), {
            passou: false,
            cd: 12,
            penalidadeDex: -2,
            duracao: 'fim-do-combate',
        });
        assert.deepEqual(resultadoTesteVitFormaProibida(12), {
            passou: true,
            cd: 12,
            penalidadeDex: 0,
            duracao: 'fim-do-combate',
        });

        // Forma Humana não aplica desgaste de Forma Proibida
        assert.equal(penalidadeFormaProibidaLua('lua_01').aplica, false);
    });

    test('Formas Proibidas (L82-84): Corrompido escolhe ignorar Exaustão ou PDV; teste de VIT continua necessário', () => {
        const semEscolha = penalidadeFormaProibidaLua('lua_16', { corrompido: true });
        assert.equal(semEscolha.precisaEscolha, true);
        assert.equal(semEscolha.testeVit.cd, 12);

        const ignoraExaustao = penalidadeFormaProibidaLua('lua_16', {
            corrompido: true,
            ignorar: 'exaustao',
        });
        assert.equal(ignoraExaustao.exaustao, 0);
        assert.equal(ignoraExaustao.perdaPdvFormula, '1d6');
        assert.equal(ignoraExaustao.ignoraResistencia, true);
        assert.equal(ignoraExaustao.testeVit.cd, 12);
        assert.equal(ignoraExaustao.vezesPorExecucao, 1);

        const ignoraPdv = penalidadeFormaProibidaLua('lua_16', {
            corrompido: true,
            ignorar: 'pdv',
        });
        assert.equal(ignoraPdv.exaustao, 1);
        assert.equal(ignoraPdv.perdaPdvFormula, null);
        assert.equal(ignoraPdv.ignoraResistencia, false);
        assert.equal(ignoraPdv.testeVit.cd, 12);
        assert.equal(ignoraPdv.vezesPorExecucao, 1);
    });
});

describe('forms-rows.mjs: Forma de Pergaminho não some e mostra selo "Pergaminho x/3"', () => {
    const luaItem = (id, catalogId, req = 1) => ({
        id,
        name: `Forma ${catalogId}`,
        type: FORM_TYPE,
        system: {
            breathing: 'lua',
            catalogId,
            requiredBreathingLevel: req,
            maneuver: { label: 'Ataque', mode: 'one', keys: ['ataque'] },
            levels: [{ level: req, mechanic: 'dano-simples', cost: { pdr: 2 }, damage: [], note: 'ok' }],
        },
    });

    test('Forma não aprendida permanece na lista como bloqueada com selo e flags de estudo/domínio', () => {
        const [r0] = techniqueRows({
            items: [luaItem('i1', 'lua_01', 1)],
            levels: { lua: 4 },
            primaryKey: 'lua',
            pergaminhos: {},
        });
        assert.equal(r0.unlocked, false);
        assert.equal(r0.reason, 'Pergaminho 0/3');
        assert.equal(r0.pergaminho.selo, 'Pergaminho 0/3');
        assert.equal(r0.pergaminho.podeEstudar, false);
        assert.equal(r0.pergaminho.podeDominar, false);

        // 2 Fragmentos, 1 compreendido -> pode estudar, ainda não pode dominar
        const flagsEstudo = registrarEstudo(concederFragmento({}, 'lua_01', 2), 'lua_01', true);
        const [r1] = techniqueRows({
            items: [luaItem('i1', 'lua_01', 1)],
            levels: { lua: 4 },
            primaryKey: 'lua',
            pergaminhos: flagsEstudo,
        });
        assert.equal(r1.unlocked, false);
        assert.equal(r1.pergaminho.selo, 'Pergaminho 2/3');
        assert.equal(r1.pergaminho.podeEstudar, true);
        assert.equal(r1.pergaminho.podeDominar, false);

        // 3 compreendidos -> pode dominar, ainda bloqueada
        let flagsDominar = concederFragmento({}, 'lua_01', 3);
        flagsDominar = registrarEstudo(flagsDominar, 'lua_01', true);
        flagsDominar = registrarEstudo(flagsDominar, 'lua_01', true);
        flagsDominar = registrarEstudo(flagsDominar, 'lua_01', true);
        const [r2] = techniqueRows({
            items: [luaItem('i1', 'lua_01', 1)],
            levels: { lua: 4 },
            primaryKey: 'lua',
            pergaminhos: flagsDominar,
        });
        assert.equal(r2.unlocked, false);
        assert.equal(r2.pergaminho.selo, 'Pergaminho 3/3');
        assert.equal(r2.pergaminho.podeEstudar, false);
        assert.equal(r2.pergaminho.podeDominar, true);

        // Dominada -> liberada se nível de Respiração suficiente, ou bloqueada por nível (L54)
        const flagsAprendida = registrarDominio(flagsDominar, 'lua_01', true);
        const [rOk] = techniqueRows({
            items: [luaItem('i1', 'lua_01', 1)],
            levels: { lua: 1 },
            primaryKey: 'lua',
            pergaminhos: flagsAprendida,
        });
        assert.equal(rOk.unlocked, true);
        assert.equal(rOk.pergaminho.aprendida, true);
        assert.equal(rOk.pergaminho.selo, '');

        const flagsL9 = registrarDominio(
            registrarEstudo(
                registrarEstudo(
                    registrarEstudo(concederFragmento({}, 'lua_09', 3), 'lua_09', true),
                    'lua_09',
                    true
                ),
                'lua_09',
                true
            ),
            'lua_09',
            true
        );
        const [rNivel] = techniqueRows({
            items: [luaItem('i9', 'lua_09', 2)],
            levels: { lua: 1 },
            primaryKey: 'lua',
            pergaminhos: flagsL9,
        });
        assert.equal(rNivel.unlocked, false);
        assert.equal(rNivel.reason, 'Resp. nível 2');
    });

    test('seloPergaminho devolve exige: false para Respirações comuns', () => {
        assert.equal(seloPergaminho({}, 'chamas_01').exige, false);
    });
});

describe('form-item-use.mjs: gate de Pergaminho antes de abrir diálogo ou executar Forma', () => {
    beforeEach(() => reset());

    test('askFormItemLevel e useFormItem recusam Forma da Lua não aprendida sem abrir diálogo', async () => {
        const ator = atorComFlags({});
        const item = {
            id: 'lua-item-1',
            name: 'Lua Negra, Palácio Vespertino',
            type: FORM_TYPE,
            system: {
                breathing: 'lua',
                catalogId: 'lua_01',
                requiredBreathingLevel: 1,
                maneuver: { label: 'Reação', mode: 'one', keys: ['reacao'] },
                levels: [{ level: 1, mechanic: 'dano-simples', cost: { pdr: 2 }, damage: [] }],
            },
        };

        assert.equal(await askFormItemLevel(ator, item), null);
        assert.equal(log.dialogs, 0);
        assert.ok(log.warns.some((w) => w.includes('Pergaminho: 0/3 Fragmentos')));

        reset();
        assert.equal(await useFormItem(ator, item, { level: 1 }), null);
        assert.ok(log.warns.some((w) => w.includes('Pergaminho: 0/3 Fragmentos')));
    });
});

describe('macro do Mestre: Pergaminhos: conceder Fragmento', () => {
    beforeEach(() => {
        reset();
        game.user.character = undefined;
        canvas.tokens.controlled = [];
        game.actors = { contents: [], get: () => undefined };
    });

    test('macro gerada e JSON em disco têm guarda de GM e gravam em flags.night-assassins.pergaminhos', async () => {
        const entry = buildMacroFiles().find(({ file }) => file === 'pergaminhos-conceder-fragmento.json');
        assert.ok(entry, 'macro pergaminhos-conceder-fragmento.json existe no gerador');
        assert.ok(entry.doc.command.startsWith(GM_GUARD + '\n'));
        assert.ok(hasNorm(entry.doc.command, 'concederFragmento(atuais, catalogId, 1)'));

        const onDisk = JSON.parse(
            readFileSync(new URL('src-packs/macros-sistema/pergaminhos-conceder-fragmento.json', root), 'utf8')
        );
        assert.deepEqual(onDisk, entry.doc);

        const fn = new AsyncFunction(
            entry.doc.command.replaceAll('/systems/night-assassins/module/', moduleBase)
        );

        // Jogador não-GM não consegue conceder Fragmento
        const ator = atorComFlags({});
        game.user.isGM = false;
        canvas.tokens.controlled = [{ actor: ator }];
        await fn();
        assert.deepEqual(log.warns, ['Somente o Mestre.']);
        assert.equal(estadoForma(ator, 'lua_01').fragmentos, 0);

        // GM concede +1 Fragmento na Forma escolhida
        reset();
        game.user.isGM = true;
        canvas.tokens.controlled = [{ actor: ator }];
        answerDialogs('lua', 'lua_01', { cdEstudo: 15, cdDominio: 18 });
        await fn();
        assert.deepEqual(estadoForma(ator, 'lua_01'), {
            fragmentos: 1,
            compreendidos: 0,
            aprendida: false,
            cdEstudo: 15,
            cdDominio: 18,
        });
        // Em branco (0) mantém as CDs gravadas; cancelar não concede nada
        answerDialogs('lua', 'lua_01', { cdEstudo: 0, cdDominio: 0 });
        await fn();
        assert.equal(estadoForma(ator, 'lua_01').cdDominio, 18);
        assert.equal(estadoForma(ator, 'lua_01').fragmentos, 2);
        answerDialogs('lua', 'lua_01', false);
        await fn();
        assert.equal(estadoForma(ator, 'lua_01').fragmentos, 2);
        assert.ok(log.infos.some((m) => m.includes('1/3 Fragmentos')));
    });
});

describe('Wave 2: ficha (slayer-sheet) e combat-actions (useForm + penalidades da Lua)', () => {
    beforeEach(() => {
        reset();
        game.combat = null;
    });

    test('ficha mostra selo Pergaminho e botões Estudar (INT/SAB) e Dominar (FOR/DEX/VIT), e slayer-sheet passa pergaminhos', () => {
        const hbs = readFileSync(new URL('templates/actor/slayer-sheet.hbs', root), 'utf8');
        const js = readFileSync(new URL('module/sheets/slayer-sheet.mjs', root), 'utf8');

        assert.ok(hasNorm(hbs, 'data-action="estudarPergaminho"'), 'botão Estudar na ficha');
        assert.ok(hasNorm(hbs, 'Estudar (INT/SAB)'), 'rótulo Estudar (INT/SAB)');
        assert.ok(hasNorm(hbs, 'data-action="dominarPergaminho"'), 'botão Dominar na ficha');
        assert.ok(hasNorm(hbs, 'Dominar (FOR/DEX/VIT)'), 'rótulo Dominar (FOR/DEX/VIT)');

        assert.ok(
            hasNorm(js, 'pergaminhos: actor.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {}'),
            'slayer-sheet passa pergaminhos para techniqueRows'
        );
        assert.ok(hasNorm(js, 'estudarPergaminho: this._onEstudarPergaminho'));
        assert.ok(hasNorm(js, 'dominarPergaminho: this._onDominarPergaminho'));
    });

    test('useForm recusa Forma da Lua não aprendida antes de gastar PDR ou ações', async () => {
        const ator = atorComFlags({});
        let updated = false;
        ator.update = async () => {
            updated = true;
        };
        const form = {
            id: 'lua_01',
            name: 'Lua Negra, Palácio Vespertino',
            breathing: 'lua',
            unlocked: true,
            levels: [{ level: 1, cost: 2, damage: '2d6', effect: '' }],
        };
        await useForm(ator, form, 1);
        assert.equal(updated, false, 'não gastou PDR nem ações');
        assert.ok(log.warns.some((w) => w.includes('Pergaminho: 0/3 Fragmentos')));
    });

    test('aplicarPenalidadesLua rastreia Formas Humanas distintas em combate e aplica desgaste em Forma Proibida', async () => {
        const ator = atorComFlags({});
        const updates = [];
        ator.system.death = { exhaustion: 0 };
        ator.update = async (patch) => {
            updates.push(patch);
            if ('system.death.exhaustion' in patch)
                ator.system.death.exhaustion = patch['system.death.exhaustion'];
            if ('system.resources.pdv.value' in patch)
                ator.system.resources.pdv.value = patch['system.resources.pdv.value'];
        };

        // Formas Humanas em combate: deduplicadas
        game.combat = { started: true, id: 'c1', round: 1 };
        await aplicarPenalidadesLua(ator, 'lua_01');
        await aplicarPenalidadesLua(ator, 'lua_01');
        await aplicarPenalidadesLua(ator, 'lua_02');
        await aplicarPenalidadesLua(ator, 'lua_03');
        assert.deepEqual(ator.getFlag(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate'), [
            'lua_01',
            'lua_02',
            'lua_03',
        ]);

        // Forma Proibida (humano): +1 Exaustão + perda de 1d6 PDV sem Resistência + teste de VIT CD 12
        const pdvAntes = ator.system.resources.pdv.value;
        const res = await aplicarPenalidadesLua(ator, 'lua_09');
        assert.equal(res.tipo, 'proibida');
        assert.equal(ator.system.death.exhaustion, 1);
        assert.ok(ator.system.resources.pdv.value < pdvAntes, 'perdeu PDV diretamente sem Resistência');
        assert.equal(res.pen.testeVit.cd, 12);
    });
});

const dirFormas = new URL('src-packs/formas/', root);
/** Itens de Forma e combo do pacote, com `id` como no Foundry. */
const itensDoPacote = readdirSync(dirFormas)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(new URL(f, dirFormas), 'utf8')))
    .filter((d) => PERGAMINHO_BREATHINGS.includes(d.system?.breathing))
    .map((d) => ({ ...d, id: d._id }));

describe('Itens do pacote sempre têm Forma de Pergaminho identificada', () => {
    beforeEach(() => reset());

    test('nenhum Item de Forma de lua/sol/sombras/tempo em src-packs/formas tem catalogId vazio', () => {
        const formas = itensDoPacote.filter((i) => i.type === FORM_TYPE);
        for (const key of PERGAMINHO_BREATHINGS) assert.ok(formas.some((i) => i.system.breathing === key), key);
        assert.deepEqual(formas.filter((i) => !i.system.catalogId).map((i) => i.name), []);
        const esperado = {
            '0fa9e8bd7cf30418': 'lua_11',
            '8b43f2dcd42a1f9c': 'tempo_01',
            '8f9bf403feafd666': 'tempo_08',
            '018df44ac31dc03a': 'sol_05',
            b19742104763823e: 'sol_01',
        };
        for (const [id, catalogId] of Object.entries(esperado)) {
            const it = formas.find((i) => i.id === id);
            assert.equal(it.system.catalogId, catalogId, it.name);
            // O id serve ao Pergaminho; a execução continua no próprio Item, não na Forma pai do catálogo.
            assert.equal(catalogExecIdOf(it.system), '', it.name);
        }
    });

    test('toda linha bloqueada da ficha leva data-form preenchido e o Pergaminho aprendido a libera', () => {
        const hbs = readFileSync(new URL('templates/actor/slayer-sheet.hbs', root), 'utf8');
        for (const acao of ['estudarPergaminho', 'dominarPergaminho'])
            assert.match(hbs, new RegExp(`data-action="${acao}"[^>]*data-form="\\{\\{catalogId\\}\\}"`));
        const base = {
            items: itensDoPacote,
            levels: Object.fromEntries(PERGAMINHO_BREATHINGS.map((k) => [k, 4])),
            primaryKey: 'lua',
        };
        const linhas = techniqueRows({ ...base, pergaminhos: {} });
        assert.ok(linhas.length > 0);
        for (const l of linhas) if (l.pergaminho?.exige) assert.match(l.catalogId, /^(lua|sol|sombras|tempo)_\d\d$/, l.name);
        for (const it of itensDoPacote.filter((i) => i.type === FORM_TYPE)) {
            const id = idPergaminhoDoItem(it);
            const flags = { [id]: { fragmentos: 3, compreendidos: 3, aprendida: true } };
            assert.deepEqual(podeUsarForma(atorComFlags(flags), id), { ok: true }, it.name);
        }
    });

    test('Item sem catalogId resolve pelo groupKey, itemKey, nome ou ordem da Forma', () => {
        const item = (system, extra = {}) => ({ id: 'x1', type: FORM_TYPE, name: 'Sem número', system, ...extra });
        assert.equal(idPergaminhoDoItem(item({ breathing: 'lua', groupKey: 'lua.11' })), 'lua_11');
        assert.equal(idPergaminhoDoItem(item({ breathing: 'sol', itemKey: 'sol.5.2' })), 'sol_05');
        assert.equal(idPergaminhoDoItem(item({ breathing: 'tempo' }, { name: '8ª Hora - Vício' })), 'tempo_08');
        assert.equal(idPergaminhoDoItem(item({ breathing: 'lua', order: 3 })), 'lua_03');
        assert.equal(idPergaminhoDoItem(item({ breathing: 'chamas', order: 3 })), '', 'fora do Pergaminho não infere');
        assert.equal(catalogIdOfFormItem({}), '');
    });

    test('Item que não resolve mostra o motivo e o Mestre libera por concessão na macro', async () => {
        const item = { id: 'caseira', type: FORM_TYPE, name: 'Forma da mesa', system: { breathing: 'lua', order: 99 } };
        const id = idPergaminhoDoItem(item);
        assert.equal(id, 'item:caseira');
        const ator = atorComFlags({});
        ator.items = [item];
        assert.equal(MOTIVO_SEM_IDENTIFICACAO, 'Forma sem identificação: avise o Mestre');
        assert.equal(podeUsarForma(ator, id, { breathing: 'lua' }).motivo, MOTIVO_SEM_IDENTIFICACAO);
        const { doc } = buildMacroFiles().find(({ file }) => file === 'pergaminhos-conceder-fragmento.json');
        const fn = new AsyncFunction(doc.command.replaceAll('/systems/night-assassins/module/', moduleBase));
        game.user.isGM = true;
        canvas.tokens.controlled = [{ actor: ator }];
        for (let i = 0; i < 3; i += 1) {
            answerDialogs('lua', id, { cdEstudo: 12, cdDominio: 14 });
            await fn();
        }
        let flags = ator.flags[PERGAMINHO_FLAG_SCOPE][PERGAMINHO_FLAG_KEY];
        for (let i = 0; i < 3; i += 1) flags = registrarEstudo(flags, id, true);
        flags = registrarDominio(flags, id, true);
        assert.deepEqual(podeUsarForma(atorComFlags(flags), id, { breathing: 'lua' }), { ok: true });
    });
});

describe('Estudar e Dominar usam a CD gravada pelo Mestre', () => {
    beforeEach(() => reset());
    const alvo = { dataset: { form: 'lua_01', name: 'Lua Negra' } };
    const ficha = (ator) => ({ isEditable: true, document: ator });

    test('sem CD gravada o botão avisa e não rola', async () => {
        const estudar = atorComFlags({ lua_01: { fragmentos: 1 } });
        await SlayerSheet._onEstudarPergaminho.call(ficha(estudar), null, alvo);
        const dominar = atorComFlags({ lua_01: { fragmentos: 3, compreendidos: 3 } });
        await SlayerSheet._onDominarPergaminho.call(ficha(dominar), null, alvo);
        assert.equal(log.warns.length, 2);
        for (const w of log.warns) assert.match(w, /o Mestre define a CD/);
        assert.equal(log.rolls.length, 0);
        assert.equal(log.dialogs, 0);
    });

    test('ciclo completo rola contra a CD gravada, ignora CD vinda do diálogo e preserva as CDs', async () => {
        let flags = {};
        for (let i = 0; i < 3; i += 1) flags = concederFragmento(flags, 'lua_01', 1);
        const ator = atorComFlags(definirCds(flags, 'lua_01', { cdEstudo: 15, cdDominio: 18 }));
        const estado = () => estadoForma(ator, 'lua_01');
        // Falha: 14 contra 15, mesmo com o jogador mandando cd: 1
        answerDialogs({ attr: 'INT', cd: 1 });
        nextRolls({ total: 14, natural: 14 });
        await SlayerSheet._onEstudarPergaminho.call(ficha(ator), null, alvo);
        assert.equal(estado().compreendidos, 0);
        for (let i = 0; i < 3; i += 1) {
            answerDialogs({ attr: 'SAB' });
            nextRolls({ total: 15, natural: 15 });
            await SlayerSheet._onEstudarPergaminho.call(ficha(ator), null, alvo);
        }
        assert.equal(estado().compreendidos, 3);
        answerDialogs({ attr: 'FOR', cd: 1 });
        nextRolls({ total: 17, natural: 17 });
        await SlayerSheet._onDominarPergaminho.call(ficha(ator), null, alvo);
        assert.equal(estado().aprendida, false, '17 falha contra CD 18');
        answerDialogs({ attr: 'FOR' });
        nextRolls({ total: 18, natural: 18 });
        await SlayerSheet._onDominarPergaminho.call(ficha(ator), null, alvo);
        assert.deepEqual(estado(), { fragmentos: 3, compreendidos: 3, aprendida: true, cdEstudo: 15, cdDominio: 18 });
        const js = readFileSync(new URL('module/sheets/slayer-sheet.mjs', root), 'utf8');
        assert.doesNotMatch(js, /name="cd"/, 'a ficha não tem campo de CD');
    });
});
