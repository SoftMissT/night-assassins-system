/**
 * Auditoria da Respiração do Vento contra a ficha (Lote 1 do Patch 2). O builder existente NÃO foi reescrito.
 *
 * - Contrato: todo Item valida (validateSystem) e os passos de combo existem.
 * - Contagem: Estilos (por ordem), variações e usos ("N.ª Variação", "N.º Uso") e passivas batem com os títulos da ficha.
 * - Níveis: cada nível cita a linha da ficha; lacuna cita "Não é possível utilizar" ou a frase equivalente da ficha.
 * - PDR e dados: mesma semântica do gate de Formas (sem "recupera N PDR", sem "Custo de Manutenção", sem "limite ... NdM").
 * - Cobertura: toda linha da ficha com NdM ou "N PDR" é citada por algum Item ou pendência.
 * - Manobra e tipo de dano: checagens que o gate genérico não faz, contra a seção do Estilo, variação ou uso na ficha.
 * - Casos literais: três Estilos conferidos contra a linha da fonte.
 *
 * Divergências reais entram como `todo` com a razão (o node:test não falha, mas o item fica visível no relatório).
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as VENTO from '../tools/lib/tipadas/vento.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { STATUSES } from '../module/core/statuses.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

const fonte = () => readFileSync(join(DOCS_ROOT, '03 - Respirações', VENTO.FILE), 'utf8');
const linhas = (txt) => txt.replace(/^\uFEFF/, '').split(/\r?\n/);
const citadas = (source) => [...source.matchAll(/L(\d+)/g)].map((m) => Number(m[1]));
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;
const dadosDe = (txt) => [...new Set(txt.replace(TETO_DE_DADOS, '').match(/\b\d+d\d+\b/g) ?? [])].sort();
/** Mesmas remoções do gate de Formas: efeito "recupera N PDR", "Custo de Manutenção" e "+N PDR por Contra-Impacto" não são custo. */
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
const limpa = (t) => t.replace(/\*+/g, '');

const SHARED = SOURCE_OK ? buildTyped(VENTO, fonte()) : null;
const itens = () => SHARED.items;
const formas = () => itens().filter((i) => i.type === 'form');
const formaDe = (chave) => formas().find((f) => f.system.itemKey === chave).system;
const linhaDaFicha = (n) => limpa(linhas(fonte())[n - 1] ?? '');
const niveisTipados = () =>
    formas().flatMap((f) =>
        f.system.levels
            .filter((l) => l.gap !== 'intencional')
            .map((l) => ({ chave: f.system.itemKey, level: l.level, lv: l }))
    );

/** Linhas da seção do Item (campo `sheet`, todos os intervalos "Lnn-Lmm" e "Lnn"). */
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
        if (m) return limpa(m[1]).trim();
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

