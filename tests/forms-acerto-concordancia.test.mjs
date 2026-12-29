/**
 * Inventário de concordância de acerto entre o Item tipado (resolveLevel + planRollsHit) e a Forma de catálogo
 * (formHitRule) nos níveis sem dano. Lê src-packs/formas e module/catalogs/breathings.json.
 *
 * Em 2026-12-28 há 389 níveis divergentes. A maioria é regra de texto do catálogo que o operador fixou em testes (Tipo
 * Ataque, teste de CD, área de rastreio). Não se resolve por tabela de Item sem decisão do coordenador. O teste trava o
 * teto: divergência nova precisa de decisão e sobe o número com motivo.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FORMS, catalogExecIdOf, catalogIdOfFormItem, formHitRule } from '../module/core/breathing.mjs';
import { planRollsHit, resolveLevel } from '../module/core/forms-exec.mjs';
import { buildExecContext } from '../module/core/breathing-resources.mjs';
import { isPassiveForm } from '../module/core/passives.mjs';

/** Divergências que o operador já decidiu manter (Item diz "nenhum"; catálogo mantém o acerto). */
const MANTIDAS_PELO_OPERADOR = Object.freeze([
    'flores_01#1',
    'flores_01#2',
    'flores_01#3',
    'flores_01#4',
    'corvo_05#1',
    'corvo_05#2',
    'corvo_05#3',
    'corvo_05#4',
]);
/** Teto de divergências do inventário em 2026-12-28. Subir só com decisão registrada. */
const TETO_DIVERGENCIAS = 389;

const DIR = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const itens = readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${DIR}${f}`, 'utf8')))
    .filter((d) => ['form', 'form-combo'].includes(d.type));

const ctx = buildExecContext({
    attributes: { for: 2, dex: 2, car: 2, sab: 2, int: 2, fdv: 2, vit: 2 },
    level: 20,
    breathingLevel: 4,
    resources: {},
    states: [],
});

test('inventário: divergências de acerto Item x catálogo nos níveis sem dano não passam do teto', () => {
    const divergentes = [];
    let comparados = 0;
    for (const it of itens) {
        const cid = catalogExecIdOf(it.system) || catalogIdOfFormItem(it.system);
        const form = FORMS[it.system.breathing]?.find((f) => f.id === cid);
        if (!form) continue;
        const passiva = isPassiveForm({ name: it.name, action: { label: it.system.maneuver?.label } });
        for (const l of it.system.levels ?? []) {
            if ((l.damage ?? []).length || l.gap === 'intencional') continue;
            const ent = form.levels?.find((x) => x.level === l.level);
            if (!ent) continue;
            const { plan } = resolveLevel(l, ctx);
            if (!plan) continue;
            comparados += 1;
            const doItem = planRollsHit(plan, { passive: passiva, catalogRolls: null }).rollsHit;
            const doCatalogo = formHitRule(form, ent).rollsHit;
            if (doItem !== doCatalogo) divergentes.push(`${cid}#${l.level}`);
        }
    }
    assert.ok(comparados > 500, `comparou só ${comparados} níveis`);
    for (const k of MANTIDAS_PELO_OPERADOR) assert.ok(divergentes.includes(k), `${k} deveria seguir divergente (decisão do operador)`);
    assert.ok(
        divergentes.length <= TETO_DIVERGENCIAS,
        `divergências subiram para ${divergentes.length} (teto ${TETO_DIVERGENCIAS}): decidir antes de aumentar`
    );
});
