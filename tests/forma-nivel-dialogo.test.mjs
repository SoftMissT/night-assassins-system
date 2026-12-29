/**
 * Diálogo de nível da Forma compacto (item 9 do QA de 2026-12-27): janela de 520 px, lista com rolagem, uma frase curta
 * por nível (sem o cabeçalho repetido e sem wikilinks [[...]]) e Subir de nível com 460 px no mínimo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { custoNoResumo, effectHtml, resumoDoNivel } from '../module/core/effect-text.mjs';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import { BREATHINGS, FORMS } from '../module/core/breathing.mjs';
import { hasNorm } from './helpers/norm.mjs';
const ler = (rel) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
const nevoa02 = FORMS.nevoa.find((f) => f.id === 'nevoa_02');
test('resumoDoNivel: uma frase do próprio nível, sem o cabeçalho da técnica nem wikilink', () => {
    const frase = resumoDoNivel(nevoa02.levels[1].effect, 2);
    assert.match(frase, /4d6/);
    assert.ok(!/Ni no Kata|Tipo de Manobra/.test(frase), frase);
    assert.ok(!/\[\[|\]\]/.test(frase));
    assert.ok(frase.length <= 180);
});
test('resumoDoNivel: sem custo repetido (o chip da linha já mostra o PDR)', () => {
    assert.ok(!/Custo\s*\d+\s*PDR/i.test(resumoDoNivel(nevoa02.levels[0].effect, 1)));
});
test('effectHtml: wikilink nunca sai cru ([[caminho|alias]] vira alias, [[a/b/Nome]] vira Nome)', () => {
    const html = effectHtml('veja [[Sistema/Foo|Foo]] e [[a/b/Bar]] **ok**');
    assert.ok(!/\[\[|\]\]/.test(html), html);
    assert.match(html, /Foo/);
    assert.match(html, /Bar/);
});
test('catálogo: nenhum texto de Forma leva wikilink cru até o renderizador', () => {
    for (const lista of Object.values(FORMS)) {
        for (const f of lista)
            for (const l of f.levels)
                assert.ok(!/\[\[/.test(effectHtml(l.effect ?? '')), `${f.id} N${l.level}`);
    }
});
// Diálogo de Forma de catálogo (askFormLevel): captura as opções que a ficha passaria ao DialogV2.
const { DialogV2 } = foundry.applications.api;
let opcoes = null;
DialogV2.wait = async (o) => {
    opcoes = o;
    return false;
};
const { askFormLevel } = await import('../module/apps/combat-actions.mjs');
test('Forma de catálogo: janela de 520 px, sem texto de regra inteiro nem wikilink, lista com nível e custo', async () => {
    reset();
    const actor = makeActor({
        name: 'QA Névoa',
    });
    actor.system.resources.pdr = {
        value: 99,
        max: 99,
    };
    const form = {
        name: nevoa02.name,
        available: nevoa02.levels.map((l) => ({
            ...l,
            cost: 3,
        })),
    };
    await askFormLevel(actor, form);
    assert.equal(opcoes.position.width, 520);
    assert.ok(!/\[\[/.test(opcoes.content));
    assert.ok(
        !/Tipo de Manobra/.test(opcoes.content),
        'o cabeçalho da técnica não se repete em cada nível'
    );
    assert.match(opcoes.content, /Nível 4/);
    assert.match(opcoes.content, /6d6/);
});
test('Diálogo de Forma tipada: janela de 520 px (position.width)', async () => {
    const src = ler('module/apps/form-item-use.mjs');
    assert.ok(
        hasNorm(src, 'window: { title: `Executar: ${item.name}` }, position: { width: 520 }'),
        'janela de 520 px'
    );
});
test('Subir de nível: janela com largura mínima de 460 px (não 262)', () => {
    const src = ler('module/apps/level-up.mjs');
    assert.ok(
        hasNorm(
            src,
            "window: { title: `${actor.name}: nível ${from} → ${to}`, icon: 'fa-solid fa-stairs' }, position: { width: 460 }"
        ),
        'janela de 460 px'
    );
});
test('CSS: a lista de níveis rola dentro da janela', () => {
    const css = ler('styles/night-assassins.css');
    const bloco = css.slice(
        css.indexOf('.nas-level-list {'),
        css.indexOf('}', css.indexOf('.nas-level-list {'))
    );
    assert.match(bloco, /max-height:\s*52vh/);
    assert.match(bloco, /overflow-y:\s*auto/);
});
test('catálogo de Respiração segue com nome de Forma sem o texto de ficha', () => {
    assert.ok(BREATHINGS.length > 0);
    assert.equal(log.warns.length, 0);
});

test('custoNoResumo troca só o custo da técnica pelo custo com desconto', () => {
    assert.equal(custoNoResumo('Imune até o próximo turno. 3 PDR.', 3, 2), 'Imune até o próximo turno. 2 PDR.');
    assert.equal(custoNoResumo('Custo: 3 PDR. Causa 3d6.', 3, 2), 'Custo: 2 PDR. Causa 3d6.');
    assert.equal(custoNoResumo('10 PDR e 1 Exaustão.', 10, 8), '8 PDR e 1 Exaustão.');
    // Valores que não são o custo ficam como na ficha.
    assert.equal(custoNoResumo('Recupera 3 PDR e pode gastar 3 PDR.', 3, 2), 'Recupera 3 PDR e pode gastar 3 PDR.');
    assert.equal(custoNoResumo('Efeito. 13 PDR.', 3, 2), 'Efeito. 13 PDR.');
    assert.equal(custoNoResumo('Efeito. 3 PDR.', 3, 3), 'Efeito. 3 PDR.');
    assert.equal(custoNoResumo('', 3, 2), '');
});
