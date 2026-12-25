import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    FORMS,
    formEffectLine,
    formHitFormula,
    formHitRule,
    formManobra,
} from '../module/core/breathing.mjs';
import { formHitRuleBaseline, formManobraBase } from './helpers/form-hit-baseline.mjs';

const form = (over = {}) => ({
    id: 'teste_01',
    name: 'Forma de Teste',
    nameJp: 'Teste no Kata',
    description: 'Descrição longa que não deve aparecer no card.',
    action: { label: 'Ação de Ataque', mode: 'one', keys: ['ataque'] },
    ...over,
});
const entry = (effect, over = {}) => ({ level: 1, cost: 2, damage: '2d6', effect, ...over });

test('manobra: first action type written by the Form text, without markdown or alternatives', () => {
    assert.equal(formManobra(form(), entry('Teste\nTipo de Manobra: Ataque\n\nCorta.')), 'Ataque');
    assert.equal(formManobra(form(), entry('**Tipo de Manobra:** Ataque ou Única.')), 'Ataque');
    assert.equal(formManobra(form(), entry('Tipo de Manobra: Completa (pode ser usada como Técnica de Avanço)')), 'Completa');
    assert.equal(formManobra(form(), entry('Sem tipo nenhum.')), null);
});

test('hit rule: active Form with damage rolls acerto before the damage', () => {
    const r = formHitRule(form(), entry('Tipo de Manobra: Ataque\n\nCorta o alvo.'));
    assert.equal(r.rollsHit, true);
    assert.equal(r.ambiguous, false);
});

test('hit rule: passive, no damage, automatic damage and target-defended forms roll no acerto', () => {
    assert.equal(formHitRule(form({ name: 'Passiva Teste' }), entry('x')).rollsHit, false);
    assert.equal(formHitRule(form(), entry('x', { damage: '' })).rollsHit, false);
    const auto = formHitRule(form(), entry('Tipo de Manobra: Ataque\nCausa dano automático.'));
    assert.equal(auto.rollsHit, false);
    assert.equal(auto.ambiguous, true);
    const saved = formHitRule(form(), entry('Tipo de Manobra: Especial\nO alvo faz salvaguarda CD 12 ou sofre o dano.'));
    assert.equal(saved.rollsHit, false);
    assert.equal(saved.ambiguous, true);
});

test('hit rule: a Form whose own Tipo de Manobra is only "Passiva" rolls no acerto; mixed Passiva lines keep it, flagged', () => {
    const only = formHitRule(form(), entry('Tipo de Manobra: Passiva\nO dano sofrido reflete.'));
    assert.equal(only.rollsHit, false);
    assert.equal(only.reason, 'manobra Passiva');
    const mixed = formHitRule(form(), entry('Tipo de Manobra: Passiva e Ativação por Especial\nDano.'));
    assert.equal(mixed.rollsHit, true);
    assert.equal(mixed.ambiguous, true);
});

test('hit rule: a non-attack manobra with damage still rolls, but is flagged ambiguous', () => {
    const r = formHitRule(form(), entry('Tipo de Manobra: Especial\nCausa 2d6.'));
    assert.equal(r.rollsHit, true);
    assert.equal(r.ambiguous, true);
    const none = formHitRule(form(), entry('Causa 2d6 sem tipo.'));
    assert.equal(none.rollsHit, true);
    assert.equal(none.reason, 'manobra não informada');
});

test('effect line: first rule sentence, no header, no Tipo line, no markdown, truncated', () => {
    const f = form({ name: 'Hachi', nameJp: 'Hachi no Kiba' });
    const line = formEffectLine(
        f,
        entry('Hachi no Kiba\nTipo de Manobra: Ataque\n\n**Investe** contra o oponente. Depois ataca.')
    );
    assert.equal(line, 'Investe contra o oponente.');
    const long = formEffectLine(f, entry(`${'palavra '.repeat(60)}.`));
    assert.equal(long.length <= 150, true);
    assert.equal(long.endsWith('…'), true);
});

test('hit formula: 1d20 with the better of FOR/DEX and the Acerto channel', () => {
    assert.equal(formHitFormula({ for: 4, dex: 6 }, 2), '1d20 + 6 + 2');
    assert.equal(formHitFormula({ for: 4, dex: 6 }), '1d20 + 6 + 0');
    assert.equal(formHitFormula({ for: 3, dex: 1 }, -2), '1d20 + 3 + -2');
});

