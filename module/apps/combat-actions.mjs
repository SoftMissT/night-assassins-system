/**
 * Foundry-side combat automation for the Slayer: tests with bonus channels and status-driven roll modes,
 * Breathing Forms (PDR + action + damage), damage cards with Apply/Heal, Combat Breath and turn resets.
 * Rules live in module/core; this file only reads/writes documents and chat.
 */
import {
    ABILITY_COSTS,
    ABSOLUTE_FORMS,
    FIELD_ASPECTS,
    ILLUMINATION_MASTERIES,
    canUseCampo,
    canUseFormaAbsoluta,
    canUseIntencao,
    canUseUnidade,
    illuminationCost,
} from '../core/abilities.mjs';
import {
    CORTE_ANTECIPADO_COST,
    canUseCorteAntecipado,
    canUsePontoVital,
    eligiblePhysicalTypes,
    isDefesaPerfeita,
    mundoTransparenteCritThreshold,
} from '../core/mundo-transparente.mjs';
import { CHANNEL_LABELS } from '../core/bonuses.mjs';
import {
    FORMS,
    actionsToSpend,
    damageChoices,
    damageFormula,
    damageLabel,
    formDamage,
    formEffectLine,
    formHitFormula,
    formHitRule,
    formLevel,
} from '../core/breathing.mjs';
import {
    COMBAT_TESTS,
    ROLL_MODES,
    manualTerm,
    naturalResult,
    testFormula,
} from '../core/checks.mjs';
import {
    applyDamage,
    applyHealing,
    canStabilize,
    deathTestResult,
    downedBlock,
    effectiveRollMode,
    exhaustionStep,
    finalStandResult,
    folegoGain,
    isPositiveCritical,
    stabilizeResult,
    woundDamage,
} from '../core/combat.mjs';
import { fractureResult, restEffects } from '../core/rest.mjs';
import { statusRollFlags } from '../core/statuses.mjs';
import {
    consumeReminders,
    dropTimedReminders,
    matchingReminders,
    reminderEffect,
    reminderSummary,
    scopeOf,
    tickReminderTurns,
} from '../core/reminders.mjs';
import {
    applyResistances,
    cardComponents,
    DAMAGE_TYPES,
    damageBuckets,
    damageFormulas,
    entriesTypes,
    flatReductionCut,
    halveComponents,
    normalizeDamageType,
    splitWound,
    tickFormRd,
} from '../core/damage.mjs';
import { formBuffPlan, nextFormRd } from '../core/form-buffs.mjs';
import {
    FLAME_HEAT,
    FREEZE_FORM,
    FREEZE_STACKS,
    addFlameHeat,
    addFreeze,
    flameMultiplied,
    flameTier,
    hammerFormula,
    windConsolidate,
    windDamageSplit,
} from '../core/passives.mjs';
import {
    GAS_CRIT_EFFECTS,
    GAS_CRIT_RANGE,
    POISON_CLASS_ID,
    addPoisonDose,
    addToxicWound,
    gasCritEffect,
    infectionBase,
    infectionDamage,
    lungeDamage,
    poisonDosesNext,
    poisonFormula,
    poisonRankActive,
    rootCdOf,
    toxicCloudBonus,
} from '../core/veneno.mjs';
import {
    WEAPONS,
    critThreshold,
    hitAttributes,
    isConcussion,
    isCritical,
    nextStoneBreak,
    stoneCritThreshold,
    weaponDamageFormula,
    weaponHitBonus,
    weaponItemData,
    weaponProficient,
} from '../core/weapons.mjs';
import { guard } from './error-log.mjs';
import { messageModeField, postCard, rollToChat, SYSTEM_ID } from './rolls.mjs';
import { effectHtml } from '../core/effect-text.mjs';
import { addTick, flameHeatEffects, solarLockHit } from '../core/status-ticks.mjs';
import { oniHitMarks } from '../core/oni.mjs';

const ATTR = { vit: 'VIT', dex: 'DEX', for: 'FOR', car: 'CAR', fdv: 'FDV', int: 'INT', sab: 'SAB' };
const ACTION_LABELS = {
    movimento: 'Movimento',
    ataque: 'Ataque',
    especial: 'Especial',
    unica: 'Única',
    completa: 'Completa',
    reacao: 'Reação',
};
/** Shown when one value carries Ferida and another type: the split is unknown, so nothing lowers the maximum PDV. */
const WOUND_UNSPLIT =
    'Ferida junto de outro tipo num valor só: tudo entrou como dano comum. Separe a Ferida em outra entrada do diálogo de dano.';
const esc = (t) =>
    String(t ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );

/** Single writer for combat hooks: only the active GM's client applies turn effects. */
const isWriter = () => game.users.activeGM?.isSelf ?? false;
const { DialogV2 } = foundry.applications.api;

/**
 * Vida e Morte §1 at an entry point: warns in PT-BR and returns true when the actor is À Beira da Morte (or Morto) and
 * the kind (DOWNED_LOCKS) is locked. Teste de Morte, Determinação Final, cura, estabilização recebida e descanso não
 * passam aqui: só o `morto` os barra, em `blockedByMorto`.
 */
export function blockedByDeath(actor, kind) {
    const why = downedBlock(actor?.statuses, kind);
    if (why) ui.notifications.warn(`${actor.name}: ${why}`);
    return Boolean(why);
}

/**
 * Morte já aplicada (status `morto`): cura comum, Teste de Morte, Determinação Final, estabilização e descanso não a
 * desfazem (§10, §11, §13). Só o Mestre reverte, removendo o status na ficha.
 */
function blockedByMorto(actor, what) {
    if (!actor?.statuses?.has('morto')) return false;
    ui.notifications.warn(
        `${actor.name}: Morto. ${what} Se o Mestre decidir reverter a morte, remova antes o status Morto.`
    );
    return true;
}

/** Usuário de Veneno with an active rank (classId set and level ≥ 4). */
const isPoisonUser = (actor) =>
    actor.system.classId === POISON_CLASS_ID && poisonRankActive(actor.system.derived?.classRank);

const MANUAL_FIELD = (name, label, hint) => `<label class="nas-dialog-field">${label}
  <input type="text" name="${name}" placeholder="ex.: +2, -1, 1d4" autocomplete="off"><small>${hint}</small></label>`;
const CD_FIELD = `<label class="nas-dialog-field">CD (opcional)<input type="number" name="cd" min="0" placeholder="ex.: 15"></label>`;
/** Defense test channels locked by Vida e Morte §1 (the channel id is also the DOWNED_LOCKS kind). */
const DEFENSE_CHANNELS = ['esquiva', 'bloqueio'];

/* ------------------------------------------------------------ Bonus reminders ------------------------------------------------------------ */

/**
 * "Lembretes" block of every roll dialog: statuses that force Vantagem/Desvantagem (named) and the actor's
 * reminders for this scope as checkboxes, checked by default (legacy roll-dialog "Bônus automáticos" + notes).
 */
function reminderBlock(actor, scope, attrId = '', channel = '') {
    const flags =
        scope === 'dano'
            ? { advantageFrom: [], disadvantageFrom: [] }
            : statusRollFlags(actor.statuses, attrId);
    const lines = [
        ...flags.advantageFrom.map(
            (n) =>
                `<li class="is-adv"><i class="fa-solid fa-angles-up"></i> Vantagem: ${esc(n)} <small>(status)</small></li>`
        ),
        ...flags.disadvantageFrom.map(
            (n) =>
                `<li class="is-dis"><i class="fa-solid fa-angles-down"></i> Desvantagem: ${esc(n)} <small>(status)</small></li>`
        ),
    ];
    const rems = matchingReminders(actor.system.reminders, scope, channel).map(
        (r) => `<label class="nas-reminder-option">
      <input type="checkbox" name="rem" value="${esc(r.id)}" checked>
      <span><strong>${esc(r.label)}</strong> <small>${esc(reminderSummary(r))}</small></span></label>`
    );
    if (!lines.length && !rems.length) return '';
    return `<fieldset class="nas-reminders"><legend>Lembretes</legend>
    ${lines.length ? `<ul>${lines.join('')}</ul>` : ''}${rems.join('')}
    ${lines.length ? `<small class="nas-muted">Status somam com o modo escolhido; Vantagem e Desvantagem se anulam.</small>` : ''}</fieldset>`;
}

/** Checked reminder ids of a dialog form; null form (Shift-click) = every matching reminder. */
function readReminderIds(form, actor, scope, channel = '') {
    if (!form) return matchingReminders(actor.system.reminders, scope, channel).map((r) => r.id);
    return [...form.querySelectorAll('input[name="rem"]:checked')].map((i) => i.value);
}

/** Chosen reminders → effect; also the final roll mode combining choice, statuses and reminders. */
export function rollModifiers(actor, { attrId = '', scope, ids = [], mode = 'normal' }) {
    const chosen = (actor.system.reminders ?? []).filter((r) => ids.includes(r.id));
    const eff = reminderEffect(chosen);
    const st =
        scope === 'dano'
            ? { advantage: false, disadvantage: false }
            : statusRollFlags(actor.statuses, attrId);
    // Exaustão nível 4: Desvantagem nas rolagens de acerto (Tipos de Status, trilha de Exaustão).
    const exhausted = scope === 'acerto' && (actor.system.death?.exhaustion ?? 0) >= 4;
    const finalMode = effectiveRollMode(mode, {
        advantage: st.advantage || eff.advantage,
        disadvantage: st.disadvantage || eff.disadvantage || exhausted,
    });
    const terms = eff.terms.map((t) => manualTerm(t)).filter(Boolean);
    return { chosen, eff, finalMode, terms, changedMode: finalMode !== mode };
}

/** Spend the limited reminders that were used in a roll. */
export async function consumeUsed(actor, ids) {
    if (!ids?.length || !actor.isOwner) return;
    const next = consumeReminders(actor.system.reminders, ids);
    if (
        next.length !== actor.system.reminders.length ||
        next.some((r, i) => r.uses !== actor.system.reminders[i]?.uses)
    ) {
        await actor.update({ 'system.reminders': next });
    }
}

/** Reminder created from the sheet or by a passive. Passives pass `source` so they can clean their own. */
export async function addReminder(actor, data) {
    const entry = {
        id: foundry.utils.randomID(),
        label: 'Lembrete',
        scope: 'todos',
        mode: '',
        bonus: '',
        uses: 1,
        source: 'manual',
        ...data,
    };
    if (entry.bonus && !manualTerm(entry.bonus))
        return (
            ui.notifications.warn(
                `Bônus do lembrete inválido: "${entry.bonus}" (use +2, -1, 1d4).`
            ),
            null
        );
    await actor.update({ 'system.reminders': [...actor.system.reminders, entry] });
    return entry;
}

export async function removeReminder(actor, id) {
    await actor.update({ 'system.reminders': actor.system.reminders.filter((r) => r.id !== id) });
}

/* ------------------------------------------------------------ d20 tests ------------------------------------------------------------ */

/**
 * Pre-roll dialog (legacy roll/hit dialogs): automatic bonuses with their sources, reminders (status + saved),
 * manual situational bonus, CD, visibility and the roll mode. Returns { mode, manual, reminders, cd, messageMode } or null.
 */
export async function askRoll(actor, { label, attrId, channel = '', mode = 'normal' }) {
    // §1: Esquiva/Bloqueio travados À Beira da Morte; testes de atributo, perícia e resistência seguem livres.
    if (DEFENSE_CHANNELS.includes(channel) && blockedByDeath(actor, channel)) return null;
    const sys = actor.system;
    const ch = channel ? sys.derived.bonuses[channel] : null;
    const scope = scopeOf(channel);
    const auto = [
        `${ATTR[attrId]} ${sys.derived.attributes[attrId]}`,
        ...(ch?.sources ?? []).map((s) => `${s.label} ${s.value > 0 ? '+' : ''}${s.value}`),
        ...passiveTestBonuses(actor, attrId).map((p) => `${p.label} +${p.value}`),
    ];
    const read = (m) => (event, button) => {
        const f = button.form.elements;
        return {
            mode: m,
            manual: f.manual.value,
            reminders: readReminderIds(button.form, actor, scope, channel),
            cd: Number(f.cd?.value) || 0,
            messageMode: f.messageMode?.value,
        };
    };
    return DialogV2.wait({
        window: { title: label },
        content: `<div class="nas-dialog"><p><strong>Automático:</strong> ${esc(auto.join(' · '))}</p>
      ${reminderBlock(actor, scope, attrId, channel)}
      ${MANUAL_FIELD('manual', 'Bônus manual', 'Somado só nesta rolagem. Fixos ficam em Configurações.')}
      <div class="nas-dialog-row">${CD_FIELD}${messageModeField()}</div></div>`,
        buttons: Object.entries(ROLL_MODES).map(([id, m]) => ({
            action: id,
            label: m.label,
            default: id === mode,
            callback: read(id),
        })),
        rejectClose: false,
    });
}

/**
 * Generic d20 test: total attribute + channel bonus + reminders + manual bonus, status/reminder-adjusted mode,
 * optional CD. Optionally spends an action and grants +1 Fôlego on a positive critical (defense).
 */
export async function rollCheck(
    actor,
    {
        label,
        attrId,
        channel = '',
        mode = 'normal',
        manual = '',
        spend = null,
        critFolego = false,
        reminders,
        cd = 0,
        messageMode,
    }
) {
    if (DEFENSE_CHANNELS.includes(channel) && blockedByDeath(actor, channel)) return null;
    const sys = actor.system;
    if (spend && sys.actions[spend])
        ui.notifications.warn(
            `${actor.name}: Ação de ${ACTION_LABELS[spend]} já usada neste turno.`
        );
    const scope = scopeOf(channel);
    const ids = reminders ?? readReminderIds(null, actor, scope, channel);
    const mods = rollModifiers(actor, { attrId, scope, ids, mode });
    const bonus = channel ? (sys.derived.bonuses[channel]?.total ?? 0) : 0;
    const parts = [`${ATTR[attrId]} ${sys.derived.attributes[attrId]}`];
    if (bonus) parts.push(`${CHANNEL_LABELS[channel]} ${bonus > 0 ? '+' : ''}${bonus}`);
    for (const r of mods.chosen) parts.push(`${r.label}${r.bonus ? ` ${r.bonus}` : ''}`);
    const passive = passiveTestBonuses(actor, attrId);
    for (const p of passive) parts.push(`${p.label} +${p.value}`);
    const term = manualTerm(manual);
    if (manual && !term)
        ui.notifications.warn(`Bônus manual ignorado: "${manual}" não é número nem dado.`);
    if (term) parts.push(`Manual ${term.replace(' ', '')}`);
    const formula = `${testFormula(mods.finalMode, sys.derived.attributes[attrId], bonus, term)}${mods.terms.map((t) => ` ${t}`).join('')}${passive.map((p) => ` + ${p.value}`).join('')}`;
    const roll = await rollToChat(
        formula,
        actor,
        `${label} · ${parts.join(' · ')} · ${ROLL_MODES[mods.finalMode].label}${mods.changedMode ? ' (status/lembrete)' : ''}${cd ? ` · CD ${cd}` : ''}`,
        { messageMode }
    );
    if (cd)
        await postCard(
            actor,
            `<p class="nas-cd ${roll.total >= cd ? 'is-success' : 'is-failure'}">${esc(label)}: ${roll.total} contra CD ${cd}, <strong>${roll.total >= cd ? 'superada' : 'não superada'}</strong>.</p>`,
            messageMode
        );
    const nat = naturalResult(roll.dice[0]?.results ?? []);
    const update = {};
    if (spend && !sys.actions[spend]) update[`system.actions.${spend}`] = true;
    if (critFolego && isPositiveCritical(nat) && sys.resources.folego.max !== null) {
        update['system.resources.folego.value'] = folegoGain(
            sys.resources.folego.value,
            sys.resources.folego.max
        );
        ui.notifications.info(`${actor.name}: Crítico! +1 Fôlego.`);
    }
    if (Object.keys(update).length && actor.isOwner) await actor.update(update);
    await consumeUsed(actor, ids);
    if (
        DEFENSE_CHANNELS.includes(channel) &&
        cd > 0 &&
        isDefesaPerfeita({
            ...(sys.derived?.mundoTransparente ?? {}),
            defenseTotal: roll.total,
            attackTotal: cd,
        })
    ) {
        const eq = actor.items.find((i) => i.type === 'weapon' && i.system.equipped);
        const prof = !eq || weaponProficient(sys, eq);
        const canCorte =
            game.combat?.started &&
            canUseCorteAntecipado({
                ...(sys.derived?.mundoTransparente ?? {}),
                used: sys.mundoTransparente?.corteAntecipadoUsed,
                pdr: sys.resources.pdr.value,
                hasReaction: !sys.actions.reacao && !update['system.actions.reacao'],
                proficient: Boolean(eq) && prof,
                downed: Boolean(downedBlock(actor.statuses, 'ataque')),
            });
        await postCard(
            actor,
            `<div class="nas-chat-card nas-ability-card">
      <p><strong>Defesa Perfeita!</strong> (${roll.total} contra ${cd}, diferença ≥ 3 — Mundo Transparente Grau III).</p>
      ${canCorte ? `<div class="nas-chat-buttons"><button type="button" data-nas-ability="corte-antecipado" data-actor="${actor.uuid}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-bolt"></i> Corte Antecipado (2 PDR + Reação)</button></div>` : `<p class="nas-muted">Corte Antecipado: 1×/combate, exige 2 PDR, Reação livre e arma proficiente.</p>`}
    </div>`,
            messageMode
        );
    }
    await maybeRerollCards(actor, {
        label,
        attrId,
        cd,
        total: roll.total,
        natural: nat,
        formula,
        messageMode,
    });
    return roll;
}

/**
 * Intenção Marcial (16) / Unidade de Corpo e Alma (19): offer a reroll button on the failed test card.
 * The reroll formula is stored in the button, so it repeats exactly the same roll.
 */
