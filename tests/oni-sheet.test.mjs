import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kekkijutsuRoll, oniRollDerived } from '../module/core/oni.mjs';
import { KEKKIJUTSU_DAMAGE } from '../module/core/kekkijutsu.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const ATTRS = { vit: 4, dex: 3, for: 3, car: 2, fdv: 2, int: 1, sab: 1 };

test('oniRollDerived sem exaustão devolve os atributos e Acerto zerado', () => {
    const out = oniRollDerived(ATTRS, 0);
    assert.deepEqual(out.attributes, ATTRS);
    assert.equal(out.bonuses.acerto.total, 0);
    assert.deepEqual(out.bonuses.acerto.sources, []);
});

test('oniRollDerived aplica a Exaustão de nível 2 em Destreza e o nível 1 em Acerto', () => {
    const out = oniRollDerived(ATTRS, 2);
    assert.equal(out.attributes.dex, 1);
    assert.equal(out.bonuses.acerto.total, -1);
});

test('oniRollDerived nunca deixa Destreza abaixo de zero', () => {
    const out = oniRollDerived({ ...ATTRS, dex: 1 }, 2);
    assert.equal(out.attributes.dex, 0);
});

test('oniRollDerived no nível 8 soma o −3 do Oni ao −1 do nível 1, sem morrer', () => {
    const out = oniRollDerived(ATTRS, 8);
    assert.equal(out.attributes.dex, 1);
    assert.equal(out.bonuses.acerto.total, -4);
    const oni = out.bonuses.acerto.sources.find((s) => s.label === 'Exaustão nível 8 (Oni)');
    assert.equal(oni?.value, -3);
});

test('oniRollDerived converte atributo em texto para número', () => {
    const out = oniRollDerived({ ...ATTRS, for: '4' }, 0);
    assert.equal(out.attributes.for, 4);
});

test('oniRollDerived dá o dano fixo −1 a partir do nível 1 de Exaustão', () => {
    assert.equal(oniRollDerived(ATTRS, 0).bonuses.danoFixo.total, 0);
    assert.equal(oniRollDerived(ATTRS, 1).bonuses.danoFixo.total, -1);
});

test('kekkijutsuRoll separa fórmula e tipo do formato que o criador grava', () => {
    assert.deepEqual(kekkijutsuRoll('2d6 Cortante'), { formula: '2d6', label: 'Cortante', fixed: 0 });
});

test('kekkijutsuRoll resolve @atributo antes de rolar', () => {
    assert.deepEqual(kekkijutsuRoll('1d8 + @for Perfurante', ATTRS), {
        formula: '1d8 + 3',
        label: 'Perfurante',
        fixed: 0,
    });
});

test('kekkijutsuRoll soma o dano fixo depois dos dados, como a Slayer', () => {
    assert.deepEqual(kekkijutsuRoll('2d6 Cortante', {}, -1), {
        formula: '2d6 - 1',
        label: 'Cortante',
        fixed: -1,
    });
    assert.deepEqual(kekkijutsuRoll('1d8 + @for Perfurante', ATTRS, 2), {
        formula: '1d8 + 3 + 2',
        label: 'Perfurante',
        fixed: 2,
    });
});

test('kekkijutsuRoll aceita fórmula sem tipo', () => {
    assert.deepEqual(kekkijutsuRoll('2d6'), { formula: '2d6', label: '', fixed: 0 });
});

test('kekkijutsuRoll aceita todo tipo real do catálogo no formato "2d6 <tipo>"', () => {
    for (const { name } of Object.values(KEKKIJUTSU_DAMAGE)) {
        const roll = kekkijutsuRoll(`2d6 ${name}`);
        assert.equal(roll.error, undefined, `${name} foi recusado`);
        assert.equal(roll.label, name);
    }
});

test('kekkijutsuRoll recusa dano vazio ou o travessão do criador', () => {
    for (const bad of ['', '—', undefined, null]) {
        assert.ok(kekkijutsuRoll(bad).error, `deveria recusar ${String(bad)}`);
    }
});

test('kekkijutsuRoll recusa texto que não começa com fórmula', () => {
    assert.ok(kekkijutsuRoll('texto livre').error);
});

test('kekkijutsuRoll recusa rótulo com números e atributo desconhecido', () => {
    assert.ok(kekkijutsuRoll('2d6 Cortante 3').error);
    assert.ok(kekkijutsuRoll('2d6 + @xyz Cortante').error);
});

test('template do Oni: cada name aparece uma vez e o Kekkijutsu tem os seis campos', () => {
    const hbs = read('templates/actor/oni-sheet.hbs');
    const names = [...hbs.matchAll(/ name="([^"]+)"/g)].map((m) => m[1]);
    const dup = names.filter((n, i) => names.indexOf(n) !== i);
    assert.deepEqual(dup, [], `names duplicados: ${dup.join(', ')}`);
    for (const field of ['name', 'rank', 'cost', 'action', 'damage', 'effect']) {
        assert.ok(
            names.includes(`system.kekkijutsu.{{index}}.${field}`),
            `falta o campo ${field} do Kekkijutsu`
        );
    }
});

test('template do Oni: controles de Estados sem name, para não entrar no submit', () => {
    const hbs = read('templates/actor/oni-sheet.hbs');
    const forms = [...hbs.matchAll(/<div class="oni-(?:form|tick-form)[^"]*"[\s\S]*?<\/div>/g)].map(
        (m) => m[0]
    );
    assert.equal(forms.length, 3, 'um form de tick e dois de defesa');
    for (const f of forms) assert.doesNotMatch(f, / name="/);
});

test('template do Oni: uma faixa de atributos, travada só pela estrutura', () => {
    const hbs = read('templates/actor/oni-sheet.hbs');
    const strips = hbs.match(/\{\{> nas-attribute-strip[^}]*\}\}/g) ?? [];
    assert.deepEqual(strips, ['{{> nas-attribute-strip asInput=true editable=structureEditable}}']);
});

test('template do Oni: sete abas, na ordem do plano', () => {
    const hbs = read('templates/actor/oni-sheet.hbs');
    const tabs = [...hbs.matchAll(/data-group="primary" data-tab="([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(tabs, [
        'oni',
        'kekkijutsu',
        'combate',
        'estados',
        'metamorfose',
        'diario',
        'ajustes',
    ]);
});
