/**
 * Contrato das Respirações com transcrição tipada (fase 3) e casos numéricos do executor.
 *
 * - Custo: o `cost.pdr` de cada nível é a última menção "N PDR" das linhas citadas do markdown.
 * - Dados: os `NdM` das linhas citadas batem, como conjunto, com os dados tipados do nível (regex própria, sem o gerador).
 * - Pendências: nenhum `texto` sem `unresolved`; a contagem fica em um teto declarado e a lista é conferida.
 * - Executor (module/core/forms-exec.mjs): casos com números reais, conferidos à mão contra a ficha.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildAll, SHEETS_DIR } from '../tools/build-formas-sources.mjs';
import { SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';
import { TYPED } from '../tools/lib/tipadas/index.mjs';
import { BATCH_ALL } from '../tools/lib/formas.mjs';
import { validateSystem, MECHANICS, mechanicProblems } from '../module/core/forms-item.mjs';
import { EXECUTORS, resolveLevel } from '../module/core/forms-exec.mjs';
const TYPED_KEYS = Object.keys(TYPED);
const FILE_OF = Object.fromEntries(BATCH_ALL.map((b) => [b.key, b.file]));
/**
 * Teto declarado de pendências (`unresolved` de Itens e de níveis, por Respiração). Nível exato: qualquer pendência
 * nova muda a contagem e exige atualizar este número, com a razão. Vento 31: interrupção de regeneração, duração de
 * Desequilibrado, mapeamento de interrupção de cura, Kekkijutsu, intensificação de Sangramento, Ignição (custo por turno)
 * e as CDs e áreas em aberto. Chamas 26: Queimando, intensificações, Rengoku (acerto e crítico condicionados a teste),
 * Brasas Supremas, Encorajado sem alvo e custos de sinergia pagos por aliados. Neve 29: Prisão Glacial sem bloqueio de
 * acúmulo, reaquecimento sem flags de dano, raio da Nevasca, Furtividade (sem status) e movimento oculto (L104, nos três níveis que herdam), sinergias com Água/Vento/Cristal,
 * anulação e redução de 50% do Kekkijutsu, explosão sem limite por ativação, PDV ou PDR à escolha e RD x redução (L256).
 * Trovão 40: Sinergia entre Respirações, Eletrocutado (condição de Energia, teste de início de turno e imunidade),
 * Deflexão, estoque de esferas, alvos múltiplos dos raios e das esferas, Overpower (dano e Exaustão de estado),
 * God Speed (multiplicador de Deslocamento), Cor dos Raios (escolha única, Energia e CD) e a Esquiva ou Bloqueio à escolha.
 */
const TETO_UNRESOLVED = Object.freeze({
    vento: 31,
    chamas: 26,
    neve: 29,
    nevasca: 174,
    pedra: 30,
    metal: 38,
    sangue: 47,
    nevoa: 25,
    trovao: 40,
    ameixeira: 39,
    lua: 78,
    sol: 38,
    sombras: 32,
    tempo: 72,
    agua: 60,
    luz: 67,
    eclipse: 62,
    som: 86,
    tormenta: 57,
    estrelas: 58,
    cristal: 67,
    dragao: 54,
    besta: 48,
    tigre: 48,
    lobo: 18,
    raposa: 73,
    serpente: 23,
    aranha: 37,
    corvo: 42,
    macaco: 27,
    tartaruga: 78,
    insetos: 36,
    vagalume: 52,
    veneno: 88,
    areia: 51,
    madeira: 46,
    grama: 25,
    cerejeira: 37,
    flores: 58,
    tinta: 75,
    amor: 40,
    sonhos: 43,
});
const SHARED = SOURCE_OK ? buildAll() : null;
const typedItems = (key) => (SHARED ? SHARED.items.filter((i) => i.system.breathing === key) : []);
const byKey = (itemKey) =>
    SHARED.items.find((i) => i.type === 'form' && i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];
/** Linhas da ficha citadas por um nível ("arquivo:Lnn; arquivo:Lmm"). */
function linesOfLevel(level, file) {
    const text = readFileSync(join(SHEETS_DIR, file), 'utf8').split(/\r?\n/);
    const refs = [...level.source.matchAll(/:L(\d+)/g)].map((m) => Number(m[1]));
    return refs.map((n) => ({
        n,
        raw: text[n - 1] ?? '',
    }));
}
/**
 * Última menção "N PDR" das linhas citadas (a regra do contrato; não é a do gerador). "Recupera N PDR" é efeito
 * (ex.: Neve L110 dá 2 PDR ao aliado), não custo da Forma: sai antes da busca.
 */
function lastPdrMention(lines) {
    // Ordem do documento (número da linha), não a ordem em que o nível cita as linhas.
    let last = null;
    for (const { raw } of [...lines].sort((x, y) => x.n - y.n)) {
        const custo = raw
            .replace(/recupera\w*[\s*]*\d+[\s*]*PDR\b/gi, '')
            .replace(/Custo de Manuten[^:\n]*:[\s*]*\d+\s*PDR[^.\n]*/gi, '')
            .replace(/\+\s*\d+\s*PDR por Contra-Impacto[^.\n]*/gi, '');
        for (const m of custo.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    }
    return last;
}
/**
 * Teto de dano escrito como limite ("limitado a 4d6 adicionais", "limite ... aumenta para 16d6"): não é dado a
 * rolar, então sai da comparação. Só o trecho entre "limitado a"/"limite" e o dado, na mesma frase.
 */
const TETO_DE_DADOS = /\b(?:limit(?:ad[oa]s?\s+a|e)|at[ée]\s+o\s+m[áa]ximo\s+de)\b[^.\n;]*?\b\d+d\d+\b/gi;
/** Dados NdM que aparecem nas linhas citadas (regex própria, independente do gerador). */
const diceInLines = (lines) =>
    [
        ...new Set(
            lines.flatMap(({ raw }) =>
                [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0])
            )
        ),
    ].sort();
/** Dados tipados do nível: dano com dado + status com dado. */
/** Respirações cujo dado por unidade (ex.: +1d8 por Cristal, teto na ficha) não entra na comparação de dados da linha. */
const DADO_POR_UNIDADE = new Set(['nevasca.8']);
/** Dados tipados do nível: dano, status e recurso com dado (recuperação). */
const diceTyped = (level, itemKey) =>
    [
        ...new Set(
            [
                ...level.damage
                    .filter((d) => !(DADO_POR_UNIDADE.has(itemKey) && d.perUnit))
                    .map((d) => d.dice),
                ...level.apply.map((a) => a.dice),
                ...level.resource.map((r) => r.dice),
                ...level.buff.map((b) => b.dice),
            ].filter(Boolean)
        ),
    ].sort();
