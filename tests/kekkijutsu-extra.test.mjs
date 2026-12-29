/**
 * Kekkijutsus extras criados pelo Guia de Criação de Kekkijutsu do Mestre: 20 novos Itens, 2 por escala (§18),
 * sem colisão com kekkijutsus-sistema.mjs nem kekkijutsus-fonte.mjs.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { KEKKIJUTSUS_EXTRA, numeros, sistemaSystem } from '../tools/lib/kekkijutsus-extra.mjs';
import { KEKKIJUTSUS_SISTEMA } from '../tools/lib/kekkijutsus-sistema.mjs';
import { KEKKIJUTSUS_FONTE } from '../tools/lib/kekkijutsus-fonte.mjs';
import {
    KEKKIJUTSU_ACTIONS,
    KEKKIJUTSU_ATTRIBUTES,
    KEKKIJUTSU_CASTING,
    KEKKIJUTSU_DAMAGE,
    KEKKIJUTSU_LIMITATIONS,
    KEKKIJUTSU_SCALES,
    KEKKIJUTSU_TYPES,
    KEKKIJUTSU_WOUNDS,
    kekkijutsuCost,
} from '../module/core/kekkijutsu.mjs';
import { kekkijutsuRoll } from '../module/core/oni.mjs';
import { STATUSES } from '../module/core/statuses.mjs';
import { kekkijutsuDataModel } from '../module/data/kekkijutsu.mjs';
import { fieldsStub, TypeDataModelStub } from './helpers/foundry-fields-stub.mjs';

// Guia §9: custo por status e turnos (1 a 5), conferido de forma independente.
const STATUS_COST = {
    amedrontado: [1, 2, 4, 5, 6],
    vulneravel: [2, 3, 5, 6, 7],
    restricao: [2, 3, 5, 6, 7],
    exaustao: [2, 3, 5, 6, 7],
    atordoado: [3, 4, 6, 8, 9],
    invisivel: [3, 4, 6, 8, 9],
    dominio: [4, 5, 7, 9, 10],
    regeneracao_ativa: [4, 5, 7, 9, 10],
};
const SO_NO_GUIA = ['dominio', 'regeneracao_ativa'];
// Guia §18: faixa de custo e dano ([dados, faces]); Rei Oni sem teto.
const FAIXA = {
    minion: { custo: [1, 3], dano: [[1, 6], [1, 8]] },
    oni_comum: { custo: [3, 5], dano: [[1, 8], [2, 6]] },
    elite: { custo: [5, 8], dano: [[2, 8], [3, 6]] },
    subchefe: { custo: [7, 10], dano: [[3, 8], [4, 6]] },
    boss_missao: { custo: [8, 13], dano: [[4, 8], [4, 10]] },
    boss_arco: { custo: [10, 16], dano: [[5, 8], [6, 8]] },
    boss_campanha: { custo: [12, 20], dano: [[6, 8], [6, 10]] },
    lua_inferior: { custo: [12, 18], dano: [[5, 10], [7, 8]] },
    lua_superior: { custo: [15, 25], dano: [[7, 8], [8, 10]] },
    rei_oni: { custo: [20, Infinity], dano: null },
};
// Guia §20: contrajogos permitidos.
const CONTRAJOGO = [
    'pode ser esquivado', 'pode ser bloqueado', 'pode ser resistido', 'pode ser interrompido', 'exige linha de visão',
    'exige sangue no campo', 'exige alvo ferido', 'exige concentração', 'tem preparação visível', 'tem área marcada',
    'Nichirin pode cortar', 'Glicínia pode enfraquecer', 'Lâmina Carmesim pode interromper', 'Sol encerra ou suprime',
    'falha consome PDK', 'uso limitado por combate',
];
const ORDEM = KEKKIJUTSU_SCALES.map((s) => s.id);
const desde = (escala, minimo) => ORDEM.indexOf(escala) >= ORDEM.indexOf(minimo);
const media = ([dados, faces]) => (dados * (faces + 1)) / 2;

describe('kekkijutsus-extra: conjunto e unicidade', () => {
    test('tem 20 Kekkijutsus novos, exatamente 2 por escala', () => {
        assert.equal(KEKKIJUTSUS_EXTRA.length, 20);
        for (const { id } of KEKKIJUTSU_SCALES) {
            assert.equal(KEKKIJUTSUS_EXTRA.filter((k) => k.escala === id).length, 2, id);
        }
    });

    test('chaves e nomes são únicos internamente e não colidem com sistema nem fonte', () => {
        const keysExistentes = new Set([
            ...KEKKIJUTSUS_SISTEMA.map((k) => k.key),
            ...KEKKIJUTSUS_FONTE.map((k) => k.key),
        ]);
        const nomesExistentes = new Set([
            ...KEKKIJUTSUS_SISTEMA.map((k) => k.name.toLowerCase()),
            ...KEKKIJUTSUS_FONTE.map((k) => k.name.toLowerCase()),
        ]);
        const keysNovas = new Set();
        const nomesNovos = new Set();

        for (const k of KEKKIJUTSUS_EXTRA) {
            assert.match(k.name, /^.+ \(.+\)$/, k.name);
            assert.ok(!keysNovas.has(k.key), `key duplicada: ${k.key}`);
            assert.ok(!nomesNovos.has(k.name.toLowerCase()), `nome duplicado: ${k.name}`);
            assert.ok(!keysExistentes.has(k.key), `key colide com existente: ${k.key}`);
            assert.ok(!nomesExistentes.has(k.name.toLowerCase()), `nome colide com existente: ${k.name}`);
            keysNovas.add(k.key);
            nomesNovos.add(k.name.toLowerCase());
        }
    });

    test('todo Item gerado valida no DataModel sem problemas e com exatamente os campos do schema', () => {
        const Model = kekkijutsuDataModel(fieldsStub, TypeDataModelStub);
        const campos = Object.keys(Model.defineSchema()).sort();
        for (const k of KEKKIJUTSUS_EXTRA) {
            const system = sistemaSystem(k);
            assert.equal(system.origem, 'sistema', k.name);
            assert.equal(system.escala, k.escala, k.name);
            assert.deepEqual(new Model(system, { strict: false }).problems, [], k.name);
            assert.deepEqual(Object.keys(system).sort(), campos, k.name);
        }
    });
});

describe('kekkijutsus-extra: conformidade com o Guia (§14, §16, §18, §20, §21, §22, §23)', () => {
    for (const k of KEKKIJUTSUS_EXTRA) {
        test(k.name, () => {
            const system = sistemaSystem(k);
            const n = numeros(k);
            const escala = KEKKIJUTSU_SCALES.find((s) => s.id === k.escala);
            const faixa = FAIXA[k.escala];

            // Vocabulário do Guia e checklist §23 (#2, #4, #9).
            assert.ok(KEKKIJUTSU_TYPES.includes(k.tipo), k.tipo);
            assert.ok(KEKKIJUTSU_WOUNDS.includes(k.ferida), k.ferida);
            assert.ok(KEKKIJUTSU_ACTIONS.includes(system.action), system.action);
            assert.notEqual(system.action, 'Ação Única');
            if (k.status.length) assert.ok(KEKKIJUTSU_CASTING.includes(k.conjuracao), k.conjuracao);
            for (const id of k.limitacoes) assert.ok(KEKKIJUTSU_LIMITATIONS.some((l) => l.id === id), id);

            // Status oficiais, 1 a 5 turnos e travas de escala (§12, §16, §18, §23 #6, #12).
            let extras = 0;
            for (const s of k.status) {
                assert.ok(STATUSES.some((o) => o.id === s.id) || SO_NO_GUIA.includes(s.id), s.id);
                assert.ok(s.turnos >= 1 && s.turnos <= 5, `${s.id} turnos=${s.turnos}`);
                extras += STATUS_COST[s.id][s.turnos - 1] + (s.alvosExtras ?? 0);
                if (s.id === 'dominio') assert.ok(desde(k.escala, 'boss_missao'));
                if (s.id === 'atordoado') assert.ok(desde(k.escala, 'subchefe'));
                if (k.escala === 'minion') assert.deepEqual([s.id, s.turnos], ['amedrontado', 1]);
                if (k.escala === 'oni_comum') assert.ok(s.turnos <= 2);
                if (s.id === 'dominio') continue;
                const oficial = STATUSES.find((o) => o.id === s.id)?.name.split(' / ')[0];
                if (oficial) assert.ok(system.effect.includes(oficial), `${oficial} no efeito`);
            }

            // §21: custo pela fórmula e dentro da faixa da escala (§18, §23 #3).
            const custo = kekkijutsuCost({
                damageType: k.dano?.tipo,
                die: k.dano?.dado,
                dice: k.dano?.dados,
                extras,
                limitations: k.limitacoes,
            });
            assert.equal(system.cost, custo);
            assert.equal(n.custo, custo);
            assert.ok(custo >= faixa.custo[0] && custo <= faixa.custo[1], `${custo} PDK fora de ${faixa.custo}`);

            // Dano oficial, rolável e dentro da faixa da escala (§18, §23 #5).
            if (k.dano) {
                assert.ok(KEKKIJUTSU_DAMAGE[k.dano.tipo], k.dano.tipo);
                assert.equal(kekkijutsuRoll(system.damage).error, undefined, system.damage);
                const m = media([k.dano.dados, Number(k.dano.dado.slice(1))]);
                if (faixa.dano) {
                    assert.ok(m >= media(faixa.dano[0]) && m <= media(faixa.dano[1]), system.damage);
                }
            } else {
                assert.equal(system.damage, '');
            }

            // §14: CD = 10 + atributo + bônus da escala.
            assert.ok(KEKKIJUTSU_ATTRIBUTES.includes(k.atributoCd), k.atributoCd);
            const cd = `10 + ${k.atributoCd}${escala.cdBonus ? ` + ${escala.cdBonus}` : ''}`;
            assert.ok(system.test.endsWith(`contra CD ${cd}`), system.test);
            assert.ok(system.detail.includes(`\nCD: ${cd}`), system.detail);

            // §22: template completo preenchido.
            for (const label of [
                'Efeito', 'Escala', 'Tipo', 'Ferida dominante', 'Atributo de acerto', 'Característica de conjuração',
                'Ação', 'Alcance', 'Alvo/Área', 'Teste', 'CD', 'Dano', 'Duração', 'Limite', 'Contrajogo',
                'Sinal narrativo', 'Nota do Mestre', 'Custo',
            ]) {
                assert.match(system.detail, new RegExp(`^${label}: (?!—)\\S`, 'm'), label);
            }
            assert.match(system.detail, /Origem: criado pelo sistema/);

            // §20: 1 a 3 contrajogos válidos (§23 #7).
            assert.ok(k.contrajogo.length >= 1 && k.contrajogo.length <= 3);
            for (const c of k.contrajogo) assert.ok(CONTRAJOGO.includes(c.split(':')[0]), c);

            // §16: Domínio com as seis partes.
            if (k.status.some((s) => s.id === 'dominio')) {
                for (const parte of ['Entrada', 'Área', 'Duração', 'Efeito de Covil', 'Efeito do Oni', 'Forma de escapar']) {
                    assert.match(system.effect, new RegExp(`${parte}: \\S`), parte);
                }
            }
        });
    }
});