async function maybeRerollCards(
    actor,
    { label, attrId, cd, total, natural, formula, messageMode }
) {
    if (!game.combat?.started) return;
    const sys = actor.system;
    // Oni não tem PDR: sem o recurso, nenhuma habilidade de estágio pode rerrolar (pdr 0 = nada disponível).
    const pdr = sys.resources.pdr?.value ?? 0;
    const buttons = [];
    if (
        cd > 0 &&
        total < cd &&
        canUseIntencao({
            level: sys.level,
            used: sys.abilities?.intencaoUsed,
            pdr,
            attrId,
            natural,
            label,
        })
    ) {
        buttons.push(
            `<button type="button" data-nas-ability="intencao" data-actor="${actor.uuid}" data-formula="${esc(formula)}" data-label="${esc(label)}" data-total="${total}" data-cd="${cd}" data-natural="${natural ?? ''}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-brain"></i> Intenção Marcial (3 PDR)</button>`
        );
    }
    if (
        canUseUnidade({
            level: sys.level,
            used: sys.abilities?.unidadeUsed,
            pdr,
            cd,
            total,
            natural,
            label,
        })
    ) {
        buttons.push(
            `<button type="button" data-nas-ability="unidade" data-actor="${actor.uuid}" data-formula="${esc(formula)}" data-label="${esc(label)}" data-total="${total}" data-cd="${cd}" data-natural="${natural ?? ''}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-hand-fist"></i> Unidade de Corpo e Alma (4 PDR)</button>`
        );
    }
    if (!buttons.length) return;
    await postCard(
        actor,
        `<div class="nas-chat-card nas-ability-card"><p><strong>${esc(label)}:</strong> ${total}${cd ? ` contra CD ${cd}` : ''} — uma habilidade de estágio pode rerrolar. O segundo resultado deve ser aceito.</p>
    <div class="nas-chat-buttons">${buttons.join('')}</div></div>`,
        messageMode
    );
}

/**
 * Level picker: Breathing level N opens levels 1..N of the Form; the player uses any of them.
 * Default = highest level the PDR pays. Returns { level, manual } or null.
 */
