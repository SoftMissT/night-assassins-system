/**
 * Compêndio de Kekkijutsus: 4 da fonte (Kekkijtusus.md) e 40 criados pelo Guia do Mestre, 4 por escala (§18).
 * As tabelas de custo por status e de faixa por escala são repetidas aqui de propósito: o teste confere os dados
 * contra o Guia, e não contra a tabela que gerou os dados.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll, OUT_DIR } from '../tools/build-kekkijutsu-pack-sources.mjs';
import { KEKKIJUTSUS_FONTE } from '../tools/lib/kekkijutsus-fonte.mjs';
import { KEKKIJUTSUS_SISTEMA } from '../tools/lib/kekkijutsus-sistema.mjs';
import { KEKKIJUTSUS_EXTRA } from '../tools/lib/kekkijutsus-extra.mjs';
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
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TODOS_SISTEMA = [...KEKKIJUTSUS_SISTEMA, ...KEKKIJUTSUS_EXTRA];
const { folders, items } = buildAll();
const bySource = (origem) => items.filter((i) => i.system.origem === origem);
const byName = (start) => items.find((i) => i.name.startsWith(start)).system;
const flat = (t) => t.replace(/\s+/g, ' ').trim();

// Guia §9: custo por status e turnos (1 a 5).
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
// Entradas do §9 que não são status do sistema: o Guia as cobra, mas statuses.mjs não as lista.
const SO_NO_GUIA = ['dominio', 'regeneracao_ativa'];
// Guia §18: faixa de custo e de dano ([dados, faces]); o Rei Oni não tem teto.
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
// Guia §20: respostas permitidas.
const CONTRAJOGO = [
    'pode ser esquivado', 'pode ser bloqueado', 'pode ser resistido', 'pode ser interrompido', 'exige linha de visão',
    'exige sangue no campo', 'exige alvo ferido', 'exige concentração', 'tem preparação visível', 'tem área marcada',
    'Nichirin pode cortar', 'Glicínia pode enfraquecer', 'Lâmina Carmesim pode interromper', 'Sol encerra ou suprime',
    'falha consome PDK', 'uso limitado por combate',
];
// Guia §12 e §18: Domínio só a partir de Boss de Missão; Atordoamento (severo) só a partir de Subchefe.
const ORDEM = KEKKIJUTSU_SCALES.map((s) => s.id);
const desde = (escala, minimo) => ORDEM.indexOf(escala) >= ORDEM.indexOf(minimo);
const media = ([dados, faces]) => (dados * (faces + 1)) / 2;

describe('compêndio de Kekkijutsus', () => {
    test('tem 44 Itens (4 da fonte, 40 do sistema), sem _id nem nome repetido', () => {
        assert.equal(items.length, 44);
        assert.equal(bySource('fonte').length, 4);
        assert.equal(bySource('sistema').length, 40);
        assert.equal(new Set([...folders, ...items].map((d) => d._id)).size, folders.length + 44);
        assert.equal(new Set(items.map((i) => i.name)).size, 44);
        for (const item of items) assert.ok(folders.some((f) => f._id === item.folder), item.name);
    });
    test('todo Item valida no DataModel sem problema e sem campo fora do schema', () => {
        const Model = kekkijutsuDataModel(fieldsStub, TypeDataModelStub);
        const campos = Object.keys(Model.defineSchema()).sort();
        for (const item of items) {
            assert.equal(item.type, 'kekkijutsu');
            assert.deepEqual(new Model(item.system, { strict: false }).problems, [], item.name);
            assert.deepEqual(Object.keys(item.system).sort(), campos, item.name);
        }
    });
    test('os JSON em src-packs/kekkijutsus são os do gerador', () => {
        const files = readdirSync(OUT_DIR).filter((f) => f.endsWith('.json'));
        assert.equal(files.length, folders.length + items.length);
        for (const doc of [...folders, ...items]) {
            assert.deepEqual(JSON.parse(readFileSync(join(OUT_DIR, `${doc._id}.json`), 'utf8')), doc);
        }
    });
    test('o manifesto declara o pack e os scripts existem', () => {
        const manifest = JSON.parse(readFileSync(join(ROOT, 'system.json'), 'utf8'));
        const pack = manifest.packs.find((p) => p.name === 'kekkijutsus');
        assert.equal(pack.type, 'Item');
        assert.equal(pack.path, 'packs/kekkijutsus');
        const { scripts } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
        assert.ok(scripts['build:kekkijutsu-src']);
        assert.ok(scripts['build:kekkijutsu-pack']);
    });
});

describe('os 4 da fonte', () => {
    test('Lágrimas da Fênix: 7 PDK, FDV CD 10 + CAR + SAB, Amedrontado 3 turnos', () => {
        const k = byName('Lágrimas da Fênix');
        assert.equal(k.cost, 7);
        assert.match(k.test, /FDV.*CD 10 \+ \(CAR \+ SAB\) do Oni/);
        assert.match(k.effect, /Amedrontado por 3 turnos/);
    });
    test('Arashi no Hōkai: 18 PDK e os dois danos', () => {
        const k = byName('Arashi no Hōkai');
        assert.equal(k.cost, 18);
        assert.equal(k.damage, '5d12 trovejante + 5d4 sonoro');
    });
    test("Rikudō Rin'ne: 17 PDK, FDV CD 10 + FDV, Restrição 5 turnos, Amedrontado 2 ao sair", () => {
        const k = byName('Rikudō');
        assert.equal(k.cost, 17);
        assert.match(k.test, /FDV.*CD 10 \+ FDV do Oni/);
        assert.match(k.effect, /Restrição de Movimentos por 5 turnos/);
        assert.match(k.effect, /Amedrontado por 2 turnos ao sair/);
    });
    test('Tenkūhaja: custo 0 com o aviso no detalhe', () => {
        const k = byName('Tenkūhaja');
        assert.equal(k.cost, 0);
        assert.match(k.detail, /custo não definido na fonte/);
        assert.match(k.effect, /Exaustão por 2 turnos.*medo.*3 turnos/);
    });
    test('nada inventado: ação, alcance, rank e escala vazios', () => {
        for (const { system, name } of bySource('fonte')) {
            assert.deepEqual([system.action, system.range, system.rank, system.escala], ['', '', '', ''], name);
        }
    });
    test('o detalhe guarda o texto original da fonte', sourceOpts(), () => {
        const md = flat(readFileSync(join(DOCS_ROOT, '11 - Onis e Kekkijutsu/Kekkijtusus.md'), 'utf8'));
        for (const k of KEKKIJUTSUS_FONTE) {
            assert.ok(md.includes(flat(k.original)), k.name);
            assert.ok(items.find((i) => i.name === k.name).system.detail.startsWith(k.original), k.name);
        }
    });
});

describe('os 40 do sistema seguem o Guia', () => {
    const itemOf = (k) => items.find((i) => i.name === k.name);
    test('4 por escala, nome romanizado com tradução', () => {
        for (const { id } of KEKKIJUTSU_SCALES) {
            assert.equal(TODOS_SISTEMA.filter((k) => k.escala === id).length, 4, id);
        }
        for (const k of TODOS_SISTEMA) assert.match(k.name, /^.+ \(.+\)$/);
    });
    for (const k of TODOS_SISTEMA) {
        test(k.name, () => {
            const { system } = itemOf(k);
            const escala = KEKKIJUTSU_SCALES.find((s) => s.id === k.escala);
            const faixa = FAIXA[k.escala];
            // Vocabulário do Guia.
            assert.ok(KEKKIJUTSU_TYPES.includes(k.tipo));
            assert.ok(KEKKIJUTSU_WOUNDS.includes(k.ferida));
            assert.ok(KEKKIJUTSU_ACTIONS.includes(system.action));
            assert.notEqual(system.action, 'Ação Única');
            if (k.status.length) assert.ok(KEKKIJUTSU_CASTING.includes(k.conjuracao));
            for (const id of k.limitacoes) assert.ok(KEKKIJUTSU_LIMITATIONS.some((l) => l.id === id));
            // Status oficiais, 1 a 5 turnos, com a trava de severidade.
            let extras = 0;
            for (const s of k.status) {
                assert.ok(STATUSES.some((o) => o.id === s.id) || SO_NO_GUIA.includes(s.id), s.id);
                assert.ok(s.turnos >= 1 && s.turnos <= 5);
                extras += STATUS_COST[s.id][s.turnos - 1] + (s.alvosExtras ?? 0);
                if (s.id === 'dominio') assert.ok(desde(k.escala, 'boss_missao'));
                if (s.id === 'atordoado') assert.ok(desde(k.escala, 'subchefe'));
                if (k.escala === 'minion') assert.deepEqual([s.id, s.turnos], ['amedrontado', 1]);
                if (k.escala === 'oni_comum') assert.ok(s.turnos <= 2);
                if (s.id === 'dominio') continue;
                const oficial = STATUSES.find((o) => o.id === s.id)?.name.split(' / ')[0];
                if (oficial) assert.ok(system.effect.includes(oficial), `${oficial} no efeito`);
            }
            // §21: custo pela fórmula, dentro da faixa da escala.
            const custo = kekkijutsuCost({
                damageType: k.dano?.tipo,
                die: k.dano?.dado,
                dice: k.dano?.dados,
                extras,
                limitations: k.limitacoes,
            });
            assert.equal(system.cost, custo);
            assert.ok(custo >= faixa.custo[0] && custo <= faixa.custo[1], `${custo} PDK fora de ${faixa.custo}`);
            // Dano oficial, rolável pela ficha e na faixa da escala.
            if (k.dano) {
                assert.ok(KEKKIJUTSU_DAMAGE[k.dano.tipo]);
                assert.equal(kekkijutsuRoll(system.damage).error, undefined);
                const m = media([k.dano.dados, Number(k.dano.dado.slice(1))]);
                if (faixa.dano) assert.ok(m >= media(faixa.dano[0]) && m <= media(faixa.dano[1]), system.damage);
            } else {
                assert.equal(system.damage, '');
            }
            // §14: CD = 10 + atributo + bônus da escala.
            assert.ok(KEKKIJUTSU_ATTRIBUTES.includes(k.atributoCd));
            const cd = `10 + ${k.atributoCd}${escala.cdBonus ? ` + ${escala.cdBonus}` : ''}`;
            assert.ok(system.test.endsWith(`contra CD ${cd}`), system.test);
            assert.ok(system.detail.includes(`\nCD: ${cd}`));
            // §22: todos os campos do template preenchidos.
            for (const label of [
                'Efeito', 'Escala', 'Tipo', 'Ferida dominante', 'Atributo de acerto', 'Característica de conjuração',
                'Ação', 'Alcance', 'Alvo/Área', 'Teste', 'CD', 'Dano', 'Duração', 'Limite', 'Contrajogo',
                'Sinal narrativo', 'Nota do Mestre', 'Custo',
            ]) {
                assert.match(system.detail, new RegExp(`^${label}: (?!—)\\S`, 'm'), label);
            }
            assert.equal(system.escala, k.escala);
            assert.match(system.detail, /Origem: criado pelo sistema/);
            // §20: 1 a 3 contrajogos.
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
