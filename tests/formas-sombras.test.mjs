/**
 * Respiração das Sombras (Lote 1 do Patch 2): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: todo Item sai válido (validateSystem) e os passos de combo existem.
 * - Contagem: Formas e passivas batem com os títulos da própria ficha (não com um número fixo).
 * - Níveis: todo nível cita a linha da ficha; custo em PDR é o "N PDR" da última linha citada; dados NdM das linhas
 *   citadas batem como conjunto com os dados tipados; linhas com dado ou PDR são todas citadas por algum Item.
 * - Pendências: todo texto de `unresolved` cita a linha (arquivo:Lnn) e o total bate com o teto declarado.
 * - Casos literais: três Formas conferidas contra a linha da fonte.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SOMBRAS from '../tools/lib/tipadas/sombras.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

/**
 * Teto declarado de pendências (Itens, níveis e passivas): 32 = 20 nas Formas (Forma e nível) + 12 nas passivas.
 * Qualquer pendência nova muda a contagem e exige atualizar este número, com a razão.
 */
const TETO_UNRESOLVED = 32;

const fonte = () => readFileSync(join(DOCS_ROOT, '03 - Respirações', SOMBRAS.FILE), 'utf8');
const linhas = (txt) => txt.replace(/^\uFEFF/, '').split(/\r?\n/);
/** Número das linhas citadas em `source` ("arquivo:L62; arquivo:L58"). */
const citadas = (source) => [...source.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
const dadosDe = (txt) => [...new Set(txt.match(/\b\d+d\d+\b/g) ?? [])].sort();
const pdrDe = (txt) => {
    let last = null;
    for (const m of txt.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    return last;
};

const SHARED = SOURCE_OK ? buildTyped(SOMBRAS, fonte()) : null;
const itens = () => SHARED.items;
const formas = () => itens().filter((i) => i.type === 'form');
const forma = (n) => formas().find((f) => f.system.order === n).system;
const passivas = () => itens().filter((i) => i.type === 'breathing-passive');
const nivelDe = (n, lv) => forma(n).levels[lv - 1];

/** Texto de uma linha da ficha, pelo número (1-based). */
const linhaDaFicha = (n) => linhas(fonte())[n - 1] ?? '';

/** Todos os níveis tipados (não-lacuna) de todas as Formas, com a Forma e o nível para a mensagem. */
const niveisTipados = () =>
    formas().flatMap((f) =>
        f.system.levels
            .filter((l) => l.gap !== 'intencional')
            .map((l) => ({ forma: f.system.order, level: l.level, lv: l }))
    );

describe('Respiração das Sombras: transcrição tipada', sourceOpts({}), () => {
    test('contrato: todo Item valida e os passos de combo existem', () => {
        const chaves = new Set(formas().map((f) => f.system.itemKey));
        for (const it of itens()) {
            const problemas = validateSystem(it.type, it.system);
            if (it.type === 'form-combo') problemas.push(...checkComboSteps(it.system, chaves));
            assert.deepEqual(problemas, [], `${it.name}`);
        }
    });

    test('contagem: Formas e passivas batem com os títulos da ficha', () => {
        const txt = fonte();
        const titulosForma = [...txt.matchAll(/^## (\d+)ª Forma - /gm)].map((m) => Number(m[1]));
        assert.deepEqual(
            formas().map((f) => f.system.order),
            titulosForma,
            'ordens das Formas = títulos "N.ª Forma" da ficha'
        );
        const titulosPassiva = [...txt.matchAll(/^## (Passiva Especial|Regras Gerais)\b/gm)];
        assert.equal(passivas().length, titulosPassiva.length, 'passivas = seções Passiva Especial + Regras Gerais');
        assert.equal(SOMBRAS.COMBOS.length, 0, 'a ficha não tem combinações de Formas');
        assert.equal(/Combinação/.test(txt), false, 'nenhuma combinação citada na ficha');
    });

    test('níveis: cada nível cita a linha da ficha e o número do nível confere quando a ficha o escreve', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                const where = `${f.system.order}ª Forma N${l.level}`;
                assert.ok(l.source, `${where}: source vazio`);
                const primeira = citadas(l.source)[0];
                const txt = linhaDaFicha(primeira);
                if (l.gap === 'intencional') {
                    assert.ok(hasNorm(txt.toLowerCase(), 'não é possível utilizar'), `${where}: lacuna sem "Não é possível utilizar"`);
                    continue;
                }
                if (/\*\*Nível \d/.test(txt)) assert.ok(hasNorm(txt, `Nível ${l.level}`), `${where}: linha ${primeira}`);
            }
        }
    });

    test('custo: o PDR de cada nível é o último "N PDR" das linhas citadas', () => {
        for (const { forma: n, level, lv } of niveisTipados()) {
            if (lv.cost.pdr === null) continue;
            const linhasCitadas = citadas(lv.source).sort((a, b) => a - b).map(linhaDaFicha);
            const ultimo = pdrDe(linhasCitadas.join('\n'));
            assert.equal(lv.cost.pdr, ultimo, `${n}ª Forma N${level}: PDR tipado x ficha`);
        }
    });

    test('dados: os NdM das linhas citadas batem como conjunto com os dados tipados do nível', () => {
        for (const { forma: n, level, lv } of niveisTipados()) {
            const tipados = [
                ...lv.damage.map((d) => d.dice),
                ...lv.apply.map((a) => a.dice),
                ...lv.buff.map((b) => b.dice),
                ...lv.resource.map((r) => r.dice),
            ].filter(Boolean);
            const texto = citadas(lv.source).map(linhaDaFicha).join('\n');
            assert.deepEqual(
                [...new Set(tipados)].sort(),
                dadosDe(texto),
                `${n}ª Forma N${level}: dados tipados x ficha`
            );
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
            ...formas().flatMap((f) => [
                ...f.system.unresolved,
                ...f.system.levels.flatMap((l) => l.unresolved),
            ]),
            ...passivas().flatMap((p) => p.system.unresolved),
        ];
        for (const t of textos) assert.match(t, /L\d+/, `pendência sem linha: ${t}`);
        assert.equal(textos.length, TETO_UNRESOLVED, 'teto de pendências (ver o comentário do teto)');
    });

    test('casos literais: Assassinato (N3), Troca Mortal (N1) e Buraco Negro (N4) conferem com a linha da fonte', () => {
        const assassinato = nivelDe(2, 3);
        assert.ok(hasNorm(linhaDaFicha(66), '2d6 + DEX'), 'L66 traz 2d6 + DEX');
        assert.ok(hasNorm(linhaDaFicha(66), '3 PDR'), 'L66 traz 3 PDR');
        assert.equal(assassinato.cost.pdr, 3);
        assert.deepEqual(assassinato.damage.map((d) => [d.dice, d.attrs, d.type]), [['2d6', ['DEX'], 'Cortante']]);

        const troca = nivelDe(5, 1);
        assert.ok(hasNorm(linhaDaFicha(138), '3 PDR + 1d4 PDV'), 'L138 traz 3 PDR + 1d4 PDV');
        assert.equal(troca.cost.pdr, 3);
        assert.deepEqual(
            troca.damage.map((d) => [d.dice, d.type, d.scope]),
            [
                ['1d4', 'da-arma', 'proximo-ataque'],
                ['1d4', 'indefinido', 'self'],
            ]
        );

        const buraco = nivelDe(7, 4);
        assert.ok(hasNorm(linhaDaFicha(204), '4d8 + CAR'), 'L204 traz 4d8 + CAR');
        assert.ok(hasNorm(linhaDaFicha(204), '9 PDR'), 'L204 traz 9 PDR');
        assert.equal(buraco.cost.pdr, 9);
        assert.deepEqual(buraco.damage.map((d) => [d.dice, d.attrs, d.type]), [['4d8', ['CAR'], 'Concussão']]);
        assert.equal(buraco.area.radius, 3);
        assert.equal(buraco.area.maxTargets, 3);
        assert.equal(buraco.range.m, 9);
    });

    test('lacunas, requisito de nível e limites: 6ª e 7ª sem Nível 1; limites de uso por combate e por rodada', () => {
        assert.equal(forma(6).requiredBreathingLevel, 2);
        assert.equal(forma(7).requiredBreathingLevel, 2);
        assert.equal(nivelDe(6, 1).gap, 'intencional');
        assert.equal(nivelDe(6, 1).mechanic, null);
        assert.equal(nivelDe(7, 1).gap, 'intencional');
        assert.equal(nivelDe(7, 1).mechanic, null);
        assert.equal(nivelDe(2, 1).limits.perRound, 1, 'Assassinato: uma vez por rodada');
        for (const lv of [2, 3, 4]) assert.equal(nivelDe(7, lv).limits.perCombat, 1, `Buraco Negro N${lv}: uma por combate`);
        assert.equal(nivelDe(5, 4).limits.perCombat, 1, 'Troca Mortal: uma ativação por combate');
        assert.ok(nivelDe(4, 1).requires.some((r) => r.kind === 'estado-ativo'), 'Medo do Escuro exige ambiente escuro ou 1ª Forma');
    });

    test('Medo do Escuro: custo fixo de 3 PDR, alcance 9 m (L116) e teste de SAB contra CD 10 + CAR', () => {
        for (let lv = 1; lv <= 4; lv++) {
            const l = nivelDe(4, lv);
            assert.equal(l.cost.pdr, 3);
            assert.deepEqual(l.range, { m: 9, target: 'inimigo' });
            assert.equal(l.test.attr, 'SAB');
            assert.deepEqual(l.test.cd, { base: 10, attrs: ['CAR'], levelHalf: false, fromRoll: '', perDamage: null });
            assert.equal(l.apply[0].status, 'amedrontado');
            assert.equal(l.apply[0].condition, 'falha-no-teste');
        }
    });

    test('Ceifador das Trevas: 5 patamares cumulativos, limite sem número fixo (cap null) e almas nunca perdidas', () => {
        const ceifador = passivas().find((p) => p.name === 'Passiva Especial - Ceifador das Trevas').system;
        const almas = ceifador.resources[0];
        assert.equal(almas.name, 'Almas Ceifadas');
        assert.equal(almas.cap, null, 'CAR + Nível de Respiração não é número fixo');
        assert.equal(almas.clearsAt, '');
        assert.deepEqual(almas.losses, [], 'almas nunca são perdidas (L270)');
        assert.deepEqual(almas.tiers.map((t) => t.at), [1, 2, 3, 4, 5]);
        assert.equal(almas.tiers[2].damage[0].flat, 2, '3 Inimigos: +2 de dano');
    });
});
