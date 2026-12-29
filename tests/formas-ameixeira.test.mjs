/**
 * Respiração da Ameixeira (Lote 1 do Patch 2): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: todo Item sai válido (validateSystem) e os passos de combo existem.
 * - Contagem: Estilos (por ordem) e passivas batem com os títulos da própria ficha (não com um número fixo).
 * - Níveis: todo nível cita a linha da ficha; lacuna cita "Não é possível utilizar"; custo em PDR é o último "N PDR"
 *   das linhas citadas; dados NdM das linhas citadas batem como conjunto com os dados tipados; linhas com dado ou PDR
 *   são todas citadas por algum Item.
 * - Pendências: todo texto de `unresolved` cita a linha (arquivo:Lnn) e o total bate com o teto declarado.
 * - Casos literais: três Estilos conferidos contra a linha da fonte.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as AMEIXEIRA from '../tools/lib/tipadas/ameixeira.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

/**
 * Teto declarado de pendências (Itens, níveis e passivas): 39 = 24 nas Formas (Estilos e níveis) + 15 nas passivas
 * (removida a pendência de tipo Necrótico na 9ª Forma, agora em DAMAGE_TYPES).
 * Qualquer pendência nova muda a contagem e exige atualizar este número, com a razão.
 */
const TETO_UNRESOLVED = 39;

