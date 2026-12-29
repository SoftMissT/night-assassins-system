/**
 * Auditoria da Respiração da Nevasca contra a ficha (Lote 1 do Patch 2). O builder existente NÃO foi reescrito.
 *
 * - Contrato: todo Item valida (validateSystem) e os passos de Fluxo existem.
 * - Contagem: Formas por ordem e Fluxos batem com os títulos da ficha.
 * - Níveis: cada nível cita a linha da ficha; lacuna cita "Não é possível utilizar".
 * - PDR e dados: mesma semântica do gate de Formas (sem "recupera N PDR", sem "Custo de Manutenção", sem "limite ... NdM",
 *   e o dano por Cristal (perUnit, teto na ficha) fora da conta).
 * - Cobertura: toda linha da ficha com NdM ou "N PDR" é citada por algum Item ou pendência.
 * - Manobra e tipo de dano: checagens que o gate genérico não faz, contra a seção da Forma na ficha.
 * - Casos literais: três Formas conferidas contra a linha da fonte.
 *
 * Divergências reais entram como `todo` com a razão (o node:test não falha, mas o item fica visível no relatório).
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as NEVASCA from '../tools/lib/tipadas/nevasca.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { STATUSES } from '../module/core/statuses.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

const fonte = () => readFileSync(join(DOCS_ROOT, '03 - Respirações', NEVASCA.FILE), 'utf8');
const linhas = (txt) => txt.replace(/^\uFEFF/, '').split(/\r?\n/);
const citadas = (source) => [...source.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;
const dadosDe = (txt) => [...new Set(txt.replace(TETO_DE_DADOS, '').match(/\b\d+d\d+\b/g) ?? [])].sort();
/** Mesmas remoções do gate de Formas (tests/formas-tipadas.test.mjs): efeito "recupera N PDR" e outros não são custo. */
const pdrDe = (txt) => {
    const custo = txt
        .replace(/recupera\w*[\s*]*\d+[\s*]*PDR\b/gi, '')
        .replace(/Custo de Manuten[^:\n]*:[\s*]*\d+\s*PDR[^.\n]*/gi, '')
        .replace(/\+\s*\d+\s*PDR por Contra-Impacto[^.\n]*/gi, '');
    let last = null;
    for (const m of custo.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    return last;
};
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const SHARED = SOURCE_OK ? buildTyped(NEVASCA, fonte()) : null;
const itens = () => SHARED.items;
const formas = () => itens().filter((i) => i.type === 'form');
const forma = (n) => formas().find((f) => f.system.order === n).system;
const fluxos = () => itens().filter((i) => i.type === 'form-combo');
const linhaDaFicha = (n) => (linhas(fonte())[n - 1] ?? '').replace(/\*+/g, '');
/** Dano por unidade (perUnit, ex.: +1d8 por Cristal) não entra na conferência de dados: mesma exceção do gate. */
const danosTipados = (lv, chave) => lv.damage.filter((d) => !(chave === 'nevasca.8' && d.perUnit));
const niveisTipados = () =>
    formas().flatMap((f) =>
        f.system.levels
            .filter((l) => l.gap !== 'intencional')
            .map((l) => ({ ordem: f.system.order, level: l.level, lv: l }))
    );

/** Linhas da seção de uma Forma: todos os intervalos "Lnn-Lmm" e "Lnn" do campo `sheet`. */
function linhasDaSecao(sheet) {
    const lista = linhas(fonte());
    const nums = [];
    for (const m of sheet.matchAll(/L(\d+)(?:-L(\d+))?/g)) {
        const a = Number(m[1]);
        const b = m[2] ? Number(m[2]) : a;
        for (let n = a; n <= b; n++) nums.push(n);
    }
    return nums.map((n) => lista[n - 1] ?? '').join('\n');
}

/**
 * Manobra da ficha para um Item: a partir do cabeçalho ("##" ou "###") mais próximo da primeira linha citada do nível,
 * a primeira linha "Tipo de Manobra" nas 8 linhas seguintes. Assim uma variação ou um uso pega a linha dele, e não a do
 * Estilo que o contém. Retorna o texto depois dos dois pontos, ou null se a seção não tem a linha.
 */
function manobraDaFicha(source) {
    const lista = linhas(fonte());
    const primeira = Math.min(...citadas(source));
    let h = primeira - 1;
    while (h > 0 && !/^#{2,3} /.test(lista[h])) h--;
    for (let i = h; i < Math.min(lista.length, h + 8); i++) {
        const m = /Tipo de Manobra:\**\s*(.+?)\s*$/.exec(lista[i]);
        if (m) return m[1].replace(/\*+/g, '').trim();
    }
    return null;
}

/* Status e duração: o que a linha citada nomeia precisa estar no nível (ou em pendência do Item). */
const SEM_STATUS_DE_ESTADO = new Set(['vantagem', 'desvantagem', 'exaustao', 'ferida']);
const STATUS_NOMEADOS = STATUSES.filter((s) => !SEM_STATUS_DE_ESTADO.has(s.id));
function statusFaltando(lv, textoCitado) {
    const declarados = new Set([...lv.apply.map((a) => a.status), ...lv.remove, ...lv.immunity]);
    const pendencias = semAcento([...lv.unresolved, ...lv.requires.map((r) => r.value)].join('\n'));
    return STATUS_NOMEADOS.filter((s) => semAcento(textoCitado).includes(semAcento(s.name)))
        .filter((s) => !declarados.has(s.id) && !pendencias.includes(semAcento(s.name)))
        .map((s) => s.id);
}
function duracoesFaltando(lv, textoCitado) {
    const tipados = new Set([...lv.apply.map((a) => a.duration?.turns), ...lv.buff.map((b) => b.turns), lv.area?.turns].filter((x) => x !== null && x !== undefined));
    const pendencias = lv.unresolved.join('\n');
    return [...textoCitado.matchAll(/\b(\d+) turnos?\b/gi)]
        .map((m) => Number(m[1]))
        .filter((n) => !tipados.has(n) && !pendencias.includes(`${n} turno`))
        .map(String);
}

describe('Auditoria da Respiração da Nevasca (builder existente, sem reescrita)', sourceOpts({}), () => {
    test('contrato: todo Item valida e os passos de Fluxo existem', () => {
        const chaves = new Set(formas().map((f) => f.system.itemKey));
        for (const it of itens()) {
            const problemas = validateSystem(it.type, it.system);
            if (it.type === 'form-combo') problemas.push(...checkComboSteps(it.system, chaves));
            assert.deepEqual(problemas, [], `${it.name}`);
        }
    });

    test('contagem: Formas por ordem (1ª a 15ª) e Fluxos batem com os títulos da ficha', () => {
        const txt = fonte();
        const titulos = [...txt.matchAll(/^## (\d+)ª Forma - /gm)].map((m) => Number(m[1]));
        assert.deepEqual(formas().map((f) => f.system.order), titulos, 'ordens = títulos "N.ª Forma"');
        assert.equal(fluxos().length, [...txt.matchAll(/^## Fluxo - /gm)].length, 'Fluxos = seções "Fluxo -"');
    });

    test('níveis: cada nível cita a linha da ficha; lacuna cita "Não é possível utilizar"', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                const where = `${f.system.order}ª Forma N${l.level}`;
                const primeira = citadas(l.source)[0];
                assert.ok(primeira, `${where}: source sem linha`);
                if (l.gap === 'intencional') {
                    assert.ok(hasNorm(linhaDaFicha(primeira).toLowerCase(), 'não é possível utilizar'), `${where}: lacuna sem a frase da ficha`);
                }
            }
        }
    });

    test('custo: o PDR de cada nível é o último "N PDR" das linhas citadas (mesmas remoções do gate)', () => {
        for (const { ordem, level, lv } of niveisTipados()) {
            if (lv.cost.pdr === null) continue;
            const linhasCitadas = citadas(lv.source).sort((a, b) => a - b).map(linhaDaFicha);
            assert.equal(lv.cost.pdr, pdrDe(linhasCitadas.join('\n')), `${ordem}ª N${level}: PDR tipado x ficha`);
        }
    });

    test('dados: os NdM das linhas citadas batem como conjunto com os dados tipados (dano por unidade fora)', () => {
        for (const { ordem, level, lv } of niveisTipados()) {
            const tipados = [
                ...danosTipados(lv, `nevasca.${ordem}`).map((d) => d.dice),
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

    test('manobra: o rótulo tipado bate com o "Tipo de Manobra" da ficha na seção da Forma', () => {
        const divergem = [];
        for (const f of formas()) {
            const na = manobraDaFicha(f.system.levels[0].source);
            if (na === null) continue;
            if (semAcento(na) !== semAcento(f.system.maneuver.label)) divergem.push(`${f.system.order}ª: ficha "${na}" x tipado "${f.system.maneuver.label}"`);
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });

    test('tipo de dano: cada tipo nomeado (Cortante, Congelante, Perfurante, Concussão) aparece na seção da Forma', () => {
        const divergem = [];
        for (const f of formas()) {
            const secao = semAcento(linhasDaSecao(f.system.sheet));
            for (const l of f.system.levels.filter((x) => x.gap !== 'intencional')) {
                for (const d of danosTipados(l)) {
                    if (['indefinido', 'da-arma', 'Ferida'].includes(d.type)) continue;
                    if (!secao.includes(semAcento(d.type))) divergem.push(`${f.system.order}ª N${l.level}: tipo ${d.type} não aparece na seção`);
                }
            }
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });

    test('casos literais: 1ª N1 (3d6 Congelante, 2 PDR), 4ª N4 (6d10 em linha de 9 m, 8 PDR) e 15ª N2 (6d10, 11 PDR)', () => {
        const primeira = forma(1).levels[0];
        assert.ok(hasNorm(linhaDaFicha(143), 'Causa 3d6 de Dano Congelante. 2 PDR'), 'L143 traz 3d6 Congelante e 2 PDR');
        assert.equal(primeira.cost.pdr, 2);
        assert.deepEqual(danosTipados(primeira).map((d) => [d.dice, d.type]), [['3d6', 'Congelante']]);

        const quarta = forma(4).levels[3];
        assert.ok(hasNorm(linhaDaFicha(225), 'O dano aumenta para 6d10 em uma linha de 9m. 8 PDR'), 'L225 traz 6d10 em 9 m e 8 PDR');
        assert.equal(quarta.cost.pdr, 8);
        assert.deepEqual(danosTipados(quarta).map((d) => [d.dice]), [['6d10']]);

        const quinzeDois = forma(15).levels[1];
        assert.ok(hasNorm(linhaDaFicha(627), 'O dano aumenta para 6d10. 11 PDR'), 'L627 traz 6d10 e 11 PDR');
        assert.equal(quinzeDois.cost.pdr, 11);
        assert.ok(danosTipados(quinzeDois).some((d) => d.dice === '6d10'), '15ª N2 tem o 6d10 da linha');
    });

    test('decisão de tipagem: 4ª Forma usa indefinido com escopo area; 8ª tem perUnit.max 5; 11ª remove 6 status', () => {
        assert.equal(danosTipados(forma(4).levels[0])[0].type, 'indefinido');
        assert.ok(forma(4).levels.every((l) => l.damage[0].scope === 'area'));
        assert.ok(/Perfurante/.test(linhaDaFicha(227)) && /Congelante/.test(linhaDaFicha(227)), 'L227 nomeia os dois tipos');
        assert.ok(forma(8).levels.every((l) => l.damage[1].perUnit?.unit === 'cristal' && l.damage[1].perUnit?.max === 5));
        assert.ok(
            forma(11).levels.every(
                (l) =>
                    l.remove.length === 6 &&
                    ['sangramento', 'hemorragia', 'envenenado', 'em_chamas', 'confuso', 'amedrontado'].every((s) => l.remove.includes(s))
            )
        );
    });
    test('manutenção: "Custo de Manutenção: N PDR por turno" da ficha vira cost.upkeep em cada nível que cita a linha', () => {
        for (const { ordem, level, lv } of niveisTipados()) {
            const cita = citadas(lv.source).map(linhaDaFicha).join('\n').match(/Custo de Manuten[^:\n]*:\s*(\d+)\s*PDR\s*por\s*turno/i);
            if (!cita) continue;
            assert.deepEqual(lv.cost.upkeep, { amount: Number(cita[1]), resource: 'PDR', per: 'turno' }, `${ordem}ª N${level}: manutenção`);
        }
    });

    test('status: cada status nomeado nas linhas citadas do nível está no nível (apply, remove, immunity) ou em pendência', () => {
        const divergem = [];
        for (const { ordem, level, lv } of niveisTipados()) {
            const txt = citadas(lv.source).map(linhaDaFicha).join('\n');
            for (const id of statusFaltando(lv, txt)) divergem.push(`${ordem}ª N${level}: ${id}`);
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });

    test('duração: cada "N turno(s)" citado nas linhas do nível aparece como turns (ou área) no nível, ou em pendência', () => {
        const divergem = [];
        for (const { ordem, level, lv } of niveisTipados()) {
            const txt = citadas(lv.source).map(linhaDaFicha).join('\n');
            for (const n of duracoesFaltando(lv, txt)) divergem.push(`${ordem}ª N${level}: ${n} turno(s)`);
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });
});