export async function askFormLevel(actor, form) {
    if (blockedByDeath(actor, 'tecnica')) return null;
    const ninja = actor.system.passives?.ninjaPdr ?? 0;
    const pdr = actor.system.resources.pdr.value + ninja;
    const options = form.available.map((l) => ({ ...l, ok: pdr >= l.cost }));
    const pick = options.filter((o) => o.ok).at(-1)?.level;
    if (pick === undefined)
        return (
            ui.notifications.warn(`PDR insuficiente para qualquer nível de ${form.name}.`),
            null
        );
    const rows = options
        .map(
            (o) => `<label class="nas-level-option ${o.ok ? '' : 'is-locked'}">
      <input type="radio" name="level" value="${o.level}" ${o.level === pick ? 'checked' : ''} ${o.ok ? '' : 'disabled'}>
      <strong>Nível ${o.level}</strong> <span>${o.cost} PDR</span> <span>${esc(damageLabel(o.damage) || 'sem dano')}</span>
      <small>${effectHtml(o.effect || '')}</small></label>`
        )
        .join('');
    return DialogV2.wait({
        window: { title: `${form.name}: nível da Forma` },
        content: `<div class="nas-dialog"><p>Seu nível de Respiração libera ${form.available.map((l) => l.level).join(', ')}. PDR atual: <strong>${pdr}</strong>${ninja ? ' <small>(inclui +1 Ninja Assassino)</small>' : ''}.</p>
      <div class="nas-level-list">${rows}</div>
      ${reminderBlock(actor, 'dano')}
      ${MANUAL_FIELD('manual', 'Bônus manual no dano', 'Somado só neste dano.')}
      ${messageModeField()}</div>`,
        buttons: [
            {
                action: 'use',
                label: 'Usar Forma',
                default: true,
                callback: (e, b) => ({
                    level: Number(b.form.elements.level.value),
                    manual: b.form.elements.manual.value,
                    reminders: readReminderIds(b.form, actor, 'dano'),
                    messageMode: b.form.elements.messageMode.value,
                }),
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
}

/** Asks which of the alternative damage formulas to use; the button label is the attribute it scales with. */
function chooseDamage(title, options) {
    return DialogV2.wait({
        window: { title },
        content: `<div class="nas-dialog"><p>Esta técnica permite escolher o atributo do dano.</p></div>`,
        buttons: options.map((formula, i) => ({
            action: String(i),
            default: i === 0,
            label: `${(formula.match(/@?\b(for|dex|vit|int|fdv|car|sab|per)\b/i)?.[1] ?? `Opção ${i + 1}`).toUpperCase()} · ${formula}`,
            callback: () => formula,
        })),
        rejectClose: false,
    }).then((r) => r ?? null);
}

/** Breathing Form at a chosen level: re-validates level and PDR, spends both, posts the effect and rolls damage. */
export async function useForm(actor, form, level, manual = '', { reminders, messageMode } = {}) {
    const sys = actor.system;
    if (form?.passive)
        return ui.notifications.warn(
            `${form.name} é passiva: está sempre ativa e não gasta ação nem PDR.`
        );
    if (!form?.unlocked)
        return ui.notifications.warn('Forma ainda não liberada no seu nível de Respiração.');
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha usa a Forma.');
    if (blockedByDeath(actor, 'tecnica')) return;
    const entry = formLevel(form, level, sys.derived.breathingLevel);
    if (!entry)
        return ui.notifications.warn(
            `${form.name}: nível ${level} não disponível no seu nível de Respiração.`
        );
    // Alternative damage ("4 × FOR ou 4 × DEX"): the player chooses before anything is spent.
    const options = damageChoices(entry.damage);
    const picked = options.length > 1 ? await chooseDamage(form.name, options) : (options[0] ?? '');
    if (picked === null) return;
    const ability = sys.abilities ?? {};
    const illumination =
        game.combat?.started &&
        ability.illuminationForm === form.id &&
        !ability.iluminacaoUsed &&
        sys.level >= 17
            ? ability.illuminationMastery
            : '';
    const baseCost = entry.cost;
    const cost = illumination === 'economia' ? illuminationCost(baseCost, 'economia') : baseCost;
    const ninja = sys.passives?.ninjaPdr ?? 0;
    if (sys.resources.pdr.value + ninja < cost)
        return ui.notifications.warn(
            `PDR insuficiente: ${form.name} nível ${level} custa ${cost} PDR.`
        );
    const spend = actionsToSpend(form.action, sys.actions);
    if (spend === null)
        return ui.notifications.warn(
            `Sem ação disponível para ${form.name} (${form.action.label}).`
        );
    const ninjaUsed = Math.min(ninja, cost);
    const update = { 'system.resources.pdr.value': sys.resources.pdr.value - (cost - ninjaUsed) };
    if (ninjaUsed) update['system.passives.ninjaPdr'] = ninja - ninjaUsed;
    if (illumination) update['system.abilities.iluminacaoUsed'] = true;
    for (const k of spend) update[`system.actions.${k}`] = true;
    // Veneno · Nuvem Tóxica: buff de 2 turnos no usuário (dano extra somado no ataque padrão).
    if (form.id === 'veneno_02' && sys.derived.breathing?.key === 'veneno')
        update['system.passives.toxicCloud'] = { level: entry.level, turns: 2 };
    // Buffs numéricos da Forma (module/core/form-buffs.mjs): lembretes com usos/turnos e RD fixa, no lugar do texto.
    // Usar a mesma Forma de novo troca os lembretes dela (não acumula consigo mesma).
    const plan = formBuffPlan(form.id, entry, { name: form.name, attributes: sys.derived.attributes });
    if (plan.reminders.length)
        update['system.reminders'] = [
            ...(sys.reminders ?? []).filter((r) => r.source !== plan.source),
            ...plan.reminders,
        ];
    if (plan.rd) update['system.passives.formRd'] = nextFormRd(sys.passives?.formRd, plan.rd);
    await actor.update(update);
    const actionText = form.action.keys.length
        ? form.action.label
        : 'Ação não informada no catálogo';
    const freezeHit = sys.derived.breathing?.key === 'neve' && form.id === FREEZE_FORM;
    // Veneno: botões de fluxo das Formas cuja mecânica acontece fora do dano estruturado.
    const venenoCard =
        {
            veneno_03: `<div class="nas-chat-buttons"><button type="button" data-nas-veneno="spikes" data-actor="${actor.uuid}"><i class="fa-solid fa-circle-nodes"></i> Espinhos: acertar (vs Esquiva)</button></div>`,
            veneno_04: `<div class="nas-chat-buttons">
      <button type="button" data-nas-veneno="gas-climb" data-actor="${actor.uuid}"><i class="fa-solid fa-arrow-up"></i> Subir (DEX CD 10, gasta Especial)</button>
      <button type="button" data-nas-veneno="gas" data-actor="${actor.uuid}" data-level="${entry.level}"><i class="fa-solid fa-wind"></i> Acertar (+2 · crítico 18–20)</button></div>`,
            veneno_06: `<div class="nas-chat-buttons"><button type="button" data-nas-veneno="lunge" data-actor="${actor.uuid}"><i class="fa-solid fa-bolt"></i> Estocada: 5 tentativas opostas</button></div>`,
        }[form.id] ?? '';
    // Chamas · Fogo Fátuo: the technique uses the weapon's current tier, then heats it.
    const flame = sys.derived.breathing?.key === 'chamas' ? equippedWeapon(actor) : null;
    const tier = flame ? flameTier(flame.system.heat) : null;
    const { wound, woundFormula, ...damage } = formDamage(
        { ...entry, damage: picked },
        sys.derived.attributes
    );
    let { formula } = damage;
    if (formula && tier?.techniqueDie) formula = `${formula} + ${tier.techniqueDie}`;
    // Forma que rola acerto antes do dano (formHitRule): o dano sai pelo botão do card, depois do acerto.
    // Bomba de Gás (veneno_04) tem o próprio botão de acerto no card; Forma sem acerto rola o dano já, como antes.
    const hitFirst = Boolean(formula) && form.id !== 'veneno_04' && formHitRule(form, entry).rollsHit;
    // Damage reminders ("+2 no próximo dano") and visibility, like the damage dialog.
    // A própria Forma não leva os buffs que ela acabou de dar (neve_06 N4: o FDV é do ataque com a arma, não da explosão).
    const ids = (reminders ?? readReminderIds(null, actor, 'dano')).filter(
        (id) => !plan.reminders.some((r) => r.id === id)
    );
    const baseLabel = [
        `${form.name} (nível ${entry.level})`,
        tier?.techniqueDie ? `Fogo Fátuo +${tier.techniqueDie}` : '',
    ]
        .filter(Boolean)
        .join(' · ');
    let hit = null;
    if (hitFirst) {
        const roll = await rollToChat(
            formHitFormula(sys.derived.attributes, sys.derived.bonuses?.acerto?.total ?? 0),
            actor,
            `${form.name} (nível ${entry.level}): acerto`,
            { messageMode }
        );
        const natural = Number(roll.dice?.[0]?.results?.[0]?.result);
        // Acerto puro: a Forma não tem crítico nem dobra o dano; o natural fica só como informação.
        hit = {
            total: roll.total,
            natural: Number.isFinite(natural) ? natural : null,
        };
    }
    const hitButton = hitFirst
        ? `<div class="nas-chat-buttons"><button type="button" data-nas-form-damage="${actor.uuid}" data-formula="${esc(formula)}" data-label="${esc(baseLabel)}" data-types="${esc(JSON.stringify(entry.damageTypes ?? []))}" data-wound="${wound == null ? '' : esc(String(wound))}" data-wound-formula="${esc(woundFormula)}" data-multiplier="${tier?.multiplier ?? 1}" data-manual="${esc(manual)}" data-reminders="${esc(JSON.stringify(ids))}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-burst"></i> Dano da Forma</button></div>`
        : '';
    const hitHtml = hit
        ? `<p class="nas-hit"><strong>Acerto:</strong> ${hit.total}${hit.natural === null ? '' : ` (d20 ${hit.natural})`} · confirme o acerto antes do dano.</p>`
        : '';
    // Card: name, level, cost, action, one effect line, hit result and damage button. The full Form text is not posted here.
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>${esc(form.name)}</h3>
      <p><em>${esc(form.nameJp)}</em> · Nível ${entry.level} (Respiração ${sys.derived.breathingLevel}) · ${cost} PDR${illumination ? ` · Iluminação: ${esc(ILLUMINATION_MASTERIES[illumination]?.label ?? illumination)}` : ''} · ${esc(actionText)}</p>
      <p class="nas-effect">${effectHtml(formEffectLine(form, entry))}</p>
      ${hitHtml}
      ${illumination ? `<p class="nas-muted"><strong>Iluminação Marcial:</strong> ${esc(ILLUMINATION_MASTERIES[illumination]?.effect ?? '')}</p>` : ''}
      ${entry.status ? `<p><strong>Status:</strong> ${esc(entry.status)}</p>` : ''}
      ${plan.applied.length ? `<p><strong>Aplicado:</strong> ${esc(plan.applied.join(' · '))}</p>` : ''}
      ${plan.manual ? `<p class="nas-muted"><strong>Sem automação (aplicar à mão):</strong> ${esc(plan.manual)}</p>` : ''}
      ${form.requirement ? `<p class="nas-muted">${esc(form.requirement)}</p>` : ''}
      ${freezeHit ? `<div class="nas-chat-buttons"><button type="button" data-nas-freeze="${actor.uuid}"><i class="fa-solid fa-snowflake"></i> Acertou: +1 Congelar</button></div>` : ''}
      ${venenoCard}${hitButton}</div>`,
        messageMode
    );
    if (formula && !hitFirst && form.id !== 'veneno_04') {
        const mods = rollModifiers(actor, { scope: 'dano', ids });
        const label = [baseLabel, ...mods.chosen.map((r) => `${r.label} ${r.bonus}`)]
            .filter(Boolean)
            .join(' · ');
        await rollDamage(actor, formula, label, entry.damageTypes, manual, {
            multiplier: tier?.multiplier ?? 1,
            extraTerms: mods.terms,
            messageMode,
            wound,
            woundFormula,
        });
        await consumeUsed(actor, ids);
    }
    await formPassives(actor, form, flame);
    // Veneno · Infecção: aplica no alvo marcado (1x por turno por alvo, não acumulativa).
    if (form.id === 'veneno_05' && sys.derived.breathing?.key === 'veneno')
        await applyInfection(actor, messageMode);
}

/** Veneno · Infecção (4ª Forma): grava no ALVO `infection = { turns: 4, base: max(SAB, FDV) }` congelado. */
async function applyInfection(actor, messageMode) {
    const sys = actor.system;
    const base = infectionBase(sys.derived.attributes.sab, sys.derived.attributes.fdv);
    const targets = targetActors();
    if (!targets.length) return ui.notifications.warn('Marque como alvo quem recebe a Infecção.');
    for (const t of targets) {
        if (t.type !== 'slayer') {
            await postCard(
                actor,
                `<div class="nas-chat-card"><p><strong>Infecção:</strong> ${esc(t.name)} é Oni/NPC: a cada início de turno dele, após o dano, teste de <strong>VIT (CD 16)</strong> para resistir — controle do Mestre.</p></div>`,
                messageMode
            );
            continue;
        }
        if (t.system.passives?.infection?.turns > 0) {
            ui.notifications.warn(
                `${t.name}: já infectado — Infecção não é acumulativa (1x por turno).`
            );
            continue;
        }
        if (!t.isOwner) {
            await postCard(
                actor,
                `<div class="nas-chat-card"><p class="nas-muted">Infecção em ${esc(t.name)}: sem permissão para editar a ficha — o Mestre aplica 4 turnos de dano crescente (2/4/6/6 + ${base}).</p></div>`,
                messageMode
            );
            continue;
        }
        await t.update({ 'system.passives.infection': { turns: 4, base } });
        if (!t.statuses.has('envenenado'))
            await t.toggleStatusEffect('envenenado', { active: true });
        await postCard(
            actor,
            `<div class="nas-chat-card"><p><strong>Infecção:</strong> ${esc(t.name)} infectado: dano crescente <strong>2/4/6/6 + ${base}</strong> (envenenamento) por até 4 turnos. Humanos não tratam em combate; Onis testam VIT (CD 16).</p></div>`,
            messageMode
        );
    }
}

/** Passives fed by using a Form: Chamas heats the equipped weapon; Neve's 1st Form stacks Congelar. */
async function formPassives(actor, form, flameWeapon) {
    const key = actor.system.derived.breathing?.key;
    if (key === 'chamas' && FLAME_HEAT[form.id]) {
        if (!flameWeapon)
            return ui.notifications.info('Fogo Fátuo: equipe uma arma para acumular Esquentar.');
        const heat = addFlameHeat(flameWeapon.system.heat, form.id);
        await flameWeapon.update({ 'system.heat': heat });
        const t = flameTier(heat);
        ui.notifications.info(
            `${flameWeapon.name}: Esquentar ${heat}/60 (acerto +${t.hit}, dano da arma +${t.weaponDamage}${t.techniqueDie ? `, técnicas +${t.techniqueDie}` : ''}).`
        );
    }
}

/** Neve · Congelar: +1 stack when the 1st Form's hit is confirmed on its chat card ("Toda vez que você acertar"). */
export async function addFreezeStack(actor) {
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha marca o acerto.');
    const stacks = addFreeze(actor.system.passives.freeze);
    await actor.update({ 'system.passives.freeze': stacks });
    ui.notifications.info(
        `Congelar: ${stacks}/${FREEZE_STACKS}${stacks >= FREEZE_STACKS ? ' · pronto (Ação Única na aba Combate)' : ''}.`
    );
}

/** Fogo Fátuo tier of a weapon in a Chamas user's hands (null otherwise). */
const flameTierOf = (actor, item) =>
    item && actor.system.derived.breathing?.key === 'chamas' ? flameTier(item.system.heat) : null;

const equippedWeapon = (actor) =>
    actor.items.find((i) => i.type === 'weapon' && i.system.equipped) ?? null;

/** Passive bonuses on attribute tests: Vento's scars (+CAR), Resistência Vital (+VIT) and the Veneno toxicWound (−Esquiva/Bloqueio). */
function passiveTestBonuses(actor, attrId) {
    const p = actor.system.passives;
    if (!p) return [];
    return [
        attrId === 'car' && p.scars
            ? { label: 'Cicatrizes (Sangue Especial)', value: p.scars }
            : null,
        attrId === 'vit' && p.windVit
            ? { label: 'Resistência Vital (Sangue Especial)', value: p.windVit }
            : null,
        (attrId === 'for' || attrId === 'dex') && p.toxicWound
            ? { label: 'Ferida Tóxica/Estocada (Veneno)', value: -p.toxicWound }
            : null,
    ].filter(Boolean);
}

/**
 * Damage roll with the fixed-damage channel and an optional manual term; the chat card carries Apply/Heal.
 * `crit` doubles the final total (legacy weapon-service: "dano final ×2").
 */
export async function rollDamage(
    actor,
    formula,
    label,
    types = [],
    manual = '',
    {
        crit = false,
        messageMode,
        extraTerms = [],
        multiplier = 1,
        hammer = false,
        wound = null,
        woundFormula = '',
    } = {}
) {
    const fixed = actor.system.derived?.bonuses?.danoFixo?.total ?? 0;
    const term = manualTerm(manual);
    if (manual && !term)
        ui.notifications.warn(`Bônus manual ignorado: "${manual}" não é número nem dado.`);
    const base =
        `${formula}${fixed ? ` + ${fixed}` : ''}${term ? ` ${term}` : ''}${extraTerms.map((t) => ` ${t}`).join('')}`.replace(
            /\+ -/g,
            '- '
        );
    // Order: critical ×2, then Fogo Fátuo ×1.5 ("after all calculations"), then Martelo do Julgamento halves.
    const finish = (f) => {
        const full = flameMultiplied(crit ? `(${f}) * 2` : f, { multiplier });
        return hammer ? hammerFormula(full) : full;
    };
    const shared = wound !== null; // the Ferida share is inside this same total
    const keys = types.map(normalizeDamageType).filter((t) => !shared || t !== 'ferida');
    const typeText = [...keys.map((t) => DAMAGE_TYPES[t] ?? t), shared ? 'parte em Ferida' : '']
        .filter(Boolean)
        .join(', ');
    const sonoroCd = keys.includes('sonoro')
        ? 10 +
          (actor.system.derived?.attributes?.dex ?? 0) +
          (actor.system.derived?.attributes?.fdv ?? 0)
        : null;
    const tags = [
        crit ? 'CRÍTICO ×2' : '',
        multiplier > 1 ? `Fogo Fátuo ×${multiplier}` : '',
        hammer ? 'Martelo: metade, ignora resistências' : '',
        keys.includes('trovejante') ? 'irredutível' : '',
    ].filter(Boolean);
    const flavor = `Dano: ${label}${tags.length ? ` · ${tags.join(' · ')}` : ''}`;
    const roll = await rollToChat(
        finish(base),
        actor,
        `${flavor}${typeText ? ` (${typeText})` : ''}`,
        { messageMode }
    );
    // Dano de Ferida como parte do golpe (Tipos de Dano): only the indicated component lowers the maximum PDV.
    const woundRoll = woundFormula
        ? await rollToChat(finish(woundFormula), actor, `${flavor} (Ferida)`, { messageMode })
        : null;
    const total = roll.total + (woundRoll?.total ?? 0);
    const parts = shared ? splitWound(total, wound, keys) : [{ amount: roll.total, types: keys }];
    if (woundRoll) parts.push({ amount: woundRoll.total, types: ['ferida'] });
    const buckets = damageBuckets(parts);
    // `data-amount`/`data-types` stay for whoever reads the flat pair; "Aplicar" and "Metade" use the components.
    const dataAttrs = (amount, list) =>
        `data-amount="${amount}" data-types="${esc([...new Set(list.flatMap((p) => p.types))].join(','))}" data-components="${esc(JSON.stringify(list))}"`;
    await postCard(
        actor,
        `<div class="nas-chat-card nas-damage-card"><p><strong>${total}</strong> de dano${crit ? ' <em>(crítico)</em>' : ''}${hammer ? ' <em>(ignora resistências)</em>' : ''}${keys.includes('trovejante') ? ' <em>(irredutível)</em>' : ''}${typeText ? ` · ${esc(typeText)}` : ''}</p>
      ${shared || woundRoll ? `<p><strong>${buckets.common}</strong> comum + <strong>${buckets.wound}</strong> Ferida (reduz o PDV máximo).</p>` : ''}
      ${buckets.ambiguous ? `<p class="nas-muted">${WOUND_UNSPLIT}</p>` : ''}
      ${sonoroCd ? `<p class="nas-muted">Sonoro: não pode ser esquivado ou bloqueado; teste de VIT contra CD <strong>${sonoroCd}</strong> (10 + DEX + FDV do causador) para metade do dano.</p>` : ''}
      <div class="nas-chat-buttons">
        <button type="button" data-nas-apply="damage" ${dataAttrs(total, parts)} data-crit="${crit ? 1 : 0}"><i class="fa-solid fa-burst"></i> Aplicar dano</button>
        <button type="button" data-nas-apply="half" ${dataAttrs(Math.floor(total / 2), halveComponents(parts))}>Metade</button>
        <button type="button" data-nas-apply="heal" data-amount="${total}"><i class="fa-solid fa-heart"></i> Curar</button>
      </div><p class="nas-muted">Aplica nos tokens alvo (ou selecionados).</p></div>`,
        messageMode
    );
    return roll;
}

/* ---------------------------------------------------------------- Weapons ---------------------------------------------------------------- */

const weaponProfile = (item) => item?.system?.profile ?? null;
const toxicCloudExtra = (actor) => {
    const tc = actor.system.passives?.toxicCloud;
    if (!tc?.turns) return 0;
    return toxicCloudBonus(
        tc.level,
        actor.system.derived.attributes.car,
        actor.system.derived.attributes.dex
    );
};
const isStoneUser = (actor) => actor.system.derived?.breathing?.key === 'pedra';

/** Hit attributes the profile allows (profile list, else the weapon's) and the default = highest current value. */
function hitChoices(actor, item, profile = weaponProfile(item)) {
    const attrs = !item
        ? COMBAT_TESTS.acerto.attrs
        : profile?.hitAttrs?.length
          ? profile.hitAttrs
          : hitAttributes(item.system);
    const values = actor.system.derived.attributes;
    return { attrs, best: attrs.reduce((a, b) => (values[b] > values[a] ? b : a)) };
}

/** Critical threshold of the weapon in this actor's hands (Pedra: Quebra stacks + Mundo Transparente Grau II+). */
export function weaponThreshold(actor, item, profile = weaponProfile(item)) {
    const mt = actor.system.derived?.mundoTransparente ?? {};
    if (!item) return mundoTransparenteCritThreshold(20, mt);
    const base = critThreshold(item.system, profile);
    const withStone = isStoneUser(actor)
        ? stoneCritThreshold(base, item.system.stoneBreak, actor.system.derived.attributes.for)
        : base;
    return mundoTransparenteCritThreshold(withStone, mt);
}

/**
 * Attack dialog (legacy hit-dialog): hit attribute (weapon allows FOR/DEX, DEX or FOR; default = higher), number
 * of attempts (1–20, each confirmed before the next), optional CD, reminders, manual bonus, visibility, roll mode.
 * `item` null = bare Acerto (FOR or DEX, critical 20). Returns the options or null.
 */
export async function askAttack(
    actor,
    item,
    { secondary = false, hammer = false, mode = 'normal' } = {}
) {
    if (blockedByDeath(actor, 'ataque')) return null;
    const single = secondary || hammer;
    const sys = actor.system;
    const profile = weaponProfile(item);
    const { attrs, best } = hitChoices(actor, item, profile);
    const proficient = !item || weaponProficient(sys, item);
    const ch = sys.derived.bonuses.acerto;
    const radios = attrs
        .map(
            (
                a
            ) => `<label class="nas-level-option"><input type="radio" name="attr" value="${a}" ${a === best ? 'checked' : ''}>
      <strong>${ATTR[a]}</strong> <span>${sys.derived.attributes[a]}</span></label>`
        )
        .join('');
    const notes = [
        proficient
            ? ''
            : 'Sem proficiência nesta arma: o atributo não entra no acerto nem no dano.',
        secondary && profile?.secondNoAttr ? '2º golpe: sem atributo.' : '',
        secondary && profile?.secondPenalty ? `2º golpe: ${profile.secondPenalty} no acerto.` : '',
        ...(ch?.sources ?? []).map(
            (s) => `${s.label} ${s.value > 0 ? '+' : ''}${s.value} (Acerto)`
        ),
    ].filter(Boolean);
    const bareCrit = mundoTransparenteCritThreshold(20, sys.derived?.mundoTransparente ?? {});
    const head = item
        ? `<strong>${esc(profile?.name ?? item.name)}</strong> · crítico ${weaponThreshold(actor, item, profile)}+${item.system.stoneBreak && isStoneUser(actor) ? ` (Quebra ${item.system.stoneBreak})` : ''}`
        : `<strong>Sem arma</strong> · crítico ${bareCrit}+`;
    const read = (m) => (event, button) => {
        const f = button.form.elements;
        return {
            mode: m,
            manual: f.manual.value,
            attrId: f.attr.value,
            attempts: Number(f.attempts?.value) || 1,
            cd: Number(f.cd.value) || 0,
            messageMode: f.messageMode.value,
            reminders: readReminderIds(button.form, actor, 'acerto'),
        };
    };
    return DialogV2.wait({
        window: {
            title: `${item?.name ?? 'Acerto'}: ${secondary ? '2º golpe' : hammer ? 'Martelo do Julgamento' : 'ataque'}`,
        },
        position: { width: 460 },
        content: `<div class="nas-dialog"><p>${head}</p>
      <div class="nas-level-list nas-level-list--row">${radios}</div>
      ${notes.length ? `<p class="nas-muted">${esc(notes.join(' · '))}</p>` : ''}
      ${reminderBlock(actor, 'acerto', best)}
      ${MANUAL_FIELD('manual', 'Bônus manual no acerto', 'Somado em cada tentativa.')}
      <div class="nas-dialog-row">
        ${single ? '' : `<label class="nas-dialog-field">Tentativas<input type="number" name="attempts" min="1" max="20" value="1"></label>`}
        ${CD_FIELD}
      </div>
      ${single ? '' : `<small class="nas-muted">Várias tentativas: uma rolagem por vez; você confirma Acertou/Errou antes da próxima. A ação de Ataque é gasta uma vez.</small>`}
      ${messageModeField()}</div>`,
        buttons: Object.entries(ROLL_MODES).map(([id, m]) => ({
            action: id,
            label: m.label,
            default: id === mode,
            callback: read(id),
        })),
        rejectClose: false,
    });
}

/** Confirmation between attempts (legacy openHitConfirmationDialog). Returns { hit, continue } | { stop } | null. */
async function confirmHit({ index, of, total, natural, threshold, crit, cd, name }) {
    const last = index >= of;
    return DialogV2.wait({
        window: { title: `Confirmar acerto ${index}/${of}` },
        position: { width: 420 },
        content: `<div class="nas-dialog nas-hit-confirm">
      <span class="nas-muted">TENTATIVA ${index} DE ${of}${name ? ` · ${esc(name)}` : ''}</span>
      <div class="nas-hit-total"><small>Resultado</small><strong>${total}</strong></div>
      <p>Natural <strong>${natural ?? '—'}</strong> · crítico ${threshold}+ · ${crit ? '<strong class="nas-crit">CRÍTICO</strong>' : 'acerto normal'}</p>
      ${cd ? `<p class="nas-cd ${total >= cd ? 'is-success' : 'is-failure'}">CD ${cd}: ${total >= cd ? 'superada' : 'não superada'}</p>` : ''}
      <p>${last ? 'Última tentativa.' : 'Acertou? Depois do dano você segue para a próxima tentativa.'}</p>
      ${last ? '' : `<label class="nas-check"><input type="checkbox" name="stop"> <span>Encerrar a sequência depois deste resultado</span></label>`}</div>`,
        buttons: [
            {
                action: 'hit',
                label: 'Acertou',
                default: true,
                callback: (e, b) => ({
                    hit: true,
                    continue: !last && !b.form.elements.stop?.checked,
                }),
            },
            {
                action: 'miss',
                label: 'Errou',
                callback: (e, b) => ({
                    hit: false,
                    continue: !last && !b.form.elements.stop?.checked,
                }),
            },
            { action: 'stop', label: 'Encerrar', callback: () => ({ stop: true }) },
        ],
        rejectClose: false,
    });
}

/** One attack roll + its chat card. `mods` = reminders/status already resolved for the whole sequence. */
async function attackRoll(
    actor,
    item,
    {
        manual,
        attrId,
        secondary,
        cd,
        messageMode,
        mods,
        index,
        of,
        hammer = false,
        corteAntecipado = false,
    }
) {
    const sys = actor.system;
    const profile = weaponProfile(item);
    const proficient = !item || weaponProficient(sys, item);
    const flame = flameTierOf(actor, item);
    const hit =
        (item
            ? weaponHitBonus(profile, sys.derived.attributes[attrId], { proficient, secondary })
            : sys.derived.attributes[attrId]) + (flame?.hit ?? 0);
    const channel = sys.derived.bonuses.acerto?.total ?? 0;
    const term = manualTerm(manual);
    const usesAttr = proficient && !(secondary && profile?.secondNoAttr);
    const parts = [usesAttr ? `${ATTR[attrId]} ${sys.derived.attributes[attrId]}` : 'sem atributo'];
    if (secondary && profile?.secondPenalty) parts.push(`2º golpe ${profile.secondPenalty}`);
    if (channel) parts.push(`Acerto ${channel > 0 ? '+' : ''}${channel}`);
    if (flame?.hit) parts.push(`Fogo Fátuo +${flame.hit}`);
    for (const r of mods.chosen) parts.push(`${r.label}${r.bonus ? ` ${r.bonus}` : ''}`);
    if (term) parts.push(`Manual ${term.replace(' ', '')}`);
    const name = `${hammer ? 'Martelo do Julgamento · ' : ''}${item ? `${item.name} · ${profile.name}` : 'Acerto'}`;
    const formula = `${testFormula(mods.finalMode, hit, channel, term)}${mods.terms.map((t) => ` ${t}`).join('')}`;
    const roll = await rollToChat(
        formula,
        actor,
        `${name}${secondary ? ' · 2º golpe' : ''}${of > 1 ? ` · tentativa ${index}/${of}` : ''} · ${parts.join(' · ')} · ${ROLL_MODES[mods.finalMode].label}${mods.changedMode ? ' (status/lembrete)' : ''}`,
        { messageMode }
    );
    const nat = naturalResult(roll.dice[0]?.results ?? []);
    const threshold = item
        ? weaponThreshold(actor, item, profile)
        : mundoTransparenteCritThreshold(20, sys.derived?.mundoTransparente ?? {});
    const blocked = actor.statuses.has('fadiga_corporal');
    const crit = isCritical(nat, threshold, { blocked });
    const data = `data-actor="${actor.uuid}" data-item="${item?.id ?? ''}"`;
    const critLine = crit
        ? `<p class="nas-crit"><i class="fa-solid fa-bolt"></i> CRÍTICO (natural ${nat}, margem ${threshold}+): se acertar, dano ×2 e +1 Fôlego.</p>`
        : blocked && nat >= threshold
          ? `<p class="nas-muted">Natural ${nat} na margem, mas Fadiga Corporal bloqueia o crítico.</p>`
          : '';
    const unity =
        game.combat?.started &&
        canUseUnidade({
            level: sys.level,
            used: sys.abilities?.unidadeUsed,
            pdr: sys.resources.pdr.value,
            cd,
            total: roll.total,
            natural: nat,
            label: name,
        })
            ? `<button type="button" data-nas-ability="unidade" data-actor="${actor.uuid}" data-formula="${esc(formula)}" data-label="${esc(name)}" data-total="${roll.total}" data-cd="${cd}" data-natural="${nat ?? ''}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-hand-fist"></i> Unidade de Corpo e Alma (4 PDR)</button>`
            : '';
    await postCard(
        actor,
        `<div class="nas-chat-card nas-attack-card${crit ? ' is-crit' : ''}">
      <h3>${hammer ? 'Martelo do Julgamento · ' : ''}${esc(item?.name ?? 'Acerto')}</h3><p>${item ? esc(profile.name) : 'Sem arma'}${secondary ? ' · 2º golpe' : ''}${of > 1 ? ` · tentativa ${index}/${of}` : ''} · Acerto <strong>${roll.total}</strong> (natural ${nat ?? '—'})</p>
      ${critLine}
      ${cd ? `<p class="nas-cd ${roll.total >= cd ? 'is-success' : 'is-failure'}">CD ${cd}: ${roll.total >= cd ? 'superada' : 'não superada'}</p>` : ''}
      <div class="nas-chat-buttons">
        ${of > 1 ? '' : `<button type="button" data-nas-weapon="damage" ${data} data-crit="${crit ? 1 : 0}" data-secondary="${secondary ? 1 : 0}" data-hammer="${hammer ? 1 : 0}" data-corte="${corteAntecipado ? 1 : 0}"><i class="fa-solid fa-burst"></i> Acertou: rolar dano</button>`}
        ${item && !secondary && !hammer && !corteAntecipado && profile.attacks > 1 ? `<button type="button" data-nas-weapon="second" ${data}><i class="fa-solid fa-khanda"></i> 2º golpe</button>` : ''}
        ${unity}
      </div><p class="nas-muted">${of > 1 ? 'Confirme o acerto no diálogo da sequência.' : 'O Mestre compara com a defesa do alvo. Shift-clique rola sem diálogo.'}</p></div>`,
        messageMode
    );
    return { roll, crit, natural: nat, threshold, name };
}

/**
 * Attack sequence (weapon or bare Acerto): spends Ataque once (the 2nd strike of a two-weapon profile is part of
 * the same action); each attempt rolls d20 + attribute (if proficient) + Acerto channel + reminders + manual.
 * Critical = kept natural ≥ weapon threshold (20 without weapon), blocked by Fadiga Corporal.
 * One attempt: the card's "Acertou" button rolls damage. Several: each result is confirmed in a dialog and a hit
 * goes straight to the damage dialog.
 */
export async function attackWithWeapon(actor, item, opts = {}) {
    const {
        mode = 'normal',
        manual = '',
        secondary = false,
        cd = 0,
        messageMode,
        hammer = false,
        corteAntecipado = false,
    } = opts;
    const sys = actor.system;
    const profile = weaponProfile(item);
    if (item && !profile) return ui.notifications.warn(`${item.name}: arma sem perfil de dano.`);
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha ataca.');
    if (blockedByDeath(actor, 'ataque')) return null;
    if (!secondary && !hammer && !corteAntecipado && sys.actions.ataque)
        ui.notifications.warn(`${actor.name}: Ação de Ataque já usada neste turno.`);
    if (manual && !manualTerm(manual))
        ui.notifications.warn(`Bônus manual ignorado: "${manual}" não é número nem dado.`);
    // Shift-click (no dialog) uses the same default as the dialog: the highest allowed attribute.
    const choices = hitChoices(actor, item, profile);
    const attrId = choices.attrs.includes(opts.attrId) ? opts.attrId : choices.best;
    const attempts =
        secondary || hammer || corteAntecipado
            ? 1
            : Math.min(20, Math.max(1, Math.trunc(Number(opts.attempts) || 1)));
    const ids = opts.reminders ?? readReminderIds(null, actor, 'acerto');
    const mods = rollModifiers(actor, { attrId, scope: 'acerto', ids, mode });
    // The Martelo extra attack happens "na mesma ação" and Corte Antecipado spends Reação: neither spends Ataque.
    if (!secondary && !hammer && !corteAntecipado && !sys.actions.ataque)
        await actor.update({ 'system.actions.ataque': true });
    let last = null;
    for (let index = 1; index <= attempts; index++) {
        last = await attackRoll(actor, item, {
            manual,
            attrId,
            secondary,
            cd,
            messageMode,
            mods,
            index,
            of: attempts,
            hammer,
            corteAntecipado,
        });
        if (attempts === 1) break;
        const d = await confirmHit({
            index,
            of: attempts,
            total: last.roll.total,
            natural: last.natural,
            threshold: last.threshold,
            crit: last.crit,
            cd,
            name: last.name,
        });
        if (!d || d.stop) break;
        if (d.hit)
            await damageFlow(actor, item, {
                crit: last.crit,
                secondary,
                messageMode,
                hammer,
                corteAntecipado,
            });
        if (!d.continue) break;
    }
    await consumeUsed(actor, ids);
    return last;
}

/* ---------------------------------------------------------------- Damage dialog ---------------------------------------------------------------- */

/** Damage entry of a weapon hit (formula already carries dice, rank die, fixed and attributes). */
function weaponEntry(actor, item, secondary = false) {
    const sys = actor.system;
    const profile = weaponProfile(item);
    const proficient = weaponProficient(sys, item);
    const flame = flameTierOf(actor, item);
    return {
        label: `${item.name} · ${profile.name}${secondary ? ' (2º golpe)' : ''}${flame?.weaponDamage ? ` · Fogo Fátuo +${flame.weaponDamage}` : ''}`,
        formula: weaponDamageFormula(item.system, profile, sys.derived.attributes, {
            proficient,
            level: sys.level,
            secondary,
        }),
        fixed: (flame?.weaponDamage ?? 0) + toxicCloudExtra(actor),
        attrs: [],
        types: (profile.types?.length ? profile.types : item.system.damageTypes).map(
            normalizeDamageType
        ),
    };
}

const ATTR_IDS = Object.keys(ATTR);

function entryRow(e, attrs) {
    const types = new Set((e.types ?? []).map(normalizeDamageType));
    const on = new Set(e.attrs ?? []);
    return `<div class="nas-dmg-entry" data-label="${esc(e.label ?? '')}">
    <div class="nas-dmg-entry-bar">
      <input type="text" class="e-formula" value="${esc(e.formula ?? '')}" placeholder="2d6, 4d6kh3, 1d8 + @for" autocomplete="off" spellcheck="false">
      <input type="number" class="e-fixed" value="${Number(e.fixed) || ''}" placeholder="+ fixo">
      <button type="button" class="nas-icon-btn" data-dmg="remove" aria-label="Remover entrada"><i class="fa-solid fa-xmark"></i></button>
    </div>
    ${e.label ? `<small class="nas-muted">${esc(e.label)}</small>` : ''}
    <div class="nas-dmg-attrs">${ATTR_IDS.map((a) => `<label><input type="checkbox" class="e-attr" value="${a}" ${on.has(a) ? 'checked' : ''}> ${ATTR[a]} ${attrs[a]}</label>`).join('')}</div>
    <details class="nas-dmg-types"><summary>Tipos: <span>${[...types].map((t) => DAMAGE_TYPES[t] ?? t).join(', ') || 'nenhum'}</span></summary>
      ${Object.entries(DAMAGE_TYPES)
          .map(
              ([k, l]) =>
                  `<label><input type="checkbox" class="e-type" value="${k}" ${types.has(k) ? 'checked' : ''}> ${l}</label>`
          )
          .join('')}
    </details></div>`;
}

function collectEntries(root) {
    return [...root.querySelectorAll('.nas-dmg-entry')].map((el) => ({
        label: el.dataset.label || '',
        formula: el.querySelector('.e-formula').value.trim(),
        fixed: Number(el.querySelector('.e-fixed').value) || 0,
        attrs: [...el.querySelectorAll('.e-attr:checked')].map((i) => i.value),
        types: [...el.querySelectorAll('.e-type:checked')].map((i) => i.value),
    }));
}

/**
 * Damage dialog (legacy damage-dialog): entries (free formula with dice/kh/kl/@attr, fixed, attributes, types),
 * "+ Dano da arma", presets, reminders for damage, PDR to spend, critical toggle, visibility and a live preview.
 * Returns { name, entries, pdr, crit, messageMode, reminders, savePreset } or null.
 */
export async function askDamage(
    actor,
    {
        title = 'Rolar dano',
        name = '',
        entries = [],
        crit = false,
        pdr = 0,
        pontoVitalEligible = false,
    } = {}
) {
    const attrs = actor.system.derived.attributes;
    const presets = actor.system.damagePresets ?? [];
    const weapons = actor.items.filter((i) => i.type === 'weapon' && i.system.profile);
    const render = (event, dialog) => {
        const root = dialog.element;
        const box = root.querySelector('.nas-dmg-entries');
        if (!box || box.dataset.ready) return;
        box.dataset.ready = '1';
        const preview = root.querySelector('.nas-dmg-preview code');
        const update = () => {
            const r = entriesFormula(collectEntries(root), attrs);
            const fixed = actor.system.derived.bonuses?.danoFixo?.total ?? 0;
            preview.textContent = r.invalid.length
                ? `Entrada ${r.invalid.join(', ')}: fórmula inválida`
                : `${r.formula || '—'}${r.formula && fixed ? ` + ${fixed} (Dano fixo)` : ''}`;
            preview.classList.toggle('is-invalid', r.invalid.length > 0);
            root.querySelectorAll('.nas-dmg-types').forEach((d) => {
                d.querySelector('summary span').textContent =
                    [...d.querySelectorAll('.e-type:checked')]
                        .map((i) => DAMAGE_TYPES[i.value])
                        .join(', ') || 'nenhum';
            });
        };
        const add = (e) => {
            box.insertAdjacentHTML('beforeend', entryRow(e, attrs));
            update();
        };
        (entries.length ? entries : [{}]).forEach(add);
        root.addEventListener('input', update);
        root.addEventListener('change', (ev) => {
            if (ev.target.name !== 'preset' || !ev.target.value) return update();
            const p = presets.find((x) => x.id === ev.target.value);
            if (!p) return;
            box.innerHTML = '';
            p.entries.forEach(add);
            root.querySelector('[name="pdr"]').value = p.pdr || 0;
            if (!root.querySelector('[name="name"]').value)
                root.querySelector('[name="name"]').value = p.name;
        });
        root.addEventListener('click', (ev) => {
            const b = ev.target.closest('[data-dmg]');
            if (!b) return;
            ev.preventDefault();
            if (b.dataset.dmg === 'add') add({});
            if (b.dataset.dmg === 'remove') {
                b.closest('.nas-dmg-entry').remove();
                update();
            }
            if (b.dataset.dmg === 'weapon') {
                const w = actor.items.get(root.querySelector('[name="weaponPick"]').value);
                if (w) add(weaponEntry(actor, w));
            }
        });
    };
    return DialogV2.wait({
        window: { title },
        position: { width: 560 },
        classes: ['nas-damage-window'],
        render,
        content: `<div class="nas-dialog nas-damage-dialog">
      <div class="nas-dialog-row">
        <label class="nas-dialog-field">Nome do ataque<input type="text" name="name" value="${esc(name)}" placeholder="ex.: Corte Celestial"></label>
        ${presets.length ? `<label class="nas-dialog-field">Preset<select name="preset"><option value="">—</option>${presets.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}
      </div>
      <div class="nas-dmg-head"><strong>Entradas de dano</strong>
        <span><button type="button" data-dmg="add"><i class="fa-solid fa-plus"></i> Entrada</button>
        ${
            weapons.length
                ? `<select name="weaponPick">${weapons.map((w) => `<option value="${w.id}" ${w.system.equipped ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select>
          <button type="button" data-dmg="weapon"><i class="fa-solid fa-khanda"></i> Dano da arma</button>`
                : ''
        }</span></div>
      <div class="nas-dmg-entries"></div>
      ${reminderBlock(actor, 'dano')}
      <div class="nas-dialog-row">
        <label class="nas-dialog-field">PDR a gastar<input type="number" name="pdr" min="0" value="${Number(pdr) || 0}"></label>
        ${messageModeField()}
      </div>
      <label class="nas-check"><input type="checkbox" name="crit" ${crit ? 'checked' : ''}> <span><strong>Foi crítico?</strong> <small>Dobra o dano final.</small></span></label>
      ${pontoVitalEligible ? `<label class="nas-check"><input type="checkbox" name="pontoVital"> <span><strong>Ponto Vital (+1d6 físico)</strong> <small>Mundo Transparente Grau II+ · 1×/turno na Ação de Ataque (dobra no crítico).</small></span></label>` : ''}
      <label class="nas-dialog-field">Salvar como preset <small>(nome; vazio = não salva)</small><input type="text" name="savePreset" placeholder="ex.: Rengoku crítico"></label>
      <p class="nas-dmg-preview">Fórmula: <code>—</code></p></div>`,
        buttons: [
            {
                action: 'roll',
                label: 'Rolar dano',
                default: true,
                callback: (e, b) => {
                    const f = b.form.elements;
                    return {
                        name: f.name.value.trim(),
                        entries: collectEntries(b.form),
                        pdr: Math.max(0, Number(f.pdr.value) || 0),
                        crit: f.crit.checked,
                        pontoVital: Boolean(f.pontoVital?.checked),
                        messageMode: f.messageMode.value,
                        reminders: readReminderIds(b.form, actor, 'dano'),
                        savePreset: f.savePreset.value.trim(),
                    };
                },
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
}

/**
 * Roll what the damage dialog returned: sum of entries + reminders, spends PDR, optional preset save.
 * `fromHit` = the damage of a confirmed attack: a critical there gives +1 Fôlego and Pedra's Quebra may stack.
 */
export async function rollDamageEntries(
    actor,
    res,
    { item = null, secondary = false, fromHit = false, corteAntecipado = false } = {}
) {
    const sys = actor.system;
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha rola este dano.');
    const entries = [...(res.entries ?? [])];
    let usedPontoVital = false;
    if (res.pontoVital && fromHit && !corteAntecipado && !secondary && !res.hammer) {
        const pvTypes = eligiblePhysicalTypes(entriesTypes(entries));
        if (
            canUsePontoVital({
                ...(sys.derived?.mundoTransparente ?? {}),
                used: sys.mundoTransparente?.pontoVitalUsed,
                isAttackAction: true,
                types: pvTypes,
            })
        ) {
            entries.push({
                label: 'Ponto Vital',
                formula: '1d6',
                fixed: 0,
                attrs: [],
                types: [pvTypes[0]],
            });
            usedPontoVital = true;
        }
    }
    const {
        formula,
        woundFormula,
        types: rollTypes,
        invalid,
    } = damageFormulas(entries, sys.derived.attributes);
    if (invalid.length)
        return ui.notifications.warn(
            `Dano não rolado: fórmula inválida na entrada ${invalid.join(', ')} (use dados, kh/kl, números e @atributo).`
        );
    if (!formula) return ui.notifications.warn('Dano não rolado: nenhuma entrada com valor.');
    if (res.pdr > sys.resources.pdr.value)
        return ui.notifications.warn(
            `PDR insuficiente: ${res.pdr} pedido, ${sys.resources.pdr.value} disponível.`
        );
    if (res.pdr && blockedByDeath(actor, 'pdr')) return;
    if (res.pdr)
        await actor.update({ 'system.resources.pdr.value': sys.resources.pdr.value - res.pdr });
    if (usedPontoVital) await actor.update({ 'system.mundoTransparente.pontoVitalUsed': true });
    const mods = rollModifiers(actor, { scope: 'dano', ids: res.reminders ?? [] });
    const types = entriesTypes(entries);
    const label = [
        res.name || entries.find((e) => e.label)?.label || 'Dano',
        usedPontoVital ? 'Ponto Vital +1d6' : '',
        ...mods.chosen.map((r) => `${r.label} ${r.bonus}`),
    ]
        .filter(Boolean)
        .join(' · ');
    const multiplier = fromHit ? (flameTierOf(actor, item)?.multiplier ?? 1) : 1;
    const roll = await rollDamage(actor, formula, label, rollTypes, '', {
        crit: res.crit,
        messageMode: res.messageMode,
        extraTerms: mods.terms,
        multiplier,
        hammer: res.hammer,
        woundFormula,
    });
    await consumeUsed(actor, res.reminders);
    if (res.savePreset) {
        const preset = {
            id: foundry.utils.randomID(),
            name: res.savePreset,
            entries: res.entries,
            pdr: res.pdr,
        };
        await actor.update({
            'system.damagePresets': [
                ...sys.damagePresets.filter((p) => p.name !== res.savePreset),
                preset,
            ],
        });
        ui.notifications.info(`Preset de dano "${res.savePreset}" salvo.`);
    }
    if (fromHit)
        await afterHitDamage(actor, item, {
            crit: res.crit,
            secondary,
            types,
            hammer: res.hammer,
            messageMode: res.messageMode,
        });
    return roll;
}

/** Effects of a confirmed hit's damage: critical → +1 Fôlego; Pedra · Quebra on a Concussão weapon hit. */
async function afterHitDamage(
    actor,
    item,
    { crit, secondary, types, hammer = false, messageMode }
) {
    const sys = actor.system;
    const f = sys.resources.folego;
    if (crit && f.max !== null) {
        await actor.update({ 'system.resources.folego.value': folegoGain(f.value, f.max) });
        ui.notifications.info(`${actor.name}: Crítico! +1 Fôlego.`);
    }
    // Metal · Martelo do Julgamento: after the damage of a standard critical, an extra attack in the same action.
    if (crit && !hammer && actor.system.derived.breathing?.key === 'metal') {
        const data = `data-actor="${actor.uuid}" data-item="${item?.id ?? ''}"`;
        await postCard(
            actor,
            `<div class="nas-chat-card nas-attack-card"><h3>Martelo do Julgamento</h3>
      <p>Crítico padrão: ataque adicional na mesma ação (acerto padrão), metade do dano arredondada para cima, ignora resistências.</p>
      <div class="nas-chat-buttons"><button type="button" data-nas-weapon="hammer" ${data}><i class="fa-solid fa-hammer"></i> Atacar com o Martelo</button></div>
      <p class="nas-muted">Sinergia (Chamas, Pedra, Magma): um aliado pode gastar 1 PDR para o dano ser total; aplique pelo cartão.</p></div>`,
            messageMode
        );
    }
    // Pedra · Quebra: one stack per action that dealt Concussão with this weapon (the 2nd strike is the same action).
    if (item && !secondary && isStoneUser(actor) && isConcussion(types)) {
        const next = nextStoneBreak(item.system.stoneBreak, sys.derived.attributes.for);
        if (next !== item.system.stoneBreak) {
            await item.update({ 'system.stoneBreak': next });
            ui.notifications.info(
                `${item.name}: Quebra ${next} (crítico ${weaponThreshold(actor, item)}+).`
            );
        }
    }
    // Chamas · Brasas Ardentes: todo ataque/técnica ACERTADO dá +1 ponto no inimigo (faixas 5/10/20/30/40/50).
    if (actor.system.derived.breathing?.key === 'chamas') {
        for (const t of targetActors()) {
            if (t.type !== 'slayer' || !t.isOwner) continue;
            const before = flameHeatEffects(t.system.passives.flameHeat);
            const heat = Math.min(60, t.system.passives.flameHeat + 1);
            const fx = flameHeatEffects(heat);
            await t.update({ 'system.passives.flameHeat': heat });
            const dmg = (fx.damage5 - before.damage5) * 5;
            if (dmg) await applyToActor(t, dmg, false, []);
            if (fx.exhaustion > before.exhaustion)
                await applyExhaustion(t, fx.exhaustion - before.exhaustion);
            if (fx.stun2 && !before.stun2) {
                await t.toggleStatusEffect('atordoado', { active: true });
                await postCard(
                    actor,
                    `<div class="nas-chat-card"><p><strong>Brasas Ardentes:</strong> ${esc(t.name)} chegou a ${heat} pontos e fica <strong>Atordoado por 2 turnos</strong>.</p></div>`,
                    messageMode
                );
            }
        }
    }
    // Veneno · Artista do Venefício: crítico → envenenamento = nível de Respiração por 2 turnos (acumula com outra origem).
    if (crit && actor.system.derived.breathing?.key === 'veneno') {
        const lvl = actor.system.derived.breathingLevel;
        for (const t of targetActors()) {
            if (t.type !== 'slayer' || !t.isOwner) continue;
            await t.update({
                'system.ticks': addTick(t.system.ticks, 'envenenado', {
                    formula: String(lvl),
                    turns: 2,
                    stack: true,
                }),
            });
            if (!t.statuses.has('envenenado'))
                await t.toggleStatusEffect('envenenado', { active: true });
            await postCard(
                actor,
                `<div class="nas-chat-card"><p><strong>Artista do Venefício:</strong> ${esc(t.name)} sofre <strong>${lvl}</strong> de dano de envenenamento por 2 turnos (acumulável).</p></div>`,
                messageMode
            );
        }
    }
    // Usuário de Veneno · Envenenar (Rank C): todo acerto aplica envenenamento = Veneno do Usuário (CAR + ranks) por 2/3 turnos.
    if (
        actor.system.classId === POISON_CLASS_ID &&
        poisonRankActive(actor.system.derived?.classRank)
    ) {
        const pf = poisonFormula(
            actor.system.derived?.classRank ?? 'C',
            actor.system.derived.attributes.car
        );
        for (const t of targetActors()) {
            if (t.type !== 'slayer' || !t.isOwner) continue;
            await t.update({
                'system.ticks': addTick(t.system.ticks, 'envenenado', {
                    formula: pf.formula,
                    turns: pf.turns,
                    stack: true,
                }),
            });
            if (!t.statuses.has('envenenado'))
                await t.toggleStatusEffect('envenenado', { active: true });
        }
    }
}

/**
 * Damage after a hit: opens the damage dialog pre-filled with the weapon (crit already ticked), or rolls straight
 * away with `direct` (Shift-click). Without a weapon the dialog opens empty.
 */
export async function damageFlow(
    actor,
    item,
    {
        crit = false,
        secondary = false,
        messageMode,
        direct = false,
        hammer = false,
        corteAntecipado = false,
    } = {}
) {
    const entries = item ? [weaponEntry(actor, item, secondary)] : [];
    if (corteAntecipado && entries.length) {
        const pvTypes = eligiblePhysicalTypes(entriesTypes(entries));
        if (pvTypes.length)
            entries.push({
                label: 'Corte Antecipado (+1d6)',
                formula: '1d6',
                fixed: 0,
                attrs: [],
                types: [pvTypes[0]],
            });
    }
    const sys = actor.system;
    const pontoVitalEligible =
        !corteAntecipado &&
        !secondary &&
        !hammer &&
        canUsePontoVital({
            ...(sys.derived?.mundoTransparente ?? {}),
            used: sys.mundoTransparente?.pontoVitalUsed,
            isAttackAction: true,
            types: entries.length ? entriesTypes(entries) : ['cortante'],
        });
    if (direct && entries.length) {
        return rollDamageEntries(
            actor,
            {
                name: entries[0].label,
                entries,
                pdr: 0,
                crit,
                messageMode,
                hammer,
                reminders: readReminderIds(null, actor, 'dano'),
            },
            { item, secondary, fromHit: true, corteAntecipado }
        );
    }
    const res = await askDamage(actor, {
        title: `${item?.name ?? 'Acerto'}: dano`,
        name: entries[0]?.label ?? '',
        entries,
        crit,
        pontoVitalEligible,
    });
    return res
        ? rollDamageEntries(
              actor,
              { ...res, hammer },
              { item, secondary, fromHit: true, corteAntecipado }
          )
        : null;
}

/** Shift path kept for macros: weapon damage straight to chat. */
export const rollWeaponDamage = (actor, item, { crit = false, secondary = false } = {}) =>
    damageFlow(actor, item, { crit, secondary, direct: true });

/** One weapon equipped at a time; gear toggles freely. */
export async function toggleEquip(actor, item) {
    const on = !item.system.equipped;
    const updates = [{ _id: item.id, 'system.equipped': on }];
    if (on && item.type === 'weapon') {
        for (const w of actor.items)
            if (w.type === 'weapon' && w.id !== item.id && w.system.equipped)
                updates.push({ _id: w.id, 'system.equipped': false });
    }
    return actor.updateEmbeddedDocuments('Item', updates);
}

/** Use a gear item: consumables lose 1; a healing formula rolls and heals the targets (or the user); effect to chat. */
export async function useGear(actor, item) {
    const g = item.system;
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha usa o item.');
    // §1: quem está caído não age; um aliado usa o próprio item com o caído como alvo.
    if (blockedByDeath(actor, 'item')) return;
    if (g.quantity < 1) return ui.notifications.warn(`${item.name}: acabou.`);
    // Cura não traz um Morto de volta: sem outro alvo, o item não é consumido.
    const chosen = targetActors();
    const targets = chosen.length ? chosen : [actor];
    if (g.heal && targets.every((a) => a.statuses.has('morto')))
        return blockedByMorto(targets[0], `${item.name} não foi usado.`);
    if (g.category === 'consumivel') await item.update({ 'system.quantity': g.quantity - 1 });
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor }),
        flags: { [SYSTEM_ID]: { styled: true } },
        content: `<div class="nas-chat-card"><h3>${esc(item.name)}</h3><p>${esc(g.effect || 'Item usado.')}</p>
      ${g.category === 'consumivel' ? `<p class="nas-muted">Restam ${g.quantity - 1}.</p>` : ''}</div>`,
    });
    const heal = manualTerm(g.heal).replace(/^\+ /, '');
    if (g.heal && !heal)
        return ui.notifications.warn(`${item.name}: fórmula de cura "${g.heal}" inválida.`);
    if (!heal) return;
    const roll = await rollToChat(heal, actor, `Cura: ${item.name}`);
    for (const a of targets) await applyToActor(a, roll.total, true);
}

/** Catalog picker: copies a ported weapon into the actor as an embedded Item (the GM can still edit it). */
export async function addWeaponFromCatalog(actor) {
    const group = (cat, label) =>
        `<optgroup label="${label}">${WEAPONS.filter((w) => w.category === cat)
            .map((w) => `<option value="${w.id}">${esc(w.name)} · ${esc(w.type)}</option>`)
            .join('')}</optgroup>`;
    const id = await DialogV2.wait({
        window: { title: 'Adicionar arma do catálogo' },
        content: `<div class="nas-dialog"><label class="nas-dialog-field">Arma
      <select name="weapon">${group('basica', 'Armas Nichirin')}${group('especial', 'Armas especiais')}</select></label></div>`,
        buttons: [
            {
                action: 'add',
                label: 'Adicionar',
                default: true,
                callback: (e, b) => b.form.elements.weapon.value,
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
    const w = WEAPONS.find((x) => x.id === id);
    if (!w) return null;
    return actor.createEmbeddedDocuments('Item', [weaponItemData(w)]);
}

/**
 * Oni: o dano e a cura não são aplicados automaticamente nesta versão (PDV na ficha). Um golpe só grava as marcas que a
 * Regeneração Oni lê: Solar grava solarLock (janela de dois turnos), o status Regeneração Suprimida e hitSinceTurn.
 */
async function applyOniHit(actor, amount, healing, types, components, force) {
    if (!force && !actor.isOwner)
        return ui.notifications.error(`${actor.name}: só o Mestre ou o dono aplica (socket desligado).`);
    const list = components?.length ? components : [{ amount, types }];
    const marks = healing ? { solar: false, marked: false } : oniHitMarks(list);
    if (!marks.marked)
        return ui.notifications.warn(
            `${actor.name}: aplicação automática só para Caçador nesta versão; PDV e cura ficam na ficha.`
        );
    const update = { 'system.death.hitSinceTurn': 1 };
    if (marks.solar) {
        // Janela de 2 turnos: o golpe no turno livre (lock 1) não renova nem religa o status.
        const lock = solarLockHit(actor.system.death?.solarLock);
        update['system.death.solarLock'] = lock;
        if (lock >= 2 && !actor.statuses.has('regeneracao_suprimida'))
            await actor.toggleStatusEffect('regeneracao_suprimida', { active: true });
    }
    await actor.update(update);
    return ui.notifications.warn(
        `${actor.name}: marca de dano registrada na Regeneração Oni; PDV e cura ficam na ficha.`
    );
}

/** Apply damage/healing to one Slayer actor, handling falls, Death Marks, statuses and special damage types. */
export async function applyToActor(
    actor,
    amount,
    healing = false,
    types = [],
    { force = false, crit = false, components = null } = {}
) {
    const sys = actor.system;
    if (actor.type === 'oni') return applyOniHit(actor, amount, healing, types, components, force);
    if (actor.type !== 'slayer')
        return ui.notifications.warn(
            `${actor.name}: aplicação automática só para Caçador nesta versão.`
        );
    if (!force && !actor.isOwner)
        return ui.notifications.error(
            `${actor.name}: só o Mestre ou o dono aplica (socket desligado).`
        );
    const dead = actor.statuses.has('morto');
    if (healing) {
        if (blockedByMorto(actor, 'Cura não traz de volta (Vida e Morte §13).')) return;
        if ((sys.death?.necrotic ?? 0) > 0)
            return ui.notifications.warn(
                `${actor.name}: Dano Necrótico pendente bloqueia cura em combate (Tipos de Dano: mín. 24h / descanso longo).`
            );
        const r = applyHealing(
            { pdv: sys.resources.pdv.value, max: sys.resources.pdv.max },
            amount
        );
        if (r.revived && actor.statuses.has('beira_da_morte')) {
            // Vida e Morte §8: acordar de 0 PDV cobra +1 Exaustão, Desequilibrado e Reação bloqueada até o início do próximo turno.
            if (
                !(await wakeFromZero(actor, r.pdv, 1, {
                    'system.death.wakePenalty': true,
                    'system.actions.reacao': true,
                }))
            )
                return;
            if (!actor.statuses.has('desequilibrado'))
                await actor.toggleStatusEffect('desequilibrado', { active: true });
            await postCard(
                actor,
                `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> acordou de 0 PDV: <strong>+1 Exaustão</strong>, <strong>Desequilibrado</strong> e sem Reação até o início do próximo turno.</p></div>`
            );
            return;
        }
        await actor.update({
            'system.resources.pdv.value': r.pdv,
            ...(r.revived ? { 'system.death.marks': 0 } : {}),
        });
        return;
    }
    // Two parts, each with its own resistances: common damage (every rule below that reads `dealt`) and Ferida.
    const parts = damageBuckets(components ?? [{ amount, types }]);
    if (parts.ambiguous) ui.notifications.warn(`${actor.name}: ${WOUND_UNSPLIT}`);
    const resist = (value, list) => {
        const res = applyResistances(value, list, {
            resistances: sys.resistances,
            vulnerabilities: sys.vulnerabilities,
        });
        if (res.total !== value && res.note)
            ui.notifications.info(`${actor.name}: ${value} → ${res.total} (${res.note}).`);
        return res.total;
    };
    // Redução de Dano fixa de uma Forma (Armadura do Magma): tira do dano físico comum antes da Resistência de metade,
    // que segue igual. Sem RD ativa, a subtração é 0 e o caminho é o mesmo de antes.
    const rdCut = flatReductionCut(components ?? [{ amount, types }], sys.passives?.formRd);
    if (rdCut)
        ui.notifications.info(`${actor.name}: Redução de Dano ${rdCut} (Forma) no dano físico.`);
    const dealt = resist(parts.common - rdCut, parts.types);
    const woundDealt = resist(parts.wound, ['ferida']);
    // Vida e Morte §9: dano em quem JÁ está À Beira da Morte soma Marca (crítico/ferida = morte iminente); estabilizado cai com qualquer dano.
    // Quem já está Morto não ganha Marca, queda nem novo cartão de morte.
    const atBeira = !dead && sys.resources.pdv.value === 0 && actor.statuses.has('beira_da_morte');
    if (atBeira && actor.statuses.has('estabilizado'))
        await actor.toggleStatusEffect('estabilizado', { active: false });
    const typesSet = new Set(parts.types);
    // O dano comum sai do PDV atual; só o componente de Ferida (Tipos de Dano) reduz o PDV máximo, e o PDV que sobrou é
    // apenas ajustado ao novo teto, sem um segundo dano. Máximo 0 = morte (§11/§13), que não conta como queda.
    const r = applyDamage({ pdv: sys.resources.pdv.value, falls: sys.death.falls }, dealt);
    const wound =
        woundDealt > 0
            ? woundDamage(
                  { pdv: r.pdv, max: sys.resources.pdv.max, wounds: sys.death?.wounds ?? 0 },
                  woundDealt
              )
            : null;
    if (dead || wound?.dead) r.fell = false;
    const update = { 'system.resources.pdv.value': wound?.pdv ?? r.pdv };
    // Vento · Sangue Especial: the battle's Cortante/Perfurante and Sangramento/Infecção, consolidated at the long rest.
    if (sys.derived.breathing?.key === 'vento') {
        const w = windDamageSplit(dealt, parts.types);
        if (w.cut) update['system.passives.windCut'] = sys.passives.windCut + w.cut;
        if (w.bleed) update['system.passives.windBleed'] = sys.passives.windBleed + w.bleed;
    }
    // Tipos de Dano especiais (Capítulo 9).
    let ticks = sys.ticks ?? [];
    let ticksChanged = false;
    const touch = async (id) => {
        if (!actor.statuses.has(id)) await actor.toggleStatusEffect(id, { active: true });
    };
    if (wound) update['system.death.wounds'] = wound.wounds; // reduz o máximo, permanente
    if (typesSet.has('necrotico'))
        update['system.death.necrotic'] = (sys.death?.necrotic ?? 0) + dealt; // bloqueia cura
    if (typesSet.has('fogo')) {
        ticks = addTick(ticks, 'em_chamas', { formula: '1d4', turns: 3 });
        ticksChanged = true;
        await touch('em_chamas');
    }
    if (typesSet.has('venenoso')) {
        ticks = addTick(ticks, 'envenenado', { formula: '1d4', turns: 3 });
        ticksChanged = true;
        await touch('envenenado');
    }
    if (typesSet.has('acido')) {
        ticks = addTick(ticks, 'corroido', { formula: '1d4', turns: 3 });
        ticksChanged = true;
        await touch('corroido');
    } // empilha 1 dado por acerto
    if (typesSet.has('colapso')) await touch('colapso');
    if (typesSet.has('congelante')) await touch('hipotermia');
    if (typesSet.has('impacto')) await touch('atordoado');
    if (typesSet.has('mental') && dealt > sys.derived.attributes.int * 3) await touch('confuso');
    if (typesSet.has('solar')) await touch('regeneracao_suprimida'); // Oni: supressão de regeneração
    if (ticksChanged) update['system.ticks'] = ticks;
    if (r.fell)
        Object.assign(update, { 'system.death.falls': r.falls, 'system.death.marks': r.marks });
    await actor.update(update);
    // Morte por Ferida vem antes da Marca do §9 e do cartão de queda: não há Teste de Morte nem botão de Determinação Final.
    if (wound?.dead && !dead) return woundDeath(actor);
    if (wound && wound.max !== null)
        ui.notifications.info(
            `${actor.name}: Ferida ${woundDealt} → PDV máximo ${sys.resources.pdv.max} → ${wound.max}.`
        );
    if (atBeira) {
        if (crit || parts.hasWound) {
            await deathImminent(
                actor,
                `Dano crítico/Ferida recebido À Beira da Morte por ${esc(actor.name)}.`
            );
        } else {
            const marks = Math.min(3, (sys.death?.marks ?? 0) + 1);
            await actor.update({ 'system.death.marks': marks });
            if (marks >= 3)
                await deathImminent(actor, '3 Marcas de Morte: dano recebido À Beira da Morte.');
            else
                await postCard(
                    actor,
                    `<div class="nas-chat-card"><p>${esc(actor.name)} recebe dano À Beira da Morte: <strong>${marks}/3</strong> Marcas de Morte.</p></div>`
                );
        }
    }
    if (r.fell) {
        await actor.toggleStatusEffect('beira_da_morte', { active: true });
        await ChatMessage.implementation.create({
            speaker: ChatMessage.implementation.getSpeaker({ actor }),
            flags: { [SYSTEM_ID]: { styled: true } },
            content: r.dead
                ? `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> caiu pela 4ª vez neste combate: morte imediata (Vida e Morte §10), salvo decisão do Mestre (que então remove o status Morto).</p></div>`
                : `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> chegou a 0 PDV: À Beira da Morte (${r.falls}ª queda, começa com ${r.marks} Marca${r.marks === 1 ? '' : 's'} de Morte).</p></div>`,
        });
        if (r.dead) await actor.toggleStatusEffect('morto', { active: true });
    }
}

/**
 * Trilha de Exaustão 1–8 (Tipos de Status): aplica o nível e dispara os efeitos de faixa. `keepPdv` = retorno de
 * 0 PDV: o corte de metade do nível 5 não atinge o PDV com que ele volta.
 */
export async function applyExhaustion(actor, n = 1, { keepPdv = false } = {}) {
    const cur = actor.system.death?.exhaustion ?? 0;
    const step = exhaustionStep(cur, n, actor.system.resources.pdv.value, { keepPdv });
    const next = step.exhaustion;
    const update = { 'system.death.exhaustion': next };
    if (step.halved) update['system.resources.pdv.value'] = step.pdv; // Nível 5: metade do PDV atual
    await actor.update(update);
    if (step.vulneravel) await actor.toggleStatusEffect('vulneravel', { active: true });
    if (step.atordoado) await actor.toggleStatusEffect('atordoado', { active: true });
    if (step.dead) await actor.toggleStatusEffect('morto', { active: true }); // Nível 8: Morte
    if (next !== cur) ui.notifications.info(`${actor.name}: Exaustão ${cur} → ${next}.`);
    return next;
}

/* ------------------------------------------------------------ Morte, Estabilizar e Descansos ------------------------------------------------------------ */

/**
 * Retorno de 0 PDV (Vida e Morte §3 1 natural, §5 Determinação Final, §8 cura, despertar pelo descanso): a Exaustão
 * que ele cobra entra primeiro e com `keepPdv`, então o PDV do retorno nunca é cortado por ela. Exaustão 8 é morte
 * (§11): não acorda, posta o cartão e devolve false. Senão sai de À Beira da Morte e de Estabilizado, zera as Marcas e
 * grava o PDV. Morto não desperta.
 */
async function wakeFromZero(actor, pdv, exhaustion, extra = {}) {
    if (blockedByMorto(actor, 'Não desperta de 0 PDV.')) return false;
    const ex = await applyExhaustion(actor, exhaustion, { keepPdv: true });
    if (ex >= 8) {
        await postCard(
            actor,
            `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> chega à <strong>Exaustão 8</strong> ao voltar de 0 PDV: morte (Vida e Morte §11). Não desperta.</p></div>`
        );
        return false;
    }
    // Estabilizado só existe À Beira da Morte: se ficasse, a próxima queda pularia os Testes de Morte.
    for (const id of ['beira_da_morte', 'estabilizado'])
        if (actor.statuses.has(id)) await actor.toggleStatusEffect(id, { active: false });
    await actor.update({
        'system.resources.pdv.value': Math.max(actor.system.resources.pdv.value ?? 0, pdv),
        'system.death.marks': 0,
        ...extra,
    });
    return true;
}

/** Vida e Morte §11/§13: Dano de Ferida que zera o PDV máximo mata, sem Teste de Morte. */
async function woundDeath(actor) {
    if (!actor.statuses.has('morto')) await actor.toggleStatusEffect('morto', { active: true });
    await postCard(
        actor,
        `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> morre: o Dano de Ferida levou o PDV máximo a 0 (Vida e Morte §11 e §13). Sem Teste de Morte; a Determinação Final só cabe se o Mestre considerar que ainda existe corpo, alma e cena (e remover o status Morto).</p></div>`
    );
}

/**
 * Morte iminente (Vida e Morte §6): DF já usada neste combate → morte direta; senão, card com o botão de DF.
 * O Mestre pode marcar `morto` manualmente se o jogador desistir. `write: false` (sem permissão sobre a ficha) não
 * toca no ator: o cartão diz ao Mestre o que aplicar.
 */
async function deathImminent(actor, reason, { write = true } = {}) {
    if (actor.system.death?.determinationUsed) {
        if (!write) {
            await postCard(
                actor,
                `<div class="nas-chat-card"><p>${reason}</p><p><strong>Mestre:</strong> marque <strong>Morto</strong> em ${esc(actor.name)} (Determinação Final já usada neste combate).</p></div>`
            );
            return;
        }
        await actor.toggleStatusEffect('morto', { active: true });
        await postCard(
            actor,
            `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> morreu: Determinação Final já usada neste combate.</p></div>`
        );
        return;
    }
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Morte iminente · ${esc(actor.name)}</h3>
      <p>${reason}</p>
      <div class="nas-chat-buttons"><button type="button" data-nas-final-stand="${actor.uuid}"><i class="fa-solid fa-fire"></i> Determinação Final</button></div>
      <p class="nas-muted">O jogador declara o Motivo Forte e clica. Se desistir, o Mestre marca o status Morto.</p></div>`
    );
}

/**
 * Teste de Morte no início do turno (Vida e Morte §5): 1d20 puro. 1 acorda (1d4 + VIT, +1 Exaustão, marcas zeram),
 * 2–10 nada, 11–19 +1 Marca, 20 mata. Corre no cliente escritor, chamado pelo combatTurnChange.
 */
async function rollDeathTest(actor) {
    if (actor.statuses.has('morto')) return;
    const sys = actor.system;
    const roll = await rollToChat('1d20', actor, `Teste de Morte · ${actor.name} · 1d20 puro`);
    const natural = naturalResult(roll.dice[0]?.results ?? []);
    const res = deathTestResult(natural, {
        marks: sys.death?.marks ?? 0,
        vit: sys.derived.attributes.vit,
    });
    if (res.result === 'stabilized') return;
    if (res.result === 'wake') {
        const heal = (await new foundry.dice.Roll(res.pdvFormula).evaluate()).total;
        if (!(await wakeFromZero(actor, (sys.resources.pdv.value ?? 0) + heal, res.exhaustion)))
            return;
        await postCard(
            actor,
            `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
      <p>O corpo luta para continuar vivo. Resultado <strong>${natural}</strong> (natural).</p>
      <p><strong>1 natural:</strong> ${esc(actor.name)} desperta com <strong>${heal}</strong> PDV (1d4 + VIT) e <strong>+1 Exaustão</strong>. As Marcas de Morte somem.</p></div>`
        );
        return;
    }
    if (res.result === 'hold') {
        await postCard(
            actor,
            `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
      <p>O corpo luta para continuar vivo. Resultado <strong>${natural}</strong> (natural).</p>
      <p>${esc(actor.name)} segura a vida. Nada muda.</p></div>`
        );
        return;
    }
    if (res.result === 'mark') {
        await actor.update({ 'system.death.marks': res.marks });
        if (res.death) {
            const dfAvailable = !actor.system.death?.determinationUsed;
            await postCard(
                actor,
                `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
        <p>O corpo luta para continuar vivo. Resultado <strong>${natural}</strong> (natural).</p>
        <p>${esc(actor.name)} ganha <strong>1 Marca de Morte</strong> (3/3).</p>
        ${dfAvailable ? `<p><strong>3 Marcas de Morte:</strong> a morte chega; tente a Determinação Final no cartão abaixo.</p>` : ''}</div>`
            );
            await deathImminent(
                actor,
                `${esc(actor.name)} chega a <strong>3 Marcas de Morte</strong>.`
            );
        } else {
            await postCard(
                actor,
                `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
        <p>O corpo luta para continuar vivo. Resultado <strong>${natural}</strong> (natural).</p>
        <p>${esc(actor.name)} ganha <strong>1 Marca de Morte</strong> (${res.marks}/3).</p></div>`
            );
        }
        return;
    }
    // Natural 20
    const dfAvailable = !actor.system.death?.determinationUsed;
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
    <p>O corpo luta para continuar vivo. Resultado <strong>20</strong> (natural).</p>
    <p><strong>20 natural:</strong> a morte chega. ${dfAvailable ? `${esc(actor.name)} pode tentar a <strong>Determinação Final</strong>.` : 'Determinação Final já usada neste combate.'}</p></div>`
    );
    await deathImminent(actor, 'A morte chega. <strong>20 natural</strong>.');
}

/**
 * Determinação Final (Vida e Morte §6): diálogo com o Motivo Forte, CD (15/18/20/Mestre) e Ajuda de Vínculo (+2);
 * roll FDV. Sucesso = 1 PDV + 2 Exaustão + Desorientado; 20 natural = 1d4 + VIT e +1; 1 natural = morte.
 */
export async function finalStand(actor) {
    const sys = actor.system;
    if (!actor.isOwner)
        return ui.notifications.error('Só o dono da ficha rola a Determinação Final.');
    if (blockedByMorto(actor, 'A Determinação Final vem antes da morte (Vida e Morte §5).'))
        return false;
    if (sys.death?.determinationUsed)
        return ui.notifications.warn(`${actor.name}: Determinação Final já usada neste combate.`);
    const choice = await DialogV2.wait({
        window: { title: `Determinação Final · ${actor.name}` },
        position: { width: 460 },
        content: `<div class="nas-dialog">
      <label class="nas-dialog-field">Motivo Forte<input type="text" name="motive" placeholder="Por que este personagem se recusa a morrer?" autocomplete="off"></label>
      <label class="nas-check"><input type="checkbox" name="bond"> <span><strong>Ajuda de Vínculo</strong> <small>+2 no teste (1× por combate por personagem; controle do Mestre)</small></span></label>
      <p class="nas-subhead">Fonte do perigo (CD)</p>
      <div class="nas-level-list nas-level-list--row">
        <label class="nas-level-option"><input type="radio" name="cd" value="15" checked><strong>CD 15</strong><small>dano comum, acidente</small></label>
        <label class="nas-level-option"><input type="radio" name="cd" value="18"><strong>CD 18</strong><small>Oni importante, crítico</small></label>
        <label class="nas-level-option"><input type="radio" name="cd" value="20"><strong>CD 20</strong><small>chefe de arco</small></label>
        <label class="nas-level-option"><input type="radio" name="cd" value="mestre"><strong>Mestre</strong><small>input livre</small></label>
      </div>
      <label class="nas-dialog-field">CD do Mestre<input type="number" name="cdMestre" min="0" placeholder="só se 'Mestre' acima"></label></div>`,
        buttons: [
            {
                action: 'roll',
                label: 'Rolar Determinação Final',
                default: true,
                callback: (e, b) => {
                    const f = b.form.elements;
                    const cd =
                        f.cd.value === 'mestre' ? Number(f.cdMestre.value) : Number(f.cd.value);
                    if (!cd)
                        return (
                            ui.notifications.warn('Escolha a CD (ou digite a do Mestre).'),
                            null
                        );
                    return { cd, bond: f.bond.checked, motive: f.motive.value.trim() };
                },
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
    if (!choice) return;
    if (blockedByMorto(actor, 'A Determinação Final vem antes da morte (Vida e Morte §5).'))
        return false;
    const fdv = sys.derived.attributes.fdv;
    const bonus = fdv + (choice.bond ? 2 : 0);
    const roll = await rollToChat(
        `1d20 + ${bonus}`,
        actor,
        `Determinação Final · ${actor.name} · FDV ${fdv}${choice.bond ? ' + 2 (Ajuda de Vínculo)' : ''} · CD ${choice.cd}`
    );
    const natural = naturalResult(roll.dice[0]?.results ?? []);
    const res = finalStandResult(natural, roll.total, choice.cd, {
        vit: sys.derived.attributes.vit,
    });
    const reason = choice.motive ? ` — ${choice.motive}` : '';
    if (res.result === 'death') {
        await actor.update({ 'system.death.determinationUsed': true });
        await actor.toggleStatusEffect('morto', { active: true });
        await postCard(
            actor,
            `<div class="nas-chat-card"><h3>Determinação Final · ${esc(actor.name)}</h3>
      <p>${esc(choice.motive || 'Sem Motivo Forte declarado')}. FDV <strong>${roll.total}</strong> contra CD ${choice.cd}: <strong class="nas-crit">falha${natural === 1 ? ' (1 natural)' : ''}</strong>. ${esc(actor.name)} morre.</p></div>`
        );
        return;
    }
    const heal = res.pdvFormula
        ? (await new foundry.dice.Roll(res.pdvFormula).evaluate()).total
        : res.pdv;
    await actor.update({ 'system.death.determinationUsed': true });
    // A Exaustão do sucesso entra antes do PDV e nunca corta o retorno (Exaustão 3/4 + 2 cruzava o 5 e zerava o 1 PDV).
    if (!(await wakeFromZero(actor, heal, res.exhaustion))) return;
    if (!actor.statuses.has('desorientado'))
        await actor.toggleStatusEffect('desorientado', { active: true });
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Determinação Final · ${esc(actor.name)}</h3>
    <p>${esc(choice.motive || 'Sem Motivo Forte declarado')}. FDV <strong>${roll.total}</strong> contra CD ${choice.cd}: <strong>sucesso${natural === 20 ? ' (20 natural)' : ''}</strong>.</p>
    <p>${natural === 20 ? `Recupera <strong>${heal}</strong> PDV (1d4 + VIT) e <strong>+1 Exaustão</strong>.` : 'Recupera <strong>1 PDV</strong> e ganha <strong>+2 Exaustão</strong>.'} Fica <strong>Desorientado</strong> até o fim do próximo turno.</p>
    <p class="nas-muted">Determinação Final usada neste combate. A próxima queda segue a contagem de Quedas.</p></div>`
    );
}

/**
 * Estabilizar (Vida e Morte §7, ação de aliado): Ação Única do estabilizador, 1d20 + INT ou SAB (escolha) CD 12.
 * Alvo: exatamente um aliado Caçador À Beira da Morte, marcado e diferente do estabilizador (adjacência fica com a
 * mesa). Sem alvo válido, avisa e não gasta a Ação Única. Sucesso aplica `estabilizado`; 20 natural também −1 Marca;
 * 1 natural +1 Marca, e a 3ª abre a morte iminente. Sem permissão sobre o alvo, o cartão diz ao Mestre o que aplicar.
 */
export async function stabilize(actor) {
    if (blockedByDeath(actor, 'agir')) return;
    if (actor.system.actions.unica)
        return ui.notifications.warn(
            'Estabilizar gasta a Ação Única, que já foi usada neste turno.'
        );
    const valid = targetActors().filter((t) =>
        canStabilize({ self: t.uuid === actor.uuid, type: t.type, statuses: t.statuses })
    );
    if (!valid.length) {
        return ui.notifications.warn(
            'Estabilizar: marque como alvo um aliado Caçador adjacente que esteja À Beira da Morte (não você). A Ação Única não foi gasta.'
        );
    }
    if (valid.length > 1) {
        return ui.notifications.warn(
            'Estabilizar age sobre um aliado por vez: marque só um alvo À Beira da Morte. A Ação Única não foi gasta.'
        );
    }
    const t = valid[0];
    const attrId = await DialogV2.wait({
        window: { title: `Estabilizar ${t.name}: atributo do teste` },
        content: `<div class="nas-dialog"><p>Com qual atributo você estabiliza <strong>${esc(t.name)}</strong>? (CD 12, aliado adjacente)</p>
      <div class="nas-level-list nas-level-list--row">
        <label class="nas-level-option"><input type="radio" name="attr" value="int" checked><strong>INT</strong><small>${actor.system.derived.attributes.int}</small></label>
        <label class="nas-level-option"><input type="radio" name="attr" value="sab"><strong>SAB</strong><small>${actor.system.derived.attributes.sab}</small></label>
      </div></div>`,
        buttons: [
            {
                action: 'roll',
                label: 'Rolar',
                default: true,
                callback: (e, b) => b.form.elements.attr.value,
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
    if (!attrId) return;
    // O diálogo fica aberto: o estabilizador pode ter caído e o alvo pode ter morrido, acordado ou já estar estável.
    if (blockedByDeath(actor, 'agir')) return;
    if (!canStabilize({ self: false, type: t.type, statuses: t.statuses })) {
        return ui.notifications.warn(
            `${t.name} não está mais À Beira da Morte para estabilizar. A Ação Única não foi gasta.`
        );
    }
    const bonus = actor.system.derived.attributes[attrId];
    const roll = await rollToChat(
        `1d20 + ${bonus}`,
        actor,
        `Estabilizar · ${ATTR[attrId]} ${bonus} · CD 12`
    );
    const natural = naturalResult(roll.dice[0]?.results ?? []);
    const marks = t.system.death?.marks ?? 0;
    const res = stabilizeResult(natural, roll.total, marks);
    await actor.update({ 'system.actions.unica': true });
    const marksText = `Marcas de Morte ${marks} → ${res.marks}`;
    const line = res.success
        ? `${esc(actor.name)} estabiliza <strong>${esc(t.name)}</strong>: Testes de Morte pausados até receber dano${natural === 20 ? ' e remove 1 Marca (20 natural)' : ''}.`
        : natural === 1
          ? `${esc(actor.name)} falha ao estabilizar <strong>${esc(t.name)}</strong>: <strong>1 natural</strong>, ${esc(t.name)} ganha 1 Marca (${res.marks}/3).`
          : `${esc(actor.name)} falha ao estabilizar <strong>${esc(t.name)}</strong> (${roll.total} contra CD 12). Nada muda.`;
    // Sem permissão (jogador estabilizando o personagem de outro jogador): nada é gravado no alvo; o Mestre aplica.
    const gm = t.isOwner
        ? []
        : [
              res.success ? `aplique <strong>Estabilizado</strong>` : '',
              res.marks !== marks ? `ajuste as ${marksText}` : '',
          ].filter(Boolean);
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Estabilizar</h3><p>${line}</p>
    ${gm.length ? `<p class="nas-muted"><strong>Mestre:</strong> sem permissão para editar ${esc(t.name)}: ${gm.join(' e ')}.</p>` : ''}</div>`
    );
    if (t.isOwner) {
        if (res.success && !t.statuses.has('estabilizado'))
            await t.toggleStatusEffect('estabilizado', { active: true });
        if (res.marks !== marks) await t.update({ 'system.death.marks': res.marks });
    }
    // §7 1 natural → 3ª Marca: o mesmo fluxo de morte iminente do dano À Beira da Morte (applyToActor).
    if (res.imminent)
        await deathImminent(
            t,
            `1 natural ao estabilizar: ${esc(t.name)} chega a <strong>3 Marcas de Morte</strong>.`,
            { write: t.isOwner }
        );
}

/**
 * Descanso (Mecanica de Descanso.md): Campo 2h / Completo 8h / Profunda 24h+. 1 benefício por cena (`rest.done`).
 * Interrupção do Completo → Campo; da Profunda → Completo. Completo/Profunda zeram o Necrótico e consolidam o
 * Sangue Especial (Vento). Despertar de 0 PDV pelo descanso segue o §8 (proposta 4 da spec).
 */
export async function takeRest(actor, type) {
    const sys = actor.system;
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha aplica o descanso.');
    if (blockedByMorto(actor, 'Descanso não traz de volta.')) return;
    if (sys.rest?.done) {
        await postCard(
            actor,
            `<div class="nas-chat-card"><p>Descanso bloqueado: só após nova cena de combate, exploração, missão, desgaste ou avanço de tempo aprovado pelo Mestre.</p></div>`
        );
        return ui.notifications.warn(
            `${actor.name}: descanso bloqueado (1 benefício por cena; o Mestre libera).`
        );
    }
    let pick;
    if (type === 'campo') {
        pick = await DialogV2.confirm({
            window: { title: 'Descanso de Campo (2h)' },
            content:
                '<p>Recuperar <strong>1d4 × VIT</strong> PDV, <strong>metade do PDR</strong> e o Fôlego cheio? Exaustão não reduz; Necrótico e Feridas permanecem.</p>',
            rejectClose: false,
        }).then((ok) => (ok ? { type: 'campo' } : null));
    } else if (type === 'completo') {
        pick = await DialogV2.wait({
            window: { title: 'Descanso Completo (8h)' },
            content:
                '<p>PDV e PDR até o máximo, Fôlego cheio, <strong>Exaustão −2</strong>, Dano Necrótico tratado, status leves removidos.</p>',
            buttons: [
                {
                    action: 'full',
                    label: 'Confirmar (8h)',
                    default: true,
                    callback: () => ({ type: 'completo' }),
                },
                {
                    action: 'interrupted',
                    label: 'Interrompido após 2h → Campo',
                    callback: () => ({ type: 'campo', interrupted: 'Completo' }),
                },
                { action: 'cancel', label: 'Cancelar', callback: () => null },
            ],
            rejectClose: false,
        });
    } else if (type === 'profunda') {
        pick = await DialogV2.wait({
            window: { title: 'Recuperação Profunda (24h+)' },
            content:
                '<p>PDV, PDR e Fôlego no máximo; Exaustão <strong>zera</strong> (ou −4 no desgaste de arco); Necrótico curado. Fratura/Ferida/Corrupção: use o tratamento adequado.</p>',
            buttons: [
                {
                    action: 'zero',
                    label: 'Confirmar (24h+) · Exaustão zera',
                    default: true,
                    callback: () => ({ type: 'profunda', arcFatigue: false }),
                },
                {
                    action: 'arc',
                    label: 'Confirmar (24h+) · Desgaste de arco: −4',
                    callback: () => ({ type: 'profunda', arcFatigue: true }),
                },
                {
                    action: 'interrupted',
                    label: 'Interrompido → Completo',
                    callback: () => ({ type: 'completo', interrupted: 'Profunda' }),
                },
                { action: 'cancel', label: 'Cancelar', callback: () => null },
            ],
            rejectClose: false,
        });
    } else {
        return;
    }
    if (!pick) return;
    if (blockedByMorto(actor, 'Descanso não traz de volta.')) return;
    // Campo (direto ou interrupção): rolar o 1d4 da recuperação.
    let fieldRoll = 0;
    if (pick.type === 'campo') {
        const r = await rollToChat(
            '1d4',
            actor,
            'Descanso de Campo: recuperação de PDV (1d4 × VIT)'
        );
        fieldRoll = r.total;
    }
    const before = { pdv: sys.resources.pdv.value ?? 0, pdr: sys.resources.pdr.value ?? 0 };
    const eff = restEffects(pick.type, {
        pdv: sys.resources.pdv.value ?? 0,
        pdvMax: sys.resources.pdv.max,
        pdr: sys.resources.pdr.value ?? 0,
        pdrMax: sys.resources.pdr.max,
        folego: sys.resources.folego.value ?? 0,
        folegoMax: sys.resources.folego.max,
        vit: sys.derived.attributes.vit,
        exhaustion: sys.death?.exhaustion ?? 0,
        necrotic: sys.death?.necrotic ?? 0,
        ticks: sys.ticks ?? [],
        fieldRoll,
        arcFatigue: pick.arcFatigue,
    });
    // Proposta 4 da spec: despertar de 0 PDV por descanso segue o §8. O PDV entra por wakeFromZero, depois da Exaustão.
    const wakes = before.pdv === 0 && eff.pdv > 0 && actor.statuses.has('beira_da_morte');
    const update = {
        ...(wakes ? {} : { 'system.resources.pdv.value': eff.pdv }),
        'system.resources.pdr.value': eff.pdr,
        'system.resources.folego.value': eff.folego,
        'system.rest.done': true,
    };
    if (eff.exhaustion !== (sys.death?.exhaustion ?? 0))
        update['system.death.exhaustion'] = eff.exhaustion;
    if (eff.necrotic !== (sys.death?.necrotic ?? 0)) update['system.death.necrotic'] = eff.necrotic;
    if (eff.ticks.length !== (sys.ticks ?? []).length) update['system.ticks'] = eff.ticks;
    const wind = (sys.passives.windCut > 0 || sys.passives.windBleed > 0) && pick.type !== 'campo';
    let windNext = null;
    if (wind) {
        windNext = windConsolidate({
            cut: sys.passives.windCut,
            bleed: sys.passives.windBleed,
            scars: sys.passives.scars,
            vit: sys.passives.windVit,
        });
        Object.assign(update, {
            'system.passives.windCut': 0,
            'system.passives.windBleed': 0,
            'system.passives.scars': windNext.scars,
            'system.passives.windVit': windNext.vit,
        });
    }
    await actor.update(update);
    for (const id of eff.statuses)
        if (actor.statuses.has(id)) await actor.toggleStatusEffect(id, { active: false });
    if (
        wakes &&
        !(await wakeFromZero(actor, eff.pdv, 1, {
            'system.death.wakePenalty': true,
            'system.actions.reacao': true,
        }))
    )
        return;
    const lines = {
        campo: `Recupera <strong>${eff.pdv - before.pdv}</strong> PDV (1d4 × VIT), <strong>${eff.pdr - before.pdr}</strong> PDR (metade do máximo) e o Fôlego. Exaustão não reduz. Status leves removidos. Necrótico e Feridas permanecem.`,
        completo:
            'PDV e PDR até o máximo, Fôlego cheio, <strong>Exaustão −2</strong>. Dano Necrótico tratado. Status leves removidos.',
        profunda: `PDV, PDR e Fôlego no máximo; Exaustão ${pick.arcFatigue ? '<strong>−4</strong> (desgaste de arco)' : '<strong>removida</strong>'}. Necrótico curado. Fratura/Ferida/Corrupção: use o tratamento adequado.`,
    }[pick.type];
    const heal = Math.max(0, eff.pdv - before.pdv);
    const title = {
        campo: 'Descanso de Campo (2h)',
        completo: 'Descanso Completo (8h)',
        profunda: 'Recuperação Profunda (24h+)',
    }[pick.type];
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>${title} · ${esc(actor.name)}</h3>
    ${pick.interrupted ? `<p class="nas-muted">Descanso interrompido: aplicado como ${pick.type === 'campo' ? 'Campo' : 'Completo'}.</p>` : ''}
    <p>${lines}</p>
    ${wind ? `<p>Sangue Especial: Cortante/Perfurante e Sangramento/Infecção consolidados em Cicatrizes (+${sys.passives.scars} → ${windNext.scars} CAR) e Resistência Vital (${sys.passives.windVit} → ${windNext.vit} VIT).</p>` : ''}
    ${pick.type === 'profunda' && actor.statuses.has('fratura') ? `<div class="nas-chat-buttons"><button type="button" data-nas-treat-fracture="${actor.uuid}"><i class="fa-solid fa-bone"></i> Tratar Fratura (VIT/SAB, CD 14)</button></div>` : ''}
    <p class="nas-muted">Descanso marcado para esta cena; nova cena de combate ou o Mestre libera o próximo.${pick.type !== 'campo' ? ' Aplica a Onis: sem tipo Oni implementado.' : ''}</p></div>`
    );
    if (wakes) {
        if (!actor.statuses.has('desequilibrado'))
            await actor.toggleStatusEffect('desequilibrado', { active: true });
        await postCard(
            actor,
            `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> despertou pelo descanso: <strong>+1 Exaustão</strong>, <strong>Desequilibrado</strong> e sem Reação até o próximo turno (Vida e Morte §8).</p></div>`
        );
    }
    if (heal > 0) ui.notifications.info(`${actor.name}: ${title} — +${heal} PDV.`);
}

/** GM-only: libera o descanso da cena (nova cena de combate, exploração, missão ou avanço de tempo). */
export async function releaseRest(actor) {
    if (!game.user.isGM) return ui.notifications.error('Só o Mestre libera o descanso da cena.');
    await actor.update({ 'system.rest.done': false });
    ui.notifications.info(`${actor.name}: descanso liberado para esta cena.`);
}

/** Tratamento de Fratura (B.2, só Profunda): 1d20 + VIT ou SAB CD 14; 20 remove, sucesso remove, 1 piora. */
async function treatFracture(actor) {
    if (!actor.statuses.has('fratura'))
        return ui.notifications.info(`${actor.name}: sem Fratura ativa.`);
    const attrId = await DialogV2.wait({
        window: { title: 'Tratar Fratura: atributo do teste' },
        content: `<div class="nas-dialog"><p>Com qual atributo o tratamento é feito? (CD 14)</p>
      <div class="nas-level-list nas-level-list--row">
        <label class="nas-level-option"><input type="radio" name="attr" value="vit" checked><strong>VIT</strong><small>${actor.system.derived.attributes.vit}</small></label>
        <label class="nas-level-option"><input type="radio" name="attr" value="sab"><strong>SAB</strong><small>${actor.system.derived.attributes.sab}</small></label>
      </div></div>`,
        buttons: [
            {
                action: 'roll',
                label: 'Rolar',
                default: true,
                callback: (e, b) => b.form.elements.attr.value,
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
    if (!attrId) return;
    const bonus = actor.system.derived.attributes[attrId];
    const roll = await rollToChat(
        `1d20 + ${bonus}`,
        actor,
        `Tratar Fratura · ${ATTR[attrId]} ${bonus} · CD 14`
    );
    const natural = naturalResult(roll.dice[0]?.results ?? []);
    const res = fractureResult(natural, roll.total);
    if (res.remove) {
        await actor.toggleStatusEffect('fratura', { active: false });
        ui.notifications.info(`${actor.name}: Fratura ${res.text}.`);
    }
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Tratar Fratura · ${esc(actor.name)}</h3>
    <p>${esc(actor.name)} ${res.text} (${roll.total} contra CD 14${natural === 1 || natural === 20 ? `, natural ${natural}` : ''}).</p>
    ${res.worsen ? '<p class="nas-muted">Mestre: aplique a consequência (Fadiga Corporal ou mantenha a Fratura).</p>' : ''}</div>`
    );
}

/**
 * Per-turn damage at the start of the affected's turn (Sangramento/Hemorragia/Envenenamento/
 * Corroído/Em Chamas). Runs on the writer (active GM) client with a forced update, so ticks
 * advance even when the actor's owner is offline.
 */
async function applyTicks(actor) {
    const sys = actor.system;
    const ticks = sys.ticks ?? [];
    if (!ticks.length) return;
    const rest = [];
    for (const t of ticks) {
        let amount = 0;
        try {
            amount = (await new foundry.dice.Roll(t.formula).evaluate()).total;
        } catch {
            amount = 0;
        }
        if (amount > 0) {
            // Veneno · Imunidade Alta: envenenamentos causam 50% menos dano no usuário (arredonda para cima).
            const poison = t.id === 'envenenado' && sys.derived.breathing?.key === 'veneno';
            const dealt = poison ? Math.ceil(amount / 2) : amount;
            const type =
                t.id === 'envenenado'
                    ? ['envenenamento']
                    : t.id === 'corroido'
                      ? ['acido']
                      : t.id === 'em_chamas'
                        ? ['fogo']
                        : ['sangramento'];
            await applyToActor(actor, dealt, false, type, { force: true });
            await postCard(
                actor,
                `<div class="nas-chat-card"><p>${esc(actor.name)} sofre <strong>${dealt}</strong> de dano (${esc(t.id)}) no início do turno.</p></div>`
            );
        }
        rest.push({ ...t, turns: t.turns - 1 });
    }
    await actor.update({ 'system.ticks': rest.filter((t) => t.turns > 0) });
    for (const id of ['sangramento', 'hemorragia', 'envenenado', 'corroido', 'em_chamas']) {
        if (!rest.some((t) => t.id === id && t.turns > 0) && actor.statuses.has(id))
            await actor.toggleStatusEffect(id, { active: false });
    }
}

function targetActors() {
    const fromTargets = [...game.user.targets].map((t) => t.actor).filter(Boolean);
    if (fromTargets.length) return fromTargets;
    return (canvas?.tokens?.controlled ?? []).map((t) => t.actor).filter(Boolean);
}

/** Corte Antecipado (Mundo Transparente Grau III): 2 PDR + Reação, 1×/combate, Ataque Padrão +1d6 físico. */
async function useCorteAntecipado(actor, messageMode) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha usa Corte Antecipado.');
    if (blockedByDeath(actor, 'ataque')) return false;
    if (!game.combat?.started)
        return ui.notifications.warn('Corte Antecipado é 1× por combate; ative apenas em combate.');
    const sys = actor.system;
    const item = actor.items.find((i) => i.type === 'weapon' && i.system.equipped);
    if (!item)
        return ui.notifications.warn(
            'Corte Antecipado exige uma arma equipada na qual seja proficiente.'
        );
    const prof = weaponProficient(sys, item);
    const available = canUseCorteAntecipado({
        ...(sys.derived?.mundoTransparente ?? {}),
        used: sys.mundoTransparente?.corteAntecipadoUsed,
        pdr: sys.resources.pdr.value,
        hasReaction: !sys.actions.reacao,
        proficient: prof,
        downed: Boolean(downedBlock(actor.statuses, 'ataque')),
    });
    if (!available)
        return ui.notifications.warn(
            'Corte Antecipado indisponível (Grau III, 2 PDR, Reação livre, arma proficiente, 1×/combate).'
        );
    await actor.update({
        'system.resources.pdr.value': sys.resources.pdr.value - CORTE_ANTECIPADO_COST,
        'system.actions.reacao': true,
        'system.mundoTransparente.corteAntecipadoUsed': true,
    });
    const opts = await askAttack(actor, item, { mode: 'normal' });
    if (opts)
        await attackWithWeapon(actor, item, {
            ...opts,
            corteAntecipado: true,
            messageMode: opts.messageMode ?? messageMode,
        });
}

/* ------------------------------------------------------------ stage abilities (15-20) ------------------------------------------------------------ */

/** Reroll for Intenção Marcial (16) or Unidade de Corpo e Alma (19), from the chat card button. */
async function useRerollAbility(actor, kind, data) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha usa esta habilidade.');
    if (blockedByDeath(actor, 'habilidade')) return false;
    if (!game.combat?.started)
        return ui.notifications.warn('Esta habilidade é 1× por combate; ative apenas em combate.');
    const sys = actor.system;
    const pdr = sys.resources.pdr.value;
    const natural = data.natural === '' ? null : Number(data.natural);
    const label = data.label ?? 'Teste';
    const isIntencao = kind === 'intencao';
    const available = isIntencao
        ? canUseIntencao({
              level: sys.level,
              used: sys.abilities?.intencaoUsed,
              pdr,
              attrId: 'fdv',
              natural,
              label,
          })
        : canUseUnidade({
              level: sys.level,
              used: sys.abilities?.unidadeUsed,
              pdr,
              cd: Number(data.cd) || 0,
              total: Number(data.total) || 0,
              natural,
              label,
          });
    if (!available) {
        return ui.notifications.warn(
            'Habilidade indisponível: confira nível, PDR, uso neste combate e o tipo de teste.'
        );
    }
    const cost = isIntencao ? ABILITY_COSTS.intencaoMarcial : ABILITY_COSTS.unidadeCorpoAlma;
    const flag = isIntencao ? 'intencaoUsed' : 'unidadeUsed';
    const messageMode = data.mode || undefined;
    await actor.update({
        'system.resources.pdr.value': pdr - cost,
        [`system.abilities.${flag}`]: true,
    });
    const roll = await rollToChat(
        data.formula,
        actor,
        `${label} · ${isIntencao ? 'Intenção Marcial' : 'Unidade de Corpo e Alma'} (rerrolagem)`,
        { messageMode }
    );
    const cd = Number(data.cd) || 0;
    await postCard(
        actor,
        `<div class="nas-chat-card"><p><strong>${esc(label)}</strong> · ${isIntencao ? 'Intenção Marcial' : 'Unidade de Corpo e Alma'}: ${data.total} → <strong>${roll.total}</strong>${cd ? ` contra CD ${cd}` : ''}.</p><p class="nas-muted">O segundo resultado deve ser aceito. ${cost} PDR gastos; 1×/combate.</p></div>`,
        messageMode
    );
}

/** Campo Marcial (18): 6 PDR, choose one aspect, aura 3m/3 turns, 1/combat. */
export async function activateField(actor) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha ativa o Campo Marcial.');
    if (blockedByDeath(actor, 'habilidade')) return;
    if (!game.combat?.started)
        return ui.notifications.warn('Campo Marcial é 1× por combate; ative apenas em combate.');
    const sys = actor.system;
    const pdr = sys.resources.pdr.value;
    if (!canUseCampo({ level: sys.level, used: sys.abilities?.campoUsed, pdr })) {
        return ui.notifications.warn(
            'Campo Marcial indisponível: nível 18+, 6 PDR e 1× por combate.'
        );
    }
    const options = Object.entries(FIELD_ASPECTS)
        .map(([id, a]) => `<option value="${id}">${a.label}</option>`)
        .join('');
    const aspect = await DialogV2.wait({
        window: { title: 'Campo Marcial', icon: 'fa-solid fa-circle-nodes' },
        content: `<div class="nas-dialog"><p><strong>6 PDR</strong> · aura de 3 m · até o fim do terceiro turno · 1 aplicação por rodada.</p>
      <label class="nas-dialog-field">Aspecto<select name="aspect">${options}</select></label>
      <p class="nas-muted">O bônus é aplicado pela mesa no cartão; o Campo não causa dano nem concede ações.</p></div>`,
        buttons: [
            {
                action: 'activate',
                label: 'Ativar Campo',
                default: true,
                callback: (e, b) => b.form.elements.aspect.value,
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
    if (!aspect || blockedByDeath(actor, 'habilidade')) return;
    await actor.update({
        'system.resources.pdr.value': pdr - ABILITY_COSTS.campoMarcial,
        'system.abilities.campoUsed': true,
        'system.abilities.campoAspect': aspect,
    });
    const a = FIELD_ASPECTS[aspect];
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Campo Marcial · ${esc(a.label)}</h3>
    <p>${esc(a.effect)}</p><p class="nas-muted">Aura de 3 m centrada no usuário, até o fim do terceiro turno. Uma aplicação por rodada, declarada antes da rolagem.</p></div>`
    );
}

/** Forma Absoluta (20): 8 PDR, choose one profile, 1/combat. */
export async function activateAbsoluteForm(actor) {
    if (!actor?.isOwner)
        return ui.notifications.error('Só o dono da ficha ativa a Forma Absoluta.');
    if (blockedByDeath(actor, 'habilidade')) return;
    if (!game.combat?.started)
        return ui.notifications.warn('Forma Absoluta é 1× por combate; ative apenas em combate.');
    const sys = actor.system;
    const pdr = sys.resources.pdr.value;
    if (!canUseFormaAbsoluta({ level: sys.level, used: sys.abilities?.formaAbsolutaUsed, pdr })) {
        return ui.notifications.warn(
            'Forma Absoluta indisponível: nível 20, 8 PDR e 1× por combate.'
        );
    }
    const options = Object.entries(ABSOLUTE_FORMS)
        .map(([id, f]) => `<option value="${id}">${f.label}</option>`)
        .join('');
    const profile = await DialogV2.wait({
        window: { title: 'Forma Absoluta', icon: 'fa-solid fa-sun' },
        content: `<div class="nas-dialog"><p><strong>8 PDR</strong> · 1× por combate · o custo original da técnica/manobra é pago à parte.</p>
      <label class="nas-dialog-field">Perfil<select name="profile">${options}</select></label>
      <p class="nas-muted">Ruptura e Bastião rolam 4d12 no cartão; Convergência concede +3 a até dois aliados.</p></div>`,
        buttons: [
            {
                action: 'activate',
                label: 'Ativar Forma',
                default: true,
                callback: (e, b) => b.form.elements.profile.value,
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
        rejectClose: false,
    });
    if (!profile || blockedByDeath(actor, 'habilidade')) return;
    await actor.update({
        'system.resources.pdr.value': pdr - ABILITY_COSTS.formaAbsoluta,
        'system.abilities.formaAbsolutaUsed': true,
        'system.abilities.formaAbsoluta': profile,
    });
    const f = ABSOLUTE_FORMS[profile];
    const roll =
        profile === 'convergencia'
            ? ''
            : `<div class="nas-chat-buttons"><button type="button" data-nas-ability="absolute-roll" data-actor="${actor.uuid}" data-profile="${profile}"><i class="fa-solid fa-dice"></i> ${profile === 'bastiao' ? 'Rolar redução 4d12' : 'Rolar +4d12'}</button></div>`;
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Forma Absoluta · ${esc(f.label)}</h3><p>${esc(f.effect)}</p>${roll}<p class="nas-muted">Uma utilização por combate; uma falha também consome.</p></div>`
    );
}

/** Ruptura/Bastião rolls of Forma Absoluta. */
async function rollAbsolute(actor, profile) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha rola a Forma Absoluta.');
    if (blockedByDeath(actor, 'habilidade')) return false;
    if (profile === 'ruptura') {
        await rollDamage(actor, '4d12', 'Forma Absoluta · Ruptura (+4d12 do tipo original)', []);
        return;
    }
    const roll = await rollToChat('4d12', actor, 'Forma Absoluta · Bastião (redução de dano)');
    await postCard(
        actor,
        `<div class="nas-chat-card"><p><strong>Bastião:</strong> reduza uma instância de dano em <strong>${roll.total}</strong> (mínimo 0). Não funciona contra dano irredutível, execução ou Dano de Ferida.</p></div>`
    );
}

/** Wire chat buttons and the turn hooks. Called once from the system init/ready. */
/** Dano de uma Forma depois do acerto: o botão do card rola com o que foi guardado ao usar a Forma. */
async function rollFormDamageCard(btn) {
    const actor = fromUuidSync(btn.dataset.nasFormDamage);
    if (!actor) return ui.notifications.warn('Ficha da Forma não encontrada.');
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha rola o dano da Forma.');
    if (blockedByDeath(actor, 'tecnica')) return;
    const ids = JSON.parse(btn.dataset.reminders || '[]');
    const mods = rollModifiers(actor, { scope: 'dano', ids });
    const label = [btn.dataset.label, ...mods.chosen.map((r) => `${r.label} ${r.bonus}`)]
        .filter(Boolean)
        .join(' · ');
    const raw = btn.dataset.wound ?? '';
    const wound = raw === '' ? null : raw === 'half' ? 'half' : Number(raw);
    await rollDamage(
        actor,
        btn.dataset.formula,
        label,
        JSON.parse(btn.dataset.types || '[]'),
        btn.dataset.manual || '',
        {
            multiplier: Number(btn.dataset.multiplier) || 1,
            extraTerms: mods.terms,
            messageMode: btn.dataset.mode || undefined,
            wound,
            woundFormula: btn.dataset.woundFormula || '',
        }
    );
    await consumeUsed(actor, ids);
}

export function registerCombatAutomation() {
    Hooks.on('renderChatMessageHTML', guard((message, html) => {
        // System messages carry a flag: theme the whole chat card (dark/crimson/gold) without touching other messages.
        if (message.flags?.[SYSTEM_ID]?.styled)
            html.closest?.('.chat-message')?.classList.add('nas-chat');
        html.querySelectorAll('[data-nas-apply]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actors = targetActors();
                if (!actors.length)
                    return ui.notifications.warn(
                        'Selecione ou marque como alvo os tokens que recebem.'
                    );
                const amount = Number(btn.dataset.amount) || 0;
                const components = cardComponents(btn.dataset);
                for (const a of actors)
                    await applyToActor(a, amount, btn.dataset.nasApply === 'heal', [], {
                        crit: btn.dataset.crit === '1',
                        components,
                    });
            })
        );
        html.querySelectorAll('[data-nas-final-stand]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actor = fromUuidSync(btn.dataset.nasFinalStand);
                if (actor && (await finalStand(actor)) === false) return; // recusa por morte: o Mestre pode reverter e o botão continua
                btn.disabled = true;
            })
        );
        html.querySelectorAll('[data-nas-treat-fracture]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actor = fromUuidSync(btn.dataset.nasTreatFracture);
                if (actor) await treatFracture(actor);
            })
        );
        html.querySelectorAll('[data-nas-form-damage]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                btn.disabled = true;
                try {
                    await rollFormDamageCard(btn);
                } catch (err) {
                    btn.disabled = false;
                    throw err;
                }
            })
        );
        html.querySelectorAll('[data-nas-freeze]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actor = fromUuidSync(btn.dataset.nasFreeze);
                if (actor) await addFreezeStack(actor);
                btn.disabled = true;
            })
        );
        html.querySelectorAll('[data-nas-veneno]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actor = fromUuidSync(btn.dataset.actor);
                if (!actor || !actor.isOwner)
                    return ui.notifications.error('Só o dono da ficha usa esta Forma.');
                const kind = btn.dataset.nasVeneno;
                // §1: caído não inicia Forma. `spikes-apply` e `gas-crit` só resolvem um acerto anterior à queda.
                if (
                    ['spikes', 'gas', 'gas-climb', 'lunge'].includes(kind) &&
                    blockedByDeath(actor, 'tecnica')
                )
                    return;
                const sys = actor.system;
                if (kind === 'spikes') {
                    const cd = rootCdOf(sys.derived.attributes.dex);
                    const roll = await rollToChat(
                        `1d20 + ${sys.derived.attributes.dex} + ${sys.derived.bonuses.acerto?.total ?? 0}`,
                        actor,
                        'Espinhos Entrelaçados (vs Esquiva)'
                    );
                    const targets = targetActors();
                    await postCard(
                        actor,
                        `<div class="nas-chat-card"><h3>Espinhos Entrelaçados</h3>
      <p>Acerto <strong>${roll.total}</strong> · o inimigo <strong>não pode usar Bloqueio</strong> (vs Esquiva). Se acertou, aplica <strong>Restrição de Movimentos</strong> (escape: FOR CD ${cd}).</p>
      <div class="nas-chat-buttons"><button type="button" data-nas-veneno="spikes-apply" data-actor="${actor.uuid}"><i class="fa-solid fa-link"></i> Acertou: aplicar Restrição nos alvos</button></div></div>`
                    );
                    return;
                }
                if (kind === 'spikes-apply') {
                    const targets = targetActors();
                    if (!targets.length)
                        return ui.notifications.warn('Marque os alvos que receberam a Restrição.');
                    for (const t of targets)
                        if (t.isOwner) await t.toggleStatusEffect('restricao', { active: true });
                    return ui.notifications.info(
                        'Restrição de Movimentos aplicada — escape: FOR CD ' +
                            rootCdOf(sys.derived.attributes.dex)
                    );
                }
                if (kind === 'gas-climb') {
                    const roll = await rollToChat(
                        `1d20 + ${sys.derived.attributes.dex}`,
                        actor,
                        'Bomba de Gás · subida (DEX CD 10)'
                    );
                    if (roll.total >= 10) {
                        if (!sys.actions.especial)
                            await actor.update({ 'system.actions.especial': true });
                        await postCard(
                            actor,
                            `<div class="nas-chat-card"><p><strong>Subiu!</strong> DEX ${roll.total} ≥ 10 · Ação Especial gasta. Agora role o acerto (+2, crítico 18–20).</p></div>`
                        );
                    } else {
                        await postCard(
                            actor,
                            `<div class="nas-chat-card"><p><strong>Falhou.</strong> DEX ${roll.total} < 10 · não subiu.</p></div>`
                        );
                    }
                    return;
                }
                if (kind === 'gas') {
                    const level = Number(btn.dataset.level) || 1;
                    const roll = await rollToChat(
                        `1d20 + ${sys.derived.attributes.dex} + ${sys.derived.bonuses.acerto?.total ?? 0} + 2`,
                        actor,
                        'Bomba de Gás · acerto (+2 · crítico 18–20)'
                    );
                    const crit = roll.dice[0]?.results?.[0]?.result >= 18;
                    await postCard(
                        actor,
                        `<div class="nas-chat-card"><h3>Bomba de Gás (nível ${level})</h3>
      <p>Acerto <strong>${roll.total}</strong> (natural ${roll.dice[0]?.results?.[0]?.result ?? '—'})${crit ? ' · <strong>CRÍTICO ESPECIAL (18–20)</strong>' : ''}.</p>
      ${
          crit
              ? `<div class="nas-chat-buttons"><button type="button" data-nas-veneno="gas-crit" data-actor="${actor.uuid}" data-targets="${targetActors()
                    .map((t) => t.uuid)
                    .join(',')}"><i class="fa-solid fa-dice"></i> Rolar efeito (1d4)</button></div>`
              : ''
      }
      <p class="nas-muted">Dano: ${level === 1 || level === 2 ? (level === 1 ? '2d6' : '3d6') : level === 3 ? '3d10' : '4d10'} + DEX. Se acertou, "Acertou: rolar dano".</p></div>`
                    );
                    return;
                }
                if (kind === 'gas-crit') {
                    const targets = (btn.dataset.targets ?? '')
                        .split(',')
                        .filter(Boolean)
                        .map((u) => fromUuidSync(u))
                        .filter(Boolean);
                    const eff = gasCritEffect(
                        (await new foundry.dice.Roll('1d4').evaluate()).total
                    );
                    if (!eff) return;
                    for (const t of targets) {
                        if (!t.isOwner) continue;
                        if (eff.status) await t.toggleStatusEffect(eff.status, { active: true });
                        if (eff.noHeal)
                            await t.update({
                                'system.passives.toxicWound': addToxicWound(
                                    t.system.passives.toxicWound
                                ),
                            });
                    }
                    await postCard(
                        actor,
                        `<div class="nas-chat-card"><p><strong>Efeito da Bomba (1d4 = ${eff.result}):</strong> ${esc(eff.label)}.</p></div>`
                    );
                    return;
                }
                if (kind === 'lunge') {
                    const dmg = lungeDamage(5);
                    const roll = await rollToChat(dmg, actor, 'Estocada Venenosa · 5 tentativas');
                    await postCard(
                        actor,
                        `<div class="nas-chat-card"><h3>Estocada Venenosa</h3><p>Dano <strong>${roll.total}</strong> (${dmg}) · 5 tentativas opostas; crítico dá +1 em toxicWound (máx. 3) e −1 em Bloqueio do alvo (máx. 3).</p></div>`
                    );
                    return;
                }
            })
        );
        html.querySelectorAll('[data-nas-ability]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actor = fromUuidSync(btn.dataset.actor);
                if (!actor) return ui.notifications.warn('Ficha do usuário não encontrada.');
                if (btn.dataset.nasAbility === 'absolute-roll') {
                    if ((await rollAbsolute(actor, btn.dataset.profile)) === false) return;
                    btn.disabled = true;
                    return;
                }
                if (btn.dataset.nasAbility === 'corte-antecipado') {
                    if ((await useCorteAntecipado(actor, btn.dataset.mode || undefined)) === false)
                        return;
                    btn.disabled = true;
                    return;
                }
                if ((await useRerollAbility(actor, btn.dataset.nasAbility, btn.dataset)) === false)
                    return;
                btn.disabled = true;
            })
        );
        html.querySelectorAll('[data-nas-weapon]').forEach((btn) =>
            btn.addEventListener('click', async (ev) => {
                ev.preventDefault();
                const actor = fromUuidSync(btn.dataset.actor);
                if (!actor) return ui.notifications.warn('Ficha do atacante não encontrada.');
                // Empty data-item = bare Acerto (no weapon): the damage dialog opens empty.
                const item = btn.dataset.item ? actor.items.get(btn.dataset.item) : null;
                if (btn.dataset.item && !item)
                    return ui.notifications.warn('Arma não encontrada na ficha (removida?).');
                if (!actor.isOwner)
                    return ui.notifications.error('Só o dono da ficha rola com esta arma.');
                if (btn.dataset.nasWeapon === 'second' || btn.dataset.nasWeapon === 'hammer') {
                    const extra =
                        btn.dataset.nasWeapon === 'second' ? { secondary: true } : { hammer: true };
                    const opts = ev.shiftKey ? {} : await askAttack(actor, item, extra);
                    if (opts) await attackWithWeapon(actor, item, { ...opts, ...extra });
                    return;
                }
                await damageFlow(actor, item, {
                    crit: btn.dataset.crit === '1',
                    secondary: btn.dataset.secondary === '1',
                    hammer: btn.dataset.hammer === '1',
                    corteAntecipado: btn.dataset.corte === '1',
                    direct: ev.shiftKey && Boolean(item),
                });
            })
        );
    }, { app: 'hook:renderChatMessageHTML' }));

    const slayers = (combat) =>
        combat.combatants.map((c) => c.actor).filter((a) => a?.type === 'slayer');
    const resetActions = {
        movimento: false,
        ataque: false,
        especial: false,
        unica: false,
        completa: false,
        reacao: false,
    };
    const resetAbilityUses = () => ({
        'system.abilities.intencaoUsed': false,
        'system.abilities.iluminacaoUsed': false,
        'system.abilities.campoUsed': false,
        'system.abilities.unidadeUsed': false,
        'system.abilities.formaAbsolutaUsed': false,
        'system.mundoTransparente.pontoVitalUsed': false,
        'system.mundoTransparente.corteAntecipadoUsed': false,
    });

    // Combat start: Fôlego full, actions free, fall counter reset (Compêndio §1; Vida e Morte §10 counts per combat).
    Hooks.on('combatStart', guard(async (combat) => {
        if (!isWriter()) return;
        for (const a of slayers(combat)) {
            await a.update({
                'system.resources.folego.value': a.system.resources.folego.max ?? 0,
                'system.actions': resetActions,
                'system.death.falls': 0,
                'system.death.determinationUsed': false,
                'system.rest.done': false,
                ...resetAbilityUses(),
            });
        }
    }, { app: 'hook:combatStart' }));

    // Start of a combatant's turn (forward only): death test and wake-penalty cleanup BEFORE actions reset and +1 Fôlego.
    Hooks.on('combatTurnChange', guard(async (combat, prior, current) => {
        if (!isWriter()) return;
        // Combat start (prior round 0) is handled by combatStart; running both races the Fôlego refill.
        if (!(prior?.round >= 1)) return;
        const forward =
            current.round > prior.round ||
            (current.round === prior.round && current.turn > prior.turn);
        if (!forward) return;
        const a = combat.combatant?.actor;
        if (a?.type !== 'slayer') return;
        // §8: acordar de 0 PDV deixa Desequilibrado + sem Reação até o início do próximo turno (a Reação reseta junto das ações).
        if (a.system.death?.wakePenalty) {
            await a.update({ 'system.death.wakePenalty': false });
            if (a.statuses.has('desequilibrado'))
                await a.toggleStatusEffect('desequilibrado', { active: false });
        }
        // Teste de Morte (Vida e Morte §5) roda antes de tudo; estabilizado (§7) e morto não rolam.
        if (
            a.statuses.has('beira_da_morte') &&
            !a.statuses.has('estabilizado') &&
            !a.statuses.has('morto')
        ) {
            await rollDeathTest(a);
            if (a.statuses.has('morto')) return; // morto não ganha turno
        }
        const f = a.system.resources.folego;
        await a.update({
            'system.actions': resetActions,
            'system.resources.folego.value': folegoGain(f.value, f.max),
            'system.mundoTransparente.pontoVitalUsed': false,
        });
        // Veneno · Nuvem Tóxica: buff de 2 turnos — decrementa a duração no início do turno do usuário.
        const tc = a.system.passives?.toxicCloud;
        if (tc?.turns) await a.update({ 'system.passives.toxicCloud.turns': tc.turns - 1 });
        // Buffs de Forma por turnos (lembretes com `turns` e RD fixa): cada início do turno do dono conta 1 turno.
        if ((a.system.reminders ?? []).some((r) => r.turns > 0))
            await a.update({ 'system.reminders': tickReminderTurns(a.system.reminders) });
        if (a.system.passives?.formRd?.turns > 0)
            await a.update({ 'system.passives.formRd': tickFormRd(a.system.passives.formRd) });
        // Dano contínuo no INÍCIO do turno: Sangramento/Hemorragia/Envenenamento/Corroído/Em Chamas.
        await applyTicks(a);
        // Chamas · Fogo Fátuo 60: the weapon burns its wielder, 2 Concussão per turn.
        const burn = flameTierOf(a, equippedWeapon(a))?.selfDamage ?? 0;
        if (burn) {
            await applyToActor(a, burn, false, ['concussao']);
            await postCard(
                a,
                `<p><strong>${esc(a.name)}</strong>: Fogo Fátuo no máximo, a arma causa ${burn} de dano Concussivo no usuário.</p>`
            );
        }
    }, { app: 'hook:combatTurnChange' }));

    // Out of combat Fôlego returns to maximum; Pedra's Quebra and Chamas' Fogo Fátuo end with the combat.
    Hooks.on('deleteCombat', guard(async (combat) => {
        if (!isWriter()) return;
        for (const a of slayers(combat)) {
            await a.update({
                'system.resources.folego.value': a.system.resources.folego.max ?? 0,
                'system.actions': resetActions,
                'system.death.falls': 0,
                'system.death.determinationUsed': false,
                ...resetAbilityUses(),
            });
            // Buffs de Forma contados em turnos acabam com o combate que os contou (usados fora dele não têm relógio).
            if ((a.system.reminders ?? []).some((r) => r.turns > 0))
                await a.update({ 'system.reminders': dropTimedReminders(a.system.reminders) });
            if (a.system.passives?.formRd?.turns > 0)
                await a.update({ 'system.passives.formRd': { amount: 0, turns: 0, types: [], source: '' } });
            // §7: Estabilizado vale só no combate; some quando ele acaba.
            if (a.statuses.has('estabilizado'))
                await a.toggleStatusEffect('estabilizado', { active: false });
            const broken = a.items
                .filter(
                    (i) => i.type === 'weapon' && (i.system.stoneBreak > 0 || i.system.heat > 0)
                )
                .map((i) => ({ _id: i.id, 'system.stoneBreak': 0, 'system.heat': 0 }));
            if (broken.length) await a.updateEmbeddedDocuments('Item', broken);
        }
    }, { app: 'hook:deleteCombat' }));
}

/* ---------------------------------------------------------------- Passive actions ---------------------------------------------------------------- */

/** Neve · Congelar: with 5 stacks, an Ação Única restrains the targets (escape: Ataque + FOR vs CD 8 + CAR). */
export async function useFreeze(actor) {
    const sys = actor.system;
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha usa Congelar.');
    if (blockedByDeath(actor, 'habilidade')) return;
    if (sys.passives.freeze < FREEZE_STACKS)
        return ui.notifications.warn(`Congelar: ${sys.passives.freeze}/${FREEZE_STACKS} acúmulos.`);
    if (sys.actions.unica)
        return ui.notifications.warn('Congelar gasta a Ação Única, que já foi usada neste turno.');
    const targets = [...game.user.targets].map((t) => t.actor).filter(Boolean);
    if (!targets.length)
        return ui.notifications.warn('Marque como alvo o inimigo que vai ser congelado.');
    await actor.update({ 'system.passives.freeze': 0, 'system.actions.unica': true });
    const cd = 8 + sys.derived.attributes.car;
    const applied = [];
    for (const t of targets) {
        if (t.isOwner) {
            await t.toggleStatusEffect('restricao', { active: true });
            applied.push(t.name);
        }
    }
    const others = targets.filter((t) => !t.isOwner).map((t) => t.name);
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Congelar</h3>
    <p>${esc(targets.map((t) => t.name).join(', '))}: <strong>Restrição de Movimentos</strong>.</p>
    <p>Escapa gastando uma Ação de Ataque e passando em FOR contra <strong>CD ${cd}</strong> (8 + CAR). Qualquer dano recebido desfaz o enraizamento.</p>
    ${others.length ? `<p class="nas-muted">Sem permissão para marcar o status em ${esc(others.join(', '))}: o Mestre aplica.</p>` : ''}</div>`
    );
    return applied;
}

/** Vento · Sangue Especial at the long rest: last battle's damage becomes scars (+CAR tests) and VIT tests. */
export async function windLongRest(actor) {
    const p = actor.system.passives;
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha consolida o descanso.');
    const next = windConsolidate({
        cut: p.windCut,
        bleed: p.windBleed,
        scars: p.scars,
        vit: p.windVit,
    });
    await actor.update({
        'system.passives.windCut': 0,
        'system.passives.windBleed': 0,
        'system.passives.scars': next.scars,
        'system.passives.windVit': next.vit,
    });
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Sangue Especial · descanso longo</h3>
    <p>Cortante/Perfurante: ${p.windCut} → Cicatrizes ${p.scars} → <strong>${next.scars}</strong> (+${next.scars} em testes de CAR).</p>
    <p>Sangramento/Infecção: ${p.windBleed} → Resistência Vital ${p.windVit} → <strong>${next.vit}</strong> (+${next.vit} em testes de VIT).</p></div>`
    );
    return next;
}
