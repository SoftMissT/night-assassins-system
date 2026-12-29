/**
 * Respiração do Sol (Lote 1 do Patch 2): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: todo Item sai válido (validateSystem) e os passos de combo existem.
 * - Contagem: Formas (por ordem), variações ("### Variação") e passivas batem com os títulos da própria ficha.
 * - Níveis: todo nível cita a linha da ficha; lacuna cita a linha de "Indisponível" ou de requisito; custo em PDR é o
 *   último "N PDR" das linhas citadas; dados NdM das linhas citadas batem como conjunto com os dados tipados; linhas com
 *   dado ou PDR são todas citadas por algum Item.
 * - Pendências: todo texto de `unresolved` cita a linha (arquivo:Lnn) e o total bate com o teto declarado.
 * - Casos literais: Valsa (N1), Parhelion (N4), Chama da Valsa (N4) e a 13ª conferidos contra a linha da fonte.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SOL from '../tools/lib/tipadas/sol.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

/**
 * Teto declarado de pendências (Itens, níveis e passivas): 38 = 34 nas Formas (incluindo variações e a 13ª, que é
 * sequência sem executor) + 4 nas passivas. Qualquer pendência nova muda a contagem e exige atualizar este número.
 */
const TETO_UNRESOLVED = 38;

const fonte = () => readFileSync(join(DOCS_ROOT, '03 - Respirações', SOL.FILE), 'utf8');
const linhas = (txt) => txt.replace(/^\uFEFF/, '').split(/\r?\n/);
/** Número das linhas citadas em `source` ("arquivo:L62; arquivo:L58"). */
const citadas = (source) => [...source.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
const dadosDe = (txt) => [...new Set(txt.match(/\b\d+d\d+\b/g) ?? [])].sort();
const pdrDe = (txt) => {
    let last = null;
    for (const m of txt.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    return last;
};

const SHARED = SOURCE_OK ? buildTyped(SOL, fonte()) : null;
const itens = () => SHARED.items;
const formas = () => itens().filter((i) => i.type === 'form');
const porChave = (chave) => formas().find((f) => f.system.itemKey === chave).system;
const passivas = () => itens().filter((i) => i.type === 'breathing-passive');
const nivelDe = (chave, lv) => porChave(chave).levels[lv - 1];
const linhaDaFicha = (n) => linhas(fonte())[n - 1] ?? '';

/** Todos os níveis tipados (não-lacuna) de todos os Itens de Forma, variações incluídas. */
const niveisTipados = () =>
    formas().flatMap((f) =>
        f.system.levels
            .filter((l) => l.gap !== 'intencional')
            .map((l) => ({ chave: f.system.itemKey, level: l.level, lv: l }))
    );

describe('Respiração do Sol: transcrição tipada', sourceOpts({}), () => {
    test('contrato: todo Item valida e os passos de combo existem', () => {
        const chaves = new Set(formas().map((f) => f.system.itemKey));
        for (const it of itens()) {
            const problemas = validateSystem(it.type, it.system);
            if (it.type === 'form-combo') problemas.push(...checkComboSteps(it.system, chaves));
            assert.deepEqual(problemas, [], `${it.name}`);
        }
    });

    test('contagem: Formas por ordem, variações e passivas batem com os títulos da ficha', () => {
        const txt = fonte();
        const titulosForma = [...txt.matchAll(/^## (\d+)ª Forma - /gm)].map((m) => Number(m[1]));
        const ordens = [...new Set(formas().map((f) => f.system.order))];
        assert.deepEqual(ordens, titulosForma.filter((n) => n !== 13), 'ordens das Formas = títulos "N.ª Forma", exceto a 13ª (combinação)');
        assert.equal(SOL.COMBOS[0].name, '13ª Forma - A Valsa Completa', '13ª é combinação');
        const variacoes = formas().filter((f) => f.system.variantLabel !== '');
        assert.equal(variacoes.length, [...txt.matchAll(/^### Variação/gm)].length, 'variações = títulos "### Variação"');
        const titulosPassiva = [...txt.matchAll(/^## (Mecânica Especial|Regras Gerais)\b/gm)];
        assert.equal(passivas().length, titulosPassiva.length, 'passivas = Mecânica Especial + Regras Gerais');
        assert.equal(SOL.COMBOS.length, 1, 'a 13ª é a única combinação (sequência de três turnos)');
    });

    test('níveis: cada nível cita a linha da ficha; lacuna cita "Indisponível" ou requisito; número confere quando a ficha o escreve', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                const where = `${f.system.itemKey} N${l.level}`;
                if (l.gap === 'intencional' && !l.source) continue; // lacuna sem linha da ficha (requisito de nível), permitida pelo gate
                assert.ok(l.source, `${where}: source vazio`);
                const primeira = citadas(l.source)[0];
                const txt = linhaDaFicha(primeira);
                if (l.gap === 'intencional') {
                    assert.match(txt, /indispon[ií]vel|requisito|não é possível/i, `${where}: lacuna sem ficha que a explique`);
                    continue;
                }
                if (/\*\*Nível \d/.test(txt)) assert.ok(hasNorm(txt, `Nível ${l.level}`), `${where}: linha ${primeira}`);
            }
        }
    });

    test('custo: o PDR de cada nível é o último "N PDR" das linhas citadas', () => {
        for (const { chave, level, lv } of niveisTipados()) {
            if (lv.cost.pdr === null) continue;
            const linhasCitadas = citadas(lv.source).sort((a, b) => a - b).map(linhaDaFicha);
            assert.equal(lv.cost.pdr, pdrDe(linhasCitadas.join('\n')), `${chave} N${level}: PDR tipado x ficha`);
        }
    });

    test('dados: os NdM das linhas citadas batem como conjunto com os dados tipados do nível', () => {
        for (const { chave, level, lv } of niveisTipados()) {
            const tipados = [
                ...lv.damage.map((d) => d.dice),
                ...lv.apply.map((a) => a.dice),
                ...lv.buff.map((b) => b.dice),
                ...lv.resource.map((r) => r.dice),
            ].filter(Boolean);
            const texto = citadas(lv.source).map(linhaDaFicha).join('\n');
            assert.deepEqual([...new Set(tipados)].sort(), dadosDe(texto), `${chave} N${level}: dados tipados x ficha`);
        }
    });

    test('cobertura: toda linha da ficha com NdM ou "N PDR" é citada por algum Item ou pendência', () => {
        const citadasNoSistema = new Set(citadas(JSON.stringify(itens())).map(Number));
        const faltam = linhas(fonte())
            .map((txt, i) => ({ n: i + 1, txt }))
            .filter(({ txt }) => /\b\d+d\d+\b|\d+\s*PDR\b/.test(txt))
            .filter(({ n }) => !citadasNoSistema.has(n))
            .map(({ n }) => n);
        assert.deepEqual(faltam, [], 'linhas com dado ou PDR fora dos Itens');
    });

    test('pendências: todo texto cita a linha da ficha e o total bate com o teto declarado', () => {
        const textos = [
            ...formas().flatMap((f) => [...f.system.unresolved, ...f.system.levels.flatMap((l) => l.unresolved)]),
            ...passivas().flatMap((p) => p.system.unresolved),
            ...itens().filter((i) => i.type === 'form-combo').flatMap((c) => c.system.unresolved),
        ];
        for (const t of textos) assert.match(t, /L\d+/, `pendência sem linha: ${t}`);
        assert.equal(textos.length, TETO_UNRESOLVED, 'teto de pendências (ver o comentário do teto)');
    });

    test('casos literais: Valsa (N1), Parhelion (N4), Chama da Valsa (N4) e a 13ª conferem com a linha da fonte', () => {
        const valsa = nivelDe('sol.1', 1);
        assert.ok(hasNorm(linhaDaFicha(55), '2d8 + FDV Cortante, +1 em Acerto'), 'L55 traz 2d8 + FDV Cortante e +1 em Acerto');
        assert.ok(hasNorm(linhaDaFicha(55), '3 PDR'), 'L55 traz 3 PDR');
        assert.equal(valsa.cost.pdr, 3);
        assert.deepEqual(valsa.damage.map((d) => [d.dice, d.attrs, d.type]).slice(0, 1), [['2d8', ['FDV'], 'Cortante']]);
        assert.equal(valsa.attack.bonus, 1);
        assert.equal(valsa.move.distance, 6);
        assert.deepEqual([valsa.test.attr, valsa.test.cd.base], ['FDV', 11]);

        const parhelion = nivelDe('sol.4', 4);
        assert.ok(hasNorm(linhaDaFicha(139), '+4 em Esquiva'), 'L139 traz +4 em Esquiva');
        assert.ok(hasNorm(linhaDaFicha(139), '5 PDR'), 'L139 traz 5 PDR');
        assert.equal(parhelion.cost.pdr, 5);
        assert.deepEqual(parhelion.buff.map((b) => [b.stat, b.value]), [['esquiva', 4]]);

        const chama = nivelDe('sol.12', 4);
        assert.ok(hasNorm(linhaDaFicha(323), 'Sangramento de 1d4 por 2 turnos'), 'L323 traz Sangramento de 1d4 por 2 turnos');
        assert.deepEqual(chama.apply.map((a) => [a.status, a.dice, a.condition]), [['sangramento', '1d4', 'acerto-critico']]);

        const completa = SOL.COMBOS[0];
        assert.equal(completa.fixedCost, 12, 'custo fixo de 12 PDR (L335)');
        assert.equal(completa.costUnit, 'PDR');
        assert.deepEqual(completa.steps.map((s) => s.form), ['sol.1', 'sol.5.1', 'sol.9'], 'passos: 1ª, 5ª (variação) e 9ª');
        assert.equal(completa.limit, 'Uma utilização por combate.');
    });

    test('lacunas e requisitos: Nível 1 indisponível na 4ª; 10ª, 11ª e variação 5.2 sem Níveis 1 e 2; 13ª exige Nível 4', () => {
        assert.equal(porChave('sol.4').requiredBreathingLevel, 2);
        assert.equal(porChave('sol.10').requiredBreathingLevel, 3);
        assert.equal(porChave('sol.11').requiredBreathingLevel, 3);
        assert.equal(porChave('sol.5.2').requiredBreathingLevel, 3);
        assert.equal(porChave('sol.5.1').requiredBreathingLevel, 2);
        assert.equal(porChave('sol.1.1').requiredBreathingLevel, 2, 'Valsa Veloz exige Nível 2');
        assert.ok(SOL.COMBOS[0].requires.includes('Nível 4'), 'a 13ª exige Nível 4 de Respiração (L334)');
    });

    test('recurso e limites: Raios de Luz com teto 6 e patamares 3 e 6; 13ª com limite de uma por combate; Forma final exige Raios', () => {
        const raios = passivas().find((p) => p.name === 'Passiva Especial - Raios de Luz').system.resources[0];
        assert.equal(raios.name, 'Raios de Luz');
        assert.equal(raios.cap, 6);
        assert.equal(raios.clearsAt, 'combate');
        assert.deepEqual(raios.tiers.map((t) => t.at), [3, 6]);
        assert.equal(raios.gains.length, 2, 'acerto (com bônus de troca) e esquiva');
        assert.equal(raios.gains[0].bonusIfSwitch, 1, 'Raio extra quando a Forma muda, no mesmo ganho');
        assert.equal(SOL.COMBOS[0].limit, 'Uma utilização por combate.');
        assert.ok(SOL.COMBOS[0].requires.includes('6 Raios de Luz'), '6 Raios de Luz (L334)');
    });

    test('Raios de Luz: o ganho fica na passiva (um lugar só); nenhum nível declara Raios', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                assert.equal(l.resource.some((r) => r.name === 'Raios de Luz'), false, `${f.system.itemKey} N${l.level}`);
            }
        }
    });

    test('Valsa Veloz: acréscimo ao próprio golpe (L83), sem rolagem de Acerto própria', () => {
        for (const lv of [2, 3, 4]) {
            const l = nivelDe('sol.1.1', lv);
            assert.equal(l.mechanic, 'dano-proximo-ataque');
            assert.equal(l.attack.roll, 'nenhum');
            assert.ok(l.damage.every((d) => d.scope === 'proximo-ataque'));
        }
    });
});
