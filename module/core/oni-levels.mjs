/**
 * Subir e Descer de nível do Oni, regra pura (sem Foundry). O Oni não tem escolhas por nível além do PDV rolado
 * (níveis 2 a 12, `pdvRolls`), e os atributos ganhos em ONI_ATTRIBUTE_LEVELS não são gravados por nível.
 */
import { ONI_ATTRIBUTE_LEVELS, ONI_LEVEL_GAINS, ONI_MAX_LEVEL, oniMaxResources } from './oni.mjs';
import { MINION_MAX_LEVEL, isMinionOni } from './oni-creation.mjs';
const clamp = (value, max) => Math.max(0, Math.min(value, max));
/**
 * Plano do Subir de nível do Oni: +1 no nível, mantendo o dano recebido no PDV e no PDK (mesma regra do Slayer em
 * module/apps/level-up.mjs: atual cresce pelo ganho do máximo). Para níveis 2-12 com dado ainda não rolado, o PDV
 * rolado entra pelo hook automático (`oni-pdv-auto.mjs`).
 * Para Minion Oni: teto `MINION_MAX_LEVEL` (6), PDV +1 por nível e PDK de Cena constante (sem rolagem de PDV),
 * ajustando `resources.*.bonus` para que `OniData.prepareDerivedData()` não salte para a curva do Oni Comum.
 */
export function oniLevelUpPlan(sys, options = {}) {
    const isMinion =
        typeof options?.isMinion === 'boolean'
            ? options.isMinion
            : isMinionOni(options?.actor ?? options?.flags ?? null, sys);
    const maxLevel = isMinion ? MINION_MAX_LEVEL : ONI_MAX_LEVEL;
    const from = Math.trunc(Number(sys.level)) || 1;
    if (from >= maxLevel)
        return {
            ok: false,
            reason: isMinion
                ? `Nível máximo do Minion: ${MINION_MAX_LEVEL}.`
                : `Nível máximo do Oni: ${ONI_MAX_LEVEL}.`,
        };
    const to = from + 1;
    const extra = {
        fallLevel: sys.fallLevel,
        formerPdrMax: sys.formerPdrMax,
    };
    const before = oniMaxResources({
        level: from,
        origin: sys.originId,
        attributes: sys.attributes,
        pdvRolls: sys.pdvRolls,
        extra,
    });
    const after = oniMaxResources({
        level: to,
        origin: sys.originId,
        attributes: sys.attributes,
        pdvRolls: sys.pdvRolls,
        extra,
    });
    const dOniPdv = before.pdv !== null && after.pdv !== null ? after.pdv - before.pdv : 0;
    const dOniPdk = before.pdk !== null && after.pdk !== null ? after.pdk - before.pdk : 0;
    if (isMinion) {
        const pdvBonus = (Number(sys.resources?.pdv?.bonus) || 0) + 1 - dOniPdv;
        const pdkBonus = (Number(sys.resources?.pdk?.bonus) || 0) - dOniPdk;
        return {
            ok: true,
            from,
            to,
            dPdv: 1,
            dPdk: 0,
            isMinion: true,
            update: {
                'system.level': to,
                'system.resources.pdv.bonus': pdvBonus,
                'system.resources.pdk.bonus': pdkBonus,
                'system.resources.pdv.value': Math.max(
                    0,
                    (Number(sys.resources?.pdv?.value) || 0) + 1
                ),
            },
        };
    }
    const dPdv = dOniPdv;
    const dPdk = dOniPdk;
    const update = {
        'system.level': to,
    };
    if (before.pdv !== null && after.pdv !== null) {
        update['system.resources.pdv.value'] = Math.max(
            0,
            (Number(sys.resources?.pdv?.value) || 0) + dPdv
        );
    }
    if (before.pdk !== null && after.pdk !== null) {
        update['system.resources.pdk.value'] = Math.max(
            0,
            (Number(sys.resources?.pdk?.value) || 0) + dPdk
        );
    }
    return {
        ok: true,
        from,
        to,
        dPdv,
        dPdk,
        update,
    };
}
/**
 * Plano do Descer de nível do Oni. `sys` é o system do Oni (level, originId, attributes, pdvRolls, fallLevel,
 * formerPdrMax, resources, death). Os máximos saem da mesma conta do modelo (PDV = base + bônus − Ferida; PDK = base + bônus).
 *
 * Devolve `{ ok: false, reason }` ou `{ ok: true, from, to, update, undone, warnings, max }`.
 */
export function oniLevelDownPlan(sys) {
    const from = Math.trunc(Number(sys.level)) || 1;
    if (from <= 1)
        return {
            ok: false,
            reason: 'O Oni já está no nível 1.',
        };
    if (from > ONI_MAX_LEVEL)
        return {
            ok: false,
            reason: `Nível máximo do Oni: ${ONI_MAX_LEVEL}.`,
        };
    const to = from - 1;
    const undone = [];
    const warnings = [];
    const update = {
        'system.level': to,
    };
    const pdvRolls = {
        ...(sys.pdvRolls ?? {}),
    };
    if (ONI_LEVEL_GAINS[from]?.pdvDice) {
        const rolled = Number(pdvRolls[from]) || 0;
        undone.push(
            rolled > 0
                ? `PDV rolado do nível ${from} (${ONI_LEVEL_GAINS[from].pdvDice}): ${rolled}`
                : `PDV do nível ${from} (${ONI_LEVEL_GAINS[from].pdvDice}), ainda não rolado`
        );
        pdvRolls[from] = 0;
        update[`system.pdvRolls.${from}`] = 0;
    }
    if (ONI_ATTRIBUTE_LEVELS.includes(from)) {
        warnings.push(
            `O nível ${from} tem ganho de atributos na progressão, mas a ficha não guarda a distribuição por nível. Reverta os atributos à mão (com o cadeado destravado).`
        );
    }
    const max = oniMaxResources({
        level: to,
        origin: sys.originId,
        attributes: sys.attributes,
        pdvRolls,
        extra: {
            fallLevel: sys.fallLevel,
            formerPdrMax: sys.formerPdrMax,
        },
    });
    const bonusPdv = Number(sys.resources?.pdv?.bonus) || 0;
    const bonusPdk = Number(sys.resources?.pdk?.bonus) || 0;
    const wounds = Number(sys.death?.wounds) || 0;
    const pdvMax = max.pdv === null ? null : Math.max(0, max.pdv + bonusPdv - wounds);
    const pdkMax = max.pdk === null ? null : Math.max(0, max.pdk + bonusPdk);
    if (pdvMax !== null) {
        update['system.resources.pdv.value'] = clamp(
            Number(sys.resources?.pdv?.value) || 0,
            pdvMax
        );
    }
    if (pdkMax !== null) {
        update['system.resources.pdk.value'] = clamp(
            Number(sys.resources?.pdk?.value) || 0,
            pdkMax
        );
    }
    return {
        ok: true,
        from,
        to,
        update,
        undone,
        warnings,
        max: {
            pdv: pdvMax,
            pdk: pdkMax,
            missingRolls: max.missingRolls,
        },
    };
}
