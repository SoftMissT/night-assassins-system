/**
 * Pendências da Criação do Oni e Subir de Nível (entregáveis a–e):
 * - (a) Passiva da Origem com descrição e prévia de PDV/PDK iniciais antes de confirmar.
 * - (b) Botão Cancelar que fecha sem gravar nada.
 * - (c) Escolha opcional de Kekkijutsu inicial do compêndio `night-assassins.kekkijutsus` (escalas Minion / Oni Comum).
 * - (d) Regras de Minion e Exterminador Corrompido na criação.
 * - (e) Ao subir de nível no Oni, PDV atual acompanha o máximo (mesma regra do Slayer em module/apps/level-up.mjs).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeActor, reset } from './helpers/foundry-stubs.mjs';
import { hasNorm } from './helpers/norm.mjs';
import {
    MINION_MAX_LEVEL,
    MINION_PACKAGES,
    MINION_TIERS,
    defaultAssignment,
    filterInitialKekkijutsus,
    kekkijutsuCreationEligibility,
    minionMaxResources,
    oniCreationPreview,
    oniCreationUpdate,
} from '../module/core/oni-creation.mjs';
import { oniLevelUpPlan } from '../module/core/oni-levels.mjs';
import { ONI_ORIGINS, oniMaxResources, oniRollDerived } from '../module/core/oni.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { OniCreationApp } = await import('../module/apps/oni-creation.mjs');
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');

const applyCreation = OniCreationApp.DEFAULT_OPTIONS.actions.apply;
const cancelCreation = OniCreationApp.DEFAULT_OPTIONS.actions.cancel;
const levelUpAction = OniSheet.DEFAULT_OPTIONS.actions.levelUp;

function makeOniActor(overrides = {}) {
    const actor = makeActor({ name: 'Oni Teste' });
    actor.type = 'oni';
    actor.isOwner = true;
    const createdItems = [];
    actor.createEmbeddedDocuments = async (embeddedName, data) => {
        createdItems.push({ embeddedName, data });
        return data;
    };
    actor.createdItems = createdItems;
    actor.system = {
        originId: 'oni_comum',
        level: 1,
        specializationId: '',
        fallLevel: 0,
        formerPdrMax: 0,
        pdvRolls: {},
        attributes: { vit: 0, dex: 0, for: 0, car: 0, fdv: 0, int: 0, sab: 0 },
        derived: oniRollDerived({ vit: 4, dex: 3, for: 2, car: 2, fdv: 1, int: 1, sab: 1 }, 0),
        resources: {
            pdv: { value: 22, max: 22, bonus: 0 },
            pdk: { value: 11, max: 11, bonus: 0 },
        },
        ...overrides,
    };
    return actor;
}

test('(a) Criação do Oni mostra descrição da passiva da Origem e prévia de PDV/PDK iniciais', async () => {
    reset();
    // Fonte: Origens Oni.md L220-233 (Oni Comum: PDV 18 + VIT, PDK 8 + FDV × 3, Passiva Regeneração Sombria)
    // Fonte: Progressão dos Onis 1-20 calculo real.md L71-76 (Nível 1: PDV/PDK Máximo = da Origem)
    const actor = makeOniActor({ originId: 'oni_comum' });
    const app = new OniCreationApp(actor);
    app.draft.originId = 'oni_comum';
    app.draft.assigned = defaultAssignment(); // vit: 4, fdv: 1
    app.draft.bonus = ['vit', 'fdv', 'car']; // vit -> 5, fdv -> 2

    const ctx = await app._prepareContext();
    assert.equal(ctx.origin.passive, 'Regeneração Sombria');
    assert.ok(ctx.origin.passiveHtml.includes('2 PDV'), 'descrição da passiva da Origem renderizada');
    assert.equal(ctx.preview.valid, true);
    assert.equal(ctx.preview.pdv, 18 + 5, 'PDV inicial = 18 + VIT(5) = 23');
    assert.equal(ctx.preview.pdk, 8 + 2 * 3, 'PDK inicial = 8 + FDV(2) × 3 = 14');

    const tpl = readFileSync(join(ROOT, 'templates/apps/oni-creation.hbs'), 'utf8');
    assert.ok(hasNorm(tpl, '{{{origin.passiveHtml}}}'), 'template exibe HTML da passiva');
    assert.ok(hasNorm(tpl, '{{preview.pdv}}') && hasNorm(tpl, '{{preview.pdk}}'), 'template exibe prévia de PDV/PDK');
});

test('(b) Botão Cancelar fecha a janela sem gravar nada nem criar itens', async () => {
    reset();
    const actor = makeOniActor();
    const app = new OniCreationApp(actor);
    let closed = false;
    app.close = async () => {
        closed = true;
    };

    await cancelCreation.call(app);
    assert.equal(closed, true, 'janela fechou');
    assert.equal(actor.updates.length, 0, 'nenhum update no ator');
    assert.equal(actor.createdItems.length, 0, 'nenhum item criado');

    const tpl = readFileSync(join(ROOT, 'templates/apps/oni-creation.hbs'), 'utf8');
    assert.ok(hasNorm(tpl, 'data-action="cancel"'), 'botão Cancelar presente no template');
});

test('(c) Kekkijutsu inicial: filtro do compêndio (Minion / Oni Comum), elegibilidade e criação do Item ao confirmar', async () => {
    reset();
    // Fonte: Progressão dos Onis 1-20 calculo real.md L184-186 (Nível 1 sem Kekkijutsu, salvo Origem) e L218/236 (Nível 3: Primeiro Kekkijutsu)
    // Fonte: Origens Oni.md L183 (Adepto das Trevas: começa com um Kekkijutsu já no Nível 1)
    // Fonte: Guia de Criação de Kekkijutsu do Mestre.md §18-19 (escalas Minion e Oni Comum)
    assert.equal(kekkijutsuCreationEligibility({ creationType: 'oni', originId: 'oni_comum', level: 1 }).grantsInitial, false);
    assert.equal(kekkijutsuCreationEligibility({ creationType: 'oni', originId: 'adepto_das_trevas', level: 1 }).grantsInitial, true);
    assert.equal(kekkijutsuCreationEligibility({ creationType: 'oni', originId: 'oni_comum', level: 3 }).grantsInitial, true);
    assert.equal(kekkijutsuCreationEligibility({ creationType: 'minion', originId: 'oni_comum', level: 2 }).grantsInitial, false);

    const fakeDocs = [
        { id: 'k1', name: 'Corte Raso', type: 'kekkijutsu', system: { escala: 'minion', cost: 2 }, toObject: () => ({ _id: 'k1', name: 'Corte Raso', type: 'kekkijutsu', system: { escala: 'minion', cost: 2 } }) },
        { id: 'k2', name: 'Garra Sangrenta', type: 'kekkijutsu', system: { escala: 'oni_comum', cost: 4 }, toObject: () => ({ _id: 'k2', name: 'Garra Sangrenta', type: 'kekkijutsu', system: { escala: 'oni_comum', cost: 4 } }) },
        { id: 'k3', name: 'Domínio Supremo', type: 'kekkijutsu', system: { escala: 'lua_superior', cost: 20 }, toObject: () => ({ _id: 'k3', name: 'Domínio Supremo', type: 'kekkijutsu', system: { escala: 'lua_superior', cost: 20 } }) },
    ];
    assert.deepEqual(filterInitialKekkijutsus(fakeDocs).map((d) => d.id), ['k1', 'k2'], 'filtra apenas minion e oni_comum');

    const prevPacks = game.packs;
    game.packs = new Map([
        ['night-assassins.kekkijutsus', { getDocuments: async () => fakeDocs }],
    ]);
    try {
        const actor = makeOniActor();
        const app = new OniCreationApp(actor);
        app.close = async () => {};
        app.draft.originId = 'adepto_das_trevas';
        app.draft.level = 1;
        app.draft.assigned = defaultAssignment();
        app.draft.bonus = ['car', 'fdv', 'sab'];
        app.draft.kekkijutsuId = 'k2';

        const ctx = await app._prepareContext();
        assert.deepEqual(ctx.kekkijutsus.map((k) => k.id), ['k1', 'k2']);

        await applyCreation.call(app);
        assert.equal(actor.createdItems.length, 1, 'Item Kekkijutsu criado no Oni ao confirmar');
        assert.equal(actor.createdItems[0].embeddedName, 'Item');
        assert.equal(actor.createdItems[0].data[0].name, 'Garra Sangrenta');
        assert.equal('_id' in actor.createdItems[0].data[0], false, 'remove _id do compêndio ao embutir');
    } finally {
        game.packs = prevPacks;
    }
});

test('(d1) Exterminador Corrompido: valida Nível de Queda e PDR Máximo Anterior e calcula prévia/update pela fonte', () => {
    // Fonte: Origens/Exterminador Corrompido.md L17-20
    // PDV: 30 + (VIT × 3) + (10 × Nível do Personagem no momento da Queda)
    // PDK: PDR Máximo anterior + (Nível no momento da Queda × 2) + (FDV × 3)
    const assigned = defaultAssignment(); // vit: 4, fdv: 1
    const bonus = ['vit', 'fdv', 'car']; // vit -> 5, fdv -> 2

    const invalid = oniCreationUpdate({
        creationType: 'oni',
        originId: 'exterminador_corrompido',
        level: 1,
        assigned,
        bonus,
        fallLevel: 0,
        formerPdrMax: 10,
    });
    assert.equal(invalid.ok, false, 'Nível de Queda 0 é recusado');

    const preview = oniCreationPreview({
        creationType: 'oni',
        originId: 'exterminador_corrompido',
        level: 1,
        assigned,
        bonus,
        fallLevel: 6,
        formerPdrMax: 18,
    });
    assert.equal(preview.valid, true);
    assert.equal(preview.pdv, 30 + 5 * 3 + 10 * 6, 'PDV = 30 + 15 + 60 = 105');
    assert.equal(preview.pdk, 18 + 6 * 2 + 2 * 3, 'PDK = 18 + 12 + 6 = 36');

    const res = oniCreationUpdate({
        creationType: 'oni',
        originId: 'exterminador_corrompido',
        level: 1,
        assigned,
        bonus,
        fallLevel: 6,
        formerPdrMax: 18,
    });
    assert.equal(res.ok, true);
    assert.equal(res.update['system.fallLevel'], 6);
    assert.equal(res.update['system.formerPdrMax'], 18);
});

test('(d2) Minion Oni: pacotes de atributos, nível 1-6, fórmulas de PDV/PDK de Cena e gravação via bônus', () => {
    // Fonte: Guia de Criação Rápida Minions Onis.md
    // L89-97: Mínimo Nível 1, Máximo Nível 6
    // L105-210: 6 pacotes de atributos (Bruto, Rápido, Resistente, Tóxico, Técnico, Intimidador)
    // L221-260: PDV = (8|12|16) + Nível + VIT; PDK de Cena = (2|4|6) + FDV
    assert.equal(MINION_MAX_LEVEL, 6);
    assert.deepEqual(Object.keys(MINION_TIERS), ['fraco', 'comum', 'forte']);
    assert.deepEqual(Object.keys(MINION_PACKAGES), ['bruto', 'rapido', 'resistente', 'toxico', 'tecnico', 'intimidador']);

    // Exemplo do §12: Minion Fraco, Nível 1, Pacote Rápido (VIT 1, FDV 2) -> PDV 10, PDK 4
    const ex1 = minionMaxResources({ tier: 'fraco', level: 1, attributes: MINION_PACKAGES.rapido.attributes });
    assert.deepEqual(ex1, { pdv: 10, pdk: 4 });

    // Exemplo do §13: Minion Comum, Nível 5, Pacote Bruto (VIT 3, FDV 2) -> PDV 20, PDK 6
    const ex2 = minionMaxResources({ tier: 'comum', level: 5, attributes: MINION_PACKAGES.bruto.attributes });
    assert.deepEqual(ex2, { pdv: 20, pdk: 6 });

    const tooHigh = oniCreationUpdate({
        creationType: 'minion',
        originId: 'oni_comum',
        level: 7,
        minionTier: 'comum',
        minionPackage: 'bruto',
    });
    assert.equal(tooHigh.ok, false, 'Minion acima do nível 6 é recusado');

    const res = oniCreationUpdate({
        creationType: 'minion',
        originId: 'oni_comum',
        level: 5,
        minionTier: 'comum',
        minionPackage: 'bruto',
        minionAttack: 'pancada',
        minionTrait: 'Titan Empurrão Bruto',
        minionWeakness: 'Obedece ordens sem pensar',
    });
    assert.equal(res.ok, true);
    assert.equal(res.update['system.level'], 5);
    assert.equal(res.update['system.attributes.for'], 4);
    assert.equal(res.update['system.attributes.vit'], 3);
    // Verifica que base + bonus bate exatamente com o PDV/PDK de Minion no OniData
    const base = oniMaxResources({
        level: 5,
        origin: 'oni_comum',
        attributes: MINION_PACKAGES.bruto.attributes,
        pdvRolls: {},
    });
    assert.equal(base.pdv + res.update['system.resources.pdv.bonus'], 20, 'PDV final do Minion = 20');
    assert.equal(base.pdk + res.update['system.resources.pdk.bonus'], 6, 'PDK de Cena final do Minion = 6');
    assert.match(res.update['system.notes'], /\[Minion Oni\] Minion Comum · Pacote Bruto/);
});

test('(e) Subir de nível no Oni: PDV atual acompanha o máximo pela mesma regra do Slayer (mantém dano recebido)', async () => {
    reset();
    // Regra de referência: module/apps/level-up.mjs L3, L147-155
    // Fonte Oni: Progressão dos Onis 1-20 calculo real.md (nível 12 -> 13 ganha +30 + VIT de PDV e +12 de PDK)
    const attrs = { vit: 4, dex: 3, for: 2, car: 2, fdv: 1, int: 1, sab: 1 };
    const pdvRolls = { 2: 3, 3: 2, 4: 4, 5: 5, 6: 3, 7: 5, 8: 6, 9: 4, 10: 7, 11: 8, 12: 6 };
    const before = oniMaxResources({ level: 12, origin: 'oni_comum', attributes: attrs, pdvRolls });
    const after = oniMaxResources({ level: 13, origin: 'oni_comum', attributes: attrs, pdvRolls });
    assert.equal(after.pdv - before.pdv, 30 + 4, 'ganho de PDV no nível 13 = 30 + VIT');
    assert.equal(after.pdk - before.pdk, 12, 'ganho de PDK no nível 13 = 12');

    // Oni com 10 de dano tomado antes de subir de nível
    const actor = makeOniActor({
        level: 12,
        originId: 'oni_comum',
        attributes: attrs,
        pdvRolls,
        resources: {
            pdv: { value: before.pdv - 10, max: before.pdv, bonus: 0 },
            pdk: { value: before.pdk - 3, max: before.pdk, bonus: 0 },
        },
    });
    const plan = oniLevelUpPlan(actor.system);
    assert.equal(plan.ok, true);
    assert.equal(plan.dPdv, 34);
    assert.equal(plan.update['system.level'], 13);
    assert.equal(plan.update['system.resources.pdv.value'], before.pdv - 10 + 34, 'mantém os 10 de dano');
    assert.equal(plan.update['system.resources.pdk.value'], before.pdk - 3 + 12, 'PDK atual acompanha o ganho');

    // Via handler _onLevelUp da ficha (com cadeado destravado)
    const sheet = Object.assign(Object.create(OniSheet.prototype), {
        document: actor,
        isEditable: true,
        _unlocked: true,
    });
    await levelUpAction.call(sheet);
    assert.equal(actor.updates.length, 1);
    assert.equal(actor.updates[0]['system.resources.pdv.value'], before.pdv - 10 + 34);
});
