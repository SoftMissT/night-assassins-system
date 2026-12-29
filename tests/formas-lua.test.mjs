/**
 * Respiração da Lua (Lote 1 do Patch 2): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: todo Item sai válido (validateSystem) e os passos de combo existem.
 * - Contagem: Formas por ordem (1ª a 16ª) e passivas batem com os títulos da ficha.
 * - Classificação: 1ª a 8ª são humanas e 9ª a 16ª são proibidas (FORMAS_HUMANAS e FORMAS_PROIBIDAS); a penalidade
 *   de Desgaste Humano não é tipada nos níveis das proibidas (quem aplica é a tarefa A1).
 * - Níveis: todo nível cita a linha da ficha; lacuna cita "Não é possível utilizar"; custo em PDR é o último "N PDR"
 *   das linhas citadas; dados NdM das linhas citadas batem como conjunto com os dados tipados (sem contar "limite ...
 *   NdM", como o gate de Formas); linhas com dado ou PDR são todas citadas por algum Item.
 * - Pendências: todo texto de `unresolved` cita a linha (arquivo:Lnn) e o total bate com o teto declarado.
 * - Casos literais: Lua Negra (N4), Brilho Distante (N4), Lua Minguante (N2) e Colar (N4) conferidos contra a fonte.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as LUA from '../tools/lib/tipadas/lua.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

/**
 * Teto declarado de pendências (Itens, níveis e passivas): 78 textos = 69 nas Formas (Forma e níveis) + 9 nas passivas. Desde a rodada de correções: +1 L178 (4ª), +1 recorrência L312 (9ª), +3 nos níveis texto da 11ª, +3 herdadas da 1ª (N2 a N4).
 * Qualquer pendência nova muda a contagem e exige atualizar este número, com a razão.
 */
const TETO_UNRESOLVED = 78;

/** Mesma exclusão do gate de Formas: "limite ... NdM" é teto de dados, não dado a rolar. */
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;

