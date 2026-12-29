// Fase 1 (uso e paleta): termos zero saem das fórmulas; toda janela DialogV2 do sistema usa nasDialog (classe nas-dialog).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testFormula } from '../module/core/checks.mjs';
import { damageFormula } from '../module/core/breathing.mjs';
import { nasDialog } from '../module/apps/rolls.mjs';
import './helpers/foundry-stubs.mjs'; // globais do Foundry antes de importar combat-actions.mjs
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
test('testFormula: atributo zero não entra na fórmula ("1d20", não "1d20 + 0")', () => {
    assert.equal(testFormula('normal', 0), '1d20');
    assert.equal(testFormula('normal', 0, 4), '1d20 + 4');
    assert.equal(testFormula('vantagem', 0, 0, '1d4'), '2d20kh1 + 1d4');
    assert.equal(testFormula('normal', 3), '1d20 + 3');
});
test('damageFormula: termo zero de atributo some do dano da Forma', () => {
    assert.equal(
        damageFormula('2d6 + FDV', {
            fdv: 0,
        }),
        '2d6'
    );
    assert.equal(
        damageFormula('2d6 + FDV', {
            fdv: 2,
        }),
        '2d6 + 2'
    );
    assert.equal(damageFormula('0 + 2d6', {}), '2d6');
    assert.equal(
        damageFormula('10 + 2d6', {}),
        '10 + 2d6',
        'número que começa com 0 ou 1 não é termo zero'
    );
    // Zero multiplicando não some: "4d6 + 0 * 2" continua igual a 4d6 (sem dobrar os dados).
    assert.equal(
        damageFormula('4d6 + FOR × 2', {
            for: 0,
        }),
        '4d6 + 0 * 2'
    );
    assert.equal(
        damageFormula('4d6 + FOR × 2', {
            for: 3,
        }),
        '4d6 + 3 * 2'
    );
});
test('Iniciativa: referências @derived viram números e o zero some ("1d20 + 3", não "+ 0 + 0")', async () => {
    const { resolvedInitiativeFormula } = await import('../module/apps/combat-actions.mjs');
    const actorZero = {
        system: {
            derived: {
                attributes: {
                    dex: 0,
                },
                bonuses: {
                    iniciativa: {
                        total: 0,
                    },
                },
            },
        },
    };
    const actorBonus = {
        system: {
            derived: {
                attributes: {
                    dex: 3,
                },
                bonuses: {
                    iniciativa: {
                        total: 2,
                    },
                },
            },
        },
    };
    const base = '1d20 + @derived.attributes.dex + @derived.bonuses.iniciativa.total';
    assert.equal(resolvedInitiativeFormula(base, actorZero), '1d20');
    assert.equal(resolvedInitiativeFormula(base, actorBonus), '1d20 + 3 + 2');
    assert.equal(
        resolvedInitiativeFormula('1d20 + @derived.attributes.dex', {
            system: {
                derived: {
                    attributes: {
                        dex: -2,
                    },
                },
            },
        }),
        '1d20 - 2'
    );
});
test('nasDialog: põe nas-dialog e preserva as classes do chamador', () => {
    assert.deepEqual(
        nasDialog({
            window: {
                title: 'x',
            },
        }).classes,
        ['nas-dialog']
    );
    assert.deepEqual(
        nasDialog({
            classes: ['naj-dialog'],
        }).classes,
        ['nas-dialog', 'naj-dialog']
    );
    assert.deepEqual(
        nasDialog({
            classes: ['nas-dialog', 'nas-levelup'],
        }).classes,
        ['nas-dialog', 'nas-levelup']
    );
    const o = {
        window: {
            title: 'y',
        },
        content: 'c',
    };
    assert.equal(nasDialog(o).window.title, 'y');
    assert.equal(nasDialog(o).content, 'c');
});
test('toda janela DialogV2 do sistema é criada com nasDialog (paleta da ficha)', () => {
    const offenders = [];
    const walk = (dir) => {
        for (const name of readdirSync(dir)) {
            const p = join(dir, name);
            if (statSync(p).isDirectory()) walk(p);
            else if (p.endsWith('.mjs')) {
                const src = readFileSync(p, 'utf8');
                const bad = [
                    ...src.matchAll(
                        /DialogV2\.(wait|confirm|prompt|input|query)\((?!\s*nasDialog\()/g
                    ),
                ];
                for (const m of bad)
                    offenders.push(
                        `${p.slice(ROOT.length + 1)}:${src.slice(0, m.index).split('\n').length}`
                    );
            }
        }
    };
    walk(join(ROOT, 'module'));
    assert.deepEqual(offenders, [], 'chamadas sem nasDialog');
});