test('catalog sanity: every Form rule is decided without throwing, and the line is short', () => {
    let count = 0;
    for (const list of Object.values(FORMS)) {
        for (const f of list) {
            for (const level of f.levels ?? []) {
                const r = formHitRule(f, level);
                assert.equal(typeof r.rollsHit, 'boolean');
                const line = formEffectLine(f, level);
                assert.equal(line.length <= 150, true, `${f.id} nível ${level.level}`);
                assert.equal(line.includes('\n'), false);
                count += 1;
            }
        }
    }
    assert.equal(count > 0, true);
});

/* ------------------------------------------------ Acerto pelo texto (Formas fora de Ataque) ------------------------------------------------ */

const todasAsFormas = () => Object.values(FORMS).flat();
const formaNivel = (id, nivel) => {
    const f = todasAsFormas().find((x) => x.id === id);
    assert.ok(f, `Forma ${id} existe no catálogo`);
    const lv = f.levels.find((l) => l.level === nivel);
    assert.ok(lv, `${id} tem nível ${nivel}`);
    return { f, lv };
};
const tresCampos = (r) => ({ rollsHit: r.rollsHit, ambiguous: r.ambiguous, reason: r.reason });

test('texto: negação expressa de acerto ou alvo que testa e depende da falha tiram o acerto, marcados para conferência', () => {
    for (const [id, nivel, reason] of [
        ['cerejeira_03', 1, 'sem rolagem de acerto'],
        ['madeira_04', 1, 'sem rolagem de acerto'],
        ['trovao_05', 1, 'sem rolagem de acerto'],
        ['lua_09', 2, 'alvo testa contra CD'],
    ]) {
        const { f, lv } = formaNivel(id, nivel);
        const r = formHitRule(f, lv);
        assert.equal(r.rollsHit, false, `${id} nível ${nivel}: sem acerto`);
        assert.equal(r.ambiguous, true, `${id} nível ${nivel}: marcado para conferência`);
        assert.equal(r.reason, reason, `${id} nível ${nivel}`);
    }
});

test('texto: comando de rolar acerto mantém o acerto; resolvido quando não há teste ou negação junto', () => {
    const resolvido = formaNivel('neve_01', 1);
    assert.deepEqual(tresCampos(formHitRule(resolvido.f, resolvido.lv)), {
        rollsHit: true,
        ambiguous: false,
        reason: 'texto manda rolagem de acerto',
    });
    const lua = formaNivel('lua_06', 2);
    assert.equal(formHitRule(lua.f, lua.lv).ambiguous, false, 'lua_06 "role acerto" resolve o acerto');
    // Misto: o texto manda rolar acerto e também traz negação ou teste; o acerto fica, mas a leitura não é certa.
    for (const [id, nivel] of [['som_06', 1], ['chamas_09', 2]]) {
        const { f, lv } = formaNivel(id, nivel);
        const r = formHitRule(f, lv);
        assert.equal(r.rollsHit, true, `${id} nível ${nivel}: acerto`);
        assert.equal(r.ambiguous, true, `${id} nível ${nivel}: misto, para conferência`);
    }
});

test('texto: pedra_01 (após acertar um ataque), magma_04 e magma_07 (o teste do alvo decide o dano) e som_05 (dano na falha) não rolam acerto próprio', () => {
    for (const [id, nivel, reason] of [
        ['pedra_01', 1, 'sem rolagem de acerto'],
        ['pedra_01', 4, 'sem rolagem de acerto'],
        ['magma_04', 2, 'alvo testa contra CD'],
        ['magma_07', 2, 'alvo testa contra CD'],
        ['som_05', 1, 'alvo testa contra CD'],
    ]) {
        const { f, lv } = formaNivel(id, nivel);
        const r = formHitRule(f, lv);
        assert.equal(r.rollsHit, false, `${id} nível ${nivel}: sem acerto`);
        assert.equal(r.ambiguous, true, `${id} nível ${nivel}: para conferência`);
        assert.equal(r.reason, reason, `${id} nível ${nivel}`);
    }
});

test('texto: "sem rolagem" solto (planta de semente) não tira o acerto de flores_01', () => {
    const { f, lv } = formaNivel('flores_01', 1);
    const r = formHitRule(f, lv);
    assert.equal(r.rollsHit, true);
    assert.notEqual(r.reason, 'sem rolagem de acerto');
});

