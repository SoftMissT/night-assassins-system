import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

function installFoundryMock() {
    class BaseItemSheetV2 {
        constructor(options = {}) {
            this.document = options.document;
            this.isEditable = false;
        }
        async _prepareContext() {
            return {};
        }
    }
    const fieldsProxy = new Proxy(
        {},
        {
            get: () =>
                class {
                    constructor(opts = {}) {
                        this.opts = opts;
                    }
                },
        }
    );
    globalThis.foundry = {
        abstract: {
            TypeDataModel: class {},
        },
        data: {
            fields: fieldsProxy,
        },
        applications: {
            api: {
                HandlebarsApplicationMixin: (Base) => class extends Base {},
            },
            sheets: {
                ItemSheetV2: BaseItemSheetV2,
            },
            ux: {
                TextEditor: {
                    implementation: {
                        enrichHTML: async (text) => text,
                    },
                },
            },
        },
    };
}

installFoundryMock();
const { NasItemSheet } = await import('../module/sheets/item-sheet.mjs');

describe('NasItemSheet para Formas, Passivas e Combos', () => {
    test('expõe os 4 níveis, custo PDR, dano e nota para uma Forma real (agua_01)', async () => {
        const agua01 = readJson('src-packs/formas/61af2fbe0cc5124f.json');
        const sheet = new NasItemSheet({ document: agua01 });
        const ctx = await sheet._prepareContext({});

        assert.equal(ctx.isFormData, true);
        assert.equal(ctx.isForm, true);
        assert.equal(ctx.hasFormDetails, true);
        assert.equal(ctx.formLevels.length, 4);

        assert.equal(ctx.formLevels[0].level, 1);
        assert.equal(ctx.formLevels[0].cost, '1 PDR');
        assert.match(ctx.formLevels[0].damage, /1d6/);
        assert.match(ctx.formLevels[0].summary, /Nível 1/);

        assert.equal(ctx.formLevels[1].cost, '2 PDR');
        assert.match(ctx.formLevels[1].damage, /2d6/);
        assert.equal(ctx.formLevels[2].cost, '3 PDR');
        assert.match(ctx.formLevels[2].damage, /3d6/);
        assert.equal(ctx.formLevels[3].cost, '3 PDR');
        assert.match(ctx.formLevels[3].damage, /4d6/);
    });

    test('marca lacuna intencional e formata custo variável, teste e status', async () => {
        const fakeForm = {
            name: 'Forma Teste',
            type: 'form',
            img: '',
            system: {
                breathing: 'vento',
                maneuver: { label: 'Ataque', mode: 'one', keys: ['ataque'] },
                requiredBreathingLevel: 2,
                niveisSaoQuantidade: false,
                note: 'Descrição geral da forma.',
                unresolved: [],
                levels: [
                    {
                        level: 1,
                        gap: 'intencional',
                        mechanic: null,
                        cost: { pdr: null, pdrVariable: null, extras: [], upkeep: null, pdv: null },
                        damage: [],
                        test: null,
                        apply: [],
                        buff: [],
                        resource: [],
                        note: '',
                        unresolved: [],
                    },
                    {
                        level: 2,
                        gap: '',
                        mechanic: 'ataque-teste-alvo',
                        cost: {
                            pdr: null,
                            pdrVariable: { min: 1, max: 4, maxAttr: '', maxMult: 0 },
                            extras: [],
                            upkeep: null,
                            pdv: null,
                        },
                        damage: [{ dice: '2d8', flat: 0, attrs: ['DEX'], type: 'Cortante', scope: 'alvo' }],
                        test: { attr: 'VIT', cd: { base: 10, attrs: ['DEX'], levelHalf: true }, onSuccess: 'metade' },
                        apply: [{ status: 'sangramento', dice: '1d4', flat: 0 }],
                        buff: [],
                        resource: [],
                        note: 'Causa corte profundo.',
                        unresolved: [],
                    },
                ],
            },
        };

        const sheet = new NasItemSheet({ document: fakeForm });
        const ctx = await sheet._prepareContext({});

        assert.equal(ctx.formLevels[0].isGap, true);
        assert.equal(ctx.formLevels[0].cost, '—');

        assert.equal(ctx.formLevels[1].isGap, false);
        assert.equal(ctx.formLevels[1].cost, '1–4 PDR');
        assert.match(ctx.formLevels[1].damage, /2d8 \+DEX Cortante/);
        assert.match(ctx.formLevels[1].tests, /VIT CD 10 \+ DEX \+ ½ Nível \(½ no sucesso\)/);
        assert.match(ctx.formLevels[1].statuses, /sangramento \(1d4\)/);
        assert.equal(ctx.formNoteHTML, 'Descrição geral da forma.');
    });

    test('expõe efeitos e estados de breathing-passive', async () => {
        const passive = readJson('src-packs/formas/09640e246ecad99a.json');
        const sheet = new NasItemSheet({ document: passive });
        const ctx = await sheet._prepareContext({});

        assert.equal(ctx.isFormData, true);
        assert.equal(ctx.isForm, false);
        assert.equal(ctx.hasFormDetails, true);
        assert.ok(ctx.passiveEffects.length >= 1);
        assert.match(ctx.passiveEffects[0].name, /Instinto Nebuloso/);
        assert.match(ctx.passiveEffects[0].note, /acerto \+2/);
    });

    test('expõe passos e níveis de form-combo (Fluxo - Dezembro)', async () => {
        const combo = readJson('src-packs/formas/07b1af90e2ca315e.json');
        const sheet = new NasItemSheet({ document: combo });
        const ctx = await sheet._prepareContext({});

        assert.equal(ctx.isFormData, true);
        assert.equal(ctx.isFormCombo, true);
        assert.equal(ctx.hasFormDetails, true);
        assert.equal(ctx.comboSteps.length, 1);
        assert.equal(ctx.comboSteps[0].form, 'nevasca.4');
        assert.equal(ctx.formLevels.length, 4);
        assert.equal(ctx.formLevels[0].cost, '2 Cristais');
        assert.match(ctx.formLevels[0].damage, /2d6 Congelante em área/);
    });

    test('template item-sheet.hbs renderiza níveis, passivas, combos e condiciona aviso de catálogo', () => {
        const hbs = fs.readFileSync(path.join(ROOT, 'templates/item/item-sheet.hbs'), 'utf8');
        assert.ok(hbs.includes('{{#if formLevels.length}}'));
        assert.ok(hbs.includes('{{#if passiveEffects.length}}'));
        assert.ok(hbs.includes('{{#if comboSteps.length}}'));
        assert.ok(hbs.includes('{{#unless hasFormDetails}}'));
    });
});