const fonte = () => readFileSync(join(DOCS_ROOT, '03 - Respirações', AMEIXEIRA.FILE), 'utf8');
const linhas = (txt) => txt.replace(/^\uFEFF/, '').split(/\r?\n/);
/** Número das linhas citadas em `source` ("arquivo:L62; arquivo:L58"). */
const citadas = (source) => [...source.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
const dadosDe = (txt) => [...new Set(txt.match(/\b\d+d\d+\b/g) ?? [])].sort();
const pdrDe = (txt) => {
    let last = null;
    for (const m of txt.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    return last;
};

const SHARED = SOURCE_OK ? buildTyped(AMEIXEIRA, fonte()) : null;
const itens = () => SHARED.items;
const formas = () => itens().filter((i) => i.type === 'form');
const forma = (n) => formas().find((f) => f.system.order === n).system;
const passivas = () => itens().filter((i) => i.type === 'breathing-passive');
const nivelDe = (n, lv) => forma(n).levels[lv - 1];
const linhaDaFicha = (n) => linhas(fonte())[n - 1] ?? '';

/** Todos os níveis tipados (não-lacuna) de todos os Estilos. */
const niveisTipados = () =>
    formas().flatMap((f) =>
        f.system.levels
            .filter((l) => l.gap !== 'intencional')
            .map((l) => ({ ordem: f.system.order, level: l.level, lv: l }))
    );

describe('Respiração da Ameixeira: transcrição tipada', sourceOpts({}), () => {
    test('contrato: todo Item valida e os passos de combo existem', () => {
        const chaves = new Set(formas().map((f) => f.system.itemKey));
        for (const it of itens()) {
            const problemas = validateSystem(it.type, it.system);
            if (it.type === 'form-combo') problemas.push(...checkComboSteps(it.system, chaves));
            assert.deepEqual(problemas, [], `${it.name}`);
        }
    });

    test('contagem: Estilos por ordem e passivas batem com os títulos da ficha', () => {
        const txt = fonte();
        const titulosEstilo = [...txt.matchAll(/^## (\d+)º Estilo - /gm)].map((m) => Number(m[1]));
        assert.deepEqual(
            formas().map((f) => f.system.order),
            titulosEstilo,
            'ordens dos Estilos = títulos "N.º Estilo" da ficha'
        );
        // Passivas: as seções "Passiva Especial" e "Sinergia Especial", mais as duas técnicas dos estágios (### 4 e ### 5 Raízes).
        const secoes = [...txt.matchAll(/^## (Passiva Especial|Sinergia Especial) - (.+)$/gm)].map((m) => m[2]);
        const tecnicas = [...txt.matchAll(/^### (?:4|5) Raízes - (.+)$/gm)].length;
        assert.equal(passivas().length, secoes.length + 2, 'passivas = seções Passiva/Sinergia + técnicas dos estágios 4 e 5 Raízes');
        assert.equal(tecnicas, 2, 'dois estágios com técnica (4 e 5 Raízes)');
        assert.equal(AMEIXEIRA.COMBOS.length, 0, 'a ficha não tem combinações de Formas');
        assert.equal(/Combinação/.test(txt), false, 'nenhuma combinação citada na ficha');
    });

    test('níveis: cada nível cita a linha da ficha; lacuna cita "Não é possível utilizar"; número confere quando a ficha o escreve', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                const where = `${f.system.order}º Estilo N${l.level}`;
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
        for (const { ordem, level, lv } of niveisTipados()) {
            if (lv.cost.pdr === null) continue;
            const linhasCitadas = citadas(lv.source).sort((a, b) => a - b).map(linhaDaFicha);
            assert.equal(lv.cost.pdr, pdrDe(linhasCitadas.join('\n')), `${ordem}º Estilo N${level}: PDR tipado x ficha`);
        }
    });

    test('dados: os NdM das linhas citadas batem como conjunto com os dados tipados do nível', () => {
        for (const { ordem, level, lv } of niveisTipados()) {
            const tipados = [
                ...lv.damage.map((d) => d.dice),
                ...lv.apply.map((a) => a.dice),
                ...lv.buff.map((b) => b.dice),
                ...lv.resource.map((r) => r.dice),
            ].filter(Boolean);
            const texto = citadas(lv.source).map(linhaDaFicha).join('\n');
            assert.deepEqual([...new Set(tipados)].sort(), dadosDe(texto), `${ordem}º Estilo N${level}: dados tipados x ficha`);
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

    test('casos literais: Quebra do Caule (N4), Esmagamento Gêmeo (N3) e Colheitora (N4) conferem com a linha da fonte', () => {
        const quebra = nivelDe(2, 4);
        assert.ok(hasNorm(linhaDaFicha(161), 'Causa 5d6 de Concussão e aplica Restrição de Movimentos'), 'L161 traz 5d6 e Restrição');
        assert.ok(hasNorm(linhaDaFicha(161), '5 PDR'), 'L161 traz 5 PDR');
        assert.equal(quebra.cost.pdr, 5);
        assert.deepEqual(quebra.damage.map((d) => [d.dice, d.type, d.scope]), [['5d6', 'Concussão', 'alvo']]);
        assert.deepEqual(quebra.apply.map((a) => [a.status, a.condition]), [['restricao', 'acerto']]);

        const esmagamento = nivelDe(6, 3);
        assert.ok(hasNorm(linhaDaFicha(255), 'O dano aumenta para 1d8 por acerto'), 'L255 traz 1d8 por acerto');
        assert.equal(esmagamento.cost.pdr, 5);
        assert.equal(esmagamento.attack.count, 2, 'dois golpes');
        assert.deepEqual(esmagamento.damage.map((d) => [d.dice, d.type]), [['1d8', 'Concussão']]);

        const colheitora = nivelDe(12, 4);
        assert.ok(hasNorm(linhaDaFicha(401), 'Causa 8d10 de Concussão contra todos os inimigos'), 'L401 traz 8d10 de Concussão');
        assert.ok(hasNorm(linhaDaFicha(401), '10 PDR + 5 Raízes'), 'L401 traz 10 PDR + 5 Raízes');
        assert.equal(colheitora.cost.pdr, 10);
        assert.deepEqual(colheitora.cost.extras.map((e) => [e.kind, e.amount, e.resource, e.all]).slice(0, 1), [['recurso', 5, 'Raízes', true]]);
        assert.deepEqual(colheitora.damage.map((d) => [d.dice, d.type]), [['8d10', 'Concussão']]);
        assert.equal(colheitora.area.radius, 6);
    });

    test('lacunas e requisitos: 12ª só no Nível 4; Nível 4 exige 4 de Respiração e 5 Raízes; limite de uma por combate', () => {
        assert.equal(forma(12).requiredBreathingLevel, 4);
        for (const lv of [1, 2, 3]) assert.equal(nivelDe(12, lv).gap, 'intencional', `12ª N${lv} é lacuna`);
        const n4 = nivelDe(12, 4);
        assert.deepEqual(n4.requires.map((r) => r.kind), ['nivel-respiracao', 'recurso-minimo']);
        assert.equal(n4.limits.perCombat, 1);
        assert.equal(forma(4).requiredBreathingLevel, 1);
        assert.equal(nivelDe(1, 1).cost.pdr, 2);
        assert.equal(nivelDe(1, 2).cost.pdr, 2, 'Dança de Somei N2 custa 2 PDR (L135)');
    });

    test('Raízes da Resiliência: teto 5, estágios em 2, 4 e 5 Raízes e limpeza ao fim do combate', () => {
        const raizes = passivas().find((p) => p.name === 'Passiva Especial - Raízes da Resiliência').system.resources[0];
        assert.equal(raizes.name, 'Raízes');
        assert.equal(raizes.cap, 5);
        assert.equal(raizes.clearsAt, 'combate');
        assert.deepEqual(raizes.tiers.map((t) => t.at), [2, 4, 5]);
        assert.equal(raizes.gains.length, 3, 'Postura Firme, Proteção Efetiva e Domínio de Campo');
        assert.deepEqual(raizes.losses.map((p) => p.amount), [2, 1, null, null]);
    });

    test('Solo Sagrado: bônus de defesa (Esquiva ou Bloqueio) por Nível de Respiração (+1, +2, +2 e +3), um por vez', () => {
        const solo = passivas().find((p) => p.name === 'Passiva Especial - Solo Sagrado').system;
        const efeitos = solo.states[0].effects;
        assert.deepEqual(
            efeitos.map((e) => [e.stat, e.value, e.minBreathingLevel]),
            [
                ['defesa', 1, 1],
                ['defesa', 2, 2],
                ['defesa', 2, 3],
                ['defesa', 3, 4],
            ]
        );
        assert.ok(efeitos.every((e) => e.stacking === 'substitui'), 'um bônus por vez, o maior vale');
    });
    test('5º Estilo: até um, dois e três alvos a até 6 m (maxTargets); N4 é área de 3 m sem alcance de 6 m; 9º: Dano Necrótico; 10º: remoção à escolha', () => {
        assert.deepEqual([1, 2, 3].map((lv) => nivelDe(5, lv).area.maxTargets), [1, 2, 3]);
        assert.equal(nivelDe(5, 4).range, null, 'N4 não tem alcance de 6 m na ficha (L233)');
        assert.equal(nivelDe(5, 4).area.radius, 3);
        assert.deepEqual([1, 2, 3, 4].map((lv) => nivelDe(9, lv).damage[0].type), ['Necrótico', 'Necrótico', 'Necrótico', 'Necrótico']);
        assert.deepEqual(nivelDe(10, 1).choice, ['sangramento', 'envenenado'], 'L349: uma condição à escolha');
        assert.deepEqual(nivelDe(10, 1).remove, [], 'sem remoção dupla');
    });
});
