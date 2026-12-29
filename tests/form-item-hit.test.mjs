/**
 * Forma tipada (Item) com a regra de acerto de 2026-12-27: acerto do catálogo rola antes e o dano sai pelo botão do
 * cartão; teste do alvo e gatilho sem rolagem de acerto rolam só o dano, direto, como antes. Fixtures reais de
 * src-packs/formas (somente leitura).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    clickCard,
    lastChatButtonDataset,
    log,
    makeActor,
    nextRolls,
    reset,
} from './helpers/foundry-stubs.mjs';
import { ITEMS_43, item43 } from './helpers/formas-43.mjs';
const { useFormItem } = await import('../module/apps/form-item-use.mjs');
const { registerCombatAutomation } = await import('../module/apps/combat-actions.mjs');
// O botão "Dano da Forma" do cartão só existe com os listeners registrados.
registerCombatAutomation();
/** Item do snapshot das 43 Respirações pelo nome do arquivo antigo (`<_id>.json`). */
const itemDe = (arquivo) => {
    const j = item43(arquivo.replace(/\.json$/, ''));
    assert.ok(j, `sem Item ${arquivo} no snapshot`);
    return {
        id: j._id,
        name: j.name,
        type: j.type,
        system: j.system,
    };
};
const atorDe = (breathing) =>
    makeActor({
        system: {
            level: 20,
            derived: {
                breathingLevel: 4,
                breathing: {
                    key: breathing,
                },
                attributes: {
                    vit: 2,
                    dex: 2,
                    for: 3,
                    car: 1,
                    fdv: 4,
                    int: 1,
                    sab: 1,
                },
            },
            resources: {
                pdr: {
                    value: 50,
                    max: 50,
                },
                pdv: {
                    value: 50,
                    max: 50,
                },
            },
        },
    });