const fonte = () => readFileSync(join(DOCS_ROOT, '03 - Respirações', LUA.FILE), 'utf8');
const linhas = (txt) => txt.replace(/^\uFEFF/, '').split(/\r?\n/);
/** Número das linhas citadas em `source` ("arquivo:L62; arquivo:L58"). */
const citadas = (source) => [...source.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
const dadosDe = (txt) => [...new Set(txt.replace(TETO_DE_DADOS, '').match(/\b\d+d\d+\b/g) ?? [])].sort();
const pdrDe = (txt) => {
    let last = null;
    for (const m of txt.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    return last;
};

const SHARED = SOURCE_OK ? buildTyped(LUA, fonte()) : null;
const itens = () => SHARED.items;
const formas = () => itens().filter((i) => i.type === 'form');
const forma = (n) => formas().find((f) => f.system.order === n).system;
const passivas = () => itens().filter((i) => i.type === 'breathing-passive');
const nivelDe = (n, lv) => forma(n).levels[lv - 1];
const linhaDaFicha = (n) => linhas(fonte())[n - 1] ?? '';

/** Todos os níveis tipados (não-lacuna) de todas as Formas. */
const niveisTipados = () =>
    formas().flatMap((f) =>
        f.system.levels
            .filter((l) => l.gap !== 'intencional')
            .map((l) => ({ ordem: f.system.order, level: l.level, lv: l }))
    );

describe('Respiração da Lua: transcrição tipada', sourceOpts({}), () => {
    test('contrato: todo Item valida e os passos de combo existem', () => {
        const chaves = new Set(formas().map((f) => f.system.itemKey));
        for (const it of itens()) {
            const problemas = validateSystem(it.type, it.system);
            if (it.type === 'form-combo') problemas.push(...checkComboSteps(it.system, chaves));
            assert.deepEqual(problemas, [], `${it.name}`);
        }
    });

    test('contagem: Formas por ordem (1ª a 16ª) e passivas batem com os títulos da ficha', () => {
        const titulos = [...fonte().matchAll(/^## (\d+)ª Forma - /gm)].map((m) => Number(m[1]));
        assert.deepEqual(formas().map((f) => f.system.order), titulos, 'ordens = títulos "N.ª Forma" da ficha');
        assert.equal(titulos.length, 16, 'dezesseis Formas');
        const secoes = [...fonte().matchAll(/^## (Sistema Especial|Classificação do Conhecimento Lunar)/gm)];
        assert.equal(passivas().length, secoes.length, 'passivas = Sistema Especial (Pergaminhos) + Classificação');
        assert.equal(LUA.COMBOS.length, 0, 'a ficha não tem combinações de Formas');
    });

    test('classificação: 1ª a 8ª são humanas e 9ª a 16ª são proibidas; cada Forma está em um grupo só', () => {
        const humanas = formas().filter((f) => f.system.order <= 8).map((f) => f.system.itemKey);
        const proibidas = formas().filter((f) => f.system.order >= 9).map((f) => f.system.itemKey);
        assert.deepEqual([...LUA.FORMAS_HUMANAS], humanas);
        assert.deepEqual([...LUA.FORMAS_PROIBIDAS], proibidas);
        assert.equal(new Set([...LUA.FORMAS_HUMANAS, ...LUA.FORMAS_PROIBIDAS]).size, 16);
    });

    test('proibidas: a penalidade de Desgaste Humano não é tipada nos níveis (Exaustão e PDV não aparecem como custo nem dano a si)', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                assert.equal(
                    l.cost.extras.some((e) => e.kind === 'exaustao'),
                    false,
                    `${f.system.order}ª N${l.level}: Exaustão em custo`
                );
                assert.equal(
                    l.damage.some((d) => d.scope === 'self'),
                    false,
                    `${f.system.order}ª N${l.level}: dano a si mesmo (penalidade de PDV)`
                );
            }
        }
    });

    test('níveis: cada nível cita a linha da ficha; lacuna cita "Não é possível utilizar"; número confere quando a ficha o escreve', () => {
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

    test('custo: o PDR de cada nível é o último "N PDR" das linhas citadas (Formas com custo variável ficam null)', () => {
        for (const { ordem, level, lv } of niveisTipados()) {
            if (lv.cost.pdr === null) continue;
            const linhasCitadas = citadas(lv.source).sort((a, b) => a - b).map(linhaDaFicha);
            assert.equal(lv.cost.pdr, pdrDe(linhasCitadas.join('\n')), `${ordem}ª N${level}: PDR tipado x ficha`);
        }
    });

    test('dados: os NdM das linhas citadas batem como conjunto com os dados tipados (limite de dados fora da conta)', () => {
        for (const { ordem, level, lv } of niveisTipados()) {
            // Exceção declarada: 8ª (SAB × d12, dado por unidade com teto na ficha). O integrador deve incluir lua.8 em DADO_POR_UNIDADE.
            // Decisão pendente: Lua 16ª N3/N4 citam L530 (2d8 por Esquiva, 1d6 por Bloqueio), sem dano tipado (texto não pode somar os dois).
            if (ordem === 16 && level >= 3) continue;
            const tipados = [
                ...lv.damage.filter((d) => !(ordem === 8 && d.perUnit)).map((d) => d.dice),
                ...lv.apply.map((a) => a.dice),
                ...lv.buff.map((b) => b.dice),
                ...lv.resource.map((r) => r.dice),
            ].filter(Boolean);
            const texto = citadas(lv.source).map(linhaDaFicha).join('\n');
            assert.deepEqual([...new Set(tipados)].sort(), dadosDe(texto), `${ordem}ª N${level}: dados tipados x ficha`);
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
        ];
        for (const t of textos) assert.match(t, /L\d+/, `pendência sem linha: ${t}`);
        assert.equal(textos.length, TETO_UNRESOLVED, 'teto de pendências (ver o comentário do teto)');
    });

    test('casos literais: Lua Negra (N4), Brilho Distante (N4), Lua Minguante (N2) e Colar (N4) conferem com a fonte', () => {
        const negra = nivelDe(1, 4);
        assert.ok(hasNorm(linhaDaFicha(110), 'o dano aumenta para 3d6 Cortante'), 'L110 traz 3d6 Cortante');
        assert.ok(hasNorm(linhaDaFicha(110), '3 PDR'), 'L110 traz 3 PDR');
        assert.equal(negra.cost.pdr, 3);
        assert.deepEqual(negra.damage.map((d) => [d.dice, d.type]), [['3d6', 'Cortante']]);
        assert.equal(negra.attack.bonus, 1);
        assert.deepEqual(negra.attack.attrs, ['CAR']);

        const brilho = nivelDe(4, 4);
        assert.ok(hasNorm(linhaDaFicha(186), 'teste de FDV contra CD 14'), 'L186 traz teste de FDV CD 14');
        assert.equal(brilho.test.attr, 'FDV');
        assert.equal(brilho.test.cd.base, 14);
        assert.equal(brilho.limits.perTurn, 1, 'a mesma Forma não se repete no turno (L192)');

        const minguante = nivelDe(9, 2);
        assert.ok(hasNorm(linhaDaFicha(312), 'recebem 1d6 de Dano de Ferida'), 'L312 traz 1d6 de Dano de Ferida');
        assert.ok(hasNorm(linhaDaFicha(312), '6 PDR'), 'L312 traz 6 PDR');
        assert.equal(minguante.cost.pdr, 6);
        assert.deepEqual(minguante.damage.map((d) => [d.dice, d.type, d.when]), [['1d6', 'Ferida', 'falha-no-teste']]);
        assert.equal(minguante.area.turns, 6);
        assert.equal(minguante.area.radius, 6);

        const colar = nivelDe(13, 4);
        assert.ok(hasNorm(linhaDaFicha(420), 'Custo Fixo: 10 PDR') || hasNorm(linhaDaFicha(420), '10 PDR'), 'L420 traz 10 PDR');
        assert.equal(colar.cost.pdr, 10);
        assert.equal(colar.mechanic, 'texto', '1d12 com seis faixas de dano não tem executor');
        assert.equal(colar.limits.perCombat, 1);
    });

    test('Forma 16 (Arco da Lua): nível 3 exige Nível 3 de Respiração e é texto (a defesa define o dano)', () => {
        assert.equal(forma(16).requiredBreathingLevel, 3);
        assert.equal(nivelDe(16, 3).mechanic, 'texto');
        assert.equal(nivelDe(16, 4).mechanic, 'texto');
        assert.equal(nivelDe(16, 3).attack.count, 6);
        assert.equal(nivelDe(16, 4).attack.bonus, 5);
        assert.equal(nivelDe(16, 3).area.includesAllies, true, 'alcança todos os personagens em 9 m');
    });

    test('Forma 3 e Forma 7: arco frontal de 5 m com até dois alvos e cone de 6 m com até seis, por uma rolagem com Vantagem', () => {
        assert.deepEqual(
            [nivelDe(3, 1).area.shape, nivelDe(3, 1).area.length, nivelDe(3, 1).area.maxTargets],
            ['cone', 5, 2]
        );
        assert.equal(nivelDe(3, 1).attack.perAttackRoll, true, 'uma rolagem por alvo (até dois alvos)');
        assert.equal(nivelDe(3, 1).attack.count, 1);
        assert.equal(nivelDe(7, 1).attack.advantage, true);
        assert.deepEqual(
            [nivelDe(7, 1).area.shape, nivelDe(7, 1).area.length, nivelDe(7, 1).area.maxTargets],
            ['cone', 6, 6]
        );
    });

    test('lacunas e requisitos: 13ª, 15ª e 16ª exigem Nível 3 ou 4; a 10ª exige o Domínio no 5º ou 6º turno', () => {
        assert.equal(forma(13).requiredBreathingLevel, 4);
        assert.equal(forma(15).requiredBreathingLevel, 4);
        assert.equal(forma(16).requiredBreathingLevel, 3);
        assert.ok(nivelDe(10, 3).requires.some((r) => r.kind === 'estado-ativo' && /9ª/.test(r.value)));
        assert.equal(forma(10).requiredBreathingLevel, 3);
        assert.equal(forma(8).requiredBreathingLevel, 2);
        assert.equal(forma(6).requiredBreathingLevel, 2);
    });

    test('Pergaminhos: o recurso de aprendizado fica como regra (implementação na tarefa A1); 48 Fragmentos no total', () => {
        const pergaminhos = passivas().find((p) => p.name === 'Passiva Especial - Pergaminhos da Lua').system;
        assert.equal(pergaminhos.kind, 'regra');
        assert.ok(pergaminhos.unresolved.some((t) => /L60/.test(t) && /48/.test(t)), 'total de 48 Fragmentos citado');
        assert.ok(pergaminhos.unresolved.some((t) => /L30/.test(t) && /3 Fragmentos/.test(t)), '3 Fragmentos por Forma citados');
    });
    test('8ª: SAB × d12 por unidade com teto na ficha (2, 3 e 4 dados; N4 usa d20); 9ª: teste no início de cada turno, falha = dano e status', () => {
        assert.deepEqual([2, 3, 4].map((lv) => nivelDe(8, lv).damage[0].perUnit.max), [2, 3, 4]);
        assert.equal(nivelDe(8, 4).damage[0].dice, '1d20');
        assert.equal(nivelDe(9, 2).test.onFail, 'dano-e-status');
        assert.equal(nivelDe(9, 2).test.once, 'nenhum');
    });

    test('11ª: sem campo de contagem de inimigos: nível de Acerto é texto; 15ª: manobra "todas as ações exceto Reação" é and, com L500 primeiro', () => {
        for (const lv of [2, 3, 4]) assert.equal(nivelDe(11, lv).mechanic, 'utilidade', '+1 em Acerto por inimigo visível, com teto no nível');
        assert.equal(forma(15).maneuver.mode, 'and');
        assert.deepEqual(forma(15).maneuver.keys.sort(), ['ataque', 'especial', 'movimento', 'única']);
        assert.equal(citadas(nivelDe(15, 4).source)[0], 500, 'a linha do VIT vem primeiro');
    });
});
