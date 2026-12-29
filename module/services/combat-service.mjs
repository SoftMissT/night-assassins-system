import {
    buildDamageFormula,
    buildHitFormula,
    resolveDamage,
    resolveHit,
    weaponProfile,
} from '../core/combat.mjs';
import { criticalFloor } from '../settings.mjs';

function actorFromOptions(options = {}) {
    if (options.actor) return options.actor;
    const controlled = globalThis.canvas?.tokens?.controlled ?? [];
    return controlled[0]?.actor ?? globalThis.game?.user?.character ?? null;
}

function targetFromOptions(options = {}, actor) {
    if (options.target) return options.target;
    return (
        [...(globalThis.game?.user?.targets ?? [])]
            .map((token) => token.actor ?? token)
            .find((target) => target !== actor) ?? null
    );
}

function attributesOf(actor) {
    return actor?.system?.attributes ?? {};
}

function itemFromOptions(actor, options = {}) {
    if (options.weapon) return options.weapon;
    if (options.weaponName && actor?.items?.getName) return actor.items.getName(options.weaponName);
    return (
        actor?.items?.find?.((item) => item.type === 'weapon' || item.system?.kind === 'weapon') ??
        null
    );
}

function attackAttribute(profile, actor, requested) {
    if (requested) return requested;
    const candidates =
        profile.attackAttributes ??
        (profile.attributes ?? [])
            .filter((rule) => rule.choice === true || rule.escolha === true)
            .map((rule) => rule.key);
    if (!candidates.length) return profile.attackAttribute ?? 'DEX';
    const attributes = attributesOf(actor);
    return candidates.reduce(
        (best, key) =>
            Number(attributes[String(key).toLowerCase()] ?? 0) >
            Number(attributes[String(best).toLowerCase()] ?? 0)
                ? key
                : best,
        candidates[0]
    );
}
async function postRoll(roll, actor, flavor) {
    const message = await roll.toMessage({
        speaker: ChatMessage.getSpeaker({
            actor,
        }),
        flavor,
    });
    const wait = globalThis.game?.dice3d?.waitFor3DAnimationByMessageID;
    if (message?.id && typeof wait === 'function') await wait.call(game.dice3d, message.id);
    return message;
}
export async function rollHit(options = {}) {
    const actor = actorFromOptions(options);
    if (!actor) throw new Error('Nenhum Actor atacante foi encontrado.');
    const item = itemFromOptions(actor, options);
    if (!item) throw new Error('Nenhuma arma encontrada no Actor atacante.');
    const profile = weaponProfile(item.system ?? item, options.profileName ?? '');
    const formula = buildHitFormula({
        attribute: attackAttribute(profile, actor, options.attribute),
        attributes: attributesOf(actor),
        bonus: options.bonus ?? 0,
        mode: options.mode ?? 'normal',
    });
    const roll = await new Roll(formula).evaluate();
    const natural = Math.max(
        ...(roll.dice ?? []).flatMap((die) =>
            (die.results ?? []).map((result) => Number(result.result) || 0)
        ),
        0
    );
    const target = targetFromOptions(options, actor);
    const defense = Number(
        options.defense ?? target?.system?.defense?.value ?? target?.system?.defense ?? 0
    );
    const result = resolveHit({
        total: roll.total,
        natural,
        defense,
        critical: profile.critical,
        criticalFloor: options.criticalFloor ?? criticalFloor(),
    });
    await postRoll(
        roll,
        actor,
        `${item.name} · Acerto ${result.hit ? '✅' : '❌'}${result.critical ? ' · CRÍTICO' : ''}`
    );
    return {
        ...result,
        actor,
        target,
        item,
        profile,
        formula,
    };
}
export async function rollDamage(options = {}) {
    const actor = actorFromOptions(options);
    if (!actor) throw new Error('Nenhum Actor atacante foi encontrado.');
    const item = itemFromOptions(actor, options);
    if (!item) throw new Error('Nenhuma arma encontrada no Actor atacante.');
    const profile = weaponProfile(item.system ?? item, options.profileName ?? '');
    const formula = buildDamageFormula({
        profile,
        attributes: attributesOf(actor),
        attackIndex: options.attackIndex ?? 0,
    });
    const roll = await new Roll(formula).evaluate();
    const target = targetFromOptions(options, actor);
    const resistances = target?.system?.resistances;
    const targetResistances = Array.isArray(resistances) ? resistances : [];
    const profileTypes = profile.damageTypes ?? profile.types ?? [];
    const resisted =
        options.resisted === true || profileTypes.some((type) => targetResistances.includes(type));
    const damage = resolveDamage({
        total: roll.total,
        critical: options.critical === true,
        resisted,
    });
    await postRoll(
        roll,
        actor,
        `${item.name} · Dano base ${damage.rolled}${damage.critical ? ' · CRÍTICO' : ''}${damage.resistance ? ' · Resistido' : ''}`
    );
    if (target?.update && (target.isOwner !== false || globalThis.game?.user?.isGM)) {
        const current = Number(target.system?.resources?.pdv?.value ?? 0);
        const taken = Number(target.system?.resources?.pdv?.damageTaken ?? 0);
        await target.update({
            'system.resources.pdv.value': Math.max(0, current - damage.resisted),
            'system.resources.pdv.damageTaken': taken + damage.resisted,
        });
    }
    return {
        ...damage,
        actor,
        target,
        item,
        profile,
        formula,
    };
}
export async function useWeapon(options = {}) {
    const actor = actorFromOptions(options);
    if (!actor) throw new Error('Nenhum Actor atacante foi encontrado.');
    const weapon = itemFromOptions(actor, options);
    if (!weapon) throw new Error('Nenhuma arma encontrada no Actor atacante.');
    if (options.consumeAction !== false && actor.update) {
        const current = Number(actor.system?.actions?.attack ?? 1);
        if (current < 1) throw new Error('O Actor não tem Ação de Ataque disponível.');
        await actor.update({
            'system.actions.attack': current - 1,
        });
    }
    const hit = await rollHit(options);
    if (!hit.hit)
        return {
            hit,
            damage: null,
        };
    const damage = await rollDamage({
        ...options,
        actor: hit.actor,
        target: hit.target,
        weapon: hit.item,
        profileName: hit.profile.name,
        critical: hit.critical,
    });
    return {
        hit,
        damage,
    };
}