// Tipo Ataque aprovado pelo operador: a leitura do texto troca o acerto destes 14 níveis, e só estes.
// besta_05 N2-N4 herdam o teste do N1 (herança explícita em HERANCA_DE_TEXTO). chamas_06 N3-N4 não entram aqui:
// com o gatilho corrigido, a leitura coincide com a regra anterior (sem acerto), e tem teste próprio abaixo.
const ATAQUE_PELA_LEITURA = [
    ['aranha_04', 1, false, 'alvo testa contra CD'],
    ['aranha_04', 2, false, 'alvo testa contra CD'],
    ['aranha_04', 3, false, 'alvo testa contra CD'],
    ['aranha_04', 4, false, 'alvo testa contra CD'],
    ['besta_05', 1, false, 'alvo testa contra CD'],
    ['besta_05', 2, false, 'alvo testa contra CD'],
    ['besta_05', 3, false, 'alvo testa contra CD'],
    ['besta_05', 4, false, 'alvo testa contra CD'],
    ['sonhos_07', 2, false, 'alvo testa contra CD'],
    ['sonhos_07', 3, false, 'alvo testa contra CD'],
    ['sonhos_07', 4, false, 'alvo testa contra CD'],
    ['trovao_03', 2, false, 'alvo defende contra CD'],
    ['trovao_03', 3, false, 'alvo defende contra CD'],
    ['trovao_03', 4, false, 'alvo defende contra CD'],
];

test('gatilho: "atingidos" que descreve a área não desliga o teste de Esquiva; chamas_06 N3-N4 ficam sem acerto', () => {
    for (const nivel of [3, 4]) {
        const { f, lv } = formaNivel('chamas_06', nivel);
        const r = formHitRule(f, lv);
        assert.equal(r.rollsHit, false, `chamas_06 nível ${nivel}: sem acerto`);
        assert.equal(r.ambiguous, true, `chamas_06 nível ${nivel}: para conferência`);
        assert.equal(r.reason, 'alvo defende contra CD', `chamas_06 nível ${nivel}`);
    }
});

test('gatilho: "o inimigo atingido testa VIT" (vento_10 N4) é o alvo que o golpe já acertou, então fica com acerto', () => {
    const { f, lv } = formaNivel('vento_10', 4);
    const r = formHitRule(f, lv);
    assert.equal(r.rollsHit, true);
    assert.equal(r.ambiguous, true);
});

test('herança explícita: besta_05 N2-N4 usam o teste do N1 ("Alvos que falharem recebem 2d10"), sem acerto', () => {
    for (const nivel of [1, 2, 3, 4]) {
        const { f, lv } = formaNivel('besta_05', nivel);
        const r = formHitRule(f, lv);
        assert.equal(r.rollsHit, false, `besta_05 nível ${nivel}: sem acerto`);
        assert.equal(r.reason, 'alvo testa contra CD', `besta_05 nível ${nivel}`);
    }
});

test('regressão: Tipo Ataque e Passiva pura ficam como antes, salvo exatamente os 14 níveis aprovados pelo operador', () => {
    const esperados = new Map(
        ATAQUE_PELA_LEITURA.map(([id, nivel, rollsHit, reason]) => [`${id}#${nivel}`, { rollsHit, ambiguous: true, reason }])
    );
    const trocados = [];
    let ataqueComAcerto = 0;
    let textoComAcerto = 0;
    for (const f of todasAsFormas()) {
        for (const lv of f.levels ?? []) {
            const antes = formHitRuleBaseline(f, lv);
            const depois = formHitRule(f, lv);
            const ataque = /^Ataque/i.test(formManobraBase(f, lv) ?? '');
            const chave = `${f.id}#${lv.level}`;
            if (ataque && antes.rollsHit) ataqueComAcerto += 1;
            if (ataque && esperados.has(chave)) {
                assert.notEqual(depois.rollsHit, antes.rollsHit, `${chave}: o acerto tem de mudar`);
                assert.deepEqual(tresCampos(depois), esperados.get(chave), `${chave}: leitura do texto`);
                trocados.push(chave);
                continue;
            }
            if (!ataque && antes.rollsHit && lv.damage) {
                // Demais Formas com acerto antes: a leitura do texto pode mudar, e o relatório mostra o motivo.
                textoComAcerto += 1;
                assert.equal(typeof depois.rollsHit, 'boolean', chave);
                continue;
            }
            assert.deepEqual(tresCampos(depois), tresCampos(antes), `${chave}: deve ficar igual`);
        }
    }
    assert.deepEqual(trocados.sort(), [...esperados.keys()].sort(), 'exatamente os 14 níveis aprovados mudam');
    assert.equal(ataqueComAcerto, 145, 'Tipo Ataque com acerto antes: 145 (base congelada)');
    assert.equal(textoComAcerto, 336, 'demais Formas com acerto antes: 336 entradas para a leitura do texto');
});