const rolagensDeAcerto = () => log.rolls.filter((f) => f.startsWith('1d20'));
/** Cartão da própria Forma (o dano direto posta outro cartão depois dele). */
const cartaoDaForma = () => log.cards.findLast((c) => c.includes('nas-chat-card--form'));
test('Item com acerto do catálogo e dano: rola o acerto antes; o dano sai só pelo botão do cartão', async () => {
    reset();
    nextRolls({
        total: 15,
        natural: 14,
    });
    const it = itemDe('0996e9644f89e95a.json'); // 1ª Forma - Fluxo de Neve: roll "acerto", dano 2d4
    const plan = await useFormItem(atorDe(it.system.breathing), it, {
        level: 1,
    });
    assert.ok(plan, 'o nível resolve');
    assert.deepEqual(log.errors, []);
    assert.equal(rolagensDeAcerto().length, 1, 'um acerto antes do cartão');
    assert.match(
        cartaoDaForma(),
        /confirme o acerto antes do dano/,
        'com dano, o cartão pede a conferência do acerto'
    );
    assert.equal(log.rolls.length, 1, 'antes do botão não rola o dano');
    const cartao = cartaoDaForma();
    assert.match(cartao, /Acerto:<\/strong> 15 \(d20 14\)/, 'cartão mostra o acerto');
    assert.match(cartao, /data-nas-form-damage=/, 'cartão tem o botão de dano');
    await clickCard('[data-nas-form-damage]', lastChatButtonDataset('data-nas-form-damage'));
    assert.ok(
        log.rolls.some((f) => /2d4/.test(f)),
        `o botão rola o dano 2d4 (rolou: ${log.rolls.join(' | ')})`
    );
});
test('Item com teste do alvo (roll "teste-alvo"): não rola acerto, e o dano sai direto como antes', async () => {
    reset();
    const it = itemDe('39df8aa8ee20a2a2.json'); // 6ª Forma - Impacto Luminoso (1º Uso): teste do alvo, dano
    const plan = await useFormItem(atorDe(it.system.breathing), it, {
        level: 1,
    });
    assert.ok(plan, 'o nível resolve');
    assert.equal(rolagensDeAcerto().length, 0, 'teste do alvo não rola acerto');
    assert.doesNotMatch(cartaoDaForma(), /data-nas-form-damage=/, 'sem botão: o dano já saiu');
    assert.ok(log.rolls.length > 0, 'o dano rolou direto');
});
test('Item de gatilho (contra-ataque, roll "nenhum"): sem rolagem de acerto; cartão com uma linha de efeito', async () => {
    reset();
    const it = itemDe('12de4ffccf279e23.json'); // 9ª Forma - Ilusão de Granizo: buff + réplica ao explodir
    const plan = await useFormItem(atorDe(it.system.breathing), it, {
        level: 1,
    });
    assert.ok(plan, 'o nível resolve');
    assert.equal(rolagensDeAcerto().length, 0, 'gatilho sem acerto próprio');
    assert.ok(
        log.rolls.some((f) => /2d6/.test(f)),
        `a réplica rola 2d6 direto (rolou: ${log.rolls.join(' | ')})`
    );
    const cartao = cartaoDaForma();
    assert.match(cartao, /nas-effect/, 'cartão tem a linha de efeito');
    assert.match(
        cartao,
        /Recebe \+2 em Esquiva\./,
        'a linha de efeito é a primeira frase do nível'
    );
    assert.doesNotMatch(cartao, /A réplica causa/, 'o texto inteiro do nível não vai para o chat');
});
test('Item: o acerto usa o melhor entre FOR e DEX, como o catálogo (formHitFormula), sem atributo fixo', async () => {
    reset();
    nextRolls({
        total: 12,
        natural: 11,
    });
    const it = itemDe('0996e9644f89e95a.json');
    const ator = atorDe(it.system.breathing);
    ator.system.derived.attributes.dex = 5; // DEX acima de FOR (3)
    await useFormItem(ator, it, {
        level: 1,
    });
    // +2 é o bônus de acerto do próprio nível 1 de Fluxo de Neve (attack.bonus), somado ao canal de Acerto (0).
    assert.equal(rolagensDeAcerto()[0], '1d20 + 5 + 2');
});
/** Item tipado pelo catalogId (somente leitura do snapshot das 43 Respirações). */
const itemPorCatalogo = (catalogId) => {
    const j = ITEMS_43.find((d) => d.system?.catalogId === catalogId);
    if (j)
        return {
            id: j._id,
            name: j.name,
            type: j.type,
            system: j.system,
        };
    throw new Error(`sem Item tipado ${catalogId}`);
};
test('Item de Ataque sem dano (areia_01 N1): a regra do catálogo rola o acerto; cartão com o acerto, sem botão de dano', async () => {
    reset();
    nextRolls({
        total: 13,
        natural: 12,
    });
    const it = itemPorCatalogo('areia_01');
    const plan = await useFormItem(atorDe(it.system.breathing), it, {
        level: 1,
    });
    assert.ok(plan, 'o nível resolve');
    assert.deepEqual(log.errors, []);
    assert.equal(rolagensDeAcerto().length, 1, 'rola o acerto da Forma de Ataque');
    assert.match(cartaoDaForma(), /Acerto:<\/strong> 13 \(d20 12\)/);
    assert.doesNotMatch(cartaoDaForma(), /data-nas-form-damage=/, 'sem dano, sem botão de dano');
    assert.ok(it.system.maneuver?.label, 'a Forma tem Tipo de Manobra');
    assert.ok(
        cartaoDaForma().includes(`· ${it.system.maneuver.label}`),
        'o cartão mostra o Tipo de Manobra'
    );
});
test('Item de Ataque sem dano com bônus da própria Forma (besta_08 N2): o acerto soma o bônus do plano', async () => {
    reset();
    nextRolls({
        total: 15,
        natural: 14,
    });
    const it = itemPorCatalogo('besta_08');
    const ator = atorDe(it.system.breathing);
    await useFormItem(ator, it, {
        level: 2,
    });
    assert.equal(
        rolagensDeAcerto().length,
        1,
        'rola o acerto do N2 (o FDV acrescentado é da rolagem de Acerto)'
    );
    // Termo do Acerto/bônus zero some da fórmula (sem "+ 0"); com bônus, aparece como segundo termo.
    assert.match(log.rolls[0], /^1d20 \+ \d+( \+ \d+)?$/);
});
