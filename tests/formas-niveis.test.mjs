/**
 * Contrato do nível requerido (regra do operador): com Nível de Respiração N, o usuário usa os níveis 1..N da Forma,
 * menos os que a ficha marca "Não é possível utilizar", e a Forma só abre no primeiro nível com texto. Lê o snapshot
 * das 43 Respirações (tests/fixtures/formas-43.json), então roda sem as fichas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { levelAvailability, resolveLevel } from '../module/core/forms-exec.mjs';
import { ITEMS_43 } from './helpers/formas-43.mjs';
const FORMS = ITEMS_43.filter((d) => d.type === 'form');
const NUMBERS = [1, 2, 3, 4];
const firstOpen = (levels) => levels.find((l) => l.gap !== 'intencional')?.level;
const form = (breathing, name) => {
    const found = FORMS.filter((f) => f.system.breathing === breathing && f.name.includes(name));
    assert.equal(found.length, 1, `${breathing} ${name}`);
    return found[0].system;
};
const usable = (system, level, ctx) => levelAvailability(system, level, ctx).usable;
const REGRA = 'Regra escrita na ficha';
describe('Nível requerido nas 43 Respirações', () => {
    test('requiredBreathingLevel é o primeiro nível sem lacuna, e nenhuma modalidade abre antes dele', () => {
        assert.equal(new Set(FORMS.map((f) => f.system.breathing)).size, 43);
        for (const { name, system } of FORMS) {
            const where = `${system.breathing} ${name}`;
            assert.equal(system.requiredBreathingLevel, firstOpen(system.levels), where);
            for (const v of system.variants ?? [])
                assert.ok(
                    firstOpen(v.levels) >= system.requiredBreathingLevel,
                    `${where} / ${v.label}`
                );
        }
    });
    test('usável == nível <= Nível de Respiração, sem lacuna e com a Forma aberta (Formas e modalidades)', () => {
        for (const { name, system } of FORMS) {
            const blocks = [
                [undefined, system.levels],
                ...(system.variants ?? []).map((v, i) => [i, v.levels]),
            ];
            for (const [variant, levels] of blocks) {
                assert.equal(levels.length, 4, name);
                for (const breathingLevel of NUMBERS) {
                    for (const n of NUMBERS) {
                        // Níveis que são quantidade (Sementes Acopladas, niveisSaoQuantidade) não dependem do Nível de Respiração.
                        const expected =
                            (n <= breathingLevel || system.niveisSaoQuantidade === true) &&
                            levels[n - 1].gap !== 'intencional' &&
                            breathingLevel >= system.requiredBreathingLevel;
                        const got = levelAvailability(system, n, {
                            breathingLevel,
                            variant,
                        });
                        assert.equal(
                            got.usable,
                            expected,
                            `${system.breathing} ${name} v${variant} N${n} com Respiração ${breathingLevel}`
                        );
                        assert.equal(got.reasons.length > 0, !expected);
                    }
                }
            }
        }
    });
});
describe('Nível requerido: casos lidos nas fichas', () => {
    test('Raposa 8: Modalidade 1 no nível 1; Modalidade 2 só no nível 3', () => {
        const m1 = form('raposa', 'Vínculo Espiritual');
        const m2 = form('raposa', 'A Gumiho que Devorou Nove Corações');
        assert.equal(
            usable(m1, 1, {
                breathingLevel: 1,
            }),
            true
        );
        assert.equal(
            usable(m2, 1, {
                breathingLevel: 4,
            }),
            false
        );
        assert.equal(
            usable(m2, 2, {
                breathingLevel: 4,
            }),
            false
        );
        assert.equal(
            usable(m2, 3, {
                breathingLevel: 3,
            }),
            true
        );
    });
    test('Raposa 7: abre no nível 2; Modalidade 2 só no nível 3', () => {
        const m1 = form('raposa', 'Cauda do Profeta - Modalidade 1');
        const m2 = form('raposa', 'Cauda do Profeta - Modalidade 2');
        assert.equal(
            usable(m1, 1, {
                breathingLevel: 4,
            }),
            false
        );
        assert.equal(
            usable(m1, 2, {
                breathingLevel: 2,
            }),
            true
        );
        assert.equal(
            usable(m2, 2, {
                breathingLevel: 2,
            }),
            false
        );
        assert.equal(
            usable(m2, 3, {
                breathingLevel: 3,
            }),
            true
        );
    });
    test('Areia 5 e 8: "Requisito: Nível 2 de Respiração ou superior"', () => {
        for (const name of ['Ira do Deserto', 'Ampulheta do Caos']) {
            const s = form('areia', name);
            assert.equal(
                usable(s, 1, {
                    breathingLevel: 1,
                }),
                false
            );
            assert.equal(
                usable(s, 1, {
                    breathingLevel: 4,
                }),
                false
            );
            assert.equal(
                usable(s, 2, {
                    breathingLevel: 2,
                }),
                true
            );
        }
    });
    test('Sangue 7.2: nível 1 bloqueado (7º Pacto, "Não é possível utilizar"), mesmo com exceção', () => {
        const s = form('sangue', 'Colapso Circulatório');
        const r = levelAvailability(s, 1, {
            breathingLevel: 4,
            unlockedBy: REGRA,
        });
        assert.equal(r.usable, false);
        assert.match(r.reasons[0], /não é possível utilizar/);
        assert.equal(
            usable(s, 2, {
                breathingLevel: 2,
            }),
            true
        );
    });
});
describe('Nível requerido: motivos e exceção explícita', () => {
    const s = form('raposa', 'Cauda do Profeta - Modalidade 1');
    test('lista todos os motivos', () => {
        const r = levelAvailability(s, 3, {
            breathingLevel: 1,
        });
        assert.deepEqual(r.reasons, [
            'Nível de Respiração 1 não alcança o nível 3 da Forma',
            'a Forma exige Nível de Respiração 2 (atual: 1)',
        ]);
    });
    test('unlockedBy libera o nível acima e volta no resultado só quando foi necessário', () => {
        assert.deepEqual(
            levelAvailability(s, 3, {
                breathingLevel: 1,
                unlockedBy: REGRA,
            }),
            {
                usable: true,
                reasons: [],
                unlockedBy: REGRA,
            }
        );
        assert.equal(
            levelAvailability(s, 3, {
                breathingLevel: 3,
                unlockedBy: REGRA,
            }).unlockedBy,
            ''
        );
        for (const unlockedBy of ['', '  ', true, null])
            assert.equal(
                usable(s, 3, {
                    breathingLevel: 1,
                    unlockedBy,
                }),
                false
            );
    });
    test('sem Nível de Respiração, nível ou modalidade inexistente: recusa', () => {
        assert.match(levelAvailability(s, 2, {}).reasons[0], /sem o Nível de Respiração/);
        assert.equal(
            usable(s, 2, {
                unlockedBy: REGRA,
            }),
            false
        );
        assert.match(
            levelAvailability(s, 5, {
                breathingLevel: 4,
            }).reasons[0],
            /não existe/
        );
        assert.match(
            levelAvailability(s, 2, {
                breathingLevel: 4,
                variant: 9,
            }).reasons[0],
            /não existe/
        );
    });
    test('resolveLevel recusa o nível acima do Nível de Respiração; com 4, usa os menores', () => {
        const [, n2, n3] = s.levels;
        const recusa = resolveLevel(n3, {
            breathingLevel: 2,
        });
        assert.deepEqual(recusa, {
            ok: false,
            problems: ['Nível de Respiração 2 não alcança o nível 3 da Forma'],
            plan: null,
        });
        assert.notEqual(
            resolveLevel(n3, {
                breathingLevel: 2,
                unlockedBy: REGRA,
            }).plan,
            null
        );
        assert.notEqual(
            resolveLevel(n2, {
                breathingLevel: 4,
            }).plan,
            null
        );
        assert.equal(
            resolveLevel(s.levels[0], {
                breathingLevel: 4,
                unlockedBy: REGRA,
            }).plan,
            null
        );
    });
});
