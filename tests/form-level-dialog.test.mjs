/**
 * Callbacks do diálogo "Executar: <Forma>" (askFormItemLevel). Regressão de 2026-12-27: Cancelar devolvia `null`, que o
 * DialogV2 troca pela string `'cancel'`; a ficha passava isso a useFormItem, que caía no nível 1 e gastava a manobra.
 * O stub do DialogV2 não roda callbacks, então o teste captura as opções e chama o botão à mão.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
const { DialogV2 } = foundry.applications.api;
let ultimasOpcoes = null;
let respostaDoBotao = null;
DialogV2.wait = async (opts) => {
    ultimasOpcoes = opts;
    const botao = opts.buttons.find((b) => b.action === respostaDoBotao.action);
    return botao.callback(null, {
        form: {
            elements: respostaDoBotao.elements,
        },
    });
};
const { askFormItemLevel } = await import('../module/apps/form-item-use.mjs');
const FORMAS_DIR = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const ONDULACAO = readdirSync(FORMAS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(FORMAS_DIR, f), 'utf8')))
    .find((i) => i.name === '4º Estilo - Ondulação da Chama Fluorescente - Proteção de Aliados');
const ator = (breathingLevel) =>
    makeActor({
        name: 'QA Chamas',
        system: {
            level: 20,
            resources: {
                pdr: {
                    value: 99,
                    max: 99,
                },
                pdv: {
                    value: 50,
                    max: 50,
                },
            },
            derived: {
                breathing: {
                    key: 'chamas',
                },
                breathingLevel,
            },
        },
    });
test('Cancelar devolve false (nunca a string "cancel" nem nível 1)', async () => {
    reset();
    respostaDoBotao = {
        action: 'cancel',
        elements: {},
    };
    const escolhido = await askFormItemLevel(ator(4), ONDULACAO);
    assert.equal(escolhido, false);
    assert.ok(
        ultimasOpcoes.buttons.some((b) => b.label === 'Cancelar'),
        'botão Cancelar presente'
    );
});
test('Executar com o nível 4 marcado devolve level 4, não o nível 1', async () => {
    reset();
    respostaDoBotao = {
        action: 'use',
        elements: {
            level: {
                value: '4',
            },
            manual: {
                value: '',
            },
        },
    };
    const escolhido = await askFormItemLevel(ator(4), ONDULACAO);
    assert.equal(escolhido.level, 4);
});
test('título e cabeçalho do diálogo sem texto interno ("forma tipada" e "chamas" cru)', async () => {
    reset();
    respostaDoBotao = {
        action: 'cancel',
        elements: {},
    };
    await askFormItemLevel(ator(4), ONDULACAO);
    assert.equal(
        ultimasOpcoes.window.title,
        'Executar: 4º Estilo - Ondulação da Chama Fluorescente - Proteção de Aliados'
    );
    assert.ok(!/tipada/i.test(ultimasOpcoes.window.title));
    assert.match(ultimasOpcoes.content, /Respiração das Chamas/);
    assert.ok(!/>chamas</.test(ultimasOpcoes.content));
});
test('sem nível escolhível, Executar avisa e devolve false (não executa o nível 1)', async () => {
    reset();
    respostaDoBotao = {
        action: 'use',
        elements: {},
    };
    const escolhido = await askFormItemLevel(ator(0), ONDULACAO);
    assert.equal(escolhido, false);
    assert.equal(log.warns.length, 1);
    assert.match(log.warns[0], /nenhum nível disponível/);
});