/* ------------------------------------------------------------------ contrato por Respiração */
describe('Formas tipadas: contrato por Respiração (fase 3)', sourceOpts(), () => {
    test('toda Respiração tipada passa no schema e nenhum nível fica sem mecânica do enum', () => {
        for (const key of TYPED_KEYS) {
            for (const it of typedItems(key)) {
                assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
                if (it.type !== 'form') continue;
                for (const l of it.system.levels) {
                    if (l.gap === 'intencional') continue;
                    assert.ok(MECHANICS.includes(l.mechanic), `${it.name} N${l.level}`);
                    assert.deepEqual(mechanicProblems(l), [], `${it.name} N${l.level}`);
                }
            }
        }
    });
    test('zero "texto" sem pendência listada, e nenhum "texto" no caminho tipado', () => {
        for (const key of TYPED_KEYS) {
            for (const it of typedItems(key).filter((i) => i.type === 'form')) {
                for (const l of it.system.levels) {
                    if (l.mechanic !== 'texto') continue;
                    assert.ok(
                        l.unresolved.length > 0,
                        `${it.name} N${l.level}: texto sem pendência`
                    );
                }
            }
        }
        // Vento foi transcrito inteiro: nenhum nível dele é texto puro.
        assert.equal(
            typedItems('vento')
                .filter((i) => i.type === 'form')
                .flatMap((i) => i.system.levels)
                .filter((l) => l.mechanic === 'texto').length,
            0
        );
    });
    test('pendências ficam abaixo do teto declarado e cada uma cita arquivo:linha', () => {
        for (const key of TYPED_KEYS) {
            const items = typedItems(key);
            const count = items.reduce(
                (n, i) =>
                    n +
                    (i.system.unresolved ?? []).length +
                    (i.system.levels ?? []).reduce((m, l) => m + l.unresolved.length, 0),
                0
            );
            assert.ok(
                count <= TETO_UNRESOLVED[key],
                `${key}: ${count} pendências acima do teto ${TETO_UNRESOLVED[key]}`
            );
        }
        // Relatório de incertos: cada linha do Vento traz "(Respiração do Vento.md:nnn)".
        for (const u of SHARED.report.uncertain.filter((x) => x.startsWith('vento:'))) {
            assert.match(u, /\(Respiração do Vento\.md:\d+\)/, u);
        }
    });
    test('custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas (todas as tipadas)', () => {
        const exceptions = new Map([
            // Custo variável: o nível não tem PDR fixo (pdrVariable). Ver L147.
            ['vento.1.1', 'custo variável por PDR investido (mínimo 1, máximo 2 × DEX); L147'],
            ['lua.12', 'L394-L400: custo variável por PDR investido (até 2/3/4/5 PDR); cost.pdr é null'],
            ['tempo.4', 'L102-L108: recuperação de 1/2/3/4 PDR é efeito; custo fixo de 2 PDR está em L93 (Lote 2)'],
            ['tempo.8', 'L203/L210/L217: gasto opcional de 2 PDR em N3-N4; custo fixo nulo (Lote 2)'],
            ['grama.5', 'L134/L136/L138: "A recuperação aumenta para N PDR" é efeito, não custo (N2-N4); o custo é nulo'],
            ['cerejeira.3', 'L88-L94: "N PDR para ativar + 1 PDR por turno": custo de ativação; o custo por turno vai para upkeep'],
            ['tinta.7', 'L247: "perder 5 PDV para restaurar 6 PDR": custo em PDV, não em PDR (N2)'],
            ['flores.1.1', 'L72: 1 PDR por semente ativada; cost.pdr = N no nível N (sementes); ver formas-flores.test'],
            ['flores.1.2', 'L72: 1 PDR por semente ativada; cost.pdr = N no nível N (sementes); ver formas-flores.test'],
            ['flores.1.3', 'L72: 1 PDR por semente ativada; cost.pdr = N no nível N (sementes); ver formas-flores.test'],
        ]);
        for (const key of TYPED_KEYS) {
            for (const it of typedItems(key).filter((x) => x.type === 'form')) {
                for (const l of it.system.levels) {
                    if (l.gap === 'intencional') continue;
                    if (exceptions.has(it.system.itemKey)) continue;
                    const last = lastPdrMention(linesOfLevel(l, FILE_OF[key]));
                    assert.equal(l.cost.pdr, last, `${it.name} N${l.level} (${l.source})`);
                }
            }
        }
    });
    test('dados: os NdM das linhas citadas batem com os dados tipados do nível (todas as tipadas)', () => {
        const excecaoDado = new Map([
            // Lote 1 / 4: redação sem NdM literal, escolha defensiva, familiar ou teste 1d20
            ['lua.8 N2', ['1d12']],
            ['lua.8 N3', ['1d12']],
            ['lua.8 N4', ['1d20']],
            ['lua.16 N3', []],
            ['lua.16 N4', []],
            ['lobo.4 N1', []],
            ['lobo.4 N2', []],
            ['lobo.4 N3', []],
            ['lobo.4 N4', []],
            ['serpente.2 N3', ['2d4']],
            ['serpente.2 N4', ['2d8']],
            ['corvo.4 N1', []],
            // Lote 2 (exceções declaradas pelo coordenador)
            ['agua.10 N2', ['2d8']],
            ['agua.10 N3', ['3d8']],
            ['agua.10 N4', ['4d8']],
            ['luz.5 N2', []],
            ['luz.5 N3', []],
            ['luz.5 N4', []],
            ['eclipse.1 N1', []],
            ['eclipse.1 N2', []],
            ['eclipse.1 N3', []],
            ['eclipse.1 N4', []],
            // Lote 6
            ['flores.1.2 N2', ['1d4', '2d6']],
            ['flores.1.2 N3', ['1d4', '3d6']],
            ['tinta.9 N2', ['4d10']],
            ['tinta.9 N3', ['5d10']],
            ['tinta.9 N4', ['6d10']],
            ['amor.8 N4', ['1d4', '5d8']],
        ]);
        for (const key of TYPED_KEYS) {
            for (const it of typedItems(key).filter((x) => x.type === 'form')) {
                for (const l of it.system.levels) {
                    if (l.gap === 'intencional') continue;
                    const id = `${it.system.itemKey} N${l.level}`;
                    if (excecaoDado.has(id)) {
                        assert.deepEqual(
                            diceTyped(l, it.system.itemKey),
                            excecaoDado.get(id),
                            `${it.name} N${l.level}: exceção nominal de dados`
                        );
                        continue;
                    }
                    // Igualdade nos dois sentidos: todo dado da ficha citada está tipado, e todo dado tipado está na ficha.
                    assert.deepEqual(
                        diceTyped(l, it.system.itemKey),
                        diceInLines(linesOfLevel(l, FILE_OF[key])),
                        `${it.name} N${l.level}: dados tipados x ficha`
                    );
                }
            }
        }
    });
    test('lacuna: só o que a ficha diz "Não é possível utilizar" ou "Indisponível"', () => {
        const expected = {
            vento: [
                'vento.2 N1',
                'vento.6 N1',
                'vento.8.1 N1',
                'vento.8.1 N2',
                'vento.8.2 N1',
                'vento.8.2 N2',
                'vento.9 N1',
                'vento.9 N2',
                'vento.9 N3',
            ],
            chamas: ['chamas.6 N1', 'chamas.6 N2', 'chamas.8 N1', 'chamas.8 N2', 'chamas.9 N1'],
            neve: ['neve.4.2 N1', 'neve.4.2 N2', 'neve.6.2 N1', 'neve.6.2 N2'],
            nevasca: [],
            pedra: ['pedra.4 N1', 'pedra.4 N2'],
            metal: ['metal.4 N1', 'metal.8 N1', 'metal.8 N2'],
            sangue: ['sangue.7.1 N1', 'sangue.7.2 N1', 'sangue.8.1 N1', 'sangue.8.2 N1'],
            nevoa: ['nevoa.7 N1', 'nevoa.8 N1'],
            trovao: [
                'trovao.1.2 N1',
                'trovao.1.3 N1',
                'trovao.1.3 N2',
                'trovao.3 N1',
                'trovao.7 N1',
                'trovao.7 N2',
            ],
            ameixeira: ['ameixeira.12 N1', 'ameixeira.12 N2', 'ameixeira.12 N3'],
            lua: [
                'lua.4 N1',
                'lua.6 N1',
                'lua.8 N1',
                'lua.9 N1',
                'lua.10 N1',
                'lua.10 N2',
                'lua.11 N1',
                'lua.13 N1',
                'lua.13 N2',
                'lua.13 N3',
                'lua.14 N1',
                'lua.14 N2',
                'lua.15 N1',
                'lua.15 N2',
                'lua.15 N3',
                'lua.16 N1',
                'lua.16 N2',
            ],
            sol: [
                'sol.1.1 N1',
                'sol.4 N1',
                'sol.5.1 N1',
                'sol.5.2 N1',
                'sol.5.2 N2',
                'sol.10 N1',
                'sol.10 N2',
                'sol.11 N1',
                'sol.11 N2',
            ],
            sombras: ['sombras.6 N1', 'sombras.7 N1'],
            tempo: ['tempo.11 N1', 'tempo.12 N1'],
            agua: ['agua.5 N1', 'agua.10 N1', 'agua.11 N1'],
            luz: ['luz.5 N1', 'luz.6 N1', 'luz.6 N2'],
            eclipse: [],
            som: ['som.7 N1', 'som.8 N1', 'som.8 N2', 'som.8 N3'],
            tormenta: ['tormenta.7 N1', 'tormenta.8 N1', 'tormenta.8 N2'],
            estrelas: [],
            cristal: ['cristal.7 N1', 'cristal.8 N1', 'cristal.8 N2'],
            dragao: ['dragao.7 N1', 'dragao.8 N1', 'dragao.8 N2', 'dragao.9 N1', 'dragao.9 N2'],
            besta: ['besta.6 N1', 'besta.6 N2', 'besta.8 N1'],
            tigre: ['tigre.10 N1'],
            lobo: [],
            raposa: [
                'raposa.3.1 N1',
                'raposa.3.2 N1',
                'raposa.6 N1',
                'raposa.7.1 N1',
                'raposa.7.2 N1',
                'raposa.7.2 N2',
                'raposa.8.2 N1',
                'raposa.8.2 N2',
                'raposa.9 N1',
                'raposa.9 N2',
                'raposa.9 N3',
            ],
            serpente: [],
            aranha: [],
            corvo: ['corvo.5 N1', 'corvo.6 N1'],
            macaco: [
                'macaco.5 N1',
                'macaco.7 N1',
                'macaco.7 N2',
                'macaco.8 N1',
                'macaco.8 N2',
                'macaco.9 N1',
                'macaco.9 N2',
                'macaco.9 N3',
            ],
            tartaruga: ['tartaruga.8 N1', 'tartaruga.9 N1', 'tartaruga.9 N2'],
            insetos: [
                'insetos.1.2 N1',
                'insetos.1.2 N2',
                'insetos.3 N1',
                'insetos.3.2 N1',
                'insetos.4 N1',
                'insetos.4 N2',
            ],
            vagalume: [
                'vagalume.5 N1',
                'vagalume.5 N2',
                'vagalume.6 N1',
                'vagalume.7 N1',
                'vagalume.7 N2',
            ],
            veneno: ['veneno.5 N1', 'veneno.6 N1', 'veneno.7 N1', 'veneno.10 N1', 'veneno.10 N2'],
            areia: ['areia.5 N1', 'areia.7 N1', 'areia.8 N1', 'areia.9 N1', 'areia.9 N2'],
            madeira: ['madeira.6 N1'],
            grama: ['grama.7 N1'],
            cerejeira: ['cerejeira.7 N1'],
            flores: ['flores.5 N1', 'flores.5 N2'],
            tinta: [],
            amor: ['amor.5 N1', 'amor.7 N1', 'amor.8 N1', 'amor.8 N2'],
            sonhos: ['sonhos.6 N1', 'sonhos.7 N1', 'sonhos.9 N1'],
        };
        for (const key of TYPED_KEYS) {
            const gaps = typedItems(key)
                .filter((i) => i.type === 'form')
                .flatMap((i) =>
                    i.system.levels
                        .filter((l) => l.gap === 'intencional')
                        .map((l) => `${i.system.itemKey} N${l.level}`)
                );
            assert.deepEqual(gaps, expected[key], key);
        }
    });
    test('Vento tem Itens por variação com groupKey e sem Item-base duplicado', () => {
        const groups = new Map();
        for (const it of typedItems('vento').filter((i) => i.type === 'form')) {
            const g = it.system.groupKey || it.system.itemKey;
            groups.set(g, [...(groups.get(g) ?? []), it.system.itemKey]);
        }
        assert.deepEqual(groups.get('vento.1'), ['vento.1.1', 'vento.1.2']);
        assert.deepEqual(groups.get('vento.8'), ['vento.8.1', 'vento.8.2']);
        assert.deepEqual(groups.get('vento.3'), ['vento.3.1', 'vento.3.2', 'vento.3.3']);
        assert.deepEqual(groups.get('vento.2'), ['vento.2']);
        assert.ok(
            !typedItems('vento')
                .filter((i) => i.type === 'form')
                .some((i) => i.system.variants.length > 0),
            'variants deve ficar vazio no caminho tipado'
        );
    });
    test('combo Impulso Aéreo resolve os passos para as chaves de Item (Rajadas e Vendaval)', () => {
        const c = typedItems('vento').find((i) => i.type === 'form-combo');
        assert.equal(c.name, 'Impulso Aéreo');
        assert.deepEqual(
            c.system.steps.map((s) => s.form),
            ['vento.7', 'vento.5']
        );
    });
    test('passivas do Vento: Cicatriz, VIT com limite 4 e Pontos de Corrente com estados', () => {
        const passives = typedItems('vento').filter((i) => i.type === 'breathing-passive');
        const sangue = passives.find((p) => p.name.includes('Sangue Especial'));
        assert.equal(
            sangue.system.resources.find((r) => r.name === 'VIT (Resistência Vital)').cap,
            4
        );
        assert.equal(sangue.system.resources.find((r) => r.name === 'Cicatriz').gains[0].per, 30);
        const corrente = passives.find((p) => p.name.includes('Corrente do Vendaval'));
        assert.deepEqual(
            corrente.system.states.map((s) => s.name),
            ['Furacão Controlado', 'Furacão Descontrolado']
        );
        assert.equal(corrente.system.resources[0].cap, null);
        assert.equal(corrente.system.resources[0].losses[0].when, 'rodada');
        assert.ok(
            corrente.system.uncertain.some((u) => /L92/.test(u)),
            'conflito L92 x L570 listado'
        );
    });
});
/* ------------------------------------------------------------------ cobertura da ficha (fase 3b) */
/** Linha da ficha com dado (NdM) ou custo escrito ("N PDR"). Regex própria, não a do gerador. */
const NUMERIC_LINE = /\b\d+d\d+\b|\b\d+\s*PDR\b/;
/** Linhas da ficha que algum Item cita (source de nível, de passiva ou de combo) ou que uma pendência cita (Lnnn). */
function coveredLines(key) {
    const out = new Set();
    // "Lnn" ou intervalo "Lnn-Lmm": a citação de um intervalo cobre as linhas dentro dele.
    const addRefs = (text) => {
        for (const m of String(text ?? '').matchAll(/L(\d+)(?:-L(\d+))?/g)) {
            for (let n = Number(m[1]); n <= Number(m[2] ?? m[1]); n++) out.add(n);
        }
    };
    const addPendencias = (sys) => {
        for (const field of ['unresolved', 'uncertain'])
            for (const t of sys[field] ?? []) addRefs(t);
    };
    for (const it of typedItems(key)) {
        addRefs(it.system.source);
        addPendencias(it.system);
        for (const l of it.system.levels ?? []) {
            addRefs(l.source);
            addPendencias(l);
        }
        for (const v of it.system.variants ?? []) for (const l of v.levels ?? []) addRefs(l.source);
    }
    for (const r of TYPED[key].LORE ?? []) for (let n = r.from; n <= r.to; n++) out.add(n);
    return out;
}
describe('Formas tipadas: cobertura da ficha (fase 3b, bloqueante)', sourceOpts(), () => {
    for (const key of TYPED_KEYS) {
        test(`${key}: toda linha da ficha com NdM ou "N PDR" é citada por um Item, por pendência ou pelo lore`, () => {
            const text = readFileSync(join(SHEETS_DIR, FILE_OF[key]), 'utf8').split(/\r?\n/);
            const covered = coveredLines(key);
            const missing = text
                .map((raw, i) => ({
                    n: i + 1,
                    raw,
                }))
                .filter(({ n, raw }) => NUMERIC_LINE.test(raw) && !covered.has(n))
                .map(({ n, raw }) => `L${n}: ${raw.trim().slice(0, 90)}`);
            assert.deepEqual(missing, []);
        });
    }
});
/* ------------------------------------------------------------------ executor: casos com números reais */
describe('Formas tipadas: executor com casos numéricos (fase 3)', sourceOpts(), () => {
    test('executor cobre todas as mecânicas do enum (sem "texto" de fora)', () => {
        assert.deepEqual(Object.keys(EXECUTORS).sort(), [...MECHANICS].sort());
    });
    test('Vento 1 (1ª Variação) com 4 PDR investidos e DEX 3: dano 4d6 com Arma, custo 4 PDR', () => {
        // Ficha L140: máximo = 2 × DEX = 6. Investir 4 é válido. Nível 1: 1d6 por PDR investido (L142), somado à arma.
        const r = resolveLevel(lvl('vento.1.1', 1), {
            attrs: {
                DEX: 3,
                FOR: 2,
                VIT: 2,
                FDV: 2,
                CAR: 1,
            },
            invest: 4,
            weapon: {
                damage: 10,
            },
            playerLevel: 5,
            breathingLevel: 1,
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 4);
        assert.equal(r.plan.damage[0].dice.count, 4);
        assert.equal(r.plan.damage[0].dice.sides, 6);
        assert.equal(r.plan.damage[0].weapon.base, 10);
        assert.equal(r.plan.damage[0].weapon.mode, 'soma');
        assert.equal(r.plan.requires[0].kind, 'distancia-minima');
    });
    test('Vento 1 Nível 4 (2d6 por PDR): investir 4 PDR dá 8d6; investir 7 (acima de 2 × DEX = 6) é recusado', () => {
        const ok = resolveLevel(lvl('vento.1.1', 4), {
            attrs: {
                DEX: 3,
            },
            invest: 4,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(ok.plan.damage[0].dice.count, 8);
        assert.equal(ok.plan.damage[0].dice.sides, 6);
        const over = resolveLevel(lvl('vento.1.1', 4), {
            attrs: {
                DEX: 3,
            },
            invest: 7,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(over.ok, false);
        assert.match(over.problems.join(' '), /acima do máximo 6/);
    });
    test('Vento 1 Nível 1 com 0 PDR investido: abaixo do mínimo 1, recusado', () => {
        const r = resolveLevel(lvl('vento.1.1', 1), {
            attrs: {
                DEX: 3,
            },
            invest: 0,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, false);
        assert.match(r.problems.join(' '), /abaixo do mínimo 1/);
    });
    test('Vento 1 Ciclone (2ª Variação) Nível 2: 3 PDR fixos, teste de Esquiva contra o Acerto, dano 5d6 só na falha', () => {
        const r = resolveLevel(lvl('vento.1.2', 2), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 3);
        assert.equal(r.plan.test.attr, 'ESQUIVA');
        assert.equal(r.plan.test.cd, null);
        assert.equal(r.plan.test.fromRoll, 'acerto');
        assert.equal(r.plan.test.onSuccess, 'metade');
        assert.equal(r.plan.damage[0].dice.count, 5);
        assert.equal(r.plan.damage[0].when, 'falha-no-teste');
        assert.equal(r.plan.area.maxTargets, 3);
    });
    test('Vento 5 Nível 4 (Vendaval de Inverno): 3 ataques, 2d8 + FDV + DEX, +2 em Acerto, Exaustão após a execução', () => {
        const r = resolveLevel(lvl('vento.5', 4), {
            attrs: {
                FDV: 3,
                DEX: 2,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.attack.count, 3);
        assert.equal(r.plan.attack.bonus, 2);
        assert.equal(r.plan.damage[0].dice.count, 2);
        assert.equal(r.plan.damage[0].dice.sides, 8);
        assert.equal(r.plan.damage[0].flat, 5);
        assert.equal(r.plan.damage[0].ignoresResistance, true);
        assert.deepEqual(
            r.plan.cost.extras.map((e) => [e.kind, e.amount, e.when]),
            [['exaustao', 1, 'apos-execucao']]
        );
        assert.equal(r.plan.apply[0].status, 'sangramento');
        assert.equal(r.plan.apply[0].duration.turns, 2);
        assert.equal(r.plan.apply[0].once, true);
    });
    test('Vento 7 Nível 4 (Ventania): VIT CD 12 + DEX, falha dá Concussão e Derrubado, uma vez por ativação', () => {
        const r = resolveLevel(lvl('vento.7', 4), {
            attrs: {
                DEX: 4,
            },
            playerLevel: 5,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.test.attr, 'VIT');
        assert.equal(r.plan.test.cd, 16);
        assert.equal(r.plan.test.once, 'por-ativacao');
        assert.equal(r.plan.damage[0].type, 'Concussão');
        assert.equal(r.plan.damage[0].dice.count, 3);
        assert.equal(r.plan.apply[0].status, 'derrubado');
        assert.equal(r.plan.apply[0].recover, 'acao-especial-proximo-turno');
    });
    test('Vento 8.1 Nível 3 (Corte da Primeira Ventania): 4d12 por Cicatriz, mínimo de uma Cicatriz; 3 Cicatrizes dão 12d12', () => {
        const zero = resolveLevel(lvl('vento.8.1', 3), {
            attrs: {},
            cicatrizes: 0,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(zero.plan.damage[0].dice.count, 4, 'mínimo de 1 Cicatriz vale 4d12');
        const three = resolveLevel(lvl('vento.8.1', 3), {
            attrs: {},
            cicatrizes: 3,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(three.plan.damage[0].dice.count, 12);
        assert.equal(three.plan.range.m, 18);
    });
    test('Vento 9 Nível 4 (Tufão Idaten): preparação DEX CD 17, PDR só se sucesso, 10d10 + 2d10 por Cicatriz + 2d10 por DEX', () => {
        const r = resolveLevel(lvl('vento.9', 4), {
            attrs: {
                DEX: 6,
                FOR: 5,
            },
            cicatrizes: 2,
            playerLevel: 5,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 8);
        assert.equal(r.plan.cost.pdrCondition, 'sucesso-preparacao');
        assert.equal(r.plan.test.cd, 17);
        assert.equal(r.plan.damage[0].dice.count, 10);
        assert.equal(r.plan.damage[1].dice.count, 4, '2 Cicatrizes × 2d10');
        assert.equal(r.plan.damage[2].dice.count, 12, 'DEX 6 × 2d10');
        assert.deepEqual(
            r.plan.cost.extras.map((e) => e.kind),
            ['exaustao']
        );
        assert.equal(r.plan.resource[0].name, 'PDV');
        assert.equal(r.plan.resource[0].mode, 'maior-com-folego');
    });
    test('Vento 9 Nível 1 (lacuna): o executor não executa o nível', () => {
        const r = resolveLevel(lvl('vento.9', 1), {
            attrs: {},
        });
        assert.equal(r.ok, false);
        assert.equal(r.plan, null);
    });
    test('Vento 4.1 (Ofensiva Crescente): Ataque Padrão adicional e supressão de cura até o próximo turno', () => {
        const r = resolveLevel(lvl('vento.4.1', 3), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.attack.extraAttacks, 1);
        assert.equal(r.plan.apply[0].status, 'supressao_cura');
        assert.deepEqual(r.plan.apply[0].duration, {
            turns: null,
            until: 'proximo-turno',
        });
        assert.equal(r.plan.cost.pdr, 5);
    });
    test('contexto incompleto: falta o atributo pedido pelo dano, e o executor recusa em vez de chutar', () => {
        const r = resolveLevel(lvl('vento.5', 1), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, false);
        assert.match(r.problems.join(' '), /sem o atributo FDV/);
    });
});
/* ------------------------------------------------------------------ executor: Trovão (fase 3) */
describe('Formas tipadas: executor com casos numéricos do Trovão (fase 3)', sourceOpts(), () => {
    test('Hachiren N4 (Oito Dobras) com 20 Energia: 8 golpes (1º com o dano da arma, 7 de 1d6), +4 Trovejante e +1 Sonoro, Acerto +4', () => {
        const r = resolveLevel(lvl('trovao.1.3', 4), {
            attrs: {},
            resources: {
                energia: 20,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 8);
        assert.equal(r.plan.attack.count, 8);
        assert.equal(r.plan.attack.count - 1, 7, '7 golpes seguintes');
        assert.equal(
            r.plan.attack.bonus,
            4,
            '+1 a cada 5 pontos (5, 10, 15 e 20), teto +4 no Nível 4'
        );
        const demais = r.plan.damage.find((d) => d.when === 'demais-golpes');
        assert.deepEqual([demais.dice.count, demais.dice.sides], [1, 6]);
        assert.equal(r.plan.damage.find((d) => d.type === 'Trovejante').flat, 4);
        assert.equal(r.plan.damage.find((d) => d.type === 'Sonoro').flat, 1);
        assert.equal(r.plan.damage.find((d) => d.when === 'primeiro-golpe').weapon.base, 0);
    });
    test('Hachiren: Acerto +2 com 10 Energia no Nível 4; teto +3 no Nível 3 com 50 Energia', () => {
        const n4 = resolveLevel(lvl('trovao.1.3', 4), {
            attrs: {},
            resources: {
                energia: 10,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(n4.plan.attack.bonus, 2);
        const n3 = resolveLevel(lvl('trovao.1.3', 3), {
            attrs: {},
            resources: {
                energia: 50,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(n3.plan.attack.bonus, 3, 'Nível 3 teto +3, sem o 4º degrau');
    });
    test('Rokuren N3 (Seis Dobras): +2 Trovejante com 5 Energia, +3 com 10, teto +4 (+2 adicional) com 50', () => {
        for (const [energia, esperado] of [
            [5, 2],
            [10, 3],
            [50, 4],
        ]) {
            const r = resolveLevel(lvl('trovao.1.2', 3), {
                attrs: {},
                resources: {
                    energia,
                },
                weapon: {
                    damage: 0,
                },
            });
            assert.equal(r.ok, true, r.problems.join('; '));
            assert.equal(
                r.plan.damage.find((d) => d.type === 'Trovejante').flat,
                esperado,
                `energia ${energia}`
            );
        }
    });
    test('Padrão N3 (1.1): 1d6 por degrau de 5 Energia (2 degraus com 10) e teto de 4 degraus com 40', () => {
        const dois = resolveLevel(lvl('trovao.1.1', 3), {
            attrs: {
                DEX: 3,
            },
            resources: {
                energia: 10,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(dois.ok, true, dois.problems.join('; '));
        assert.equal(dois.plan.damage[2].dice.count, 2);
        const teto = resolveLevel(lvl('trovao.1.1', 3), {
            attrs: {
                DEX: 3,
            },
            resources: {
                energia: 40,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(teto.plan.damage[2].dice.count, 4, 'limitado a 4d6 adicionais');
    });
    test('7º Estilo Nível 4 com 45 Energia (exemplo da ficha, 15d6): consome toda a Energia; 16d6 é o teto', () => {
        const r = resolveLevel(lvl('trovao.7', 4), {
            attrs: {},
            resources: {
                energia: 45,
            },
            weapon: {
                damage: 0,
            },
            playerLevel: 5,
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 7);
        assert.equal(r.plan.damage.find((d) => d.type === 'Trovejante').dice.count, 15);
        assert.equal(r.plan.resource[0].consumed, 45, 'gasta toda a Energia declarada');
        assert.equal(r.plan.damage.find((d) => d.scope === 'self').dice.sides, 4, 'perde 1d4 PDV');
        assert.equal(
            resolveLevel(lvl('trovao.7', 4), {
                attrs: {},
                resources: {
                    energia: 60,
                },
                weapon: {
                    damage: 0,
                },
            }).plan.damage.find((d) => d.type === 'Trovejante').dice.count,
            16
        );
        assert.equal(
            resolveLevel(lvl('trovao.7', 3), {
                attrs: {},
                resources: {
                    energia: 45,
                },
                weapon: {
                    damage: 0,
                },
            }).plan.damage.find((d) => d.type === 'Trovejante').dice.count,
            12,
            'Nível 3 limita a 12d6'
        );
    });
    test('Trovão sem Energia no contexto: o degrau de Energia vira problema, não zero', () => {
        const r = resolveLevel(lvl('trovao.1.2', 3), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, false);
        assert.match(r.problems.join(' '), /contexto sem energia-10/);
    });
    test('Trovão: variações com groupKey (1º Estilo com três, 4º e 6º com dois usos) e as demais Formas sem grupo', () => {
        const groups = new Map();
        for (const it of typedItems('trovao').filter((i) => i.type === 'form')) {
            const g = it.system.groupKey || it.system.itemKey;
            groups.set(g, [...(groups.get(g) ?? []), it.system.itemKey]);
        }
        assert.deepEqual(groups.get('trovao.1'), ['trovao.1.1', 'trovao.1.2', 'trovao.1.3']);
        assert.deepEqual(groups.get('trovao.4'), ['trovao.4.1', 'trovao.4.2']);
        assert.deepEqual(groups.get('trovao.6'), ['trovao.6.1', 'trovao.6.2']);
        assert.deepEqual(groups.get('trovao.2'), ['trovao.2']);
        assert.deepEqual(groups.get('trovao.7'), ['trovao.7']);
    });
    test('Trovão 1º Estilo Nível 1 da Seis Dobras é lacuna: o executor não executa', () => {
        const r = resolveLevel(lvl('trovao.1.2', 1), {
            attrs: {},
        });
        assert.equal(r.ok, false);
        assert.equal(r.plan, null);
    });
});
/* ------------------------------------------------------------------ executor: Chamas (fase 3) */
describe('Formas tipadas: executor com casos numéricos da Chamas (fase 3)', sourceOpts(), () => {
    test('Chamas 2 Nível 4 com crítico automático: +4 em Acerto com 10 Fogo Fátuo, 8d10 + FOR + FDV, crítico só no acerto', () => {
        // Ficha L63: +2 com 10 ou mais Fogo Fátuo. L68: nível 4 = +2 em Acerto e 8d10 + FOR + FDV. L65/L66/L68: crítico automático.
        const r = resolveLevel(lvl('chamas.2', 4), {
            attrs: {
                FOR: 3,
                FDV: 2,
            },
            resources: {
                'fogo-fatuo': 12,
            },
            weapon: {
                damage: 10,
            },
            playerLevel: 5,
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 3);
        assert.equal(r.plan.attack.bonus, 4, '+2 do nível 4 e +2 condicionado a 10 Fogo Fátuo');
        assert.equal(r.plan.attack.autoCritOnHit, true);
        const fogo = r.plan.damage.find((d) => d.type === 'Fogo');
        assert.equal(fogo.dice.count, 8);
        assert.equal(fogo.dice.sides, 10);
        assert.equal(fogo.flat, 5, 'FOR 3 + FDV 2');
        assert.equal(r.plan.damage.find((d) => d.type === 'da-arma').weapon.base, 10);
        assert.deepEqual(
            r.plan.resource.map((x) => [x.name, x.gain, x.when]),
            [
                ['fogo-fatuo', 5, 'uso'],
                ['brasas', 7, 'acerto'],
            ]
        );
    });
    test('Chamas 2 Nível 4 com 9 Fogo Fátuo: o bônus condicionado não entra (+2 só do nível)', () => {
        const r = resolveLevel(lvl('chamas.2', 4), {
            attrs: {
                FOR: 3,
                FDV: 2,
            },
            resources: {
                'fogo-fatuo': 9,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.attack.bonus, 2);
    });
    test('Chamas 1 Nível 4: 2d4 + 2d4 nos dois ataques (principal e adicional), 4 PDR, uma execução', () => {
        const r = resolveLevel(lvl('chamas.1', 4), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 4);
        assert.equal(
            r.plan.attack,
            null,
            'a Forma não tem rolagem própria: os dados vão para o próximo ataque'
        );
        assert.equal(r.plan.damage.length, 2);
        assert.deepEqual(
            r.plan.damage.map((d) => d.dice.count),
            [2, 2]
        );
        assert.equal(r.plan.damage[0].scope, 'proximo-ataque');
        assert.equal(r.plan.damage[0].when, 'acerto');
        assert.ok(r.plan.unresolved.length >= 1, 'a dúvida de +2d4 x +1d4 fica registrada');
    });
    test('Chamas 9 Nível 4 (Rengoku): teste de FDV do inimigo com CD 40 + FOR + FDV, 6 × FOR, 10 por Fogo Fátuo, 1d12 por Brasa', () => {
        const r = resolveLevel(lvl('chamas.9', 4), {
            attrs: {
                FOR: 4,
                FDV: 3,
            },
            resources: {
                'fogo-fatuo': 6,
            },
            brasasAlvo: 5,
            weapon: {
                damage: 0,
            },
            playerLevel: 5,
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 13);
        assert.equal(r.plan.test.attr, 'FDV');
        assert.equal(r.plan.test.cd, 47, '40 + FOR 4 + FDV 3');
        assert.deepEqual(r.plan.limits, {
            perTurn: null,
            perCombat: 1,
            perRound: null,
            cooldown: null,
        });
        const byType = r.plan.damage.map((d) => [d.dice.count, d.dice.sides, d.flat]);
        // 42d12; 12d10; 6×FOR (24); 6×FDV (18); 10 por FFT (60); 1d12 por Brasa (5 dados); +6 fixo da arma.
        assert.deepEqual(byType, [
            [42, 12, 0],
            [12, 10, 0],
            [0, 0, 24],
            [0, 0, 18],
            [0, 0, 60],
            [5, 12, 0],
            [0, 0, 6],
        ]);
    });
    test('Chamas 6 Nível 4 (Tormenta): área de 10 m, Esquiva CD 16, 1d8 por Brasa de cada inimigo, aliados entram', () => {
        const r = resolveLevel(lvl('chamas.6', 4), {
            attrs: {},
            brasasAlvo: 3,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 8);
        assert.equal(r.plan.area.radius, 10);
        assert.equal(r.plan.area.includesAllies, true);
        assert.equal(r.plan.test.attr, 'ESQUIVA');
        assert.equal(r.plan.test.cd, 16);
        assert.equal(r.plan.test.onSuccess, 'metade');
        assert.equal(r.plan.damage[1].dice.count, 3, '3 Brasas no inimigo');
    });
    test('Chamas 8 Nível 3 (Ignição): custo de 5 PDV por turno, sem PDR por turno; bônus de 2d8 concussivo', () => {
        const r = resolveLevel(lvl('chamas.8', 3), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 5);
        assert.deepEqual(r.plan.cost.upkeep, {
            amount: 5,
            resource: 'PDV',
            per: 'turno',
        });
        assert.equal(r.plan.damage[0].type, 'Concussão');
        assert.equal(r.plan.damage[0].dice.count, 2);
    });
    test('Chamas 8 Nível 1 é lacuna: o executor não executa', () => {
        const r = resolveLevel(lvl('chamas.8', 1), {
            attrs: {},
        });
        assert.equal(r.ok, false);
        assert.equal(r.plan, null);
    });
    test('Chamas 2 Nível 1: Acerto Crítico automático e 2d10 de Fogo; Brasas 7 e Fogo Fátuo 5 pagos no uso', () => {
        const r = resolveLevel(lvl('chamas.2', 1), {
            attrs: {},
            resources: {},
            weapon: {
                damage: 8,
            },
        });
        assert.equal(r.plan.attack.autoCritOnHit, true);
        assert.equal(r.plan.attack.bonus, 0, 'sem Fogo Fátuo, sem bônus condicionado');
        assert.equal(r.plan.damage.find((d) => d.type === 'Fogo').dice.count, 2);
    });
});
/* ------------------------------------------------------------------ executor: Neve (fase 3b) */
describe('Formas tipadas: executor e passivas da Neve (fase 3b)', sourceOpts(), () => {
    test('Neve 6 N4 (Abaixo de Zero): explosão 6d4 de Concussão só quando o inimigo tem 5 Congelar; 4 PDR; Congelar +1 no acerto, até 1 por turno', () => {
        const r = resolveLevel(lvl('neve.6.1', 4), {
            attrs: {
                FDV: 2,
            },
            weapon: {
                damage: 0,
            },
            alvo: {
                congelar: 5,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 4);
        const explosao = r.plan.damage.find((d) => d.when === 'entrada-no-patamar');
        assert.equal(explosao.type, 'Concussão');
        assert.equal(explosao.active, true);
        assert.deepEqual([explosao.dice.count, explosao.dice.sides], [6, 4]);
        assert.deepEqual(
            r.plan.resource.map((x) => [x.name, x.target, x.gain, x.when]),
            [['Congelar', 'inimigo', 1, 'acerto']]
        );
        assert.equal(r.plan.limits.perTurn, 1);
    });
    test('Neve 6 N4: com 4 Congelar a explosão fica inativa; sem o Congelar do alvo no contexto, o executor recusa', () => {
        const quatro = resolveLevel(lvl('neve.6.1', 4), {
            attrs: {
                FDV: 2,
            },
            weapon: {
                damage: 0,
            },
            alvo: {
                congelar: 4,
            },
        });
        assert.equal(quatro.ok, true, quatro.problems.join('; '));
        assert.equal(quatro.plan.damage.find((d) => d.when === 'entrada-no-patamar').active, false);
        const semAlvo = resolveLevel(lvl('neve.6.1', 4), {
            attrs: {
                FDV: 2,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(semAlvo.ok, false);
        assert.match(semAlvo.problems.join(' '), /sem congelar do alvo/);
    });
    test('Neve 6 N1: +FDV no Acerto com a arma revestida, por 3 turnos; sem FDV no contexto, o executor recusa', () => {
        const r = resolveLevel(lvl('neve.6.1', 1), {
            attrs: {
                FDV: 3,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.buff[0].stat, 'acerto');
        assert.equal(r.plan.buff[0].value, 3);
        assert.equal(r.plan.buff[0].turns, 3);
        const semFdv = resolveLevel(lvl('neve.6.1', 1), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(semFdv.ok, false);
        assert.match(semFdv.problems.join(' '), /sem o atributo FDV/);
    });
    test('Neve 3 N3 (Nevasca): duração igual ao CAR (3 turnos), Furtividade +1 ao aliado, uma vez por rodada; 3 PDR', () => {
        const r = resolveLevel(lvl('neve.3', 3), {
            attrs: {
                CAR: 3,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 3);
        assert.equal(r.plan.buff[0].stat, 'furtividade');
        assert.equal(r.plan.buff[0].value, 1);
        assert.equal(r.plan.buff[0].turns, 3);
        assert.equal(r.plan.limits.perRound, 1);
    });
    test('Neve 2 N4 (Inverno Sombrio): Acerto -3 e dano -4 por 2 turnos, só para quem falha na Esquiva; área de 5 m, recarga de 3 turnos, 4 PDR', () => {
        const r = resolveLevel(lvl('neve.2', 4), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 4);
        assert.deepEqual(
            r.plan.buff.map((b) => [b.stat, b.value, b.turns, b.when]),
            [
                ['acerto', -3, 2, 'falha-no-teste'],
                ['dano-final', -4, 2, 'falha-no-teste'],
            ]
        );
        assert.equal(r.plan.area.radius, 5);
        assert.equal(r.plan.limits.cooldown, 3);
        assert.equal(r.plan.test.attr, 'ESQUIVA');
        assert.equal(r.plan.test.fromRoll, 'acerto');
    });
    test('Neve 1 N4 (Fluxo de Neve): 2d10 de dano, Acerto +2, alcance de 5 m, 2 PDR', () => {
        const r = resolveLevel(lvl('neve.1', 4), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 2);
        assert.equal(r.plan.attack.bonus, 2);
        assert.equal(r.plan.damage[0].dice.count, 2);
        assert.equal(r.plan.damage[0].dice.sides, 10);
        assert.equal(r.plan.damage[0].type, 'indefinido');
        assert.equal(r.plan.range.m, 5);
    });
    test('Neve 4 intensificação N3 (Onda Térmica): VIT CD 8 + CAR; falha dá 2 Congelar, sucesso 1; 3 alvos; Exaustão no uso; reaquecimento 2d8 só com Respiração 3', () => {
        const r = resolveLevel(lvl('neve.4.2', 3), {
            attrs: {
                CAR: 2,
            },
            breathingLevel: 3,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.test.cd, 10);
        assert.equal(r.plan.area.maxTargets, 3);
        assert.deepEqual(
            r.plan.resource.map((x) => [x.gain, x.when]),
            [
                [2, 'falha-no-teste'],
                [1, 'sucesso-no-teste'],
            ]
        );
        assert.deepEqual(
            r.plan.cost.extras.map((e) => [e.kind, e.amount, e.when]),
            [['exaustao', 1, 'uso']]
        );
        assert.deepEqual(
            r.plan.damage.map((d) => [d.dice.count, d.dice.sides, d.active]),
            [
                [2, 8, true],
                [3, 8, false],
            ]
        );
        const r4 = resolveLevel(lvl('neve.4.2', 4), {
            attrs: {
                CAR: 2,
            },
            breathingLevel: 4,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r4.plan.area.maxTargets, 4);
        assert.deepEqual(
            r4.plan.damage.map((d) => d.active),
            [false, true]
        );
    });
    test('Neve 4 intensificação: sem o nível de Respiração no contexto, o executor recusa o reaquecimento', () => {
        const r = resolveLevel(lvl('neve.4.2', 3), {
            attrs: {
                CAR: 2,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, false);
        assert.match(r.problems.join(' '), /sem o nível de Respiração/);
    });
    test('Neve 4.2 N1 é lacuna: o executor não executa', () => {
        const r = resolveLevel(lvl('neve.4.2', 1), {
            attrs: {},
        });
        assert.equal(r.ok, false);
        assert.equal(r.plan, null);
    });
    test('Neve 5 N4 (Avalanche Negativa): 8d10, Acerto +2, Congelar +1 no acerto, 5 PDR', () => {
        const r = resolveLevel(lvl('neve.5', 4), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 5);
        assert.equal(r.plan.attack.bonus, 2);
        assert.equal(r.plan.damage[0].dice.count, 8);
        assert.equal(r.plan.damage[0].dice.sides, 10);
    });
    test('Neve 7 (Canção de um Dia Frio): anulação desde o N1; redução de 50% desde o N2; N3 e N4 protegem o aliado; Congelar no inimigo só no N4', () => {
        const lv = (n) => byKey('neve.7').system.levels[n - 1];
        assert.deepEqual(
            lv(1).buff.map((b) => b.stat),
            ['anulacao']
        );
        assert.deepEqual(
            lv(2).buff.map((b) => [b.stat, b.value]),
            [
                ['anulacao', 1],
                ['reducao-pct', 50],
            ]
        );
        assert.equal(lv(3).range.target, 'aliado');
        assert.equal(lv(4).range.target, 'aliado');
        assert.deepEqual(lv(3).resource, []);
        assert.deepEqual(
            lv(4).resource.map((x) => [x.target, x.when]),
            [['inimigo', 'uso']]
        );
    });
    test('Neve 6.1 N4 carrega a escolha de recuperação de N3 (2 PDV ou 1 PDR) e registra L222 como pendência', () => {
        const n3 = byKey('neve.6.1').system.levels[2];
        const n4 = byKey('neve.6.1').system.levels[3];
        assert.deepEqual(n3.choice, ['2 PDV', '1 PDR']);
        assert.deepEqual(n4.choice, ['2 PDV', '1 PDR']);
        assert.ok(n4.unresolved.some((u) => /L222/.test(u)));
    });
    test('passiva Congelar: patamares 1, 3 e 5; no 3 a penalidade substitui a anterior; no 5, Prisão Glacial (Restrição de Movimentos)', () => {
        const congelar = typedItems('neve').find(
            (i) => i.type === 'breathing-passive' && i.name.includes('Congelar')
        );
        const res = congelar.system.resources[0];
        assert.equal(res.cap, 5);
        assert.deepEqual(
            res.tiers.map((t) => t.at),
            [1, 3, 5]
        );
        assert.equal(res.tiers[1].buff[0].stacking, 'substitui');
        assert.equal(res.tiers[1].buff[0].value, -2);
        assert.equal(res.tiers[2].apply[0].status, 'restricao');
        assert.equal(res.tiers[2].apply[0].condition, 'ao-atingir-patamar');
    });
    test('passiva Estado de Frio Extremo: uma vez por combate, compartilhada; o reaquecimento (2d8 com Respiração 3, 3d8 com 4) vive nas intensificações', () => {
        const estado = typedItems('neve').find(
            (i) => i.type === 'breathing-passive' && i.name.includes('Estado de Frio Extremo')
        );
        assert.equal(estado.system.limits.perCombat, 1);
        for (const key of ['neve.4.2', 'neve.6.2']) {
            const reaq = lvl(key, 4).damage.map((d) => [d.dice, d.breathingLevel, d.when]);
            assert.deepEqual(
                reaq,
                [
                    ['2d8', 3, 'fim-do-estado'],
                    ['3d8', 4, 'fim-do-estado'],
                ],
                key
            );
        }
    });
});
/* ------------------------------------------------------------------ dados só em pendência (fase 3b, bloqueante) */
/**
 * Linha com NdM que só aparece em pendência (unresolved/uncertain), sem ser citada por nenhum nível, passiva ou combo.
 * Pode ficar assim só se a ficha tem a ambiguidade descrita aqui (lista nominal, com o motivo). Qualquer outra falha.
 */
const DADO_SO_EM_PENDENCIA = Object.freeze({
    'chamas:L368': 'Sinergia de Brasas (dado de efeito adicional) citada só no texto de pendências',
    'neve:L196':
        'Sinergia da Avalanche Negativa: 1d4 extra ao aliado furtivo; depende de estado do alvo (fora do contrato)',
    'metal:L66':
        'Metal Branco: +1d8 de Concussão no primeiro acerto de cada turno; dano de estado do próprio usuário sem campo',
    'metal:L113':
        'Erro Crítico do inimigo (+Nd4 por Nível): condição de crítico do alvo não tipada',
    'sangue:L187':
        'Hemodiálise, amplificação opcional (+1d6 por 2 PDV): dado de opção paga, não tipado',
    'sangue:L238':
        'Drenagem, amplificação opcional (+1d4 à próxima recuperação transferida): opção paga, não tipada',
    'sangue:L265':
        'Gotas de Sangue, amplificação opcional (+1d4 a um alvo): opção paga, não tipada',
    'sangue:L269': 'Exemplo numérico da Gotas de Sangue (3d6 + 3 + 3d4): exemplo, não regra',
    'sangue:L374':
        'Última Transfusão, amplificação opcional (+2d8 a um aliado): opção paga, não tipada',
    'sangue:L396':
        'Nota de balanceamento do Sacrifício Escarlate (10d20 e 12d20 citados): nota de revisão',
    'nevasca:L377':
        'Vórtice Absoluto, colisão (2d6 de Concussão extra): dano condicional entre dois alvos, não tipado',
    'nevasca:L399':
        'Ceifador da Geada: teto do dado por Cristal (+5d8 no máximo) sem campo de teto por unidade',
    'nevasca:L403':
        'Ceifador da Geada, Estilhaçar (3d6 nos outros alvos): dano condicional ao derrubar o alvo',
    'nevasca:L619':
        'Dragão Levanta a Cabeça, Contra Esquiva (+1d8): ramo da escolha defensiva, não tipado',
    'ameixeira:L165': 'Poda: dano adicional condicional a Deslocamento reduzido, não tipado',
    'lua:L424': 'Colar da Princesa da Lua: rolagem de 1d12 que define faixa de dano (tabela em pendência)',
    'lua:L434': 'Colar da Princesa da Lua N4: cabeçalho da tabela de 1d12 em pendência',
    'lua:L436': 'Colar da Princesa da Lua: faixa 1-3 (6d6 Cortante) em pendência',
    'lua:L438': 'Colar da Princesa da Lua: faixa 4-6 (9d6 Cortante) em pendência',
    'lua:L440': 'Colar da Princesa da Lua: faixa 7-9 (12d6 Cortante) em pendência',
    'lua:L442': 'Colar da Princesa da Lua: faixa 10-11 (15d6 Cortante) em pendência',
    'lua:L444': 'Colar da Princesa da Lua: faixa 12 (20d6 Cortante) em pendência',
    'sol:L174': 'Opção de aceitar 1 Exaustão para +2d8 de dano: custo opcional não tipado',
    'sol:L218': 'Nível 4: Acerto Crítico converte 1d4 do dano causado em recurso/efeito, não tipado',
    'sol:L348': '13ª Forma (sequência de turnos): tabela de dano por turno (1º turno 4d8) em pendência',
    'sol:L349': '13ª Forma (sequência de turnos): tabela de dano por turno (2º turno 5d8) em pendência',
    'sol:L350': '13ª Forma (sequência de turnos): tabela de dano por turno (3º turno 6d8) em pendência',
    'sol:L366': '13ª Forma: golpe final (6d10 + FDV Cortante) em pendência',
    'agua:L263': 'Combinação com o 9º Estilo: dado adicional condicional à combinação, não tipado',
    'eclipse:L405': 'Fase do Eclipse: dado condicional do primeiro ataque bem-sucedido da fase, não tipado',
    'eclipse:L415': 'Fase do Eclipse: dado condicional do primeiro ataque bem-sucedido da fase, não tipado',
    'eclipse:L417': 'Fase do Eclipse N4: +1d8 Cortante condicional à fase, não tipado',
    'som:L188': 'Rolagem de 1d6 para determinar clone atingido: tabela de sorteio sem campo',
    'som:L195': 'Clone destruído causa 1d4 Sonoro ao atacante a até 3 m: efeito de invocação sem campo',
    'som:L321': 'Status próprio Ressoando (1d4 Sonoro no início do turno): fora de statuses.mjs',
    'estrelas:L69': 'Supernova (Estado Supremo, passiva): N1 4d8 + FDV Concussão sem campo de níveis em passiva',
    'estrelas:L71': 'Supernova (Estado Supremo, passiva): N2 6d8 + FDV Concussão sem campo de níveis em passiva',
    'estrelas:L73': 'Supernova (Estado Supremo, passiva): N3 8d8 + FDV Concussão sem campo de níveis em passiva',
    'estrelas:L75': 'Supernova (Estado Supremo, passiva): N4 10d8 + FDV Concussão sem campo de níveis em passiva',
    'estrelas:L377': 'Cicatriz Galáctica N4: efeito de área persistente por 2 turnos em pendência',
    'cristal:L91': 'Rolagem de 1d6 para reflexão favorável: sorteio de ambiente sem campo',
    'raposa:L485': 'Nota do status Confuso (rolagem de 1d4): regra geral do status, não dado da Forma',
    'serpente:L160': 'Cobra Familiar: ataque do companheiro (1d20 + 2; 1d4 Perfurante) sem campo em passiva',
    'corvo:L147': 'Localizar e Reportar: teste fora de combate 1d20 + SAB sem campo',
    'macaco:L119': 'Sinergia com 3 ou mais Impulsos (+1d4 Cortante): condição de recurso sem campo',
    'macaco:L262': 'Escalonamento do dado-base da arma (d6 → 2d6): regra de upgrade de arma sem campo',
    'tartaruga:L58': 'Estado Supremo Genbu: recuperação de 2d6 PDR ao término normal sem campo em passiva',
    'vagalume:L64': 'Múltiplos ataques com Centelha: descrição de dado em pendência',
    'vagalume:L123': 'Tabela de Centelha (1 carga: 1d4 + 1): tabela de recurso sem campo',
    'vagalume:L124': 'Tabela de Centelha (2 cargas: 2d4 + 2): tabela de recurso sem campo',
    'vagalume:L125': 'Tabela de Centelha (3 cargas: 3d4 + 4): tabela de recurso sem campo',
    'vagalume:L126': 'Tabela de Centelha (4 cargas: 4d4 + 8): tabela de recurso sem campo',
    'vagalume:L127': 'Tabela de Centelha (5 cargas: 5d4 + 10): tabela de recurso sem campo',
    'veneno:L212': 'Nuvem de veneno: dado de área/efeito secundário em pendência',
    'veneno:L216': 'Crítico em 18-20 com dano dobrado: dado citado em pendência',
    'veneno:L268': 'Dano extra por venenos calculado uma vez por uso: dado citado em pendência',
    'veneno:L285': 'Condição de 6 ou mais Doses (+1d10): gatilho por acúmulo sem campo',
    'veneno:L289': 'Efeito pós-acerto da Forma de Veneno: dado citado em pendência',
    'areia:L102': 'Tempestade de Areia: penalidade de 1d4 em Esquiva e Bloqueio (sinal negativo de dado sem campo)',
    'areia:L110': 'Tempestade de Areia: nota sobre a penalidade de 1d4 fixada na ativação',
    'madeira:L100': 'Na Mira das Estacas: rolagem de 1d10 para quantidade de estacas (tabela sem campo)',
    'madeira:L108': 'Na Mira das Estacas: tabela 1 estaca (1d8 Perfurante) em pendência',
    'madeira:L110': 'Na Mira das Estacas: tabela 2 estacas (2d8 Perfurante) em pendência',
    'madeira:L112': 'Na Mira das Estacas: tabela 3 estacas (4d8 Perfurante) em pendência',
    'madeira:L114': 'Na Mira das Estacas: tabela 4 estacas (5d8 Perfurante) em pendência',
    'madeira:L116': 'Na Mira das Estacas: tabela 5 estacas (6d8 Perfurante) em pendência',
    'madeira:L118': 'Na Mira das Estacas: tabela 6 estacas (6d8 + SAB) em pendência',
    'madeira:L120': 'Na Mira das Estacas: tabela 7 estacas (6d8 + SAB + FDV) em pendência',
    'madeira:L122': 'Na Mira das Estacas: tabela 8 estacas (6d8 + 2×SAB + FDV) em pendência',
    'madeira:L124': 'Na Mira das Estacas: tabela 9 estacas (6d8 + 2×SAB + 2×FDV) em pendência',
    'madeira:L126': 'Na Mira das Estacas: tabela 10 estacas (10d8 + 2×SAB + 2×FDV) em pendência',
    'cerejeira:L122': '1d20 do teste da 4ª Forma (rolagem sem modificadores): o teste não tem campo de dado',
    'tinta:L185': 'Sinergia Vermelha: espinhos de 4d8 (sinergia de Kanji, fora do contrato)',
    'tinta:L255': 'Sinergia Verde da Quietude: +1d6 de cura adicional (sinergia de Kanji)',
    'tinta:L281': 'Sinergia Amarela da Prisão: 2d6 de Concussão no início do turno do preso (sinergia de Kanji)',
    'tinta:L303': 'Sinergia Vermelha do Corte: 2d8 e 2d6 de Concussão (sinergia de Kanji, auto-dano)',
    'amor:L180': 'Akai-Ito: opção paga (2 PDR adicionais) com 1d4 PDV para duas pessoas (sem campo de opção)',
    'sonhos:L294': 'Sangramento de 1d4 com 3 ou mais Exaustões (gatilho por Exaustão sem campo em apply)',
});
describe('Formas tipadas: dados só em pendência (fase 3b, bloqueante)', sourceOpts(), () => {
    test('nenhuma linha com NdM fica só em pendência, salvo a lista nominal com o motivo', () => {
        const achados = [];
        for (const key of TYPED_KEYS) {
            const texto = readFileSync(join(SHEETS_DIR, FILE_OF[key]), 'utf8').split(/\r?\n/);
            const citadas = new Set();
            for (const it of typedItems(key)) {
                const cita = (t) =>
                    [...String(t ?? '').matchAll(/L(\d+)(?:-L(\d+))?/g)].forEach((m) => {
                        for (let n = Number(m[1]); n <= Number(m[2] ?? m[1]); n++) citadas.add(n);
                    });
                cita(it.system.source);
                for (const l of it.system.levels ?? []) cita(l.source);
                for (const v of it.system.variants ?? [])
                    for (const l of v.levels ?? []) cita(l.source);
            }
            for (const r of TYPED[key].LORE ?? [])
                for (let n = r.from; n <= r.to; n++) citadas.add(n);
            texto.forEach((raw, i) => {
                const n = i + 1;
                if (/\b\d+d\d+\b/.test(raw) && !citadas.has(n)) achados.push(`${key}:L${n}`);
            });
        }
        const fora = achados.filter((a) => !(a in DADO_SO_EM_PENDENCIA));
        assert.deepEqual(fora, []);
    });
});
/* ------------------------------------------------------------------ efeitos por nível (fase 3b, bloqueante) */
/** Texto de todas as linhas citadas por um nível (herança pode estar em qualquer uma delas, não só na primeira). */
const linhasDoNivel = (level, file) => {
    const texto = readFileSync(join(SHEETS_DIR, file), 'utf8').split(/\r?\n/);
    return [...level.source.matchAll(/L(\d+)/g)]
        .map((m) => texto[Number(m[1]) - 1] ?? '')
        .join('\n');
};
/** Níveis sem classe de efeito tipado (dano, status, bônus, recurso): só alcance, detecção, movimento, invocação, tabela ou pendência. Exceções nominais. */
const EFEITO_EXCECAO = new Set([
    'lua.4 N2', 'lua.4 N3', 'lua.4 N4',
    'lua.12 N1', 'lua.12 N2', 'lua.12 N3', 'lua.12 N4',
    'lua.13 N4', 'lua.15 N4', 'lua.16 N3', 'lua.16 N4',
    'tempo.7 N1', 'tempo.7 N2', 'tempo.7 N3', 'tempo.7 N4',
    'tempo.8 N1', 'tempo.8 N2', 'tempo.8 N3', 'tempo.8 N4',
    'tempo.11 N2',
    'agua.4 N1', 'agua.4 N2', 'agua.4 N3', 'agua.4 N4',
    'luz.3 N1', 'luz.5 N2', 'luz.5 N3', 'luz.5 N4',
    'luz.6 N3', 'luz.6 N4',
    'luz.7 N1', 'luz.7 N2', 'luz.7 N3', 'luz.7 N4',
    'eclipse.1 N1', 'eclipse.1 N2', 'eclipse.1 N3', 'eclipse.1 N4',
    'eclipse.3 N1',
    'eclipse.5.1 N1', 'eclipse.5.1 N2', 'eclipse.5.1 N3', 'eclipse.5.1 N4',
    'eclipse.5.2 N1', 'eclipse.5.2 N2', 'eclipse.5.2 N3', 'eclipse.5.2 N4',
    'som.3 N1', 'som.3 N2', 'som.3 N3', 'som.3 N4',
    'estrelas.2 N1', 'estrelas.2 N2',
    'estrelas.5 N1', 'estrelas.5 N2', 'estrelas.5 N3', 'estrelas.5 N4',
    'estrelas.8 N1', 'estrelas.8 N2', 'estrelas.8 N3', 'estrelas.8 N4',
    'cristal.1 N1', 'cristal.1 N2', 'cristal.1 N3',
    'besta.3 N1', 'besta.3 N2', 'besta.3 N3', 'besta.3 N4',
    'besta.6 N3', 'besta.6 N4',
    'besta.7 N1', 'besta.7 N2', 'besta.7 N3', 'besta.7 N4',
    'besta.9.2 N1', 'besta.9.2 N2', 'besta.9.2 N3', 'besta.9.2 N4',
    'tigre.8 N1', 'tigre.10 N2',
    'lobo.4 N1', 'lobo.4 N2', 'lobo.4 N3', 'lobo.4 N4',
    'raposa.3.1 N2', 'raposa.3.1 N3', 'raposa.3.1 N4',
    'raposa.4 N1', 'raposa.4 N2', 'raposa.4 N3', 'raposa.4 N4',
    'raposa.6 N2', 'raposa.6 N3', 'raposa.6 N4',
    'raposa.7.2 N3', 'raposa.7.2 N4', 'raposa.9 N4',
    'aranha.1.1 N1', 'aranha.1.1 N4',
    'aranha.1.3 N1', 'aranha.1.3 N2', 'aranha.1.3 N3', 'aranha.1.3 N4',
    'aranha.5 N1', 'aranha.5 N2', 'aranha.5 N3', 'aranha.5 N4',
    'aranha.6.1 N1', 'aranha.6.1 N2', 'aranha.6.1 N3', 'aranha.6.1 N4',
    'corvo.4 N1', 'corvo.4 N2', 'corvo.4 N3', 'corvo.4 N4',
    'tartaruga.9 N3',
    'vagalume.3.2 N1', 'vagalume.3.2 N2', 'vagalume.3.2 N3', 'vagalume.3.2 N4',
    'areia.4 N1', 'areia.4 N2', 'areia.4 N3', 'areia.4 N4',
    'areia.5 N2', 'areia.5 N3', 'areia.5 N4',
    'areia.6 N1', 'areia.6 N2', 'areia.6 N3', 'areia.6 N4',
    'areia.7 N2', 'areia.7 N3',
    'madeira.4 N1', 'madeira.4 N2', 'madeira.4 N3', 'madeira.4 N4',
    'tinta.1 N1', 'tinta.2 N1', 'tinta.2 N2',
    'tinta.5 N1', 'tinta.5 N2', 'tinta.5 N3', 'tinta.7 N4',
    'amor.2 N1', 'amor.2 N3',
    'sonhos.5 N1', 'sonhos.5 N2', 'sonhos.5 N3', 'sonhos.5 N4',
    'sonhos.7 N2', 'sonhos.7 N3', 'sonhos.7 N4',
]);
/** Níveis onde o nível substitui um bônus numérico por um efeito mais forte em pendência (ex.: -3 Esquiva -> sem Esquiva). */
const HERANCA_EXCECAO = new Set(['aranha.1.1 N4']);
describe('Formas tipadas: efeitos por nível (fase 3b, bloqueante)', sourceOpts(), () => {
    for (const key of TYPED_KEYS) {
        test(`${key}: todo nível que não é lacuna tem ao menos um efeito tipado (dano, status, bônus, recurso, teste, área ou escolha)`, () => {
            for (const it of typedItems(key).filter((x) => x.type === 'form')) {
                for (const l of it.system.levels) {
                    if (l.gap === 'intencional') continue;
                    if (EFEITO_EXCECAO.has(`${it.system.itemKey} N${l.level}`)) continue;
                    // Não contam sozinhos: requisito, limite, escolha, área e teste. Bônus de valor 0 sem atributo nem dado também não.
                    const dano = l.damage.some(
                        (d) =>
                            d.dice ||
                            d.flat ||
                            d.attrs.length ||
                            d.flatPerUnit ||
                            d.weapon ||
                            d.perUnit
                    );
                    const status = l.apply.length > 0;
                    const bonus = l.buff.some(
                        (b) =>
                            b.value !== 0 ||
                            b.attr ||
                            b.attrOpt.length ||
                            b.dice ||
                            b.stat === 'anulacao-ataque' ||
                            b.stat === 'anulacao-condicao' ||
                            b.stat === 'vantagem-defesa' ||
                            b.stat === 'vantagem-acerto' ||
                            b.stat === 'furtividade'
                    );
                    const recursos = l.resource.some(
                        (r) => r.gain || r.spend || r.dice || r.spendAll || r.attrs.length
                    );
                    const remocao = l.remove.length > 0 || l.immunity.length > 0 || l.push !== null;
                    assert.ok(
                        dano || status || bonus || recursos || remocao,
                        `${it.name} N${l.level}: nível sem efeito tipado (só requisito, limite, escolha, área ou teste)`
                    );
                }
            }
        });
        test(`${key}: nível com "efeito(s) anterior(es)" na ficha carrega o que o nível anterior tem (conta por tipo)`, () => {
            const contagens = (l) => [
                l.damage.length,
                l.apply.length,
                l.buff.length,
                l.resource.length,
                l.choice.length,
                l.unresolved.length,
            ];
            for (const it of typedItems(key).filter((x) => x.type === 'form')) {
                for (const l of it.system.levels) {
                    if (l.level === 1 || l.gap === 'intencional') continue;
                    if (HERANCA_EXCECAO.has(`${it.system.itemKey} N${l.level}`)) continue;
                    if (
                        !/efeitos? anteriores?|mant[ée]m|igual ao n[ií]vel anterior|benef[ií]cios anteriores/i.test(
                            linhasDoNivel(l, FILE_OF[key])
                        )
                    )
                        continue;
                    const anterior = it.system.levels[l.level - 2];
                    if (anterior.gap === 'intencional') continue;
                    const atual = contagens(l);
                    const antes = contagens(anterior);
                    antes.forEach((n, i) =>
                        assert.ok(
                            atual[i] >= n,
                            `${it.name} N${l.level}: "efeitos anteriores" sem o item ${i} do N${anterior.level} (${atual.join(',')} x ${antes.join(',')})`
                        )
                    );
                }
            }
        });
    }
});
/* ------------------------------------------------------------------ executor: Nevasca (fase 3b) */
describe('Formas tipadas: executor e passivas da Nevasca (fase 3b)', sourceOpts(), () => {
    test('Nevasca 15 N3 com 5 Cristais: 7d10 + 2 por Cristal (10 fixos) + FDV; 12 PDR', () => {
        const r = resolveLevel(lvl('nevasca.15', 3), {
            attrs: {
                FDV: 2,
            },
            resources: {
                cristais: 5,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 12);
        assert.deepEqual([r.plan.damage[0].dice.count, r.plan.damage[0].dice.sides], [7, 10]);
        assert.equal(r.plan.damage[1].flat, 10, '2 de Dano Congelante por Cristal consumido');
        assert.equal(r.plan.damage[1].type, 'Congelante');
        const semCristais = resolveLevel(lvl('nevasca.15', 3), {
            attrs: {
                FDV: 2,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(semCristais.ok, false);
        assert.match(semCristais.problems.join(' '), /sem cristal/);
    });
    test('Nevasca 8 N1 com 3 Cristais: 4d8 base e 3d8 extra (1d8 por Cristal); 5 Cristais é o custo máximo (5 Cristais)', () => {
        const r = resolveLevel(lvl('nevasca.8', 1), {
            attrs: {},
            resources: {
                cristais: 3,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.deepEqual([r.plan.damage[0].dice.count, r.plan.damage[0].dice.sides], [4, 8]);
        assert.deepEqual([r.plan.damage[1].dice.count, r.plan.damage[1].dice.sides], [3, 8]);
        assert.equal(r.plan.cost.pdr, 5);
        assert.deepEqual(
            r.plan.cost.extras.map((e) => [e.kind, e.amount, e.resource]),
            [['recurso', 3, 'Cristais']],
            'gasta todos os 3 disponíveis, não 5'
        );
    });
    test('Nevasca 11 N2 (Coração de Gelo): recuperação 2d6 + FDV de PDV; 6 PDR + 3 Cristais', () => {
        const r = resolveLevel(lvl('nevasca.11', 2), {
            attrs: {
                FDV: 3,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.deepEqual([r.plan.resource[0].dice.count, r.plan.resource[0].dice.sides], [2, 6]);
        assert.deepEqual(r.plan.resource[0].attrValues, [
            {
                attr: 'FDV',
                value: 3,
            },
        ]);
        assert.equal(r.plan.cost.pdr, 6);
        assert.deepEqual(
            r.plan.cost.extras.map((e) => [e.amount, e.resource]),
            [[3, 'Cristais']]
        );
    });
    test('Nevasca 14 N2 (Domínio): 2d6 por turno na área de 9 m; RD igual à FDV; 10 PDR; Cristais não são consumidos', () => {
        const r = resolveLevel(lvl('nevasca.14', 2), {
            attrs: {
                FDV: 4,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 10);
        assert.equal(r.plan.area.radius, 9);
        assert.deepEqual([r.plan.damage[0].dice.count, r.plan.damage[0].dice.sides], [2, 6]);
        assert.equal(r.plan.buff[0].stat, 'rd');
        assert.equal(r.plan.buff[0].value, 4);
        assert.deepEqual(r.plan.cost.extras, []);
    });
    test('Nevasca 2 N4 (Hipotermia e Atordoado): CD da Nevasca = 10 + metade do Nível de Personagem + FDV (5 de nível e FDV 3 dá CD 15)', () => {
        const r = resolveLevel(lvl('nevasca.2', 4), {
            attrs: {
                FDV: 3,
                VIT: 1,
            },
            playerLevel: 5,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.apply[0].status, 'atordoado');
        assert.equal(r.plan.apply[0].test.cd, 15);
        assert.equal(r.plan.damage[0].ignoresResistance, true);
        assert.equal(r.plan.damage[0].type, 'Perfurante');
    });
    test('Nevasca 13 (Névoa Espectral): manutenção de 2 PDR por turno é componente de upkeep; custo por uso fica sem PDR', () => {
        const lv = byKey('nevasca.13').system.levels[0];
        assert.equal(lv.cost.pdr, null);
        assert.deepEqual(lv.cost.upkeep, {
            amount: 2,
            resource: 'PDR',
            per: 'turno',
        });
        const r = resolveLevel(lv, {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.upkeep.amount, 2);
    });
    test('Fluxos da Nevasca são combos com passo para a 4ª e a 5ª Forma, custo fixo de 2 Cristais', () => {
        const c = typedItems('nevasca').filter((i) => i.type === 'form-combo');
        assert.deepEqual(
            c.map((x) => [
                x.name,
                x.system.steps.map((s) => s.form),
                x.system.fixedCost,
                x.system.costUnit,
            ]),
            [
                ['Fluxo - Dezembro', ['nevasca.4'], 2, 'Cristais'],
                ['Fluxo - Corrida do Luar', ['nevasca.5'], 2, 'Cristais'],
            ]
        );
    });
});
/* ------------------------------------------------------------------ executor: correções e casos da revisão (fase 3b) */
describe('Formas tipadas: casos numéricos da revisão (fase 3b)', sourceOpts(), () => {
    test('Pedra 1 N4 (Serpentino Duplo): CD = 10 + FOR + 1 a cada 10 de dano inicial (FOR 5, dano 25 = CD 17); 2d4 Ferida + 4d6 + FOR Concussão; 3 PDR', () => {
        const r = resolveLevel(lvl('pedra.1', 4), {
            attrs: {
                FOR: 5,
            },
            danoInicial: 25,
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 3);
        assert.equal(r.plan.test.cd, 17);
        assert.equal(r.plan.damage[0].type, 'Ferida');
        assert.deepEqual([r.plan.damage[0].dice.count, r.plan.damage[0].dice.sides], [2, 4]);
        assert.deepEqual(
            [
                r.plan.damage[1].dice.count,
                r.plan.damage[1].dice.sides,
                r.plan.damage[1].attrs[0].value,
            ],
            [4, 6, 5]
        );
        const semDano = resolveLevel(lvl('pedra.1', 4), {
            attrs: {
                FOR: 5,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(semDano.ok, false);
        assert.match(semDano.problems.join(' '), /dano efetivo do ataque inicial/);
    });
    test('Pedra 3 Modalidade 1 N1: redução é -(1 + FOR) = -6 com FOR 5; com DEX 3 escolhida, -4; sem a escolha, o executor recusa', () => {
        const forte = resolveLevel(lvl('pedra.3.1', 1), {
            attrs: {
                FOR: 5,
                DEX: 3,
            },
            escolha: 'FOR',
            weapon: {
                damage: 0,
            },
        });
        assert.equal(forte.plan.buff[0].value, -6);
        const destro = resolveLevel(lvl('pedra.3.1', 1), {
            attrs: {
                FOR: 5,
                DEX: 3,
            },
            escolha: 'DEX',
            weapon: {
                damage: 0,
            },
        });
        assert.equal(destro.plan.buff[0].value, -4);
        const semEscolha = resolveLevel(lvl('pedra.3.1', 1), {
            attrs: {
                FOR: 5,
                DEX: 3,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(semEscolha.ok, false);
        assert.match(semEscolha.problems.join(' '), /escolha de atributo/);
    });
    test('Pedra 3 Modalidade 1 N4 mantém o +1 de Bloqueio do N3 (efeitos anteriores)', () => {
        const r = resolveLevel(lvl('pedra.3.1', 4), {
            attrs: {
                FOR: 5,
            },
            escolha: 'FOR',
            weapon: {
                damage: 0,
            },
        });
        assert.ok(
            r.plan.buff.some((b) => b.stat === 'bloqueio' && b.value === 1),
            'bloqueio +1 presente no N4'
        );
    });
    test('Pedra 5 N3 (Coração da Montanha): 5 PDR na ativação; cada Contra-Impacto gasta 1 PDR como recurso, por uso', () => {
        const lv = lvl('pedra.5', 3);
        assert.equal(lv.cost.pdr, 5);
        const gasto = lv.resource.find((x) => x.name === 'PDR');
        assert.equal(gasto.spend, 1);
        assert.equal(gasto.when, 'contra-ataque');
    });
    test('Metal 8 N4 (A Forja que Criou a Si Mesma) com 4 Acertos e Metal Branco: 8d10 + FOR, +4d10 (1d10 por acerto), +2d10 de Metal Branco; 10 PDR', () => {
        const r = resolveLevel(lvl('metal.8', 4), {
            attrs: {
                FOR: 3,
                VIT: 2,
            },
            resources: {
                'acertos-forjados': 4,
            },
            estados: ['metal-branco'],
            weapon: {
                damage: 0,
            },
            playerLevel: 5,
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 10);
        const dados = r.plan.damage
            .filter((d) => d.active)
            .map((d) => [d.dice.count, d.dice.sides]);
        assert.deepEqual(dados, [
            [8, 10],
            [4, 10],
            [2, 10],
        ]);
        assert.equal(r.plan.resource[0].consumed, 4, 'consome os 4 acertos');
    });
    test('Metal 8 N4 sem Metal Branco: o bônus de 2d10 fica inativo; com 2 acertos, consome só 2', () => {
        const r = resolveLevel(lvl('metal.8', 4), {
            attrs: {
                FOR: 3,
            },
            resources: {
                'acertos-forjados': 2,
            },
            estados: [],
            weapon: {
                damage: 0,
            },
        });
        const metal = r.plan.damage.find((d) => d.trigger?.status === 'metal-branco');
        assert.equal(metal.active, false);
        assert.equal(r.plan.resource[0].consumed, 2);
    });
    test('Sangue 5 N4 com 6 Gotas: 3d6 + VIT por alvo mais a Maré de 3d4 (só a faixa 6-7); as outras faixas ficam inativas', () => {
        const r = resolveLevel(lvl('sangue.5', 4), {
            attrs: {
                VIT: 3,
            },
            resources: {
                'gotas-de-vida': 6,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 5);
        const base = r.plan.resource.find((x) => x.dice.count === 3 && x.dice.sides === 6);
        assert.ok(base, 'base 3d6');
        assert.equal(base.attrValues[0].value, 3);
        const mare = r.plan.resource.filter((x) => x.trigger);
        assert.deepEqual(
            mare.map((x) => [x.dice.sides, x.dice.count, x.active]),
            [
                [4, 1, false],
                [4, 2, false],
                [4, 3, true],
            ]
        );
    });
    test('Névoa 2 N4 (Névoa de Oito Camadas): 6d6 Cortante e dano normal da arma uma só vez; 3 PDR', () => {
        const r = resolveLevel(lvl('nevoa.2', 4), {
            attrs: {},
            weapon: {
                damage: 10,
            },
        });
        assert.equal(r.ok, true, r.problems.join('; '));
        assert.equal(r.plan.cost.pdr, 3);
        assert.deepEqual(
            [r.plan.damage[0].dice.count, r.plan.damage[0].dice.sides, r.plan.damage[0].type],
            [6, 6, 'Cortante']
        );
        assert.equal(r.plan.damage[1].type, 'da-arma');
        assert.equal(r.plan.damage[1].weapon.base, 10);
    });
    test('Névoa 1 N2 (Céu Suspenso): +SAB + 1 de dano no próximo ataque (SAB 3 = +4); 1 PDR', () => {
        const r = resolveLevel(lvl('nevoa.1', 2), {
            attrs: {
                SAB: 3,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.pdr, 1);
        assert.equal(r.plan.damage[0].flat, 4);
        assert.equal(r.plan.damage[0].scope, 'proximo-ataque');
    });
    test('Névoa 4 N1 (Corte de Advecção): o dano adicional de 1d6 é do PRÓXIMO ataque, não do alvo do corte', () => {
        const r = resolveLevel(lvl('nevoa.4', 1), {
            attrs: {},
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.damage[0].scope, 'proximo-ataque');
        assert.equal(r.plan.damage[0].dice.count, 1);
    });
    test('Nevasca 15 N3 com 5 Cristais: faixa de 5 ativa (+3d6); faixas de 1-2 e 3-4 inativas; +10 fixos (2 por Cristal)', () => {
        const r = resolveLevel(lvl('nevasca.15', 3), {
            attrs: {
                FDV: 2,
            },
            resources: {
                cristais: 5,
            },
            weapon: {
                damage: 0,
            },
        });
        const faixas = r.plan.damage
            .filter((d) => d.trigger)
            .map((d) => [d.dice.count, d.dice.sides, d.active]);
        assert.deepEqual(faixas, [
            [1, 6, false],
            [2, 6, false],
            [3, 6, true],
        ]);
        assert.equal(r.plan.damage[1].flat, 10);
    });
    test('Nevasca 14 (Domínio): área de 9 m por 3 turnos (L559); RD igual à FDV pelos mesmos 3 turnos', () => {
        const r = resolveLevel(lvl('nevasca.14', 1), {
            attrs: {
                FDV: 4,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.area.turns, 3);
        assert.equal(r.plan.buff[0].turns, 3);
        assert.equal(r.plan.buff[0].value, 4);
    });
    test('Nevasca 8 com 3 Cristais: consome os 3 disponíveis (custo "todos os disponíveis", até 5)', () => {
        const r = resolveLevel(lvl('nevasca.8', 2), {
            attrs: {},
            resources: {
                cristais: 3,
            },
            weapon: {
                damage: 0,
            },
        });
        assert.equal(r.plan.cost.extras[0].amount, 3);
    });
    test('Neve 7 N3: a proteção pode ser para si mesmo ou para o aliado (escolha, não fixa)', () => {
        const lv = lvl('neve.7', 3);
        assert.deepEqual(lv.choice, ['si mesmo', 'aliado']);
    });
    test('Sangue Aura: ganhos de Gotas por faixa de dano (1-9, 10-19, 20+) e por Sangramento causado; sem soma de faixas', () => {
        const aura = typedItems('sangue').find(
            (i) => i.type === 'breathing-passive' && i.name.includes('Aura de Sangue')
        );
        const ganhos = aura.system.resources[0].gains.map((g) => [
            g.when,
            g.amount,
            g.faixa?.min ?? null,
            g.faixa?.max ?? null,
        ]);
        assert.deepEqual(ganhos, [
            ['dano-sofrido', 1, 1, 9],
            ['dano-sofrido', 2, 10, 19],
            ['dano-sofrido', 3, 20, null],
            ['turno', 1, 1, 9],
            ['turno', 2, 10, 19],
            ['turno', 3, 20, null],
        ]);
    });
});
