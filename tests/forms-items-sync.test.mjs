/**
 * Formas e Kekkijutsu como Itens (fase 3): regra pura. Auto-adição idempotente sobre o pacote real, decisão de drop,
 * migração do array do Oni (idempotente, sem perda) e a ação gasta por uma Forma-Item.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    KEKKIJUTSU_IMG,
    breathingLevelsOf,
    buildFormsIndex,
    dropDecision,
    formItemIdentity,
    isUnlocked,
    itemActionSpec,
    kekkijutsuItemData,
    kekkijutsuMigrationPlan,
    kekkijutsuOrigins,
    planBreathingSync,
} from '../module/core/forms-items-sync.mjs';
import { COMBO_TYPE, FORM_TYPE, ITEM_TYPES, PASSIVE_TYPE } from '../module/core/forms-item.mjs';
import { actionsToSpend } from '../module/core/breathing.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'src-packs', 'formas');
const DOCS = readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')))
    .filter((d) => ITEM_TYPES.includes(d.type));
const keysOf = (docs) => [...new Set(docs.map((d) => d.system.breathing))];
const ofKey = (key) => DOCS.filter((d) => d.system.breathing === key);
const asItem = (src, id = src.name) => ({
    id,
    type: src.type,
    name: src.name,
    system: src.system,
});
describe('auto-adição de Formas (planBreathingSync)', () => {
    test('nível 4 e ator vazio: cada Respiração entra inteira, sem colisão de identidade', () => {
        for (const key of keysOf(DOCS)) {
            const sources = ofKey(key);
            const plan = planBreathingSync({
                sources,
                levels: {
                    [key]: 4,
                },
                existing: [],
            });
            const distinct = new Set(
                sources.map((d) => formItemIdentity(d.type, d.system, d.name))
            );
            assert.equal(
                plan.length,
                distinct.size,
                `${key}: Item do pacote que colide na identidade`
            );
        }
    });
    test('é idempotente: rodar de novo com os Itens já criados não cria nada', () => {
        for (const key of ['chamas', 'neve', 'nevoa', 'pedra', 'metal', 'sangue', 'magma']) {
            const sources = ofKey(key);
            if (!sources.length) continue;
            const first = planBreathingSync({
                sources,
                levels: {
                    [key]: 4,
                },
                existing: [],
            });
            const existing = first.map((s) => asItem(s));
            assert.deepEqual(
                planBreathingSync({
                    sources,
                    levels: {
                        [key]: 4,
                    },
                    existing,
                }),
                [],
                key
            );
        }
    });
    test('Forma com nível exigido acima do da Respiração não entra; passiva entra com nível 1', () => {
        const form = {
            type: FORM_TYPE,
            name: 'Alta',
            system: {
                breathing: 'chamas',
                itemKey: 'chamas.alta',
                requiredBreathingLevel: 3,
            },
        };
        const passive = {
            type: PASSIVE_TYPE,
            name: 'Calor',
            system: {
                breathing: 'chamas',
                order: 1,
            },
        };
        const plan = planBreathingSync({
            sources: [form, passive],
            levels: {
                chamas: 2,
            },
        });
        assert.deepEqual(
            plan.map((p) => p.name),
            ['Calor']
        );
    });
    test('Respiração sem nível (0) não libera nada; Respiração fora do mapa não libera nada', () => {
        const form = {
            type: FORM_TYPE,
            name: 'Baixa',
            system: {
                breathing: 'chamas',
                itemKey: 'chamas.baixa',
                requiredBreathingLevel: 1,
            },
        };
        assert.deepEqual(
            planBreathingSync({
                sources: [form],
                levels: {
                    chamas: 0,
                },
            }),
            []
        );
        assert.deepEqual(
            planBreathingSync({
                sources: [form],
                levels: {
                    neve: 4,
                },
            }),
            []
        );
    });
    test('combo só libera quando os passos conhecidos estão liberados', () => {
        const step = {
            type: FORM_TYPE,
            name: 'Passo',
            system: {
                breathing: 'neve',
                itemKey: 'neve.passo',
                requiredBreathingLevel: 3,
            },
        };
        const combo = {
            type: COMBO_TYPE,
            name: 'Par',
            system: {
                breathing: 'neve',
                order: 1,
                steps: [
                    {
                        form: 'neve.passo',
                    },
                ],
            },
        };
        assert.equal(
            isUnlocked(
                combo,
                {
                    neve: 2,
                },
                buildFormsIndex([step])
            ),
            false
        );
        assert.equal(
            isUnlocked(
                combo,
                {
                    neve: 3,
                },
                buildFormsIndex([step])
            ),
            true
        );
    });
    test('breathingLevelsOf: principal e secundária; a mesma chave nas duas vira uma', () => {
        const derived = {
            breathing: {
                key: 'chamas',
            },
            breathingLevel: 4,
            secondaryBreathing: {
                key: 'neve',
            },
            secondaryLevel: 2,
        };
        assert.deepEqual(breathingLevelsOf(derived), {
            chamas: 4,
            neve: 2,
        });
        assert.deepEqual(
            breathingLevelsOf({
                breathing: {
                    key: 'chamas',
                },
                breathingLevel: 1,
                secondaryBreathing: {
                    key: 'chamas',
                },
                secondaryLevel: 3,
            }),
            {
                chamas: 1,
            }
        );
        assert.deepEqual(breathingLevelsOf({}), {});
    });
});
describe('drop de Forma para a ficha (dropDecision)', () => {
    const levels = {
        chamas: 2,
        neve: 1,
    };
    const source = {
        type: FORM_TYPE,
        name: 'Esquentar',
        system: {
            breathing: 'chamas',
            itemKey: 'chamas.1',
            requiredBreathingLevel: 1,
        },
    };
    test('Respiração principal ou secundária entra', () => {
        assert.deepEqual(
            dropDecision(source, {
                levels,
            }),
            {
                ok: true,
            }
        );
        assert.deepEqual(
            dropDecision(
                {
                    ...source,
                    system: {
                        ...source.system,
                        breathing: 'neve',
                    },
                },
                {
                    levels,
                }
            ),
            {
                ok: true,
            }
        );
    });
    test('Respiração que a ficha não tem é recusada, com a chave', () => {
        const other = {
            ...source,
            system: {
                ...source.system,
                breathing: 'sangue',
            },
        };
        assert.deepEqual(
            dropDecision(other, {
                levels,
            }),
            {
                ok: false,
                reason: 'breathing',
                breathing: 'sangue',
            }
        );
    });
    test('duplicata já na ficha é ignorada, e a mesma Forma com outra Respiração não conta como duplicata', () => {
        const existing = [asItem(source)];
        assert.deepEqual(
            dropDecision(source, {
                levels,
                existing,
            }),
            {
                ok: false,
                reason: 'duplicata',
            }
        );
        const neve = {
            ...source,
            system: {
                ...source.system,
                breathing: 'neve',
            },
        };
        assert.deepEqual(
            dropDecision(neve, {
                levels,
                existing,
            }),
            {
                ok: true,
            }
        );
    });
    test('tipo que não é de Respiração é recusado', () => {
        assert.deepEqual(
            dropDecision(
                {
                    type: 'weapon',
                    name: 'X',
                    system: {},
                },
                {
                    levels,
                }
            ),
            {
                ok: false,
                reason: 'tipo',
            }
        );
    });
});
describe('Kekkijutsu do Oni: migração do array para Itens', () => {
    const arts = [
        {
            name: 'Lâmina',
            rank: 'C',
            cost: 2,
            action: 'Ataque',
            damage: '2d6 Cortante',
            effect: 'Corte longo',
        },
        {
            name: 'Névoa',
            rank: 'B',
            cost: 0,
            action: 'Especial',
            damage: '',
            effect: 'Cobre o campo',
        },
    ];
    const itemsFor = (plan) =>
        plan.create.map((data, i) => ({
            id: `k${i}`,
            type: 'kekkijutsu',
            flags: data.flags,
        }));
    test('primeira rodada cria um Item por arte e ainda não limpa o array', () => {
        const plan = kekkijutsuMigrationPlan(arts, []);
        assert.equal(plan.create.length, 2);
        assert.equal(plan.clear, false, 'sem Item criado, o array não pode sair');
    });
    test('depois de criados, a segunda rodada não cria nada de novo e pode limpar (idempotente)', () => {
        const first = kekkijutsuMigrationPlan(arts, []);
        const second = kekkijutsuMigrationPlan(arts, itemsFor(first));
        assert.deepEqual(second.create, []);
        assert.equal(second.clear, true);
        assert.deepEqual(
            kekkijutsuMigrationPlan(arts, itemsFor(first)).create,
            [],
            'rodar de novo não duplica'
        );
    });
    test('nenhum dado se perde: o Item guarda nome, rank, custo, ação, dano e o texto inteiro em detail', () => {
        const data = kekkijutsuItemData(arts[0], kekkijutsuOrigins(arts)[0]);
        assert.equal(data.type, 'kekkijutsu');
        assert.equal(data.img, KEKKIJUTSU_IMG);
        assert.equal(data.name, 'Lâmina');
        assert.deepEqual(
            {
                rank: data.system.rank,
                cost: data.system.cost,
                action: data.system.action,
                damage: data.system.damage,
                detail: data.system.detail,
            },
            {
                rank: 'C',
                cost: 2,
                action: 'Ataque',
                damage: '2d6 Cortante',
                detail: 'Corte longo',
            }
        );
    });
    test('origem por conteúdo: reordenar ou remover outra arte não gera Item duplicado', () => {
        const first = kekkijutsuMigrationPlan(arts, []);
        const items = itemsFor(first);
        const reordered = [arts[1], arts[0]];
        assert.deepEqual(kekkijutsuMigrationPlan(reordered, items).create, []);
    });
    test('artes idênticas contam duas vezes (ocorrência), e não se confundem', () => {
        const twin = [arts[0], arts[0]];
        const origins = kekkijutsuOrigins(twin);
        assert.notEqual(origins[0], origins[1]);
        assert.equal(kekkijutsuMigrationPlan(twin, []).create.length, 2);
    });
    test('entrada que não é objeto não gera Item e impede limpar o array inteiro', () => {
        const mixed = [arts[0], null, 'texto'];
        const plan = kekkijutsuMigrationPlan(mixed, []);
        assert.equal(plan.create.length, 1);
        const after = kekkijutsuMigrationPlan(mixed, itemsFor(plan));
        assert.equal(after.clear, false, 'com entrada inválida o array não é limpo');
    });
    test('lista vazia não cria nem limpa nada', () => {
        assert.deepEqual(kekkijutsuMigrationPlan([], []), {
            create: [],
            clear: false,
        });
        assert.deepEqual(kekkijutsuMigrationPlan(undefined, []), {
            create: [],
            clear: false,
        });
    });
});
describe('ação gasta por uma Forma-Item (maneuver)', () => {
    test('maneuver com acento vira as chaves sem acento que actionsToSpend lê', () => {
        const spec = itemActionSpec({
            label: 'Ataque',
            mode: 'one',
            keys: ['ataque'],
        });
        assert.deepEqual(actionsToSpend(spec, {}), ['ataque']);
        assert.equal(
            actionsToSpend(spec, {
                ataque: true,
            }),
            null,
            'sem ação livre não gasta'
        );
    });
    test('reação e sequência não são chaves da ficha: não gastam nada, como antes', () => {
        const spec = itemActionSpec({
            label: 'Reação',
            mode: 'one',
            keys: ['reação'],
        });
        assert.deepEqual(spec.keys, ['reacao']);
        assert.deepEqual(
            actionsToSpend(
                itemActionSpec({
                    label: 'Passiva',
                    keys: ['passiva'],
                }),
                {}
            ),
            []
        );
    });
    test('Item sem maneuver não gasta ação', () => {
        assert.deepEqual(actionsToSpend(itemActionSpec(undefined), {}), []);
    });
});
describe('remoção manual de Forma (removed)', () => {
    test('planBreathingSync não recria Formas já removidas manualmente', () => {
        const sources = [
            {
                type: FORM_TYPE,
                name: 'Esquentar',
                system: {
                    breathing: 'chamas',
                    itemKey: 'chamas.1',
                    requiredBreathingLevel: 1,
                },
            },
            {
                type: FORM_TYPE,
                name: 'Chama Alta',
                system: {
                    breathing: 'chamas',
                    itemKey: 'chamas.2',
                    requiredBreathingLevel: 1,
                },
            },
        ];
        const removed = [
            formItemIdentity(sources[0].type, sources[0].system, sources[0].name),
        ];
        const toCreate = planBreathingSync({
            sources,
            levels: {
                chamas: 1,
            },
            existing: [],
            removed,
        });
        assert.deepEqual(
            toCreate.map((s) => s.name),
            ['Chama Alta']
        );
    });
});