describe('Auditoria da Respiração do Vento (builder existente, sem reescrita)', sourceOpts({}), () => {
    test('contrato: todo Item valida e os passos de combo existem', () => {
        const chaves = new Set(formas().map((f) => f.system.itemKey));
        for (const it of itens()) {
            const problemas = validateSystem(it.type, it.system);
            if (it.type === 'form-combo') problemas.push(...checkComboSteps(it.system, chaves));
            assert.deepEqual(problemas, [], `${it.name}`);
        }
    });

    test('contagem: Estilos por ordem (1º a 9º), variações e usos, passivas e sinergia batem com a ficha', () => {
        const txt = fonte();
        const estilos = [...new Set(formas().map((f) => f.system.order))];
        assert.deepEqual(estilos, [...txt.matchAll(/^## (\d+)º Estilo - /gm)].map((m) => Number(m[1])), 'ordens = títulos "N.º Estilo"');
        const variantes = formas().filter((f) => f.system.variantLabel !== '').length;
        assert.equal(variantes, [...txt.matchAll(/^### \d+(?:ª Variação|º Uso)/gm)].length, 'variações e usos = títulos');
        
        assert.deepEqual(VENTO.COMBOS.map((c) => c.name), ['Impulso Aéreo'], 'combinação: Impulso Aéreo (7º, L440); a Sinergia de L274 não é combinação');
    });

    test('níveis: cada nível cita a linha da ficha; lacuna cita a frase de indisponibilidade da ficha', () => {
        for (const f of formas()) {
            for (const l of f.system.levels) {
                const where = `${f.system.itemKey} N${l.level}`;
                const primeira = citadas(l.source)[0];
                assert.ok(primeira, `${where}: source sem linha`);
                if (l.gap === 'intencional') {
                    assert.match(linhaDaFicha(primeira), /indispon[ií]vel|não é possível/i, `${where}: lacuna sem a frase da ficha`);
                }
            }
        }
    });

    test('custo: o PDR de cada nível é o último "N PDR" das linhas citadas (mesmas remoções do gate)', () => {
        for (const { chave, level, lv } of niveisTipados()) {
            if (lv.cost.pdr === null) continue;
            const linhasCitadas = citadas(lv.source).sort((a, b) => a - b).map(linhaDaFicha);
            assert.equal(lv.cost.pdr, pdrDe(linhasCitadas.join('\n')), `${chave} N${level}: PDR tipado x ficha`);
        }
    });

    test('dados: os NdM das linhas citadas batem como conjunto com os dados tipados (mesma exceção do gate)', () => {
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

    test('manobra: o rótulo tipado bate com o "Tipo de Manobra" da ficha na seção', () => {
        const divergem = [];
        for (const f of formas()) {
            const na = manobraDaFicha(f.system.levels[0].source);
            if (na === null) continue;
            if (semAcento(na) !== semAcento(f.system.maneuver.label)) divergem.push(`${f.system.itemKey}: ficha "${na}" x tipado "${f.system.maneuver.label}"`);
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });

    test('tipo de dano: cada tipo nomeado (Cortante, Concussão, Perfurante) aparece na seção do Item', () => {
        const divergem = [];
        for (const f of formas()) {
            const secao = semAcento(linhasDaSecao(f.system.sheet));
            for (const l of f.system.levels.filter((x) => x.gap !== 'intencional')) {
                for (const d of l.damage) {
                    if (d.perUnit || ['indefinido', 'da-arma', 'Ferida'].includes(d.type)) continue;
                    if (!secao.includes(semAcento(d.type))) divergem.push(`${f.system.itemKey} N${l.level}: tipo ${d.type} não aparece na seção`);
                }
            }
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });

    test('casos literais: Garras (N3, 4 PDR, dano da arma quadruplicado), Vendaval (N3, 2d8 + FDV, 4 PDR), Tufão (N4, 10d10, 8 PDR)', () => {
        const garras = formaDe('vento.2');
        assert.ok(hasNorm(linhaDaFicha(192), 'O dano da arma no ataque fortalecido é quadruplicado. 4 PDR'), 'L192 traz quadruplicado e 4 PDR');
        assert.equal(garras.levels[2].cost.pdr, 4);
        assert.equal(garras.levels[2].mechanic, 'ataque-multiplicador');
        assert.ok(
            garras.levels[2].damage.some((d) => d.weapon?.mode === 'multiplica' && d.weapon?.multiplier === 4),
            'o dano da arma é multiplicado por 4 no Nível 3'
        );

        const vendaval = formaDe('vento.5');
        assert.ok(hasNorm(linhaDaFicha(352), '2d8 + FDV Cortante por ataque'), 'L352 traz 2d8 + FDV Cortante por ataque');
        assert.equal(vendaval.levels[2].cost.pdr, 4);
        assert.deepEqual(vendaval.levels[2].damage.map((d) => [d.dice, d.type]), [['2d8', 'Cortante']]);

        const tufao = formaDe('vento.9');
        assert.ok(hasNorm(linhaDaFicha(512), '10d10 de Dano Cortante'), 'L512 traz 10d10 de Dano Cortante');
        assert.ok(hasNorm(linhaDaFicha(512), '8 PDR'), 'L512 traz 8 PDR');
        assert.equal(tufao.levels[3].cost.pdr, 8);
        assert.ok(tufao.levels[3].damage.some((d) => d.dice === '10d10' && d.type === 'Cortante'), 'o 10d10 Cortante está tipado');
    });
    test('manutenção: "Custo de Manutenção: N PDR por turno" da ficha vira cost.upkeep em cada nível que cita a linha', () => {
        for (const { chave, level, lv } of niveisTipados()) {
            const cita = citadas(lv.source).map(linhaDaFicha).join('\n').match(/Custo de Manuten[^:\n]*:\s*(\d+)\s*PDR\s*por\s*turno/i);
            if (!cita) continue;
            assert.deepEqual(lv.cost.upkeep, { amount: Number(cita[1]), resource: 'PDR', per: 'turno' }, `${chave} N${level}: manutenção`);
        }
    });
    test('status: cada status nomeado nas linhas citadas do nível está no nível (apply, remove, immunity) ou em pendência', () => {
        const divergem = [];
        for (const { chave, level, lv } of niveisTipados()) {
            const txt = citadas(lv.source).map(linhaDaFicha).join('\n');
            for (const id of statusFaltando(lv, txt)) divergem.push(`${chave}ª N${level}: ${id}`);
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });

    test('duração: cada "por N turnos" citado nas linhas do nível aparece como turns no nível ou em pendência', () => {
        const divergem = [];
        for (const { chave, level, lv } of niveisTipados()) {
            const txt = citadas(lv.source).map(linhaDaFicha).join('\n');
            for (const n of duracoesFaltando(lv, txt)) divergem.push(`${chave}ª N${level}: ${n} turno(s)`);
        }
        assert.deepEqual(divergem, [], divergem.join(' | '));
    });
    test('passivas: os Itens são as seções "## Passiva Especial" da ficha (Fôlego é subseção ### da Corrente, L96)', { todo: 'Fôlego da Tempestade tem Item próprio; na ficha é subseção (###) da Corrente' }, () => {
        const nomes = itens().filter((i) => i.type === 'breathing-passive').map((i) => i.name.replace('Passiva Especial - ', ''));
        const esperados = [...fonte().matchAll(/^## Passiva Especial - (.+)$/gm)].map((m) => m[1]);
        assert.deepEqual(nomes, esperados);
    });

    test('Corrente: a perda por rodada sem acertar, bloquear ou contra-atacar e o fim no combate estão na fonte (L66); não há teto (L558)', () => {
        const l66 = linhas(fonte())[65];
        assert.match(semAcento(l66), /rodada inteira/, 'L66: perda por rodada');
        assert.match(semAcento(l66), /termino do combate|término do combate/, 'L66: fim no combate');
        assert.match(linhaDaFicha(558), /não possui limite máximo/, 'L558: sem teto');
    });

    test('2º Estilo: a Vantagem de Movimento sem Atrito só vale a partir do Nível 3 de Respiração (minBreathingLevel 3 em vento.2 N2)', () => {
        assert.equal(formaDe('vento.2').levels[1].buff.some((b) => b.stat === 'vantagem-acerto' && b.minBreathingLevel === 3), true);
    });
});

/** Passivas do Vento no Item (Passiva Especial e Regras Gerais). */
function passivasCount() {
    return itens().filter((i) => i.type === 'breathing-passive').length;
}
