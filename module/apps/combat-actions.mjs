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
    aplicarNoPool,
    cobrarManutencoes,
    lerManutencoes,
} from '../core/recuperacao-pool.mjs';
import {
    bonusMareDoAlvo,
    clampBreathingResource,
    clearBreathingResourcesOnCombatEnd,
    distanciaNaGrade,
    erroAlcanceHemodialise,
    gotasFromDamage,
    hasBreathingKey,
    MARE_RAIO_M,
} from '../core/breathing-resources.mjs';
import { ACERTOS_FORJADOS, acertosForjados, FORJADO_ID, FORJA_FINAL_ID, novaForja } from '../core/metal-forge.mjs';
import { ativacaoForja, combateDaForja, confirmarAcertoForjado, forjaDoGolpe } from './metal-forge.mjs';
import { MARCA_RESISTANCES, resetMarcaCombatUses } from '../core/marca.mjs';
import {
    PERGAMINHO_FLAG_SCOPE,
    ehExterminadorCorrompido,
    ehFormaHumanaLua,
    ehFormaProibidaLua,
    penalidadeFormaProibidaLua,
    penalidadeFormasHumanasLua,
    podeUsarForma,
    registrarFormaHumanaLua,
    resultadoTesteVitFormaProibida,
} from '../core/pergaminhos.mjs';
import {
    FORMS,
    rotuloSemDano,
    actionOptions,
    damageChoices,
    formActionAt,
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
    aplicaOpcaoSom,
    ajusteSurdez,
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
    respostaDeEscolhaValida,
    STABILIZE_REQUEST,
    STATUS_CHOICE_ANSWER,
    STATUS_CHOICE_ASK,
    STATUS_CHOICE_CANCEL,
    stabilizeMessage,
    stabilizeResult,
    woundDamage,
    INITIATIVE_FORMULA,
} from '../core/combat.mjs';
import { fractureResult, restEffects } from '../core/rest.mjs';
import {
    ETAPAS_TREINO,
    TREINO,
    ULTIMA_CHANCE_CD,
    concentracaoBloqueio,
    concentracaoEfeitosDoFim,
    concentracaoEstagios,
    concentracaoTermina,
    custoComConcentracao,
    fadigasPossuidas,
    recuperacaoBloqueio,
    recuperacaoDados,
    recuperacaoModoTeste,
    recuperacaoResolver,
    sonoBonusPdr,
    statusesEfetivos,
    treinoCompleto,
    treinoConcluido,
    treinoDesmarcar,
    treinoMarcar,
    ultimaChanceBloqueio,
    ultimaChanceSucesso,
} from '../core/respiracoes-suporte.mjs';
import { STATUSES, statusRollFlags } from '../core/statuses.mjs';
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
    carryMarkTypes,
    DAMAGE_TYPES,
    MARK_DAMAGE_TYPES,
    damageBuckets,
    damageFormulas,
    entriesFormula,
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
    weaponIsMelee,
    weaponItemData,
    weaponProficient,
} from '../core/weapons.mjs';
import { guard, reportError } from './error-log.mjs';
import {
    messageModeField,
    postCard,
    rollToChat,
    SYSTEM_ID,
    nasDialog,
    nasConfirm,
} from './rolls.mjs';
import { custoNoResumo, effectHtml, manobraDoEfeito, resumoDoNivel } from '../core/effect-text.mjs';
import {
    FLAME_HEAT_MAX,
    TICK_STATUSES,
    addTick,
    flameHeatEffects,
    flameRengokuBonus,
    flameStunCd,
    isOpenTick,
    solarLockHit,
    solarLockTurn,
} from '../core/status-ticks.mjs';
import {
    acertoStatusTotal,
    acidCorrodeRd,
    autoFailTest,
    defenseWithoutBonus,
    expiringAtTurnEnd,
    expiringAtTurnStart,
    healingReceived,
    removedByDamage,
    statusBlock,
    STATUS_TURNS,
    SUPRESSAO_KEKKIJUTSU,
    duracaoSupressaoKekkijutsu,
    duracaoDaOpcaoSupressao,
    duracaoEclipseEscaldante,
    expiraSupressaoPadrao,
    minimoGolpesEclipse,
    OPCOES_SUPRESSAO,
    autoCritFrom,
    statusModifiers,
    targetRollFlags,
    timersAtTurnEnd,
    vulnerableScale,
} from '../core/status-rules.mjs';
import { oniHitMarks, oniTurnRegen } from '../core/oni.mjs';
import {
    RELAY_CURA_KIND,
    applyOnceWithLedger,
    avisoJaAplicado,
    buildCuraCard,
    buildDamageCard,
    readDamageCard,
    jaAplicadoNoLivro,
    reservarAplicacao,
    relayApplyKey,
    relayLedgerGroup,
    relayLedgerKey,
    relayTargetKey,
} from '../core/damage-relay.mjs';
import { readDamageLedger } from '../settings.mjs';
import {
    cdVitFromText,
    damageTestPlan,
    halveSonoro,
    temMetalEquipado,
} from '../core/damage-tests.mjs';
import { requestDamageFromCard, saveLedger } from './damage-relay.mjs';
import { cobrarSacrificioUmaVez } from '../core/sacrificio.mjs';
import { chaveDeRodada, descritorDeCategoria, formaParaRito } from '../core/rito-combate.mjs';
import {
    acionarDueloRito,
    avaliarFimDeRodadaRito,
    demonstracaoRito,
    expirarGuardaRito,
    novoIdAcao,
    pontuarUsoRito,
    ritoAtaqueHtml,
    ritoFormaExtraHtml,
    tickBrechaRito,
    zerarRitoDuelo,
} from './rito-combate.mjs';

const ATTR = { vit: 'VIT', dex: 'DEX', for: 'FOR', car: 'CAR', fdv: 'FDV', int: 'INT', sab: 'SAB' };
/** Tipos do diálogo de dano: os de DAMAGE_TYPES e as marcas de Regeneração Oni (Glicínia, Nichirin). */
const DIALOG_DAMAGE_TYPES = Object.freeze({ ...DAMAGE_TYPES, ...MARK_DAMAGE_TYPES });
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
    // Vida e Morte §1 primeiro (Reação e Kekkijutsu travam como agir e habilidade, como antes); depois os status e a
    // Exaustão (Tipos de Status: Atordoado, Restrição, Silenciado, Supressão de Kekkijutsu, Exaustão 3 e 7).
    const DOWNED_ALIAS = { reacao: 'agir', kekkijutsu: 'habilidade' };
    const why =
        downedBlock(actor?.statuses, DOWNED_ALIAS[kind] ?? kind) ??
        statusBlock(actor?.statuses, kind, { exhaustion: actor?.system?.death?.exhaustion ?? 0 });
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
            : statusRollFlags(efetivosDoAtor(actor), attrId);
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
export function rollModifiers(
    actor,
    { attrId = '', scope, ids = [], mode = 'normal', targetAdvantage = false }
) {
    const chosen = (actor.system.reminders ?? []).filter((r) => ids.includes(r.id));
    const eff = reminderEffect(chosen);
    const st =
        scope === 'dano'
            ? { advantage: false, disadvantage: false }
            : statusRollFlags(efetivosDoAtor(actor), attrId);
    // Exaustão nível 4: Desvantagem nas rolagens de acerto (Tipos de Status, trilha de Exaustão).
    const exhausted = scope === 'acerto' && (actor.system.death?.exhaustion ?? 0) >= 4;
    const finalMode = effectiveRollMode(mode, {
        // Alvo Paralisado, Distraído ou Flanqueado dá Vantagem ao atacante (Status:140-142, 215-216).
        advantage: st.advantage || eff.advantage || targetAdvantage,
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

/**
 * Referências @derived da fórmula de Iniciativa viram números agora, e termo zero some: "1d20 + 3", não "1d20 + 3 + 0".
 * O Foundry avaliaria as referências na hora da rolagem e deixaria os zeros visíveis no chat.
 */
export function resolvedInitiativeFormula(formula, actor) {
    const d = actor.system.derived ?? {};
    return formula
        .replace(/@derived\.attributes\.(\w+)/g, (_, k) =>
            String(Math.trunc(Number(d.attributes?.[k]) || 0))
        )
        .replace(/@derived\.bonuses\.(\w+)\.total/g, (_, k) =>
            String(Math.trunc(Number(d.bonuses?.[k]?.total) || 0))
        )
        .replace(/\s*\+\s*0(?![\d.dD])(?!\s*\*)/g, '')
        .replace(/\+\s*-\s*/g, '- ');
}

/**
 * Iniciativa como proposta de mesa (1d20 + DEX). Em combate, grava a iniciativa do combatente do ator com os
 * lembretes de Iniciativa; fora de combate chama `rollOutOfCombat` (rolagem só no chat). `baseFormula` é a
 * fórmula do sistema: a Slayer usa INITIATIVE_FORMULA (soma o canal iniciativa); o Oni não tem esse canal e usa
 * só o DEX.
 */
export async function rollInitiativeProposal(
    actor,
    event,
    { baseFormula = INITIATIVE_FORMULA, rollOutOfCombat }
) {
    const combatant = game.combat?.getCombatantsByActor?.(actor)?.[0];
    if (!combatant) {
        ui.notifications.info('Fora de combate: rolando Iniciativa só no chat.');
        return rollOutOfCombat(event);
    }
    const opts = { label: 'Iniciativa (proposta de mesa)', attrId: 'dex', channel: 'iniciativa' };
    const choice = event.shiftKey
        ? { mode: 'normal', manual: '' }
        : await askRoll(actor, { ...opts, mode: 'normal' });
    if (!choice) return;
    // Reminders for initiative change the die and add their terms, like any other roll.
    const reminders = actor.system.reminders ?? [];
    const ids =
        choice.reminders ??
        reminders.filter((r) => r.scope === 'iniciativa' || r.scope === 'todos').map((r) => r.id);
    const mods = rollModifiers(actor, {
        attrId: 'dex',
        scope: 'iniciativa',
        ids,
        mode: choice.mode,
    });
    const term = manualTerm(choice.manual);
    const formula = `${resolvedInitiativeFormula(baseFormula.replace('1d20', ROLL_MODES[mods.finalMode].die), actor)}${term ? ` ${term}` : ''}${mods.terms.map((t) => ` ${t}`).join('')}`;
    await actor.rollInitiative({
        createCombatants: false,
        rerollInitiative: true,
        initiativeOptions: { formula },
    });
    await consumeUsed(actor, ids);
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
    // Surdez Parcial (Tipos de Status.md): a opção "Som" só aparece em Reações de defesa (Esquiva/Bloqueio: Desvantagem).
    // O −2 de Percepção auditiva é automático pelo status (rollCheck), sem opção. Já vem marcada.
    const surdo = actor.statuses?.has('surdez_parcial') === true;
    const somField =
        surdo && aplicaOpcaoSom(channel)
            ? `<label class="nas-check"><input type="checkbox" name="som" checked> Som (Desvantagem · Surdez Parcial)</label>`
            : '';
    const read = (m) => (event, button) => {
        const f = button.form.elements;
        const som = surdo && aplicaOpcaoSom(channel) && f.som?.checked === true;
        const ajuste = ajusteSurdez(channel, { modo: m, manual: f.manual.value, som });
        return {
            mode: ajuste.modo,
            manual: ajuste.manual,
            reminders: readReminderIds(button.form, actor, scope, channel),
            cd: Number(f.cd?.value) || 0,
            messageMode: f.messageMode?.value,
        };
    };
    return DialogV2.wait(
        nasDialog({
            window: { title: label },
            content: `<div class="nas-dialog"><p><strong>Automático:</strong> ${esc(auto.join(' · '))}</p>
      ${reminderBlock(actor, scope, attrId, channel)}
      ${MANUAL_FIELD('manual', 'Bônus manual', 'Somado só nesta rolagem. Fixos ficam em Configurações.')}
      ${somField}
      <div class="nas-dialog-row">${CD_FIELD}${messageModeField()}</div></div>`,
            buttons: [
                ...Object.entries(ROLL_MODES).map(([id, m]) => ({
                    action: id,
                    label: m.label,
                    default: id === mode,
                    callback: read(id),
                })),
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
    // Paralisia (Status:215-217): FOR e DEX que não são de defesa falham sozinhos. Não rola e não gasta nada.
    if (autoFailTest(actor.statuses, { channel, attrId })) {
        await postCard(
            actor,
            `<div class="nas-chat-card"><h3>${esc(label)}</h3><p><strong>Falha automática</strong>: ${esc(actor.name)} está Paralisado (FOR e DEX que não são de defesa falham).</p></div>`,
            messageMode
        );
        return null;
    }
    const sys = actor.system;
    if (spend && sys.actions[spend])
        ui.notifications.warn(
            `${actor.name}: Ação de ${ACTION_LABELS[spend]} já usada neste turno.`
        );
    const scope = scopeOf(channel);
    const ids = reminders ?? readReminderIds(null, actor, scope, channel);
    const mods = rollModifiers(actor, { attrId, scope, ids, mode });
    const baseBonus = channel ? (sys.derived.bonuses[channel]?.total ?? 0) : 0;
    // Status do canal (Status:317-323, 365-367): Esquiva e Bloqueio somam as penalidades de defesa; Desnorteado zera
    // o atributo e o canal da defesa (Status:335, "nenhum bônus").
    // Também testes sem canal (FOR/DEX puros): Fratura (−2 FOR) e Cegueira (DEX) entram aqui pelo atributo.
    const st = statusModifiers(efetivosDoAtor(actor), { channel, attrId, melee: null });
    const noBonus = defenseWithoutBonus(actor.statuses, channel);
    const bonus = noBonus ? 0 : baseBonus + st.total;
    const attrValue = noBonus ? 0 : sys.derived.attributes[attrId];
    const parts = [`${ATTR[attrId]} ${attrValue}`];
    if (noBonus) parts.push('Desnorteado: sem bônus de defesa');
    if (baseBonus && !noBonus)
        parts.push(`${CHANNEL_LABELS[channel]} ${baseBonus > 0 ? '+' : ''}${baseBonus}`);
    if (!noBonus)
        for (const p of st.parts) parts.push(`${p.label} ${p.value > 0 ? '+' : ''}${p.value}`);
    // Observações de status que não viram número (Derrubado, Amedrontado, Fadiga Espiritual...) saem no card.
    for (const note of st.notes) parts.push(note);
    for (const r of mods.chosen) parts.push(`${r.label}${r.bonus ? ` ${r.bonus}` : ''}`);
    const passive = passiveTestBonuses(actor, attrId);
    for (const p of passive) parts.push(`${p.label} +${p.value}`);
    const term = manualTerm(manual);
    if (manual && !term)
        ui.notifications.warn(`Bônus manual ignorado: "${manual}" não é número nem dado.`);
    if (term) parts.push(`Manual ${term.replace(' ', '')}`);
    const formula = `${testFormula(mods.finalMode, attrValue, bonus, term)}${mods.terms.map((t) => ` ${t}`).join('')}${passive.map((p) => ` + ${p.value}`).join('')}`;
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
    // Desequilibrado (Tipos de Status:317-320): é consumido pela PRÓXIMA Defesa do alvo (Esquiva ou Bloqueio), não só ao
    // fim do turno. A remoção no início do próprio turno continua valendo para o caso de nenhuma defesa acontecer.
    if (DEFENSE_CHANNELS.includes(channel) && actor.statuses.has('desequilibrado') && actor.isOwner)
        await actor.toggleStatusEffect('desequilibrado', { active: false });
    // Metal · Forja Viva: Bloqueio bem-sucedido (com CD informada) soma +1 Temperatura (fora de Metal Branco).
    if (
        channel === 'bloqueio' &&
        cd > 0 &&
        roll.total >= cd &&
        actor.isOwner &&
        hasBreathingKey(sys.derived, 'metal') &&
        !(sys.breathingStates ?? []).includes('metal-branco')
    ) {
        const curTemp = Number(sys.breathingResources?.temperatura) || 0;
        const nextTemp = clampBreathingResource('temperatura', curTemp + 1, 'metal');
        if (nextTemp !== curTemp) {
            await actor.update({
                'system.breathingResources': {
                    ...(sys.breathingResources ?? {}),
                    temperatura: nextTemp,
                },
            });
            ui.notifications.info(`${actor.name}: Forja Viva +1 Temperatura (${nextTemp}/6).`);
        }
    }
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
    // Aviso antecipado: se nenhum nível tem ação livre, o diálogo de nível nem abre (antes só o ataque com arma fazia isso).
    const actionFree = (l) => actionOptions(formActionAt(form, l), actor.system.actions).length > 0;
    if (form.available.length && !form.available.some(actionFree))
        return (
            ui.notifications.warn(
                `Sem ação disponível para ${form.name} (${formActionAt(form, form.available[0])?.label ?? 'ação'}).`
            ),
            null
        );
    // Custo mostrado e filtrado com a Concentração Total (Estágio 3 e primeira Forma da rodada), o mesmo de useForm.
    const rodada = game.combat?.started ? game.combat.round : 0;
    const custoDoNivel = (l) =>
        custoComConcentracao(actor.system, { custoBase: l.cost, nivelForma: l.level, rodada })
            .custo;
    const options = form.available.map((l) => {
        const custo = custoDoNivel(l);
        const resumo = custoNoResumo(resumoDoNivel(l.effect, l.level), l.cost, custo);
        return { ...l, cost: custo, resumo, ok: pdr >= custo && actionFree(l) };
    });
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
      <strong>Nível ${o.level}</strong> <span>${o.cost} PDR</span> <span>${esc(formActionAt(form, o)?.keys?.length ? formActionAt(form, o).label : 'ação não informada')}</span> <span>${esc(o.kind ? rotuloSemDano(o.kind) : damageLabel(o.damage) || 'sem dano')}</span>
      ${o.resumo ? `<small>${esc(o.resumo)}</small>` : ''}</label>`
        )
        .join('');
    return DialogV2.wait(
        nasDialog({
            window: { title: `${form.name}: nível da Forma` },
            position: { width: 520 },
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
}

/** Asks which of the alternative damage formulas to use; the button label is the attribute it scales with. */
/** Nome curto do grupo de ações gastas (Ataque, Única, Movimento + Ataque...). */
const spendLabel = (spend) => spend.map((k) => ACTION_LABELS[k] ?? k).join(' + ');

/** Escolhe entre as alternativas de ação livres. Devolve o grupo escolhido ou null (cancelar). */
export function chooseSpend(title, options) {
    return DialogV2.wait(
        nasDialog({
            window: { title },
            content: `<div class="nas-dialog"><p>A técnica aceita mais de uma ação neste nível. Escolha a que será gasta agora.</p></div>`,
            buttons: [
                ...options.map((spend, i) => ({
                    action: String(i),
                    default: i === 0,
                    label: spendLabel(spend),
                    callback: () => spend,
                })),
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    ).then((r) => r || null);
}

function chooseDamage(title, options, attributes = {}) {
    return DialogV2.wait(
        nasDialog({
            window: { title },
            content: `<div class="nas-dialog"><p>Esta técnica permite escolher o atributo do dano.</p></div>`,
            buttons: [
                ...options.map((formula, i) => ({
                    action: String(i),
                    default: i === 0,
                    // Rótulo com os valores do ator (@for, @dex viram números); o valor devolvido é o texto do catálogo.
                    label: `${(formula.match(/@?\b(for|dex|vit|int|fdv|car|sab|per)\b/i)?.[1] ?? `Opção ${i + 1}`).toUpperCase()} · ${damageFormula(formula, attributes) || formula}`,
                    callback: () => formula,
                })),
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    ).then((r) => r || null);
}

/**
 * Botão "Dano da Forma" do cartão. `rollFormDamageCard` lê estes dados depois do acerto. Usado pela Forma de catálogo e
 * pela Forma tipada (Item), para o dano sair sempre pelo mesmo botão.
 */
/**
 * Custo do Sacrifício Escarlate (Modo II, Respiração do Sangue L382-L396), depois do dano: 'zero' leva o próprio PDV a 0
 * (Teste de Morte); 'um' deixa 1 PDV e desmaia o usuário pelo resto do combate (nível 4).
 */
export async function sacrificioCost(actor, nivel) {
    const pdv = Number(actor.system.resources?.pdv?.value) || 0;
    // Custo auto-infligido, pelo pipeline de dano só para cair a 0 PDV (Beira da Morte e demais efeitos); sem Vulnerável.
    const opts = { selfInflicted: true };
    if (nivel === 'um') {
        await applyToActor(actor, Math.max(0, pdv - 1), false, [], opts);
        await actor.toggleStatusEffect('inconsciente', { active: true });
    } else await applyToActor(actor, pdv, false, [], opts);
}

export function formDamageButtonHtml({
    actorUuid,
    formula,
    label,
    types = [],
    wound = null,
    woundFormula = '',
    multiplier = 1,
    manual = '',
    reminders = [],
    mode = '',
    sacrificio = '',
    vitCd = null,
    brasas = 0,
}) {
    return `<div class="nas-chat-buttons"><button type="button" data-nas-form-damage="${actorUuid}" data-formula="${esc(formula)}" data-label="${esc(label)}" data-sacrificio="${esc(sacrificio)}" data-vitcd="${vitCd ?? ''}" data-brasas="${brasas || ''}" data-types="${esc(JSON.stringify(types))}" data-wound="${wound == null ? '' : esc(String(wound))}" data-wound-formula="${esc(woundFormula)}" data-multiplier="${multiplier}" data-manual="${esc(manual)}" data-reminders="${esc(JSON.stringify(reminders))}" data-mode="${esc(mode)}"><i class="fa-solid fa-burst"></i> Dano da Forma</button></div>`;
}

/** Arma de treino equipada (Rito da Batalha de Patente L19 e L64): nenhuma Forma rola dano com ela. */
export const treinoEquipado = (actor) =>
    [...(actor?.items ?? [])].some(
        (i) => i.type === 'weapon' && i.system?.equipped && i.system?.training === true
    );

/**
 * Trecho do cartão da Forma usada com arma de treino. O botão de Marca Técnica só sai quando a Forma rolou acerto
 * (Rito L64-65): um botão por uso, porque o uso inteiro vale no máximo 1 Marca, mesmo com vários acertos.
 */
export function formaTreinoHtml(
    actor,
    { acerto = false, mode = '', rito = null, crit = false, acaoId = '' } = {}
) {
    // Sem `rito` (chamadas antigas, ex.: Veneno), vale a pontuação ofensiva padrão, como antes.
    const pontua = rito ? Boolean(rito.pontuaPorUso) : true;
    const critExtra = rito ? Boolean(rito.permiteCriticoExtra) : true;
    const categoria = rito?.categoria ?? 'ofensiva_um_acerto';
    return `<p class="nas-muted"><strong>Arma de treino: sem dano</strong> (Rito da Batalha de Patente).</p>${
        acerto && pontua
            ? `<div class="nas-chat-buttons"><button type="button" data-nas-rito="marcar" data-unico="1" data-actor="${actor.uuid}" data-mode="${esc(mode ?? '')}" data-categoria="${esc(categoria)}" data-pontua="1" data-crit-extra="${critExtra ? 1 : 0}" data-crit="${crit ? 1 : 0}" data-acao="${esc(acaoId)}"><i class="fa-solid fa-award"></i> Marca Técnica</button></div><p class="nas-muted">Se o acerto valeu: +1 Marca pelo uso inteiro da Forma.</p>`
            : ''
    }`;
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
    const acessoPergaminho = podeUsarForma(actor, form.id, {
        breathing: form.breathing ?? sys.derived.breathing?.key,
    });
    if (!acessoPergaminho.ok)
        return ui.notifications.warn(`${form.name}: ${acessoPergaminho.motivo}`);
    const entry = formLevel(form, level, sys.derived.breathingLevel);
    if (!entry)
        return ui.notifications.warn(
            `${form.name}: nível ${level} não disponível no seu nível de Respiração.`
        );
    // Último Sacrifício (Respiração do Sangue, 8º Pacto, L348-L396): uma vez por combate, qualquer modo. Modo II exige
    // PDV 5 ou mais e VIT 3 ou mais ao ativar (L382-L384).
    const ultimo = form.id === 'sangue_09' || form.id === 'sangue_10';
    const combatKey = combateDaForja();
    const forjado = form.id === FORJADO_ID;
    const forjaFinal = form.id === FORJA_FINAL_ID;
    const acumulados = forjaFinal ? acertosForjados(sys.breathingResources) : 0;
    const forjaConfirmavel = forjado || forjaFinal ? '' : forjaDoGolpe(actor);
    const attributesForjaFinal = forjaFinal ? { ...sys.derived.attributes } : null;
    if (forjaFinal && acumulados < 2)
        return ui.notifications.warn(`${form.name}: exige pelo menos 2 Acertos Forjados.`);
    if (forjaFinal && combatKey && sys.passives?.forjaFinalMetal === combatKey)
        return ui.notifications.warn(`${form.name}: uma vez por combate.`);
    if (ultimo && combatKey && sys.passives?.ultimoSacrificio === combatKey)
        return ui.notifications.warn(`${form.name}: uma vez por combate, qualquer modo.`);
    if (
        form.id === 'sangue_09' &&
        (sys.resources.pdv.value < 5 || (sys.derived.attributes?.vit ?? 0) < 3)
    )
        return ui.notifications.warn(
            'Sacrifício Escarlate: exige PDV 5 ou mais e VIT 3 ou mais ao ativar.'
        );
    // Rito da Batalha de Patente (L71, §5.8): com arma de treino, Forma que não se executa no duelo só é demonstrada,
    // antes de escolher dano e de gastar PDR, ação ou rodada.
    if (treinoEquipado(actor)) {
        const ritoGate = formaParaRito(form, entry);
        if (!ritoGate.permiteExecucao) return demonstracaoRito(actor, form, ritoGate, messageMode);
    }
    // Alternative damage ("4 × FOR ou 4 × DEX"): the player chooses before anything is spent.
    const options = damageChoices(entry.damage);
    const picked =
        options.length > 1
            ? await chooseDamage(form.name, options, sys.derived.attributes)
            : (options[0] ?? '');
    if (picked === null) return; // chooseDamage devolve null para Cancelar e para fechar
    const ability = sys.abilities ?? {};
    const illumination =
        game.combat?.started &&
        ability.illuminationForm === form.id &&
        !ability.iluminacaoUsed &&
        sys.level >= 17
            ? ability.illuminationMastery
            : '';
    const baseCost = entry.cost;
    const custoIluminacao =
        illumination === 'economia' ? illuminationCost(baseCost, 'economia') : baseCost;
    // Concentração Total (L110 e L308-L311): Estágio 3 reduz por nível; Estágio 2 tira 1 da primeira Forma da rodada.
    const conc = custoComConcentracao(sys, {
        custoBase: custoIluminacao,
        nivelForma: entry.level,
        rodada: game.combat?.started ? game.combat.round : 0,
    });
    const cost = conc.custo;
    const ninja = sys.passives?.ninjaPdr ?? 0;
    if (sys.resources.pdr.value + ninja < cost)
        return ui.notifications.warn(
            `PDR insuficiente: ${form.name} nível ${level} custa ${cost} PDR.`
        );
    // Ação do nível escolhido (Hemodiálise nível 3+ acrescenta Reação). Com mais de uma alternativa livre, quem usa escolhe.
    const formAction = formActionAt(form, entry);
    const actionChoices = actionOptions(formAction, sys.actions);
    if (!actionChoices.length)
        return ui.notifications.warn(
            `Sem ação disponível para ${form.name} (${formAction.label}).`
        );
    let spend = actionChoices[0];
    if (actionChoices.length > 1) {
        spend = await chooseSpend(`${form.name}: qual ação gastar?`, actionChoices);
        if (!spend) return;
    }
    // Forma que gasta Movimento ou Reação passa pela trava dessa ação (Restrição, Desorientado, Inconsciente...).
    if (spend.includes('movimento') && blockedByDeath(actor, 'movimento')) return;
    if (spend.includes('reacao') && blockedByDeath(actor, 'reacao')) return;
    // Hemodiálise (Respiração do Sangue, 2º Pacto, L171-L173): até uma utilização por rodada, qualquer que seja a ação.
    const rodada = game.combat?.started ? `${game.combat.id}:${game.combat.round}` : '';
    if (form.id === 'sangue_02' && rodada && sys.passives?.hemodialise === rodada) {
        return ui.notifications.warn(
            `${form.name}: uma utilização por rodada, qualquer que seja a ação.`
        );
    }
    // Hemodiálise: usuário ou UM aliado por toque (1,5 m). Confere o alvo antes de gastar PDR, ação ou a utilização da rodada.
    const alvoHemo = form.id === 'sangue_02' ? alvoDaHemodialise(actor) : null;
    if (alvoHemo?.erro) return ui.notifications.warn(alvoHemo.erro);
    const ninjaUsed = Math.min(ninja, cost);
    const update = { 'system.resources.pdr.value': sys.resources.pdr.value - (cost - ninjaUsed) };
    if (conc.descontoRodada) update['system.suporte.concentracao.descontoRodada'] = conc.rodadaUso;
    if (ninjaUsed) update['system.passives.ninjaPdr'] = ninja - ninjaUsed;
    if (illumination) update['system.abilities.iluminacaoUsed'] = true;
    for (const k of spend) update[`system.actions.${k}`] = true;
    if (form.id === 'sangue_02' && rodada) update['system.passives.hemodialise'] = rodada;
    if (ultimo && combatKey) update['system.passives.ultimoSacrificio'] = combatKey;
    if (forjado) {
        update['system.passives.forjaMetal'] = ativacaoForja(combatKey);
        update[`system.breathingResources.${ACERTOS_FORJADOS}`] = 0;
    }
    if (forjaFinal) {
        update[`system.breathingResources.${ACERTOS_FORJADOS}`] = 0;
        update['system.passives.forjaMetal'] = novaForja();
        if (combatKey) update['system.passives.forjaFinalMetal'] = combatKey;
    }
    // Veneno · Nuvem Tóxica: buff de 2 turnos no usuário (dano extra somado no ataque padrão).
    if (form.id === 'veneno_02' && sys.derived.breathing?.key === 'veneno')
        update['system.passives.toxicCloud'] = { level: entry.level, turns: 2 };
    // Buffs numéricos da Forma (module/core/form-buffs.mjs): lembretes com usos/turnos e RD fixa, no lugar do texto.
    // Usar a mesma Forma de novo troca os lembretes dela (não acumula consigo mesma).
    const plan = formBuffPlan(form.id, entry, {
        name: form.name,
        attributes: sys.derived.attributes,
    });
    if (plan.reminders.length)
        update['system.reminders'] = [
            ...(sys.reminders ?? []).filter((r) => r.source !== plan.source),
            ...plan.reminders,
        ];
    if (plan.rd) update['system.passives.formRd'] = nextFormRd(sys.passives?.formRd, plan.rd);
    await actor.update(update);
    // Modo I Última Transfusão (L354-L368) e Hemodiálise (L171-L173): cura automática, a mesma das Formas tipadas.
    await aplicarCuraDaForma({ actor, form, entry, alvoHemo, messageMode });
    const actionText = formAction.keys.length ? formAction.label : 'Ação não informada no catálogo';
    const freezeHit = hasBreathingKey(sys.derived, 'neve') && form.id === FREEZE_FORM;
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
    const flame = hasBreathingKey(sys.derived, 'chamas') ? equippedWeapon(actor) : null;
    const tier = flame ? flameTier(flame.system.heat) : null;
    const { wound, woundFormula, ...damage } = formDamage(
        { ...entry, damage: picked },
        attributesForjaFinal ?? sys.derived.attributes
    );
    let { formula } = damage;
    if (forjaFinal && formula) formula += ` + ${acumulados}d${entry.level === 4 ? 10 : 8}`;
    // Nível de cura, teste ou efeito (catálogo: kind): não oferece "Dano da Forma", mesmo que o campo damage tenha dado.
    if (entry.kind) formula = '';
    if (formula && tier?.techniqueDie) formula = `${formula} + ${tier.techniqueDie}`;
    const isChamasOffense =
        hasBreathingKey(sys.derived, 'chamas') && Boolean(formula) && !entry.kind;
    const brasasGain = isChamasOffense ? FLAME_HEAT[form.id]?.enemy || 1 : 0;
    if (isChamasOffense && form.id === 'chamas_09') {
        const targets = targetActors().filter((t) => t.type === 'slayer' || t.type === 'oni');
        const hits60 = targets.some(
            (t) => Math.min(FLAME_HEAT_MAX, readFlameHeat(t) + brasasGain) >= FLAME_HEAT_MAX
        );
        const rengokuExtra = hits60
            ? flameRengokuBonus(sys.derived?.attributes?.fdv, sys.derived?.attributes?.for)
            : 0;
        if (rengokuExtra > 0) formula = `${formula} + ${rengokuExtra}`;
    }
    // Rito da Batalha de Patente (L64): com arma de treino a Forma não rola dano (nem cobra o PDV do Sacrifício, que cai após ele).
    const treino = treinoEquipado(actor);
    if (treino) formula = '';
    // Forma que rola acerto antes do dano (formHitRule), com ou sem dano: o dano, se houver, sai pelo botão do card,
    // depois do acerto. Bomba de Gás (veneno_04) tem o próprio botão de acerto no card; Forma sem acerto rola o dano já.
    const hitFirst = !forjado && form.id !== 'veneno_04' && formHitRule(form, entry).rollsHit;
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
            formHitFormula(
                attributesForjaFinal ?? sys.derived.attributes,
                (sys.derived.bonuses?.acerto?.total ?? 0) + acertoStatusTotal(actor.statuses)
            ),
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
    // Sem dano, o acerto é só o resultado do cartão: não há botão de dano.
    // Sacrifício Escarlate (Modo II, L382-L396): o custo é o próprio PDV e cai DEPOIS do dano, nunca antes dele.
    const sacrificio = form.id === 'sangue_09' ? (entry.level >= 4 ? 'um' : 'zero') : '';
    const hitButton =
        hitFirst && formula
            ? formDamageButtonHtml({
                  actorUuid: actor.uuid,
                  formula,
                  label: baseLabel,
                  types: entry.damageTypes ?? [],
                  wound,
                  woundFormula,
                  multiplier: tier?.multiplier ?? 1,
                  manual,
                  reminders: ids,
                  mode: messageMode ?? '',
                  sacrificio,
                  vitCd: cdVitFromText(entry.effect, actor),
                  brasas: brasasGain,
              })
            : '';
    const hitHtml = hit
        ? `<p class="nas-hit"><strong>Acerto:</strong> ${hit.total}${hit.natural === null ? '' : ` (d20 ${hit.natural})`}${formula ? ' · confirme o acerto antes do dano.' : ''}</p>`
        : '';
    // Rito: categoria da Forma com o acerto de fato (rollsHit) e id da Ação para a Marca não pontuar duas vezes (L45, L58).
    const ritoCartao = treino ? formaParaRito(form, entry, { rollsHit: hitFirst }) : null;
    const acaoRito = treino ? novoIdAcao(actor, 'forma') : '';
    // Card: name, level, cost, action, one effect line, hit result and damage button. The full Form text is not posted here.
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>${esc(form.name)}</h3>
      <p>${form.nameJp ? `<em>${esc(form.nameJp)}</em> · ` : ''}Nível ${entry.level} (Respiração ${sys.derived.breathingLevel}) · ${cost} PDR${illumination ? ` · Iluminação: ${esc(ILLUMINATION_MASTERIES[illumination]?.label ?? illumination)}` : ''} · ${esc(actionText)}</p>
      <p class="nas-effect">${effectHtml(formEffectLine(form, entry))}</p>
      ${forjado ? '<p><strong>Forjado na Batalha:</strong> ativo por 8 turnos. Confirme os golpes acertados para acumular os bônus.</p>' : ''}
      ${hitHtml}
      ${illumination ? `<p class="nas-muted"><strong>Iluminação Marcial:</strong> ${esc(ILLUMINATION_MASTERIES[illumination]?.effect ?? '')}</p>` : ''}
      ${entry.kind ? `<p class="nas-muted"><strong>${esc(rotuloSemDano(entry.kind))}</strong> · sem dano de ataque</p>` : ''}
      ${entry.status ? `<p><strong>Status:</strong> ${esc(entry.status)}</p>` : ''}
      ${plan.applied.length ? `<p><strong>Aplicado:</strong> ${esc(plan.applied.join(' · '))}</p>` : ''}
      ${plan.manual ? `<p class="nas-muted"><strong>Sem automação (aplicar à mão):</strong> ${esc(plan.manual)}</p>` : ''}
      ${form.requirement ? `<p class="nas-muted">${esc(form.requirement)}</p>` : ''}
      ${freezeHit ? `<div class="nas-chat-buttons"><button type="button" data-nas-freeze="${actor.uuid}"><i class="fa-solid fa-snowflake"></i> Acertou: +1 Congelar</button></div>` : ''}
      ${treino ? formaTreinoHtml(actor, { acerto: hitFirst, mode: messageMode, rito: ritoCartao, crit: Boolean(hit && hit.natural >= 20), acaoId: acaoRito }) + ritoFormaExtraHtml(actor, ritoCartao, { acaoId: acaoRito, messageMode: messageMode ?? '' }) : ''}
      ${venenoCard}${hitButton}${
          form.id === 'eclipse_04'
              ? `<div class="nas-chat-buttons"><button type="button" data-nas-supressao-eclipse="${actor.uuid}" data-level="${entry.level}"><i class="fa-solid fa-moon"></i> Golpes acertados: aplicar Supressão</button></div>`
              : ''
      }</div>`,
        messageMode,
        forjaConfirmavel && hitFirst && formula ? { forjaMetal: { ativacao: forjaConfirmavel } } : null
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
            vitCd: cdVitFromText(entry.effect, actor),
        });
        if (sacrificio) await sacrificioCost(actor, sacrificio);
        if (brasasGain > 0)
            await applyBrasasArdentes(actor, targetActors(), brasasGain, { messageMode });
        await consumeUsed(actor, ids);
    }
    await formPassives(actor, form, flame);
    await aplicarPenalidadesLua(actor, form.id, { messageMode });
    // Veneno · Infecção: aplica no alvo marcado (1x por turno por alvo, não acumulativa).
    if (form.id === 'veneno_05' && sys.derived.breathing?.key === 'veneno')
        await applyInfection(actor, messageMode);
}

/** O ator participa do combate iniciado (só nele uma penalidade "até o final do combate" tem quem a encerre). */
const participaDoCombate = (actor) =>
    Boolean(game.combat?.started) &&
    [...(game.combat.combatants ?? [])].some(
        (c) => c.actor && (c.actor === actor || (c.actor.uuid && c.actor.uuid === actor.uuid))
    );

/**
 * Penalidades da Respiração da Lua ao executar uma Forma (Respiração da Lua.md L64-86):
 * - Formas Humanas (1ª–8ª): registra Formas distintas usadas no combate (3+ -> +1 Exaustão no fim; Corrompido isento).
 * - Formas Proibidas (9ª–16ª): +1 Exaustão + 1d6 PDV sem Resistência + teste de VIT CD 12 (-2 DEX até fim do combate),
 *   1× por execução; Exterminador Corrompido escolhe ignorar Exaustão ou perda de 1d6 PDV.
 */
export async function aplicarPenalidadesLua(actor, catalogId, { messageMode } = {}) {
    if (!actor || !catalogId) return null;
    if (ehFormaHumanaLua(catalogId) && game.combat?.started) {
        const usadas = actor.getFlag?.(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate') ?? [];
        const next = registrarFormaHumanaLua(usadas, catalogId);
        if (next.length !== usadas.length && typeof actor.setFlag === 'function') {
            await actor.setFlag(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate', next);
        }
        return { tipo: 'humana', usadas: next };
    }
    if (!ehFormaProibidaLua(catalogId)) return null;

    const corrompido = ehExterminadorCorrompido(actor);
    let ignorar = null;
    if (corrompido) {
        ignorar = await DialogV2.wait(
            nasDialog({
                window: { title: 'Forma Proibida da Lua · Exterminador Corrompido' },
                content: `<div class="nas-dialog"><p>Como Exterminador Corrompido, escolha qual penalidade imediata ignorar (o teste de VIT CD 12 continua necessário):</p></div>`,
                rejectClose: false,
                buttons: [
                    {
                        action: 'exaustao',
                        label: 'Ignorar 1 Exaustão',
                        default: true,
                        callback: () => 'exaustao',
                    },
                    { action: 'pdv', label: 'Ignorar 1d6 PDV', callback: () => 'pdv' },
                ],
            })
        );
        if (ignorar !== 'exaustao' && ignorar !== 'pdv') ignorar = 'exaustao';
    }

    const pen = penalidadeFormaProibidaLua(catalogId, { corrompido, ignorar });
    const notas = [];
    if (pen.exaustao > 0) {
        await applyExhaustion(actor, pen.exaustao);
        notas.push(`+${pen.exaustao} Ponto de Exaustão`);
    } else if (corrompido) {
        notas.push('Exaustão ignorada (Corrompido)');
    }

    let perdaPdv = 0;
    if (pen.perdaPdvFormula) {
        const pdvRoll = await rollToChat(
            pen.perdaPdvFormula,
            actor,
            'Forma Proibida da Lua · Desgaste (1d6 PDV sem Resistência)',
            { messageMode }
        );
        perdaPdv = Math.max(0, Number(pdvRoll?.total) || 0);
        const curPdv = Number(actor.system?.resources?.pdv?.value) || 0;
        await actor.update({ 'system.resources.pdv.value': Math.max(0, curPdv - perdaPdv) });
        notas.push(`-${perdaPdv} PDV (sem Resistência)`);
    } else if (corrompido) {
        notas.push('Perda de 1d6 PDV ignorada (Corrompido)');
    }

    const vit = Number(actor.system?.derived?.attributes?.vit) || 0;
    const vitRoll = await rollToChat(
        `1d20 + ${vit}`,
        actor,
        `Forma Proibida da Lua · Teste de VIT (CD ${pen.testeVit.cd})`,
        { messageMode }
    );
    const vitRes = resultadoTesteVitFormaProibida(vitRoll?.total ?? 0);
    // Fora de combate não há "final do combate" que a encerre: a penalidade só é gravada em quem está no combate iniciado.
    const dexNoCombate = vitRes.penalidadeDex < 0 && participaDoCombate(actor);
    if (dexNoCombate) await actor.update({ 'system.luaPenalidadeDex': vitRes.penalidadeDex });
    notas.push(
        vitRes.passou
            ? `VIT ${vitRoll?.total ?? 0} vs CD ${vitRes.cd}: resistiu`
            : `VIT ${vitRoll?.total ?? 0} vs CD ${vitRes.cd}: falha (${vitRes.penalidadeDex} DEX ${
                  dexNoCombate
                      ? 'até o final do combate, já na ficha'
                      : 'não aplicado: o personagem não está em um combate iniciado'
              })`
    );

    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Forma Proibida da Lua · Desgaste</h3><p>${notas.join(' · ')}</p></div>`,
        messageMode
    );
    return { tipo: 'proibida', pen, perdaPdv, vitRes };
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
    if (hasBreathingKey(actor.system.derived, 'chamas') && FLAME_HEAT[form.id]) {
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
    item && hasBreathingKey(actor.system.derived, 'chamas') ? flameTier(item.system.heat) : null;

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
        vitCd = null,
        // Parcelas com tipo próprio além da principal: [{ formula, types }]. Dano fixo e bônus entram só na principal.
        extraParts = [],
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
    const mainKeys = types.map(normalizeDamageType).filter((t) => !shared || t !== 'ferida');
    const extras = extraParts.map((p) => ({
        formula: p.formula,
        types: (p.types ?? []).map(normalizeDamageType),
    }));
    // `keys` é o golpe inteiro (texto, CD Sonoro, marcas); cada parcela guarda só os próprios tipos.
    const keys = [...new Set([...mainKeys, ...extras.flatMap((p) => p.types)])];
    const typeText = [
        ...keys.map((t) => DIALOG_DAMAGE_TYPES[t] ?? t),
        shared ? 'parte em Ferida' : '',
    ]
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
        !extras.length && keys.includes('trovejante') ? 'irredutível' : '',
    ].filter(Boolean);
    const flavor = `Dano: ${label}${tags.length ? ` · ${tags.join(' · ')}` : ''}`;
    const typeName = (list) =>
        list.map((t) => DIALOG_DAMAGE_TYPES[t] ?? t).join(', ') || 'sem tipo';
    // Em golpe de vários tipos, cada rolagem mostra só o tipo da própria parcela.
    const mainText = extras.length ? typeName(mainKeys) : typeText;
    const roll = await rollToChat(
        finish(base),
        actor,
        `${flavor}${mainText ? ` (${mainText})` : ''}`,
        { messageMode }
    );
    // Dano de Ferida como parte do golpe (Tipos de Dano): only the indicated component lowers the maximum PDV.
    const woundRoll = woundFormula
        ? await rollToChat(finish(woundFormula), actor, `${flavor} (Ferida)`, { messageMode })
        : null;
    const mainTotal = roll.total + (woundRoll?.total ?? 0);
    const rawParts = shared
        ? splitWound(mainTotal, wound, mainKeys)
        : [{ amount: roll.total, types: mainKeys }];
    if (woundRoll) rawParts.push({ amount: woundRoll.total, types: ['ferida'] });
    // Vários tipos no mesmo golpe: uma rolagem por parcela, cada uma aplicada com as resistências do próprio tipo.
    const shares = [{ amount: roll.total, types: mainKeys }];
    for (const p of extras) {
        const r = await rollToChat(finish(p.formula), actor, `${flavor} (${typeName(p.types)})`, {
            messageMode,
        });
        rawParts.push({ amount: r.total, types: p.types });
        shares.push({ amount: r.total, types: p.types });
    }
    const total = shares.slice(1).reduce((sum, p) => sum + p.amount, mainTotal);
    const sharesHtml = extras.length
        ? `<p>${shares
              .map(
                  (p) =>
                      `<strong>${p.amount}</strong> ${esc(typeName(p.types))}${p.types.includes('trovejante') ? ' <em>(irredutível)</em>' : ''}`
              )
              .join(' + ')}</p>`
        : '';
    // Marcas de Regeneração Oni (Glicínia, Nichirin) valem para o golpe inteiro: vão para toda parte com dano.
    const parts = carryMarkTypes(rawParts, keys);
    const buckets = damageBuckets(parts);
    // `data-amount`/`data-types` stay for whoever reads the flat pair; "Aplicar" and "Metade" use the components.
    const dataAttrs = (amount, list) =>
        `data-amount="${amount}" data-types="${esc([...new Set(list.flatMap((p) => p.types))].join(','))}" data-components="${esc(JSON.stringify(list))}"`;
    await postCard(
        actor,
        `<div class="nas-chat-card nas-damage-card"><p><strong>${total}</strong> de dano${crit ? ' <em>(crítico)</em>' : ''}${hammer ? ' <em>(ignora resistências)</em>' : ''}${!extras.length && keys.includes('trovejante') ? ' <em>(irredutível)</em>' : ''}${typeText ? ` · ${esc(typeText)}` : ''}</p>
      ${sharesHtml}
      ${shared || woundRoll ? `<p><strong>${buckets.common}</strong> comum + <strong>${buckets.wound}</strong> Ferida (reduz o PDV máximo).</p>` : ''}
      ${buckets.ambiguous ? `<p class="nas-muted">${WOUND_UNSPLIT}</p>` : ''}
      ${sonoroCd ? `<p class="nas-muted">Sonoro: não pode ser esquivado ou bloqueado; teste de VIT contra CD <strong>${sonoroCd}</strong> (10 + DEX + FDV do causador) para metade do dano.</p>` : ''}
      <div class="nas-chat-buttons">
        <button type="button" data-nas-apply="damage" ${dataAttrs(total, parts)} data-crit="${crit ? 1 : 0}"><i class="fa-solid fa-burst"></i> Aplicar dano</button>
        <button type="button" data-nas-apply="half" ${dataAttrs(Math.floor(total / 2), halveComponents(parts))}>Metade</button>
        <button type="button" data-nas-apply="heal" data-amount="${total}"><i class="fa-solid fa-heart"></i> Curar</button>
      </div><p class="nas-muted">Aplica nos tokens alvo (ou selecionados).</p></div>`,
        messageMode,
        // Dados dos três botões (Aplicar, Metade, Curar) na flag: o relay do Mestre aplica o mesmo valor do card.
        { damageCard: buildDamageCard({ total, parts, crit, cd: vitCd, sonoroCd }) }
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
const isStoneUser = (actor) => hasBreathingKey(actor.system.derived, 'pedra');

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
    // Sem proficiência o atributo não entra no acerto (nota abaixo): o diálogo não oferece a escolha.
    const radios = !proficient
        ? ''
        : attrs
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
            attrId: f.attr?.value || best,
            attempts: Number(f.attempts?.value) || 1,
            cd: Number(f.cd.value) || 0,
            messageMode: f.messageMode.value,
            reminders: readReminderIds(button.form, actor, 'acerto'),
        };
    };
    return DialogV2.wait(
        nasDialog({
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
            buttons: [
                ...Object.entries(ROLL_MODES).map(([id, m]) => ({
                    action: id,
                    label: m.label,
                    default: id === mode,
                    callback: read(id),
                })),
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
}

/** Confirmation between attempts (legacy openHitConfirmationDialog). Returns { hit, continue } | { stop } | null. */
export async function confirmHit({ index, of, total, natural, threshold, crit, cd, name }) {
    const last = index >= of;
    return DialogV2.wait(
        nasDialog({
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
        })
    );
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
        chaveGolpeExtra = '',
    }
) {
    const sys = actor.system;
    const forja = item && !item.system?.training ? forjaDoGolpe(actor) : '';
    const profile = weaponProfile(item);
    const proficient = !item || weaponProficient(sys, item);
    const flame = flameTierOf(actor, item);
    const hit =
        (item
            ? weaponHitBonus(profile, sys.derived.attributes[attrId], { proficient, secondary })
            : sys.derived.attributes[attrId]) + (flame?.hit ?? 0);
    const baseChannel = sys.derived.bonuses.acerto?.total ?? 0;
    // Status do Acerto (Status:317-323, 365-367; Cegueira em DEX): a mesma soma que a ficha mostra.
    const st = statusModifiers(efetivosDoAtor(actor), { channel: 'acerto', attrId, melee: null });
    const channel = baseChannel + st.total;
    const term = manualTerm(manual);
    const usesAttr = proficient && !(secondary && profile?.secondNoAttr);
    const parts = [usesAttr ? `${ATTR[attrId]} ${sys.derived.attributes[attrId]}` : 'sem atributo'];
    if (secondary && profile?.secondPenalty) parts.push(`2º golpe ${profile.secondPenalty}`);
    if (baseChannel) parts.push(`Acerto ${baseChannel > 0 ? '+' : ''}${baseChannel}`);
    for (const p of st.parts) parts.push(`${p.label} ${p.value > 0 ? '+' : ''}${p.value}`);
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
    const blocked = efetivosDoAtor(actor).has('fadiga_corporal');
    const crit = isCritical(nat, threshold, { blocked });
    // Paralisia / Sonhando (Tipos de Status:209-221): acerto corpo a corpo contra o alvo é crítico, sem rolar o natural.
    const alvoAtingido = targetActors()[0];
    const motivoCritico = alvoAtingido
        ? autoCritFrom(alvoAtingido.statuses, { melee: item ? weaponIsMelee(item.system) : null })
        : null;
    const autoCrit = Boolean(motivoCritico) && !blocked;
    const isTraining = Boolean(item?.system?.training);
    const data = `data-actor="${actor.uuid}" data-item="${item?.id ?? ''}"`;
    const critLine = crit
        ? isTraining
            ? `<p class="nas-crit"><i class="fa-solid fa-bolt"></i> CRÍTICO (natural ${nat}, margem ${threshold}+): no Rito, rende +1 Marca Técnica extra se não for neutralizado.</p>`
            : `<p class="nas-crit"><i class="fa-solid fa-bolt"></i> CRÍTICO (natural ${nat}, margem ${threshold}+): se acertar, dano ×2 e +1 Fôlego.</p>`
        : autoCrit
          ? isTraining
              ? `<p class="nas-crit"><i class="fa-solid fa-bolt"></i> Alvo ${motivoCritico}: acerto corpo a corpo é crítico automático no Rito.</p>`
              : `<p class="nas-crit"><i class="fa-solid fa-bolt"></i> Alvo ${motivoCritico}: acerto corpo a corpo é crítico automático (dano ×2 se acertar).</p>`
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
    // Rito: a Ação de Ataque pontua uma vez por rodada (L45, L58). Sem rodada de combate não há contador: id vazio.
    const rodadaRito = chaveDeRodada(game.combat);
    const acaoRito = isTraining && rodadaRito ? `ataque:${rodadaRito}:${actor.uuid}:${game.combat?.turn ?? 0}` : '';
    const critRito = Boolean(crit || autoCrit);
    const actionButtons = isTraining
        ? `<button type="button" data-nas-rito="marcar" data-actor="${actor.uuid}" data-mode="${esc(messageMode ?? '')}" data-categoria="ofensiva_um_acerto" data-pontua="1" data-crit-extra="1" data-crit="${critRito ? 1 : 0}" data-acao="${esc(acaoRito)}"><i class="fa-solid fa-award"></i> Marca Técnica</button>
        <button type="button" data-nas-rito="zerar" data-actor="${actor.uuid}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-rotate-left"></i> Zerar Rito (Mestre)</button>`
        : of > 1
          ? ''
          : `<button type="button" data-nas-weapon="damage" ${data} data-crit="${crit || autoCrit ? 1 : 0}" data-secondary="${secondary ? 1 : 0}" data-hammer="${hammer ? 1 : 0}" data-corte="${corteAntecipado ? 1 : 0}"><i class="fa-solid fa-burst"></i> Acertou: rolar dano</button>`;
    const card = await postCard(
        actor,
        `<div class="nas-chat-card nas-attack-card${crit ? ' is-crit' : ''}">
      <h3>${hammer ? 'Martelo do Julgamento · ' : ''}${esc(item?.name ?? 'Acerto')}</h3><p>${item ? esc(profile.name) : 'Sem arma'}${secondary ? ' · 2º golpe' : ''}${of > 1 ? ` · tentativa ${index}/${of}` : ''} · Acerto <strong>${roll.total}</strong> (natural ${nat ?? '—'})</p>
      ${isTraining ? '<p class="nas-muted"><strong>Arma de treino: sem dano</strong> (Rito da Batalha de Patente).</p>' : ''}
      ${critLine}
      ${cd ? `<p class="nas-cd ${roll.total >= cd ? 'is-success' : 'is-failure'}">CD ${cd}: ${roll.total >= cd ? 'superada' : 'não superada'}</p>` : ''}
      <div class="nas-chat-buttons">
        ${actionButtons}
        ${item && !secondary && !hammer && !corteAntecipado && profile.attacks > 1 ? `<button type="button" data-nas-weapon="second" ${data}><i class="fa-solid fa-khanda"></i> 2º golpe</button>` : ''}
        ${unity}
      </div>${isTraining ? ritoAtaqueHtml(actor, { acaoId: acaoRito, total: roll.total, natural: nat, threshold, messageMode: messageMode ?? '' }) : ''}<p class="nas-muted">${of > 1 ? 'Confirme o acerto no diálogo da sequência.' : 'O Mestre compara com a defesa do alvo. Shift-clique rola sem diálogo.'}</p></div>`,
        messageMode,
        forja ? { forjaMetal: { ativacao: forja, chave: chaveGolpeExtra } } : null
    );
    return { roll, crit: crit || autoCrit, natural: nat, threshold, name, forja, chaveGolpe: chaveGolpeExtra || card?.id };
}

/** Ação de Ataque já gasta neste turno: o golpe com arma não abre diálogo nem rola (ver attackWithWeapon). */
export function ataqueGasto(actor) {
    return Boolean(actor?.system?.actions?.ataque);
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
    // Ação de Ataque já gasta: o golpe nem rola (06 - Status e Condições/Tipos de ação.md:54, "1 por turno").
    // Segundo golpe, Martelo e Corte Antecipado (Reação) não gastam Ataque e seguem.
    if (!secondary && !hammer && !corteAntecipado && sys.actions.ataque) {
        ui.notifications.warn(`${actor.name}: Ação de Ataque já usada neste turno.`);
        return null;
    }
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
    // Vantagem do alvo marcado (Paralisado, Distraído, Flanqueado): o primeiro alvo define o teste.
    const tgtFlags = targetRollFlags(targetActors()[0]?.statuses ?? [], { melee: null });
    const mods = rollModifiers(actor, {
        attrId,
        scope: 'acerto',
        ids,
        mode,
        targetAdvantage: tgtFlags.advantage,
    });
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
            chaveGolpeExtra: opts.chaveGolpeExtra,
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
        if (d.hit && !item?.system?.training) {
            await confirmarAcertoForjado(actor, last.forja, last.chaveGolpe);
            await damageFlow(actor, item, {
                crit: last.crit,
                secondary,
                messageMode,
                hammer,
                corteAntecipado,
            });
        }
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
    <details class="nas-dmg-types"><summary>Tipos: <span>${[...types].map((t) => DIALOG_DAMAGE_TYPES[t] ?? t).join(', ') || 'nenhum'}</span></summary>
      ${Object.entries(DIALOG_DAMAGE_TYPES)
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
                        .map((i) => DIALOG_DAMAGE_TYPES[i.value])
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
    return DialogV2.wait(
        nasDialog({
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
    if (crit && !hammer && hasBreathingKey(actor.system.derived, 'metal')) {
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
    // Chamas · Brasas Ardentes: todo ataque/técnica ACERTADO dá +1 ponto no inimigo (faixas 5/10/20/30/40/50/60).
    if (hasBreathingKey(actor.system.derived, 'chamas')) {
        await applyBrasasArdentes(actor, targetActors(), 1, { messageMode });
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
    const norm = (s) =>
        String(s ?? '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    const groups = [
        {
            label: 'Corpo a Corpo (Nichirin)',
            match: (w) => w.category === 'basica' && norm(w.type).includes('corpo'),
        },
        {
            label: 'À Distância (Nichirin)',
            match: (w) => w.category === 'basica' && norm(w.type).includes('distancia'),
        },
        {
            label: 'Híbridas (Nichirin)',
            match: (w) => w.category === 'basica' && norm(w.type).includes('hibrid'),
        },
        {
            label: 'Armas Especiais',
            match: (w) => w.category === 'especial',
        },
    ];
    const optgroups = groups
        .map(({ label, match }) => {
            const list = WEAPONS.filter(match).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
            if (!list.length) return '';
            return `<optgroup label="${label}">${list
                .map((w) => `<option value="${w.id}">${esc(w.name)} · ${esc(w.type)}</option>`)
                .join('')}</optgroup>`;
        })
        .join('');
    const id = await DialogV2.wait(
        nasDialog({
            window: { title: 'Adicionar arma do catálogo' },
            content: `<div class="nas-dialog"><label class="nas-dialog-field">Arma
      <select name="weapon">${optgroups}</select></label></div>`,
            buttons: [
                {
                    action: 'add',
                    label: 'Adicionar',
                    default: true,
                    callback: (e, b) => b.form.elements.weapon.value,
                },
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    const w = WEAPONS.find((x) => x.id === id);
    if (!w) return null;
    return actor.createEmbeddedDocuments('Item', [weaponItemData(w)]);
}

/**
 * Recusa de aplicação: mostra o aviso na tela do Mestre e devolve `applied: false`, para o relay (apps/damage-relay.mjs)
 * não dizer ao jogador que o dano saiu. Todo o resto do aplicador devolve `applied: true` (ver applyToActor).
 */
const refuse = (message, level = 'warn') => {
    ui.notifications?.[level]?.(message);
    return { applied: false, reason: message };
};

/**
 * Oni: dano e cura vão ao PDV da ficha, como no Caçador, sem o Estado À Beira da Morte (Vida e Morte §12: o Oni
 * "regenera ou morre"; a regra não define o desfecho a 0 PDV, então o PDV só fica em 0 e o aviso chama o Mestre).
 * Resistência e Vulnerabilidade do Oni valem por componente. Solar, Glicínia e Nichirin ainda gravam as marcas da
 * Regeneração Oni: solarLock (janela de dois turnos), o status Regeneração Suprimida e hitSinceTurn.
 */
async function applyOniHit(
    actor,
    amount,
    healing,
    types,
    components,
    force,
    tick = false,
    { cd = null, sonoroCd = null, atacante = '' } = {}
) {
    if (!force && !actor.isOwner)
        return refuse(`${actor.name}: só o Mestre ou o dono aplica (socket desligado).`, 'error');
    const sys = actor.system;
    const pdvAtual = Number(sys.resources?.pdv?.value) || 0;
    const max = sys.resources?.pdv?.max ?? null;
    const necrotic = Number(sys.death?.necrotic) || 0;
    // Vulnerável dobra o dano de ataque (Status:153); o dano contínuo (tick) não entra.
    const scale = tick ? 1 : vulnerableScale(actor.statuses, Number(sys.death?.exhaustion) || 0);
    if (scale > 1 && !healing)
        ui.notifications.info(`${actor.name}: Vulnerável, o dano recebido é dobrado.`);
    // Sonoro também vale para o Oni (não há exceção na fonte): VIT do Oni contra a CD do causador; sucesso = metade.
    let componentes = components?.length ? components : [{ amount, types }];
    if (sonoroCd && !tick && !healing && componentes.some((c) => c.types?.includes('sonoro'))) {
        const vitOni = Number(sys.derived?.attributes?.vit) || 0;
        const testeSonoro = await rollToChat(
            `1d20 + ${vitOni}`,
            actor,
            `Sonoro: teste de VIT CD ${sonoroCd} (sucesso = metade do dano sonoro)`
        );
        const passou = testeSonoro.total >= sonoroCd;
        componentes = halveSonoro(componentes, passou);
        ui.notifications.info(
            `${actor.name}: Sonoro ${passou ? 'resistido: metade do dano sonoro' : 'não resistido: dano integral'}.`
        );
    }
    const list = componentes.map((c) => ({
        ...c,
        amount: c.amount * scale,
    }));
    const resistOpts = { resistances: sys.resistances, vulnerabilities: sys.vulnerabilities };
    if (healing) {
        // Mesmos bloqueios do Caçador (morto, Necrótico), mais Exaustão 8: o Oni não recupera vida de nenhuma forma.
        if (blockedByMorto(actor, 'Cura não traz de volta (Vida e Morte §13).'))
            return { applied: false, reason: 'morto' };
        if (necrotic > 0)
            return refuse(
                `${actor.name}: Dano Necrótico pendente bloqueia cura em combate (Tipos de Dano: mín. 24h / descanso longo).`
            );
        if ((Number(sys.death?.exhaustion) || 0) >= 8)
            return refuse(
                `${actor.name}: Exaustão 8: o Oni não recupera vida de nenhuma forma (Mecânicas Centrais §Exaustão).`
            );
        // Supressão de Cura e Corrupção, mais Regeneração Suprimida (o Oni é o alvo que ela corta: §13 e Status:406).
        const cura = healingReceived(amount, actor.statuses, {
            oni: true,
            exhaustion: Number(sys.death?.exhaustion) || 0,
        });
        if (cura.note && cura.amount === 0) return refuse(`${actor.name}: ${cura.note}.`);
        const novoPdv = applyHealing({ pdv: pdvAtual, max }, cura.amount).pdv;
        await actor.update({ 'system.resources.pdv.value': novoPdv });
        return ui.notifications.info(
            `${actor.name}: cura, PDV ${pdvAtual} → ${novoPdv}${max === null ? '' : ` / ${max}`}.`
        );
    }
    // Dano comum e Ferida em partes, como no Caçador: Ferida reduz o PDV máximo (woundDamage), o resto passa pelas Resistências.
    const parts = damageBuckets(list);
    if (parts.ambiguous) ui.notifications.warn(`${actor.name}: ${WOUND_UNSPLIT}`);
    const comum = applyResistances(parts.common, parts.types, resistOpts).total;
    const ferida = applyResistances(parts.wound, ['ferida'], resistOpts).total;
    const pdvSemFerida = Math.max(0, pdvAtual - comum);
    const wound =
        ferida > 0
            ? woundDamage({ pdv: pdvSemFerida, max, wounds: sys.death?.wounds ?? 0 }, ferida)
            : null;
    const novo = wound ? wound.pdv : pdvSemFerida;
    const total = comum + ferida;
    const marks = oniHitMarks(list);
    const update = { 'system.resources.pdv.value': novo };
    if (wound) update['system.death.wounds'] = wound.wounds;
    if (marks.marked) update['system.death.hitSinceTurn'] = 1;
    if (marks.solar) {
        // Janela de 2 turnos: o golpe no turno livre (lock 1) não renova nem religa o status.
        const lock = solarLockHit(sys.death?.solarLock);
        update['system.death.solarLock'] = lock;
        if (lock >= 2 && !actor.statuses.has('regeneracao_suprimida'))
            await actor.toggleStatusEffect('regeneracao_suprimida', { active: true });
    }
    await actor.update(update);
    // Testes de VIT dos tipos de dano também no Oni (Tipos de Dano:95-116): só no acerto, com a CD do card.
    if (!tick && total > 0) {
        const plan = damageTestPlan(parts.types, {
            amount: total,
            cd,
            intAlvo: sys.derived?.attributes?.int ?? 0,
            metal: metalDoAlvo(actor),
        });
        if (plan.length) dispararTestesDeDano(actor, plan, atacante);
    }
    const marcas = marks.marked ? ' Marca registrada na Regeneração Oni.' : '';
    if (wound?.dead)
        return ui.notifications.warn(
            `${actor.name}: Ferida zerou o PDV máximo. O desfecho do Oni é do Mestre (Vida e Morte §12).${marcas}`
        );
    if (novo === 0 && pdvAtual > 0)
        return ui.notifications.warn(
            `${actor.name}: PDV zerado (${total} de dano). Vida e Morte §12: o Oni regenera ou morre; o desfecho é do Mestre.${marcas}`
        );
    return ui.notifications.info(
        `${actor.name}: ${total} de dano, PDV ${pdvAtual} → ${novo}.${marcas}`
    );
}

/**
 * Aplica dano ou cura a uma ficha (Caçador ou Oni). Devolve `{ applied: false, reason }` quando recusou (o aviso já saiu
 * na tela); `{ applied: true }` nos demais casos. O relay do Mestre (apps/damage-relay.mjs) lê esse retorno.
 */
export async function applyToActor(actor, amount, healing = false, types = [], opts = {}) {
    const outcome = await applyToActorInner(actor, amount, healing, types, opts);
    return outcome?.applied === false ? outcome : { applied: true };
}

/** Corpo do aplicador (ver applyToActor). Recusas devolvem `refuse(...)`; o resto cai no `applied: true` do wrapper. */
/**
 * Início do turno do dono (combatTurnChange): aplica a recuperação pendente (Nostalgia, Tinta 7ª N1, de turno) ao pool,
 * com teto. Dano recebido antes de concluir a cancela (applyToActorInner marca `interrompida`).
 */
export async function aplicarRecuperacaoPendente(actor) {
    const p = actor.system?.passives?.recuperacaoPendente;
    if (!p || (!p.pdr && !p.pdv && !p.interrompida)) return;
    const zerado = {
        'system.passives.recuperacaoPendente': { pdr: 0, pdv: 0, interrompida: false, nome: '' },
    };
    if (p.interrompida) {
        await actor.update(zerado);
        await postCard(
            actor,
            `<p><strong>${esc(p.nome)}</strong>: recuperação cancelada, o usuário recebeu dano antes de concluir.</p>`
        );
        return;
    }
    const pdr = actor.system.resources?.pdr;
    const pdv = actor.system.resources?.pdv;
    const upd = { ...zerado };
    if (p.pdr) upd['system.resources.pdr.value'] = aplicarNoPool(pdr?.value, p.pdr, pdr?.max);
    if (p.pdv) upd['system.resources.pdv.value'] = aplicarNoPool(pdv?.value, p.pdv, pdv?.max);
    await actor.update(upd);
    const partes = [p.pdr ? `+${p.pdr} PDR` : '', p.pdv ? `+${p.pdv} PDV` : ''].filter(Boolean);
    await postCard(actor, `<p><strong>${esc(p.nome)}</strong>: recuperação concluída, ${partes.join(' e ')} (até o máximo).</p>`);
}

/**
 * Início do turno do dono: cobra cada manutenção (cost.upkeep, em PDR). Sem PDR para pagar, a Forma se encerra.
 */
export async function cobrarManutencoesDoTurno(actor) {
    const lista = lerManutencoes(actor.system?.passives?.manutencoes);
    if (!lista.length) return;
    const pdr = actor.system.resources?.pdr?.value;
    const pdv = actor.system.resources?.pdv?.value;
    const { pagas, encerradas, pdrFinal, pdvFinal } = cobrarManutencoes(lista, { pdr, pdv });
    const upd = { 'system.passives.manutencoes': JSON.stringify(pagas) };
    if (pagas.some((m) => m.recurso !== 'pdv')) upd['system.resources.pdr.value'] = pdrFinal;
    if (pagas.some((m) => m.recurso === 'pdv')) upd['system.resources.pdv.value'] = pdvFinal;
    await actor.update(upd);
    for (const m of pagas)
        await postCard(
            actor,
            `<p><strong>${esc(actor.name)}</strong>: manutenção de ${esc(m.nome)}, -${m.qtd} ${m.recurso === 'pdv' ? 'PDV' : 'PDR'}.</p>`
        );
    for (const m of encerradas)
        await postCard(
            actor,
            `<p><strong>${esc(m.nome)}</strong> encerrada: ${m.recurso === 'pdv' ? 'PDV' : 'PDR'} insuficiente para a manutenção de ${m.qtd}.</p>`
        );
}

async function applyToActorInner(
    actor,
    amount,
    healing = false,
    types = [],
    {
        force = false,
        crit = false,
        components = null,
        tick = false,
        cd = null,
        sonoroCd: sonoroCdCard = null,
        // Custo auto-infligido (Sacrifício Escarlate): não é dano sofrido, então Vulnerável não dobra (Tipos de Dano:125).
        selfInflicted = false,
        // Dano que não é ataque (autoaplicação da ficha, Brasas, consequência de Forma): a Última Chance não se aplica (L69).
        naoEAtaque = false,
        // Atacante do card (uuid): quem escolhe o efeito de Impacto e Mental (escolherEfeito).
        atacante = '',
    } = {}
) {
    const sys = actor.system;
    // Recuperação ao concluir (Nostalgia, L140): qualquer dano recebido antes de concluir a meditação a cancela.
    if (!healing && Number(amount) > 0 && sys.passives?.recuperacaoPendente && !sys.passives.recuperacaoPendente.interrompida && (sys.passives.recuperacaoPendente.pdr || sys.passives.recuperacaoPendente.pdv))
        await actor.update({ 'system.passives.recuperacaoPendente.interrompida': true });
    if (actor.type === 'oni')
        return applyOniHit(actor, amount, healing, types, components, force, tick, {
            cd,
            sonoroCd: sonoroCdCard,
            atacante,
        });
    if (actor.type !== 'slayer')
        return refuse(`${actor.name}: aplicação automática só para Caçador nesta versão.`);
    if (!force && !actor.isOwner)
        return refuse(`${actor.name}: só o Mestre ou o dono aplica (socket desligado).`, 'error');
    const dead = actor.statuses.has('morto');
    if (healing) {
        if (blockedByMorto(actor, 'Cura não traz de volta (Vida e Morte §13).'))
            return { applied: false, reason: 'morto' };
        if ((sys.death?.necrotic ?? 0) > 0)
            return refuse(
                `${actor.name}: Dano Necrótico pendente bloqueia cura em combate (Tipos de Dano: mín. 24h / descanso longo).`
            );
        // Supressão de Cura, Corrupção (Status:396-414). Regeneração Suprimida não corta a cura do Caçador (§13).
        const cura = healingReceived(amount, actor.statuses, {
            exhaustion: sys.death?.exhaustion ?? 0,
        });
        if (cura.note && cura.amount === 0) return refuse(`${actor.name}: ${cura.note}.`);
        if (cura.note) ui.notifications.info(`${actor.name}: ${cura.note}.`);
        const r = applyHealing(
            { pdv: sys.resources.pdv.value, max: sys.resources.pdv.max },
            cura.amount
        );
        if (r.revived && actor.statuses.has('beira_da_morte')) {
            // Vida e Morte §8: acordar de 0 PDV cobra +1 Exaustão, Desequilibrado e Reação bloqueada até o início do próximo turno.
            if (
                !(await wakeFromZero(actor, r.pdv, 1, {
                    'system.death.wakePenalty': true,
                    'system.actions.reacao': true,
                }))
            )
                return { applied: false, reason: 'não despertou de 0 PDV' };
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
    // Vulnerável (ou Exaustão 6) dobra o dano de ataque antes de Redução e Resistência (Status:153). Dano contínuo
    // (tick) não é ataque e fica de fora.
    const scale =
        tick || selfInflicted ? 1 : vulnerableScale(actor.statuses, sys.death?.exhaustion ?? 0);
    if (scale > 1) ui.notifications.info(`${actor.name}: Vulnerável, o dano recebido é dobrado.`);
    const comps = (components ?? [{ amount, types }]).map((c) => ({
        ...c,
        amount: c.amount * scale,
    }));
    // Sonoro (Tipos de Dano:67-68): VIT contra 10 + DEX + FDV do causador; sucesso = metade do dano sonoro, antes das resistências.
    let compsSonoro = comps;
    if (sonoroCdCard && !tick && comps.some((c) => c.types?.includes('sonoro'))) {
        const vitSonoro = Number(sys.derived?.attributes?.vit) || 0;
        const testeSonoro = await rollToChat(
            `1d20 + ${vitSonoro}`,
            actor,
            `Sonoro: teste de VIT CD ${sonoroCdCard} (sucesso = metade do dano sonoro)`
        );
        const passou = testeSonoro.total >= sonoroCdCard;
        compsSonoro = halveSonoro(comps, passou);
        ui.notifications.info(
            `${actor.name}: Sonoro ${passou ? 'resistido: metade do dano sonoro' : 'não resistido: dano integral'}.`
        );
    }
    // Two parts, each with its own resistances: common damage (every rule below that reads `dealt`) and Ferida.
    const parts = damageBuckets(compsSonoro);
    if (parts.ambiguous) ui.notifications.warn(`${actor.name}: ${WOUND_UNSPLIT}`);
    const resist = (value, list) => {
        const effResistances = sys.derived?.marca?.active
            ? [...new Set([...(sys.resistances ?? []), ...MARCA_RESISTANCES])]
            : sys.resistances;
        const res = applyResistances(value, list, {
            resistances: effResistances,
            vulnerabilities: sys.vulnerabilities,
        });
        if (res.total !== value && res.note)
            ui.notifications.info(`${actor.name}: ${value} → ${res.total} (${res.note}).`);
        return res.total;
    };
    // Redução de Dano fixa de uma Forma (Armadura do Magma): tira do dano físico comum antes da Resistência de metade,
    // que segue igual. Sem RD ativa, a subtração é 0 e o caminho é o mesmo de antes.
    const rdCut = flatReductionCut(comps, sys.passives?.formRd);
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
    // Última Chance (Reação, L69-L73): o ataque que levaria a 0 PDV pode ser respondido antes. Recupera primeiro e aplica o
    // dano depois; quem fica acima de 0 segue consciente. Dano contínuo e auto-infligido não entram.
    const wouldZeroMax =
        woundDealt > 0 &&
        woundDamage(
            {
                pdv: sys.resources.pdv.value,
                max: sys.resources.pdv.max,
                wounds: sys.death?.wounds ?? 0,
            },
            woundDealt
        ).dead === true;
    const ultimaChance =
        !dead && dealt > 0 && sys.resources.pdv.value > 0 && dealt >= sys.resources.pdv.value
            ? await oferecerUltimaChance(actor, {
                  dano: dealt,
                  tick,
                  selfInflicted: selfInflicted || naoEAtaque,
                  atBeira,
                  wouldZeroMax,
              })
            : null;
    // Depois da espera pelo dono, o PDV é relido do ator (um cura ou outro dano pode ter chegado nesse intervalo).
    const r = applyDamage(
        { pdv: ultimaChance?.pdvBase ?? actor.system.resources.pdv.value, falls: sys.death.falls },
        dealt
    );
    const wound =
        woundDealt > 0
            ? woundDamage(
                  { pdv: r.pdv, max: sys.resources.pdv.max, wounds: sys.death?.wounds ?? 0 },
                  woundDealt
              )
            : null;
    if (dead || wound?.dead) r.fell = false;
    const update = { 'system.resources.pdv.value': wound?.pdv ?? r.pdv };
    if (ultimaChance) update['system.resources.pdr.value'] = ultimaChance.pdrNovo;
    // Vento · Sangue Especial: the battle's Cortante/Perfurante and Sangramento/Infecção, consolidated at the long rest.
    if (hasBreathingKey(sys.derived, 'vento')) {
        const w = windDamageSplit(dealt, parts.types);
        if (w.cut) update['system.passives.windCut'] = sys.passives.windCut + w.cut;
        if (w.bleed) update['system.passives.windBleed'] = sys.passives.windBleed + w.bleed;
    }
    // Metal · Forja Viva (+1 Temperatura ao sofrer dano consciente, fora de Metal Branco) & Sangue · Aura de Sangue (Gotas de Vida 1/2/3).
    if (dealt > 0) {
        const nextBr = { ...(sys.breathingResources ?? {}) };
        let brChanged = false;
        const stillUp = (wound?.pdv ?? r.pdv) > 0 && !actor.statuses.has('inconsciente');
        if (
            hasBreathingKey(sys.derived, 'metal') &&
            stillUp &&
            !(sys.breathingStates ?? []).includes('metal-branco')
        ) {
            const nextTemp = clampBreathingResource(
                'temperatura',
                (Number(nextBr.temperatura) || 0) + 1,
                'metal'
            );
            if (nextTemp !== nextBr.temperatura) {
                nextBr.temperatura = nextTemp;
                brChanged = true;
            }
        }
        if (hasBreathingKey(sys.derived, 'sangue')) {
            const gain = gotasFromDamage(dealt);
            if (gain > 0) {
                const nextGotas = clampBreathingResource(
                    'gotas-de-vida',
                    (Number(nextBr['gotas-de-vida']) || 0) + gain,
                    'sangue'
                );
                if (nextGotas !== nextBr['gotas-de-vida']) {
                    nextBr['gotas-de-vida'] = nextGotas;
                    brChanged = true;
                }
            }
        }
        if (brChanged) update['system.breathingResources'] = nextBr;
    }
    // Tipos de Dano especiais (Capítulo 9). Lido do ator agora: a Última Chance pode ter tirado ticks de Sangramento (L59).
    let ticks = actor.system.ticks ?? [];
    let ticksChanged = false;
    const touch = async (id) => {
        if (!actor.statuses.has(id)) await actor.toggleStatusEffect(id, { active: true });
    };
    if (wound) update['system.death.wounds'] = wound.wounds; // reduz o máximo, permanente
    if (typesSet.has('necrotico'))
        update['system.death.necrotic'] = (sys.death?.necrotic ?? 0) + dealt; // bloqueia cura
    // Ácido (Tipos de Dano:90): sem teste; Corroído dura até a substância sair, empilha 1 dado por acerto e corrói 1 de RD.
    // O dado base 1d4 é convenção do código: a fonte não define o valor base do contínuo.
    if (typesSet.has('acido') && !tick) {
        ticks = addTick(ticks, 'corroido', { formula: '1d4', turns: null });
        ticksChanged = true;
        await touch('corroido');
        const rd = acidCorrodeRd(sys.passives?.formRd);
        if (rd) update['system.passives.formRd'] = rd;
    }
    // Fogo, Venenoso, Congelante, Colapso, Impacto, Mental, Elétrico e Sangramento dependem de teste de VIT contra a CD da
    // fonte, de escolha do atacante ou de números que o diálogo não recebe (Tipos de Dano:98-123). Não aplicam status
    // aqui; o aviso lista o que falta. Solar só atinge Oni (applyOniHit).
    // Distraído (qualquer dano), Sonhando (dano real), Confuso (dano que não seja Mental) e Em Chamas (Congelante) saem
    // com o dano (Tipos de Status.md: 343-348 Distraído, 269-274 Sonhando, 240-254 Confuso, 91 Em Chamas).
    if (dealt > 0 || woundDealt > 0) {
        for (const id of removedByDamage(actor.statuses, parts.types)) {
            if (id === 'em_chamas') {
                ticks = ticks.filter((t) => t.id !== 'em_chamas');
                ticksChanged = true;
            }
            await actor.toggleStatusEffect(id, { active: false });
        }
    }
    if (ticksChanged) update['system.ticks'] = ticks;
    if (r.fell)
        Object.assign(update, { 'system.death.falls': r.falls, 'system.death.marks': r.marks });
    await actor.update(update);
    // Fadiga suspensa pela Última Chance: a escolha vem depois da gravação do dano e não segura a fila do relay (sem await).
    if (ultimaChance?.fadigaPendente)
        escolherFadigaSuspensa(actor)
            .then((linha) =>
                linha
                    ? postCard(
                          actor,
                          `<div class="nas-chat-card"><p class="nas-muted">${esc(linha)}</p></div>`
                      )
                    : undefined
            )
            .catch((erro) => reportError(erro, { app: 'UltimaChance', action: 'fadiga' }));
    // Testes de VIT dos tipos de dano (Tipos de Dano:95-116): só no acerto, com a CD da fonte; falha aplica o status.
    if (!tick && (dealt > 0 || woundDealt > 0 || Number(amount) > 0)) {
        const plan = damageTestPlan(parts.types, {
            amount: dealt + woundDealt,
            cd,
            intAlvo: sys.derived?.attributes?.int ?? 0,
            // Lacuna de dados: o sistema não tem campo de metal em armadura ou arma. Até existir, o Mestre marca a flag.
            metal: metalDoAlvo(actor),
        });
        if (plan.length) dispararTestesDeDano(actor, plan, atacante);
    }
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
    const step = exhaustionStep(cur, n, actor.system.resources.pdv.value, {
        keepPdv,
        oni: actor.type === 'oni',
    });
    const next = step.exhaustion;
    const update = { 'system.death.exhaustion': next };
    if (step.halved) update['system.resources.pdv.value'] = step.pdv; // Nível 5: metade do PDV atual
    await actor.update(update);
    if (typeof actor.toggleStatusEffect === 'function') {
        const hasEx = actor.statuses?.has?.('exaustao');
        if (next >= 1 && !hasEx) await actor.toggleStatusEffect('exaustao', { active: true });
        else if (next === 0 && hasEx) await actor.toggleStatusEffect('exaustao', { active: false });
        if (step.vulneravel) await actor.toggleStatusEffect('vulneravel', { active: true });
        if (step.atordoado) await actor.toggleStatusEffect('atordoado', { active: true });
        if (step.dead) await actor.toggleStatusEffect('morto', { active: true }); // Nível 8: Morte (Onis não morrem)
    }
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
    const choice = await DialogV2.wait(
        nasDialog({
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
/**
 * Y9: aplica no alvo o resultado já rolado por Estabilizar, pelo botão do Mestre no card. Estado absoluto e idempotente:
 * Estabilizado só entra se ainda não está, e as Marcas recebem o valor do card (não somam de novo). Recusa se o alvo já
 * não está À Beira da Morte ou está Morto.
 */
/** Devolve { applied, message }: recusa (nada gravado) não marca o livro; `message` diz o resultado real do teste. */
export async function applyStabilizeResult(t, { success, marks, prev }) {
    if (!t.statuses.has('beira_da_morte') || t.statuses.has('morto')) {
        ui.notifications.warn(
            `${t.name} não está mais À Beira da Morte: a estabilização não foi aplicada.`
        );
        return { applied: false, reason: 'fora-da-beira-da-morte' };
    }
    // As Marcas do card são absolutas: se mudaram depois da rolagem, não gravar às cegas.
    if (prev !== undefined && (t.system.death?.marks ?? 0) !== prev) {
        ui.notifications.warn(
            `${t.name}: as Marcas de Morte mudaram depois desta rolagem. Confira a ficha antes de aplicar a estabilização.`
        );
        return { applied: false, reason: 'marcas-mudaram' };
    }
    if (success && !t.statuses.has('estabilizado'))
        await t.toggleStatusEffect('estabilizado', { active: true });
    const antes = t.system.death?.marks ?? 0;
    if (marks !== antes) await t.update({ 'system.death.marks': marks });
    const message = stabilizeMessage(t.name, { success, marks, prev: antes });
    ui.notifications.info(message);
    return { applied: true, message };
}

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
    const attrId = await DialogV2.wait(
        nasDialog({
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
        `Estabilizar · ${ATTR[attrId]} ${bonus} · CD 12`,
        { registroRolagem: true }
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
    // Y9: sem permissão no alvo, o Mestre aplica com um botão (estado absoluto e idempotente: não duplica o status nem as Marcas).
    // E5: com Mestre ativo, o pedido vai por socket e o Mestre recalcula pelo roll da mensagem; sem Mestre, o botão fica.
    const mestreAtivo = Boolean(game.users?.activeGM);
    const gmButton =
        t.isOwner || mestreAtivo
            ? ''
            : `<div class="nas-chat-buttons"><button type="button" data-nas-stabilize-apply="${esc(t.uuid)}" data-success="${res.success ? 1 : 0}" data-marks="${res.marks}" data-prev="${marks}"><i class="fa-solid fa-shield-heart"></i> Mestre: aplicar em ${esc(t.name)}</button></div>`;
    // Dados do roll ficam na própria mensagem: o Mestre recalcula o resultado a partir deles (stabilize-relay.mjs).
    const cardMsg = await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Estabilizar</h3><p>${line}</p>
    ${gm.length ? `<p class="nas-muted"><strong>Mestre:</strong> sem permissão para editar ${esc(t.name)}: ${gm.join(' e ')}.</p>` : ''}${gmButton}</div>`,
        undefined,
        { stabilize: { targetUuid: t.uuid, prev: marks, rollMessageId: roll.nasMessageId ?? null } }
    );
    if (!t.isOwner && mestreAtivo && cardMsg?.id) {
        game.socket.emit(`system.${SYSTEM_ID}`, {
            type: STABILIZE_REQUEST,
            id: foundry.utils.randomID(16),
            messageId: cardMsg.id,
            targetUuid: t.uuid,
        });
        ui.notifications.info(`Pedido de estabilização enviado ao Mestre: ${t.name}.`);
    }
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

/** Flag do ator: o Mestre liberou o descanso com combate em andamento (vale até o próximo descanso). */
export const DESCANSO_COMBATE_FLAG = 'descansoCombateLiberado';

/**
 * Combate em andamento em que o ator participa: `game.combat` iniciado (round > 0) com o ator entre os combatentes.
 * Fonte: Mecanica de Descanso.md:57 (Campo: "evitar esforço pesado, combate ou perseguição"). Completo e Profunda
 * seguem a mesma trava por decisão do operador (a fonte cita "local relativamente seguro" e "local seguro", linhas 106 e 154).
 */
/** Liberação do Mestre gravada na flag do ator (lida em `flags`, sem depender de getFlag no stub de teste). */
export function descansoCombateLiberado(actor) {
    return actor?.flags?.[SYSTEM_ID]?.[DESCANSO_COMBATE_FLAG] === true;
}

export function emCombateDescanso(actor) {
    const combate = game.combat;
    if (!combate?.started) return false;
    return Array.from(combate.combatants ?? []).some((c) => c.actorId === actor.id);
}

async function blockedByCombate(actor) {
    if (!emCombateDescanso(actor) || descansoCombateLiberado(actor)) return false;
    await postCard(
        actor,
        `<div class="nas-chat-card"><p>Descanso bloqueado: combate em andamento. O Mestre libera com "Liberar Descanso da Cena".</p></div>`
    );
    ui.notifications.warn(
        `${actor.name}: descanso bloqueado com combate em andamento (o Mestre libera).`
    );
    return true;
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
    if (await blockedByCombate(actor)) return;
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
        pick = await nasConfirm({
            window: { title: 'Descanso de Campo (2h)' },
            content:
                '<p>Recuperar <strong>1d4 × VIT</strong> PDV, <strong>metade do PDR</strong> e o Fôlego cheio? Exaustão não reduz; Necrótico e Feridas permanecem.</p>',
            rejectClose: false,
        }).then((ok) => (ok ? { type: 'campo' } : null));
    } else if (type === 'completo') {
        pick = await DialogV2.wait(
            nasDialog({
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
                    { action: 'cancel', label: 'Cancelar', callback: () => false },
                ],
                rejectClose: false,
            })
        );
    } else if (type === 'profunda') {
        pick = await DialogV2.wait(
            nasDialog({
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
                    { action: 'cancel', label: 'Cancelar', callback: () => false },
                ],
                rejectClose: false,
            })
        );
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
    // PDR extra: Cabaça Média (L202) e Estágio 3 (L290). Campo lê como Sono Militar; Completo já volta ao máximo.
    const sonoPdr = sonoBonusPdr({
        tipo: pick.type,
        treino: sys.suporte?.treino ?? {},
        estagio3: Boolean(sys.derived?.suporte?.estagio3),
        fdv: sys.derived?.attributes?.fdv ?? 0,
    });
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
        sonoPdr,
    });
    // Supressão de Cura e Corrupção cortam a cura do descanso (Status:396-414): só o ganho de PDV passa por elas.
    const ganhoDescanso = eff.pdv - before.pdv;
    let curaNota = '';
    if (ganhoDescanso > 0) {
        const cura = healingReceived(ganhoDescanso, actor.statuses, {
            exhaustion: sys.death?.exhaustion ?? 0,
        });
        eff.pdv = before.pdv + cura.amount;
        curaNota = cura.note;
    }
    // Proposta 4 da spec: despertar de 0 PDV por descanso segue o §8. O PDV entra por wakeFromZero, depois da Exaustão.
    const wakes = before.pdv === 0 && eff.pdv > 0 && actor.statuses.has('beira_da_morte');
    const update = {
        ...(wakes ? {} : { 'system.resources.pdv.value': eff.pdv }),
        'system.resources.pdr.value': eff.pdr,
        'system.resources.folego.value': eff.folego,
        'system.rest.done': true,
        ...(pick.type !== 'campo' ? { 'system.marca.needsRestApproval': false } : {}),
        // A liberação do Mestre para descanso em combate vale para um único descanso.
        ...(descansoCombateLiberado(actor)
            ? { [`flags.${SYSTEM_ID}.${DESCANSO_COMBATE_FLAG}`]: false }
            : {}),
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
    if (
        eff.exhaustion === 0 &&
        actor.statuses?.has?.('exaustao') &&
        typeof actor.toggleStatusEffect === 'function'
    )
        await actor.toggleStatusEffect('exaustao', { active: false });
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
        campo: `Recupera <strong>${eff.pdv - before.pdv}</strong> PDV (1d4 × VIT), <strong>${eff.pdr - before.pdr}</strong> PDR (metade do máximo${sonoPdr ? ` + ${sonoPdr} de bônus do treino, sem passar do máximo` : ''}) e o Fôlego. Exaustão não reduz. Status leves removidos. Necrótico e Feridas permanecem.`,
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
    ${curaNota ? `<p class="nas-muted">${esc(curaNota)}.</p>` : ''}
    ${wind ? `<p>Sangue Especial: Cortante/Perfurante e Sangramento/Infecção consolidados em Cicatrizes (+${sys.passives.scars} → ${windNext.scars} CAR) e Resistência Vital (${sys.passives.windVit} → ${windNext.vit} VIT).</p>` : ''}
    ${pick.type === 'profunda' && actor.statuses.has('fratura') ? `<div class="nas-chat-buttons"><button type="button" data-nas-treat-fracture="${actor.uuid}"><i class="fa-solid fa-bone"></i> Tratar Fratura (VIT/SAB, CD 14)</button></div>` : ''}
    <p class="nas-muted">Descanso marcado para esta cena; nova cena de combate ou o Mestre libera o próximo.</p></div>`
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
    // Libera também o descanso com combate em andamento (flag até o próximo descanso).
    await actor.update({
        'system.rest.done': false,
        [`flags.${SYSTEM_ID}.${DESCANSO_COMBATE_FLAG}`]: true,
    });
    ui.notifications.info(`${actor.name}: descanso liberado para esta cena.`);
}

/** Tratamento de Fratura (B.2, só Profunda): 1d20 + VIT ou SAB CD 14; 20 remove, sucesso remove, 1 piora. */
async function treatFracture(actor) {
    if (!actor.statuses.has('fratura'))
        return ui.notifications.info(`${actor.name}: sem Fratura ativa.`);
    const attrId = await DialogV2.wait(
        nasDialog({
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
/** Tira os status dados (só os presentes). Base de todas as expirações por turno e por combate. */
async function expireStatuses(actor, ids) {
    for (const id of ids)
        if (actor.statuses.has(id)) await actor.toggleStatusEffect(id, { active: false });
}

async function applyTicks(actor) {
    const sys = actor.system;
    let ticks = sys.ticks ?? [];
    // Em Chamas posta à mão (só o ícone, sem tick): 1d4 no início de cada turno enquanto durar (Tipos de Status:88-89).
    if (actor.statuses.has('em_chamas') && !ticks.some((t) => t.id === 'em_chamas'))
        ticks = [...ticks, { id: 'em_chamas', formula: '1d4', turns: null, source: '' }];
    // Controle de Envenenamento (L61): uma única ocorrência do veneno no início do próximo turno não dói; o status fica.
    // A marca é consumida neste início de turno, com ou sem tick de veneno.
    let venenoIgnorado = Boolean(sys.suporte?.recuperacao?.venenoIgnorado);
    if (venenoIgnorado) await actor.update({ 'system.suporte.recuperacao.venenoIgnorado': false });
    if (ticks.length) {
        const rest = [];
        for (const t of ticks) {
            // Duração aberta (Corroído, Em Chamas) acaba quando o status sai (água, tratamento, ação de apagar): sem status, sem dano.
            if (isOpenTick(t) && !actor.statuses.has(t.id)) continue;
            if (t.id === 'envenenado' && venenoIgnorado) {
                venenoIgnorado = false;
                rest.push(isOpenTick(t) ? { ...t } : { ...t, turns: t.turns - 1 });
                continue;
            }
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
                // tick: dano contínuo não é ataque (sem Vulnerável, sem corroer RD de novo, sem reaplicar o status).
                await applyToActor(actor, dealt, false, type, { force: true, tick: true });
                const label = TICK_STATUSES[t.id]?.label ?? 'dano contínuo';
                await postCard(
                    actor,
                    `<div class="nas-chat-card"><p>${esc(actor.name)} sofre <strong>${dealt}</strong> de dano (${esc(label)}) no início do turno.</p></div>`
                );
            }
            rest.push(isOpenTick(t) ? { ...t } : { ...t, turns: t.turns - 1 });
        }
        const alive = rest.filter((t) => isOpenTick(t) || t.turns > 0);
        await actor.update({ 'system.ticks': alive });
        for (const id of ['sangramento', 'hemorragia', 'envenenado', 'corroido', 'em_chamas']) {
            if (!alive.some((t) => t.id === id) && actor.statuses.has(id))
                await actor.toggleStatusEffect(id, { active: false });
        }
    }
    // Chamas · Brasas Ardentes: dano recorrente de Fogo (1d8..8d8) no início de cada turno do inimigo.
    await applyBrasasArdentesTurn(actor);
}

/** Lê os Pontos de Brasas Ardentes de um Slayer ou Oni (system.passives.flameHeat ou flags['night-assassins'].flameHeat). */
export function readFlameHeat(actor) {
    const sysHeat = Number(actor?.system?.passives?.flameHeat) || 0;
    const flagHeat =
        Number(
            actor?.getFlag?.(SYSTEM_ID, 'flameHeat') ?? actor?.flags?.[SYSTEM_ID]?.flameHeat
        ) || 0;
    return Math.max(0, Math.min(FLAME_HEAT_MAX, Math.max(sysHeat, flagHeat)));
}

/**
 * Aplica Pontos de Brasas Ardentes em alvos válidos (slayer ou oni) e dispara efeitos únicos de patamar
 * (5: Queimando; 20/40: +1 Exaustão; 50: teste de VIT CD 8 + FOR + floor(Nível/2) ou Atordoado por 1 turno).
 */
export async function applyBrasasArdentes(actor, targets, gain = 1, { messageMode } = {}) {
    const add = Math.max(0, Math.trunc(Number(gain) || 0));
    if (!add) return [];
    const sys = actor.system ?? {};
    const source = {
        for: Number(sys.derived?.attributes?.for) || 0,
        level: Number(sys.level) || 1,
        fdv: Number(sys.derived?.attributes?.fdv) || 0,
    };
    const results = [];
    for (const t of targets ?? []) {
        if (!t || (t.type !== 'slayer' && t.type !== 'oni')) continue;
        const prev = readFlameHeat(t);
        const heat = Math.min(FLAME_HEAT_MAX, prev + add);
        if (!t.isOwner) {
            await postCard(
                actor,
                `<div class="nas-chat-card"><p class="nas-muted"><strong>Brasas Ardentes:</strong> ${esc(t.name)} (sem permissão de edição) deve receber +${heat - prev} ponto(s) (${prev} → ${heat}/60) — o Mestre aplica.</p></div>`,
                messageMode
            );
            results.push({ target: t, prev, heat, pendingGm: true });
            continue;
        }
        const before = flameHeatEffects(prev);
        const fx = flameHeatEffects(heat);
        const patch = {
            [`flags.${SYSTEM_ID}.flameHeat`]: heat,
            [`flags.${SYSTEM_ID}.flameHeatSource`]: source,
        };
        if (t.system?.passives?.flameHeat !== undefined) {
            patch['system.passives.flameHeat'] = heat;
        }
        await t.update(patch);
        if (prev < 5 && heat >= 5) {
            await postCard(
                actor,
                `<div class="nas-chat-card"><p><strong>Brasas Ardentes:</strong> ${esc(t.name)} chegou a ${heat} pontos e está <strong>Queimando</strong> (1d8 de Dano de Fogo por turno).</p></div>`,
                messageMode
            );
        }
        if (fx.exhaustion > before.exhaustion) {
            await applyExhaustion(t, fx.exhaustion - before.exhaustion);
        }
        if (fx.stunTest && !before.stunTest) {
            const cd = flameStunCd(source.for, source.level);
            const vit =
                Number(t.system?.derived?.attributes?.vit ?? t.system?.attributes?.vit?.value ?? 0) ||
                0;
            const vitRoll = await rollToChat(
                `1d20 + ${vit}`,
                t,
                `Brasas Ardentes (50 Pontos): teste de VIT CD ${cd}`,
                { messageMode }
            );
            const passou = (vitRoll?.total ?? 0) >= cd;
            if (!passou) {
                await t.toggleStatusEffect('atordoado', { active: true });
                if (t.system?.statusTimers !== undefined) {
                    await t.update({ 'system.statusTimers.atordoado': 1 });
                }
            }
            await postCard(
                actor,
                `<div class="nas-chat-card"><p><strong>Brasas Ardentes (50 Pontos):</strong> ${esc(t.name)} rolou VIT <strong>${vitRoll?.total ?? 0}</strong> contra CD <strong>${cd}</strong> — <strong>${passou ? 'resistiu (não fica Atordoado)' : 'falhou e fica Atordoado por 1 turno'}</strong>.</p></div>`,
                messageMode
            );
        }
        results.push({ target: t, prev, heat });
    }
    return results;
}

/** Rola e aplica o dano recorrente de Brasas Ardentes (1d8..8d8 Fogo) no início do turno do afetado. */
export async function applyBrasasArdentesTurn(actor) {
    const heat = readFlameHeat(actor);
    const fx = flameHeatEffects(heat);
    if (!fx.formula) return 0;
    let amount = 0;
    try {
        amount = (await new foundry.dice.Roll(fx.formula).evaluate()).total;
    } catch {
        amount = 0;
    }
    if (amount > 0) {
        await applyToActor(actor, amount, false, ['fogo'], {
            force: true,
            tick: true,
            naoEAtaque: true,
        });
        await postCard(
            actor,
            `<div class="nas-chat-card"><p><strong>Brasas Ardentes (${heat}/60):</strong> ${esc(actor.name)} sofre <strong>${amount}</strong> de Dano de Fogo (${esc(fx.formula)}) no início do turno.</p></div>`
        );
    }
    return amount;
}

/**
 * Início do turno do Oni (roda no GM ativo, como os turnos do Caçador). (1) A janela Solar anda um turno: solarLockTurn
 * (status-ticks.mjs: −1 no início de cada turno do Oni; suprimida enquanto ≥ 2). Desce antes da trava, senão a
 * supressão duraria um turno a mais. (2) Regeneração Sombria da Origem Comum (oniTurnRegen): trava, cura e teto.
 * (3) Dano por turno e estados, como no Caçador (applyTicks). A marca de dano desde o último turno não sai aqui: sai
 * no fim do turno (oniTurnEnd), porque a Regeneração Oni ação lê a mesma marca durante o turno.
 */
async function oniTurnStart(a) {
    const death = a.system.death ?? {};
    const before = Number(death.solarLock) || 0;
    const update = {};
    let lock = before;
    if (before > 0) {
        const next = solarLockTurn(before);
        lock = next.lock;
        update['system.death.solarLock'] = lock;
        if (!next.suppressed && a.statuses.has('regeneracao_suprimida'))
            await a.toggleStatusEffect('regeneracao_suprimida', { active: false });
    }
    // Valores lidos antes do update: o objeto do recurso muda junto com a ficha, e o card precisa do PDV de antes.
    const pdvBefore = Number(a.system.resources.pdv.value) || 0;
    const pdvMax = a.system.resources.pdv.max ?? null;
    const regen = oniTurnRegen({
        originId: a.system.originId,
        statuses: a.statuses,
        exhaustion: death.exhaustion,
        solarLock: lock,
        hitSinceTurn: death.hitSinceTurn,
        pdv: pdvBefore,
        max: pdvMax,
        necrotic: death.necrotic,
    });
    if (regen.amount > 0) update['system.resources.pdv.value'] = regen.pdv;
    if (Object.keys(update).length) await a.update(update);
    if (regen.amount > 0) {
        const max = pdvMax === null ? '' : ` / ${pdvMax}`;
        await postCard(
            a,
            `<div class="nas-chat-card"><p><strong>${esc(a.name)}</strong>: Regeneração Sombria, <strong>+${regen.amount} PDV</strong> (${pdvBefore} → ${regen.pdv}${max}).</p></div>`
        );
    }
    await applyTicks(a);
}

/** Fim do turno do Oni: a marca de dano desde o último turno (Solar, Glicínia, Nichirin) já foi usada nesse turno. */
/** Atores dos combatentes, sem repetir (token não vinculado tem ator sintético; o contador vive no ator do mundo). */
function atoresDoCombate(combat) {
    const atores = Array.from(combat?.combatants ?? [])
        .map((c) => c.actor)
        .filter(Boolean)
        .map((a) => (a.isToken ? (game.actors.get(a.id) ?? a) : a));
    return [...new Set(atores)];
}
/** Supressão de Kekkijutsu com contador 0 (padrão): sai e apaga o contador. Eclipse (1 ou 2) segue pelo fim do turno do afetado. */
async function expirarSupressaoPadrao(actor) {
    if (!expiraSupressaoPadrao(actor.system?.statusTimers, actor.statuses)) return;
    await actor.toggleStatusEffect(SUPRESSAO_KEKKIJUTSU, { active: false });
    // Campo de objeto no Foundry faz merge: chave que sai precisa de ForcedDeletion (v14) para ser apagada.
    await actor.update({
        [`system.statusTimers.${SUPRESSAO_KEKKIJUTSU}`]:
            new foundry.data.operators.ForcedDeletion(),
    });
}
/**
 * Aplica a Supressão de Kekkijutsu pelo menu da ficha, perguntando a variante (padrão, Eclipse, Eclipse NR4). A flag da
 * duração vai no próprio efeito, na criação: o hook createActiveEffect lê a flag ao criar. Cancelar não aplica nada e
 * devolve null; com já aplicada, não faz nada. Devolve a duração escolhida ('' no padrão).
 */
export async function aplicarSupressaoComDuracao(actor) {
    if (actor.statuses?.has(SUPRESSAO_KEKKIJUTSU)) return null;
    const escolha = await DialogV2.wait(
        nasDialog({
            window: { title: 'Supressão de Kekkijutsu' },
            content: `<p>Qual duração? Tipos de Status (Supressão de Kekkijutsu) e a Respiração do Eclipse têm variantes.</p>`,
            buttons: [
                ...OPCOES_SUPRESSAO.map((o, i) => ({
                    action: o.id,
                    label: o.label,
                    default: i === 0,
                    callback: () => o.id,
                })),
                // Cancelar devolve false: com null, o DialogV2 trocaria por 'cancel' (regra de confirm-pt-br).
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    const duracao = duracaoDaOpcaoSupressao(escolha);
    if (duracao === null) return null;
    await criarSupressao(actor, duracao);
    return duracao;
}
/**
 * Cria o efeito da Supressão com a flag da duração ('' no padrão, sempre gravada: a flag presente impede o
 * preCreateActiveEffect de perguntar de novo). Usa o id estático do status (CONFIG.statusEffects), como o Token HUD, para
 * a remoção pelo mesmo status continuar achando o efeito.
 */
export async function criarSupressao(actor, duracao) {
    const cfg = CONFIG.statusEffects?.find((s) => s.id === SUPRESSAO_KEKKIJUTSU);
    const dados = {
        name: cfg?.name ?? 'Supressão de Kekkijutsu',
        img: cfg?.img ?? cfg?.icon ?? '',
        statuses: [SUPRESSAO_KEKKIJUTSU],
        flags: { [SYSTEM_ID]: { supressaoDuracao: duracao } },
        ...(cfg?._id ? { _id: cfg._id } : {}),
    };
    await actor.createEmbeddedDocuments('ActiveEffect', [dados], { keepId: Boolean(cfg?._id) });
}
/**
 * Supressão do Eclipse Escaldante (Respiração do Eclipse.md:249-255, 269-271): pergunta quantos golpes acertaram (e, no
 * nível 4, se o alvo falhou no FDV) e aplica a Supressão ao alvo marcado, se o mínimo foi atingido. Supressão repetida não
 * acumula (L285): alvo já sob Supressão não recebe outra. Devolve a duração aplicada, ou null.
 */
export async function aplicarSupressaoEclipse(actor, nivel) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha aplica esta Supressão.');
    const alvo = targetActors()[0];
    if (!alvo)
        return ui.notifications.warn(
            'Marque o alvo do Eclipse Escaldante antes de aplicar a Supressão.'
        );
    if (!alvo.isOwner && !game.user?.isGM)
        return ui.notifications.warn(
            `${alvo.name}: só o Mestre ou o dono do alvo aplica a Supressão.`
        );
    const minimo = minimoGolpesEclipse(nivel);
    const escolha = await DialogV2.wait(
        nasDialog({
            window: { title: `Supressão: ${alvo.name}` },
            content: `<div class="nas-dialog">
                <p>Mínimo: <strong>${minimo}</strong> golpe(s) acertado(s) (nível ${nivel}).</p>
                <label class="nas-dialog-field">Golpes acertados<input type="number" name="golpes" min="0" max="4" value="${minimo}"></label>
                ${nivel >= 4 ? `<label class="nas-check"><input type="checkbox" name="fdv"> ${esc(alvo.name)} falhou no teste de FDV (CD 10 + FDV do praticante): 2 turnos</label>` : ''}
            </div>`,
            buttons: [
                {
                    action: 'aplicar',
                    label: 'Aplicar Supressão',
                    default: true,
                    callback: (e, b) => ({
                        golpes: Number(b.form.elements.golpes?.value) || 0,
                        fdvFalhou: b.form.elements.fdv?.checked === true,
                    }),
                },
                // Cancelar devolve false (regra de confirm-pt-br): null viraria 'cancel' no DialogV2.
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    if (!escolha) return null;
    if (escolha.golpes < minimo) {
        ui.notifications.info(
            `${alvo.name}: ${escolha.golpes} golpe(s) acertado(s); a Supressão exige ${minimo}.`
        );
        return null;
    }
    if (alvo.statuses?.has(SUPRESSAO_KEKKIJUTSU)) {
        ui.notifications.info(
            `${alvo.name} já está sob Supressão: supressões repetidas não acumulam duração.`
        );
        return null;
    }
    const duracao = duracaoEclipseEscaldante(nivel, escolha.fdvFalhou);
    await criarSupressao(alvo, duracao);
    ui.notifications.info(
        `${alvo.name}: Supressão de Kekkijutsu aplicada (${duracao === 'alvo-2' ? '2 turnos' : 'até o fim do próximo turno do alvo'}).`
    );
    return duracao;
}
/** Fim do turno do afetado: cada contador de duração perde 1; o que zera sai do ator (status-rules timersAtTurnEnd). */
async function tickStatusTimers(actor) {
    // Combatente de token não vinculado traz o ator sintético; o contador e os status vivem no ator do mundo.
    const base = actor.isToken ? (game.actors.get(actor.id) ?? actor) : actor;
    const timers = base.system.statusTimers ?? {};
    if (!Object.keys(timers).length) return;
    const { next, expired } = timersAtTurnEnd(timers, base.statuses);
    for (const id of expired) await base.toggleStatusEffect(id, { active: false });
    // Campo de objeto no Foundry faz merge: chave que saiu precisa de ForcedDeletion (v14) para ser apagada.
    const upd = {};
    for (const id of Object.keys(timers))
        if (!(id in next))
            upd[`system.statusTimers.${id}`] = new foundry.data.operators.ForcedDeletion();
    for (const [id, n] of Object.entries(next)) upd[`system.statusTimers.${id}`] = n;
    if (Object.keys(upd).length) await base.update(upd);
}

async function oniTurnEnd(a) {
    if ((Number(a.system.death?.hitSinceTurn) || 0) > 0)
        await a.update({ 'system.death.hitSinceTurn': 0 });
}

/** Tokens alvo (marcados ou selecionados), na mesma ordem de prioridade de targetActors. */
function targetTokens() {
    const fromTargets = [...game.user.targets];
    if (fromTargets.length) return fromTargets;
    return canvas?.tokens?.controlled ?? [];
}

function targetActors() {
    const fromTargets = [...game.user.targets].map((t) => t.actor).filter(Boolean);
    if (fromTargets.length) return fromTargets;
    return (canvas?.tokens?.controlled ?? []).map((t) => t.actor).filter(Boolean);
}

/** Distância de cada destinatário ao usuário, pelos centros dos tokens (`canvas.grid.measurePath`, v14). O usuário está a 0 m; null = não medida. */
function distanciasDaMare(actor, destinatarios) {
    const origem = actor.getActiveTokens?.()[0]?.center ?? null;
    const tokenDe = new Map(
        targetTokens()
            .filter((t) => t.actor)
            .map((t) => [t.actor.uuid, t])
    );
    return new Map(
        destinatarios.map((a) => [
            a.uuid,
            a.uuid === actor.uuid
                ? 0
                : distanciaNaGrade(canvas?.grid, origem, tokenDe.get(a.uuid)?.center),
        ])
    );
}
/**
 * Alvo da Hemodiálise: o próprio usuário (sem alvo marcado) ou um aliado a até 1,5 m (core: erroAlcanceHemodialise).
 * Mais de um alvo, ou alcance que não se mede, é erro: a checagem roda antes de qualquer gasto.
 * Devolve { alvo, token } ou { erro }.
 */
export function alvoDaHemodialise(actor) {
    const outros = targetTokens().filter((t) => t.actor && t.actor.uuid !== actor.uuid);
    const token = outros[0] ?? null;
    const origem = token ? (actor.getActiveTokens?.()[0]?.center ?? null) : null;
    const distancia = token ? distanciaNaGrade(canvas?.grid, origem, token.center) : null;
    const motivo = erroAlcanceHemodialise({ outros: outros.length, distancia });
    if (motivo === 'um-alvo')
        return { erro: 'Hemodiálise: um alvo por vez (você ou um aliado por toque).' };
    if (motivo === 'nao-medido')
        return {
            erro: 'Hemodiálise: não foi possível medir o alcance de 1,5 m (o seu token e o do aliado precisam estar na cena).',
        };
    if (motivo === 'fora-do-alcance')
        return {
            erro: `Hemodiálise: ${token.actor.name} está a ${distancia} m; o alcance é 1,5 m (toque).`,
        };
    return token ? { alvo: token.actor, token } : { alvo: actor, token: null };
}

/**
 * Entrega a cura de uma Forma a um alvo. Dono do alvo e Mestre aplicam direto (como antes). Aliado de outro jogador vira
 * card de cura (`curaCard`: valor e token fixados) e vai ao Mestre pelo relay de cura; sem Mestre ativo, o card traz o
 * botão do Mestre. Não há aplicação local para quem não é dono.
 */
async function entregarCura({ caster, alvo, amount, nome, messageMode, manual = '' }) {
    if (game.user.isGM || alvo.isOwner) return applyToActor(alvo, amount, true);
    const token = targetTokens().find((t) => t.actor?.uuid === alvo.uuid) ?? null;
    if (!token)
        return ui.notifications.warn(`${alvo.name}: sem token na cena; a cura não foi aplicada.`);
    const mestreAtivo = Boolean(game.users?.activeGM);
    const botao = mestreAtivo
        ? ''
        : '<div class="nas-chat-buttons"><button type="button" data-nas-cura-apply="1"><i class="fa-solid fa-hand-holding-medical"></i> Mestre: aplicar cura</button></div>';
    const message = await postCard(
        caster,
        `<div class="nas-chat-card"><h3>${esc(nome)}</h3><p>Cura de <strong>${esc(alvo.name)}</strong>: ${amount} PDV${mestreAtivo ? ', pedida ao Mestre' : ''}.</p>${manual}${botao}</div>`,
        messageMode,
        { curaCard: buildCuraCard({ amount, targetUuid: token.document.uuid }) }
    );
    if (!message?.id) return ui.notifications.warn(`${alvo.name}: o card de cura não foi criado.`);
    if (mestreAtivo)
        requestDamageFromCard({
            message,
            kind: RELAY_CURA_KIND,
            targetUuid: token.document.uuid,
            targetName: alvo.name,
        });
    return { applied: false };
}

/**
 * Cura automática de uma Forma (Última Transfusão, Hemodiálise), usada pela ficha (useForm) e pelo Item tipado (useFormItem).
 * `entry.heal` é a fórmula do nível (ex.: "3d8 + VIT"). Hemodiálise: um alvo, já conferido antes do gasto (`alvoHemo`).
 * Última Transfusão: cada alvo a até 6 m, com o bônus de Maré do próprio alvo (sem gastar Gotas).
 */
export async function aplicarCuraDaForma({ actor, form, entry, alvoHemo = null, messageMode }) {
    if (!entry?.heal) return;
    const healFormula = damageFormula(entry.heal, actor.system.derived.attributes);
    if (!healFormula) return;
    const healRoll = await rollToChat(
        healFormula,
        actor,
        `${form.name} (nível ${entry.level}): cura`,
        { messageMode }
    );
    const nomeCura = `${form.name} (nível ${entry.level})`;
    if (form.id === 'sangue_02') {
        // Hemodiálise (L171-L173): um alvo só. Remoções e amplificação ficam manuais.
        await entregarCura({
            caster: actor,
            alvo: alvoHemo?.alvo ?? actor,
            amount: healRoll.total,
            nome: nomeCura,
            messageMode,
            manual: '<p class="nas-muted">Manual: remoção das condições e a amplificação (+1d6 de cura por 2 PDV) são aplicados pela ficha.</p>',
        });
        return;
    }
    const alvos = targetActors();
    // Fonte: "todos os aliados elegíveis a até 6 m, inclusive o usuário": o usuário entra sempre; quem está além não recebe.
    const destinatarios = [actor, ...alvos.filter((x) => x.uuid !== actor.uuid)];
    // Maré Crescente (L372): a Última Transfusão soma o bônus da faixa de Gotas a cada alvo a até 6 m, sem gastar Gotas.
    const { recebem, bonus } =
        form.id === 'sangue_10'
            ? await mareDosDestinatarios(actor, destinatarios, messageMode)
            : { recebem: destinatarios, bonus: new Map() };
    // Uma cura por alvo, com o bônus de Maré do próprio alvo. Dono e Mestre aplicam direto; os demais vão pelo relay.
    for (const a of recebem)
        await entregarCura({
            caster: actor,
            alvo: a,
            amount: healRoll.total + (bonus.get(a.uuid) ?? 0),
            nome: nomeCura,
            messageMode,
            manual:
                form.id === 'sangue_10'
                    ? '<p class="nas-muted">Manual: a amplificação (+2d8 por 2 PDV) é aplicada pela ficha.</p>'
                    : '',
        });
}

/**
 * Última Transfusão (Respiração do Sangue.md L362 e L372): a cura vai a quem está a até MARE_RAIO_M (inclusive; o usuário
 * sempre). Quem está além não recebe. Quem não tem distância medida (sem cena ou token) recebe só a cura base, e o aviso
 * diz quem. O bônus da faixa de Gotas é rolado por destinatário a até 6 m, sem gastar Gotas. Devolve { recebem, bonus }
 * (bonus: uuid → total do bônus).
 */
async function mareDosDestinatarios(actor, destinatarios, messageMode) {
    const gotas = Number(actor.system.breathingResources?.['gotas-de-vida']) || 0;
    const distancias = distanciasDaMare(actor, destinatarios);
    const recebem = [];
    const bonus = new Map();
    const foraDoRaio = [];
    const semMedida = [];
    for (const a of destinatarios) {
        const distancia = distancias.get(a.uuid);
        if (distancia === null) {
            semMedida.push(a.name);
            recebem.push(a);
            continue;
        }
        if (distancia > MARE_RAIO_M) {
            foraDoRaio.push(a.name);
            continue;
        }
        recebem.push(a);
        const formula = bonusMareDoAlvo(gotas, distancia);
        if (!formula) continue;
        const roll = await rollToChat(
            formula,
            actor,
            `Maré Crescente (${gotas} Gotas): ${a.name}`,
            {
                messageMode,
            }
        );
        bonus.set(a.uuid, roll.total);
    }
    if (foraDoRaio.length)
        ui.notifications.info(
            `Última Transfusão: ${foraDoRaio.join(', ')} fora de ${MARE_RAIO_M} m; não recebem a cura.`
        );
    if (semMedida.length)
        ui.notifications.warn(
            `Maré Crescente: sem medir a distância de ${semMedida.join(', ')} (sem cena ou token). Recebem só a cura base, sem bônus; confira o raio de ${MARE_RAIO_M} m.`
        );
    return { recebem, bonus };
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
    const aspect = await DialogV2.wait(
        nasDialog({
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
    const profile = await DialogV2.wait(
        nasDialog({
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
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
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
/**
 * Dano da Forma pelo botão do card. Devolve `undefined` quando rolou, 'ja-pago' quando o Sacrifício deste card já foi
 * cobrado, e outro motivo ('recusado', 'sem-marca', 'em-curso') quando recusou sem consumir o clique.
 */
async function rollFormDamageCard(btn, message) {
    const actor = fromUuidSync(btn.dataset.nasFormDamage);
    if (!actor) {
        ui.notifications.warn('Ficha da Forma não encontrada.');
        return 'recusado';
    }
    if (!actor.isOwner) {
        ui.notifications.error('Só o dono da ficha rola o dano da Forma.');
        return 'recusado';
    }
    if (blockedByDeath(actor, 'tecnica')) return 'recusado';
    if (treinoEquipado(actor)) {
        ui.notifications.warn('Arma de treino: a Forma não rola dano.');
        return 'recusado';
    }
    await confirmarAcertoForjado(actor, message?.flags?.[SYSTEM_ID]?.forjaMetal?.ativacao, message?.id);
    const ids = JSON.parse(btn.dataset.reminders || '[]');
    const mods = rollModifiers(actor, { scope: 'dano', ids });
    const label = [btn.dataset.label, ...mods.chosen.map((r) => `${r.label} ${r.bonus}`)]
        .filter(Boolean)
        .join(' · ');
    const raw = btn.dataset.wound ?? '';
    const wound = raw === '' ? null : raw === 'half' ? 'half' : Number(raw);
    const rolarDano = () =>
        rollDamage(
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
                vitCd: Number(btn.dataset.vitcd) || null,
            }
        );
    if (!btn.dataset.sacrificio) {
        await rolarDano();
        const brasas = Number(btn.dataset.brasas) || 0;
        if (brasas > 0)
            await applyBrasasArdentes(actor, targetActors(), brasas, {
                messageMode: btn.dataset.mode || undefined,
            });
        await consumeUsed(actor, ids);
        return;
    }
    // Sacrifício Escarlate: a marca de pago fica no próprio cartão e é gravada ANTES do dano e do custo (core/sacrificio.mjs).
    // Outro clique no mesmo cartão só avisa: nem dano, nem custo.
    const chave = message?.id ?? '';
    if (!chave) {
        ui.notifications.warn(
            `${actor.name}: cartão sem identificação; o Sacrifício não foi rolado.`
        );
        return 'sem-marca';
    }
    const cartao = game.messages?.get?.(chave) ?? message;
    const resultado = await cobrarSacrificioUmaVez({
        emCurso: sacrificiosEmCurso,
        chave,
        jaPago: Boolean(cartao.getFlag?.('night-assassins', 'sacrificioPago')),
        marcar: () => cartao.setFlag('night-assassins', 'sacrificioPago', true),
        desmarcar: () => cartao.setFlag('night-assassins', 'sacrificioPago', false),
        rolarDano,
        cobrar: () => sacrificioCost(actor, btn.dataset.sacrificio),
    });
    if (resultado.motivo === 'em-curso') {
        ui.notifications.info(
            `${actor.name}: o Sacrifício Escarlate deste cartão já está sendo rolado.`
        );
        return 'em-curso';
    }
    if (resultado.motivo === 'sem-marca') {
        ui.notifications.warn(
            `${actor.name}: o Sacrifício não ficou registrado no cartão; sem dano e sem custo. Clique de novo.`
        );
        return 'sem-marca';
    }
    if (resultado.motivo === 'ja-pago') {
        ui.notifications.warn(`${actor.name}: Sacrifício já usado neste card.`);
        return 'ja-pago';
    }
    await consumeUsed(actor, ids);
}

/** Aplicação de um card pelo Mestre ativo: mesmo livro do relay, marcado antes e desfeito se a aplicação recusar (H2). */
/** Chaves de aplicação em curso neste cliente. A reserva é síncrona (antes de qualquer await): dois pedidos no mesmo
 * tick não passam juntos pela checagem do livro, que só fica gravado depois da aplicação. */
const aplicacoesEmCurso = new Set();
/** Cartões de Sacrifício Escarlate com cobrança em curso neste cliente (reserva síncrona, core/sacrificio.mjs). */
const sacrificiosEmCurso = new Set();
/** Aplicações do dono em curso ou sem marca gravada (card de outro autor), neste cliente. Mesma reserva de applyCardAsGm. */
const aplicacoesDoDono = new Set();

async function applyCardAsGm({ message, kind, group, targetKey, actor, part }) {
    const ledger = readDamageLedger();
    const key = relayLedgerKey(message.id, group, targetKey);
    // Marca do próprio card (aplicação do dono sem Mestre ativo): o livro de mundo não a vê, então confere-se as duas.
    const marcaDoCard =
        message.flags?.[SYSTEM_ID]?.applied?.[relayApplyKey(group, targetKey)] === true;
    if (
        jaAplicadoNoLivro(ledger, message.id, kind, targetKey) ||
        marcaDoCard ||
        !reservarAplicacao(aplicacoesEmCurso, key)
    )
        return ui.notifications.warn(`${actor.name}: ${avisoJaAplicado(kind).toLowerCase()}`);
    let outcome;
    try {
        outcome = await applyOnceWithLedger({
            read: readDamageLedger,
            key,
            save: saveLedger,
            apply: () => applyCardPart(actor, kind, part, atacanteDoCard(message)),
            isLive: (id) => Boolean(game.messages?.get(id)),
        });
    } finally {
        aplicacoesEmCurso.delete(key);
    }
    if (!outcome?.applied)
        ui.notifications.warn(
            `${actor.name}: não aplicado (${outcome?.reason ?? 'recusado pelo sistema'}).`
        );
}

/**
 * Dono do próprio token sem Mestre ativo: a marca fica na própria mensagem (o autor pode atualizá-la), antes da aplicação.
 * Aplicar e Metade usam o mesmo grupo, então não somam (H1). Com Mestre ativo o dono também passa pelo relay.
 */
async function applyCardAsOwner({ message, group, targetKey, actor, kind, part }) {
    const mark = relayApplyKey(group, targetKey);
    // Também confere o livro de mundo: o Mestre ativo pode já ter aplicado este card (outra marca, outro livro).
    if (
        message.flags?.[SYSTEM_ID]?.applied?.[mark] ||
        jaAplicadoNoLivro(readDamageLedger(), message.id, kind, targetKey)
    )
        return ui.notifications.warn(`${actor.name}: ${avisoJaAplicado(kind).toLowerCase()}`);
    // Reserva síncrona antes de qualquer await: a marca ainda não gravou quando um segundo clique chega.
    const chave = `${message.id}|${mark}`;
    if (!reservarAplicacao(aplicacoesDoDono, chave))
        return ui.notifications.warn(`${actor.name}: ${avisoJaAplicado(kind).toLowerCase()}`);
    // A reserva só sai quando a marca ficou (ou foi desfeita). Sem marca (card de outro autor), a sessão guarda a chave.
    let manter = false;
    try {
        // Card de outro autor: o Foundry não deixa o dono atualizar a mensagem. Aplica assim mesmo, com aviso.
        const marked = await message
            .update({ [`flags.${SYSTEM_ID}.applied.${mark}`]: true })
            .then(() => true)
            .catch(() => false);
        if (!marked) {
            manter = true;
            ui.notifications.warn(
                `${actor.name}: o card é de outro autor; a marca não ficou. Não clique de novo.`
            );
        }
        const outcome = await applyCardPart(actor, kind, part, atacanteDoCard(message));
        if (marked && outcome?.applied === false)
            await message.update({ [`flags.${SYSTEM_ID}.applied.${mark}`]: null });
    } finally {
        if (!manter) aplicacoesDoDono.delete(chave);
    }
}

/** Aplica uma parte do card (damage, half ou heal) no ator, com os componentes e as CDs que o card guardou. */
/** Atacante de um card: o ator do speaker, gravado na criação (o registro do Mestre usa o mesmo). */
const atacanteDoCard = (message) =>
    message?.speaker?.actor ? `Actor.${message.speaker.actor}` : '';
const applyCardPart = (actor, kind, part, atacante = '') =>
    applyToActor(actor, part.amount, kind === 'heal', [], {
        crit: part.crit === true,
        components: part.components ?? [{ amount: part.amount, types: [] }],
        cd: part.cd ?? null,
        sonoroCd: part.sonoroCd ?? null,
        atacante,
    });

/** Nome de cada status pela lista do sistema (core/statuses.mjs), para diálogo e cartão nunca mostrarem o id. */
const STATUS_NAMES = Object.fromEntries(STATUSES.map((s) => [s.id, s.name]));

/** Escolhe um dos status de uma regra com escolha do atacante (Impacto, Mental). Devolve o id ou null. */
function chooseStatusChoice(
    title,
    ids,
    labels = {},
    texto = 'A regra deixa o atacante escolher o efeito aplicado.',
    aoAbrir = undefined
) {
    return DialogV2.wait(
        nasDialog({
            // Entrega a instância a quem precisa fechar o diálogo por fora (prazo vencido).
            ...(aoAbrir ? { render: (ev, dialog) => aoAbrir(dialog) } : {}),
            window: { title },
            content: `<div class="nas-dialog"><p>${esc(texto)}</p></div>`,
            buttons: [
                ...ids.map((id, i) => ({
                    action: String(i),
                    default: i === 0,
                    label: labels[id] ?? STATUS_NAMES[id] ?? id,
                    callback: () => id,
                })),
                { action: 'cancel', label: 'Nenhum', callback: () => false },
            ],
            rejectClose: false,
        })
    ).then((r) => r || null);
}

/**
 * Testes de VIT dos tipos de dano, depois que o dano foi aplicado (Tipos de Dano:95-116). Com CD da fonte, rola VIT e
 * a falha aplica o status; sem CD, avisa no chat e não aplica nada. Mental não tem VIT na fonte: passou do limiar, escolhe.
 */
/** Metal do alvo para o Elétrico: Item equipado com metal, ou a flag de ator (exceção). */
const metalDoAlvo = (actor) =>
    actor.getFlag?.('night-assassins', 'metal') === true || temMetalEquipado(actor.items);
/**
 * Testes de VIT dos tipos de dano rodam FORA da fila do relay (g i): a escolha de status (diálogo) não pode travar a
 * aplicação seguinte. O livro já marcou o card antes; o disparo não aplica nada de novo, só o teste e o status da falha.
 */
function dispararTestesDeDano(actor, plan, atacanteUuid = '') {
    runDamageTests(actor, plan, atacanteUuid).catch((error) =>
        reportError(error, { app: 'DamageTests', action: 'vit' })
    );
}
/** Escolha de efeito sem atacante disponível nem Mestre neste cliente: nada é aplicado e o card diz quem define. */
const postEscolhaPendente = (actor, label) =>
    postCard(
        actor,
        `<div class="nas-chat-card"><h3>${esc(label)}</h3><p class="nas-muted">Escolha do efeito pendente: o atacante não respondeu e o Mestre não está aqui. Nenhum status foi aplicado; o Mestre define.</p></div>`
    );
/** Prazo para o dono do atacante responder; passando, a escolha cai no Mestre (ou fica pendente). */
const PRAZO_ESCOLHA_MS = 45000;
// Última Chance segura a fila de aplicação do dano enquanto espera o dono: prazo próprio, menor que o do pedido comum.
const PRAZO_ULTIMA_CHANCE_MS = 15000;
/** Escolhas pedidas a este cliente: id → { senderId, dialog, expirada }. Serve para o aviso de prazo vencido. */
const escolhasRecebidas = new Map();
/** Escolhas de Impacto/Mental pedidas ao dono do atacante neste cliente: id → { dono, opcoes, resolve }. */
const escolhasPendentes = new Map();

/** Dono do atacante que está online e não é Mestre (quem escolhe o efeito pela regra). Sem isso, devolve null. */
function donoOnlineDoAtacante(atacanteUuid) {
    const atacante = atacanteUuid ? fromUuidSync(atacanteUuid) : null;
    if (!atacante) return null;
    return (
        game.users?.find((u) => u.active && !u.isGM && atacante.testUserPermission?.(u, 'OWNER')) ??
        null
    );
}

/** Pede ao dono do atacante que escolha o efeito. Resposta de outro remetente, ou fora da lista, não vale. */
function pedirEscolhaAoAtacante({
    userId,
    title,
    ids,
    labels = null,
    texto = undefined,
    prazoMs = PRAZO_ESCOLHA_MS,
}) {
    if (userId === game.user.id) return chooseStatusChoice(title, ids, labels ?? {}, texto);
    const id = foundry.utils.randomID(16);
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            escolhasPendentes.delete(id);
            // Fecha o diálogo no cliente do dono: resposta depois daqui não vale.
            game.socket.emit(`system.${SYSTEM_ID}`, {
                type: STATUS_CHOICE_CANCEL,
                id,
                toUserId: userId,
            });
            resolve(undefined);
        }, prazoMs);
        escolhasPendentes.set(id, {
            dono: userId,
            opcoes: ids,
            resolve: (pick) => {
                clearTimeout(timer);
                escolhasPendentes.delete(id);
                resolve(pick);
            },
        });
        game.socket.emit(`system.${SYSTEM_ID}`, {
            type: STATUS_CHOICE_ASK,
            id,
            toUserId: userId,
            title,
            ids,
            labels: labels ?? {},
            texto: texto ?? null,
        });
    });
}

/**
 * Escolha de Impacto ou Mental (Tipos de Dano:105-107): o atacante escolhe. Vai ao dono do atacante quando ele está online e
 * não é Mestre. Sem ele, cai no Mestre, mas só se este cliente for o Mestre; quem aplica como dono do alvo nunca escolhe o
 * efeito. Devolve o id, null (Nenhum) ou undefined (ninguém respondeu: o card fica pendente).
 */
async function escolherEfeito({ title, ids, atacanteUuid }) {
    const dono = donoOnlineDoAtacante(atacanteUuid);
    if (dono) {
        const resposta = await pedirEscolhaAoAtacante({ userId: dono.id, title, ids });
        if (resposta !== undefined) return resposta;
    }
    if (game.user.isGM) return chooseStatusChoice(title, ids);
    return undefined;
}

/** Socket da escolha: o dono do atacante recebe o pedido e responde; quem pediu confere o remetente e a opção. */
function onEscolhaSocket(data, senderId) {
    if (data?.type === STATUS_CHOICE_ASK) {
        if (data.toUserId !== game.user.id || !Array.isArray(data.ids)) return undefined;
        const ids = data.ids.filter((id) => typeof id === 'string');
        const labels =
            data.labels && typeof data.labels === 'object' && !Array.isArray(data.labels)
                ? data.labels
                : {};
        const texto = typeof data.texto === 'string' ? data.texto : undefined;
        // A entrada fica depois da resposta: se ela chegar atrasada a quem pediu, o cancelamento ainda avisa o dono.
        const aberta = { senderId, dialog: null, expirada: false };
        escolhasRecebidas.set(data.id, aberta);
        const aoAbrir = (dialog) => {
            aberta.dialog = dialog;
            if (aberta.expirada) dialog?.close?.();
        };
        return chooseStatusChoice(
            String(data.title ?? 'Escolha do efeito'),
            ids,
            labels,
            texto,
            aoAbrir
        ).then((pick) => {
            aberta.dialog = null;
            if (aberta.expirada) {
                if (pick) ui.notifications.warn('O tempo acabou: sua escolha não foi aplicada.');
                return undefined;
            }
            return game.socket.emit(`system.${SYSTEM_ID}`, {
                type: STATUS_CHOICE_ANSWER,
                id: data.id,
                userId: game.user.id,
                pick,
            });
        });
    }
    if (data?.type === STATUS_CHOICE_CANCEL) {
        const aberta = escolhasRecebidas.get(data.id);
        // Só quem pediu a escolha pode cancelá-la.
        if (data.toUserId !== game.user.id || !aberta || aberta.senderId !== senderId)
            return undefined;
        escolhasRecebidas.delete(data.id);
        aberta.expirada = true;
        aberta.dialog?.close?.();
        ui.notifications.warn('O tempo acabou: a escolha não vale mais.');
        return undefined;
    }
    if (data?.type === STATUS_CHOICE_ANSWER) {
        const pend = escolhasPendentes.get(data.id);
        if (!pend) return undefined;
        const valida = respostaDeEscolhaValida({
            pendente: data.id,
            senderId,
            dono: pend.dono,
            id: data.id,
            pick: data.pick ?? null,
            opcoes: pend.opcoes,
        });
        if (valida) pend.resolve(data.pick ?? null);
    }
    return undefined;
}

async function runDamageTests(actor, plan, atacanteUuid = '') {
    for (const p of plan) {
        if (p.kind === 'limiar') {
            // O sistema não sabe se o alvo tem mente consciente: o aviso fica no card para a mesa conferir.
            await postCard(
                actor,
                `<div class="nas-chat-card"><h3>${esc(p.label)}</h3><p>${esc(actor.name)} passou do limiar (INT × 3 = ${p.limiar}).</p><p class="nas-muted">${esc(p.aviso)}</p></div>`
            );
            const pick = await escolherEfeito({
                title: `${p.label}: ${actor.name} passou do limiar (INT × 3 = ${p.limiar})`,
                ids: p.choice,
                atacanteUuid,
            });
            if (pick === undefined) await postEscolhaPendente(actor, p.label);
            else if (pick) await actor.toggleStatusEffect(pick, { active: true });
            continue;
        }
        if (!p.cd) {
            await postCard(
                actor,
                `<div class="nas-chat-card"><h3>${esc(p.label)}</h3><p class="nas-muted">A fonte não traz CD de VIT: o Mestre define o teste. Nenhum status foi aplicado.</p></div>`
            );
            continue;
        }
        const vit = Number(actor.system.derived?.attributes?.vit) || 0;
        // Desvantagem (Elétrico com metal): 2d20 e fica o menor. O rótulo do card diz por quê.
        // Autocontrole Celular (L57): Vantagem na resistência ao Venenoso. A fonte do Venenoso indica Sangramento,
        // Hemorragia ou Envenenamento; a Vantagem só vale para Envenenamento ou Hemorragia, e o rótulo diz isso.
        const autocontrole = p.tipo === 'venenoso' && actor.type === 'slayer';
        const teste = await rollToChat(
            `${p.desvantagem ? '2d20kl1' : autocontrole ? '2d20kh1' : '1d20'} + ${vit}`,
            actor,
            `${p.label}: teste de VIT CD ${p.cd}${p.desvantagem ? ' (Desvantagem: metal)' : ''}${autocontrole ? ' · Vantagem: Autocontrole Celular, só se a fonte indicar Envenenamento ou Hemorragia' : ''}`
        );
        const passou = teste.total >= p.cd;
        await postCard(
            actor,
            `<p class="nas-cd ${passou ? 'is-success' : 'is-failure'}">${esc(p.label)}: VIT ${teste.total} contra CD ${p.cd}, <strong>${passou ? 'superado' : 'falhou'}</strong>.</p>`
        );
        if (passou) continue;
        if (p.kind === 'choice') {
            const pick = await escolherEfeito({
                title: `${p.label}: escolha o efeito da falha`,
                ids: p.choice,
                atacanteUuid,
            });
            if (pick === undefined) await postEscolhaPendente(actor, p.label);
            else if (pick) await actor.toggleStatusEffect(pick, { active: true });
        } else if (p.status === 'em_chamas') {
            // Em Chamas dura enquanto persistir (Tipos de Dano:102): dano contínuo aberto, 1d4 no início do turno.
            const ticks = addTick(actor.system.ticks ?? [], 'em_chamas', {
                formula: '1d4',
                turns: null,
            });
            await actor.update({ 'system.ticks': ticks });
            await actor.toggleStatusEffect('em_chamas', { active: true });
        } else if (p.status) {
            await actor.toggleStatusEffect(p.status, { active: true });
        } else if (p.manual) {
            await postCard(actor, `<p class="nas-muted">Falha: ${esc(p.manual)}.</p>`);
        }
    }
}

/* ------------------------------------- Respirações de Suporte (02 - Combate/Respirações de Suporte) ------------------ */

const ULTIMA_CHANCE_ID = 'ultima-chance';

/** Estado de suporte do ator (o DataModel traz os padrões; este guarda documentos antigos). */
const suporteDe = (actor) => actor?.system?.suporte ?? {};

/** Status sem a Fadiga suspensa pelo Nível 12 (L63): usado pelos testes de rolagem e pelo bloqueio do crítico. */
function efetivosDoAtor(actor) {
    return statusesEfetivos(actor.statuses, suporteDe(actor).recuperacao?.fadigaSuspensa ?? '');
}

/** Natural do d20 da rolagem (o mantido, em vantagem ou desvantagem). */
function naturalDoD20(roll) {
    const results = roll?.dice?.[0]?.results ?? [];
    const kept = results.find((r) => !r.discarded && r.active !== false) ?? results[0];
    return Number(kept?.result) || 0;
}

/** Dono da ficha, em combate, sem morte e com a Ação Especial livre (L19, L92). Avisa o motivo quando não pode. */
function podeAtivarSuporte(actor) {
    if (!actor?.isOwner) {
        ui.notifications.error('Só o dono da ficha ativa a Respiração de Suporte.');
        return false;
    }
    if (blockedByDeath(actor, 'tecnica')) return false;
    if (!game.combat?.started) {
        ui.notifications.warn('Respiração de Suporte: ative em combate.');
        return false;
    }
    if (actor.system.actions?.especial) {
        ui.notifications.warn(`${actor.name}: a Ação Especial deste turno já foi gasta.`);
        return false;
    }
    return true;
}

/**
 * Escolha pedida ao dono do ator: ele mesmo, se o cliente é o dono; senão, o dono online pelo Mestre. Sem dono
 * disponível, ou sem resposta no prazo, devolve null (recusa). Usa o trilho de pedidos por socket (pedirEscolhaAoAtacante).
 */
async function escolhaDoDono(
    actor,
    { title, ids, labels = {}, texto = undefined, prazoMs = PRAZO_ESCOLHA_MS }
) {
    // `testUserPermission(GM, 'OWNER')` é verdadeiro para todo documento: o GM não serve de critério. O dono é o jogador
    // não-GM que tem OWNER e está online. O GM só responde quando a ficha não tem nenhum dono jogador (NPC do Mestre).
    // O usuário deste cliente entra na lista mesmo que a coleção não o traga (ele é sempre o cliente atual).
    const usuarios = [...new Set([game.user, ...Array.from(game.users?.values?.() ?? [])])];
    const donoJogador = usuarios.find(
        (u) => (u === game.user || u.active) && !u.isGM && actor.testUserPermission?.(u, 'OWNER')
    );
    const temDonoJogador = usuarios.some((u) => !u.isGM && actor.testUserPermission?.(u, 'OWNER'));
    let dono = donoJogador ?? null;
    // Sem como verificar o dono (ficha sem testUserPermission), não há quem perguntar: não pergunta ao Mestre.
    const donoVerificavel = typeof actor.testUserPermission === 'function';
    if (!dono && !temDonoJogador && donoVerificavel && game.user.isGM) dono = game.user;
    if (!dono) return null;
    const pick = await pedirEscolhaAoAtacante({
        userId: dono.id,
        title,
        ids,
        labels,
        texto,
        prazoMs,
    });
    return pick ?? null;
}

/**
 * Controle de Fadiga do Nível 12 (L63): o dono escolhe a Fadiga cujas penalidades ficam ignoradas até o próximo turno. A
 * condição permanece. Devolve a linha do cartão ("" quando não há como escolher ou o dono não escolheu).
 */
async function escolherFadigaSuspensa(actor) {
    const possuidas = fadigasPossuidas(actor.statuses);
    if (!possuidas.length) return 'Controle de Fadiga: não há Fadiga para escolher.';
    const labels = Object.fromEntries(possuidas.map((id) => [id, STATUS_NAMES[id] ?? id]));
    const pick = await escolhaDoDono(actor, {
        title: 'Controle de Fadiga',
        ids: possuidas,
        labels,
        texto: 'Escolha a Fadiga cujas penalidades ficam ignoradas até o início do seu próximo turno. A condição permanece.',
    });
    if (!pick) return '';
    await actor.update({ 'system.suporte.recuperacao.fadigaSuspensa': pick });
    return `Ignora as penalidades de ${labels[pick]} até o início do próximo turno; a condição permanece.`;
}

/**
 * Respiração da Recuperação: resolve o teste e aplica a recuperação (L19-L21, L25-L51, L59-L63, L87-L91). Rola os dados
 * do nível só no sucesso. `gravar: false` deixa PDV e PDR para quem chama (Última Chance recupera antes do dano); o
 * Sangramento, o veneno, a Fadiga e o único sucesso do combate são gravados aqui nos dois casos.
 */
async function aplicarRecuperacao(
    actor,
    { total, natural, cd = null, ultima = false, gravar = true }
) {
    const sys = actor.system;
    const dados = recuperacaoDados(sys.level);
    const cdEfetiva = cd ?? dados.cd;
    const sucesso = Math.trunc(Number(total) || 0) >= cdEfetiva;
    const dadosPdv = sucesso
        ? (await new foundry.dice.Roll(dados.pdv.formula).evaluate()).total
        : 0;
    const dadosPdr = sucesso
        ? (await new foundry.dice.Roll(dados.pdr.formula).evaluate()).total
        : 0;
    const exaustao = sys.death?.exhaustion ?? 0;
    const res = recuperacaoResolver({
        total,
        natural,
        cd: cdEfetiva,
        nivelPersonagem: sys.level,
        nivelRespiracao: sys.derived?.breathingLevel ?? 0,
        vit: sys.derived?.attributes?.vit ?? 0,
        fdv: sys.derived?.attributes?.fdv ?? 0,
        dadosPdv,
        dadosPdr,
        pdv: { atual: sys.resources.pdv.value, max: sys.resources.pdv.max },
        pdr: { atual: sys.resources.pdr.value, max: sys.resources.pdr.max },
        necrotico: sys.death?.necrotic ?? 0,
        fadigaEspiritual: actor.statuses.has('fadiga_espiritual'),
        // Supressão de Cura zera a cura do PDV; Corrupção a corta pela metade (status-rules healingReceived).
        curar: (n) => healingReceived(n, actor.statuses, { exhaustion: exaustao }).amount,
    });
    const curaNota = healingReceived(1, actor.statuses, { exhaustion: exaustao }).note;
    const titulo = ultima ? 'Última Chance (Reação)' : 'Respiração da Recuperação';
    if (!res.sucesso) {
        await postCard(
            actor,
            `<div class="nas-chat-card"><h3>${esc(titulo)}</h3><p>Falhou contra CD ${cdEfetiva}: nada foi recuperado.</p>${ultima ? '' : '<p class="nas-muted">A Ação Especial foi gasta; pode tentar de novo com outra Ação Especial.</p>'}</div>`
        );
        return res;
    }
    // Primeiro grava o que a recuperação já decidiu (PDV, PDR, sucesso e ticks lidos agora). Depois a Fadiga: o diálogo
    // de escolha pode demorar, e um PDV lido antes dele não pode sobrescrever o atual (L87, L89).
    const update = { 'system.suporte.recuperacao.sucessoCombate': true };
    if (gravar) {
        update['system.resources.pdv.value'] = res.pdvNovo;
        update['system.resources.pdr.value'] = res.pdrNovo;
    }
    const linhas = [];
    if (curaNota) linhas.push(`${curaNota}.`);
    if (res.efeitos.removeSangramento) {
        const ticks = actor.system.ticks ?? [];
        const removidos = ['sangramento', 'hemorragia'].filter(
            (id) => actor.statuses.has(id) || ticks.some((t) => t.id === id)
        );
        update['system.ticks'] = ticks.filter(
            (t) => t.id !== 'sangramento' && t.id !== 'hemorragia'
        );
        await expireStatuses(actor, ['sangramento', 'hemorragia']);
        if (removidos.length)
            linhas.push(`Remove ${removidos.map((id) => STATUS_NAMES[id]).join(' e ')}.`);
    }
    if (res.efeitos.ignoraVeneno && actor.statuses.has('envenenado')) {
        update['system.suporte.recuperacao.venenoIgnorado'] = true;
        linhas.push('Ignora uma ocorrência do veneno no início do próximo turno.');
    }
    await actor.update(update);
    // Na Última Chance a Fadiga é escolhida depois do dano (applyToActorInner), para não segurar a fila do relay.
    let fadigaPendente = false;
    if (res.efeitos.suspendeFadiga) {
        if (ultima) fadigaPendente = true;
        else {
            const linha = await escolherFadigaSuspensa(actor);
            if (linha) linhas.push(linha);
        }
    }
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>${esc(titulo)}</h3><p>Sucesso contra CD ${cdEfetiva}${res.critico ? ' com <strong>20 natural</strong> (+2 PDR por Nível de Respiração, L21)' : ''}.</p><p>Recuperou <strong>${res.pdvGanho}</strong> PDV e <strong>${res.pdrGanho}</strong> PDR${gravar ? ` (agora ${res.pdvNovo} de PDV e ${res.pdrNovo} de PDR)` : ' (aplicados antes do dano)'}.</p>${linhas.map((l) => `<p class="nas-muted">${esc(l)}</p>`).join('')}</div>`
    );
    return { ...res, fadigaPendente };
}

/** Respiração da Recuperação (Ação Especial, 0 PDR): teste 1d20 + FDV contra a CD do nível (L19, L25-L51). */
export async function activateRecuperacao(actor) {
    if (!podeAtivarSuporte(actor)) return;
    const sys = actor.system;
    const bloqueio = recuperacaoBloqueio({
        ofegante: actor.statuses.has('ofegante'),
        aBeiraDaMorte: actor.statuses.has('beira_da_morte'),
        sucessoNoCombate: Boolean(suporteDe(actor).recuperacao?.sucessoCombate),
    });
    if (bloqueio) return ui.notifications.warn(bloqueio);
    const dados = recuperacaoDados(sys.level);
    const modo = recuperacaoModoTeste({ pdrAtual: sys.resources.pdr.value });
    const fdv = Math.trunc(Number(sys.derived?.attributes?.fdv) || 0);
    // A Ação Especial sai e a tentativa fica marcada antes do teste: falha também gasta a Ação (L19).
    await actor.update({
        'system.actions.especial': true,
        'system.suporte.recuperacao.tentouCombate': true,
    });
    const teste = await rollToChat(
        `${modo === 'desvantagem' ? '2d20kl1' : '1d20'} + ${fdv}`,
        actor,
        `Respiração da Recuperação: teste de FDV CD ${dados.cd}${modo === 'desvantagem' ? ' · Desvantagem: 0 PDR' : ''}`
    );
    await aplicarRecuperacao(actor, { total: teste.total, natural: naturalDoD20(teste) });
}

/**
 * Última Chance (Reação, L69-L77): antes de um ataque levar o Caçador a 0 PDV, o dono decide se tenta. Só em combate, em
 * ataque (não dano contínuo nem auto-infligido) e fora de À Beira da Morte. Devolve { pdvBase, pdrNovo } quando recupera
 * (o dano sai desse PDV, L73), ou null. Decapitação: o sistema não tem esse tipo de dano; o limite não se aplica aqui.
 */
async function oferecerUltimaChance(actor, { dano, tick, selfInflicted, atBeira, wouldZeroMax }) {
    if (tick || selfInflicted || actor.type !== 'slayer' || !game.combat?.started) return null;
    const sys = actor.system;
    const sup = suporteDe(actor);
    const motivo = ultimaChanceBloqueio({
        reacaoLivre: !sys.actions?.reacao,
        statusReacaoBloqueada:
            statusBlock(actor.statuses, 'reacao', { exhaustion: sys.death?.exhaustion ?? 0 }) !==
            null,
        // L71 pede poder usar Respirações: Ofegante, Silenciado, Atordoado e Exaustão bloqueiam (statusBlock 'tecnica').
        bloqueioTecnica: statusBlock(actor.statuses, 'tecnica', {
            exhaustion: sys.death?.exhaustion ?? 0,
        }),
        ofegante: actor.statuses.has('ofegante'),
        aBeiraDaMorte: atBeira || actor.statuses.has('beira_da_morte'),
        tentouNoCombate: Boolean(sup.recuperacao?.tentouCombate),
        sucessoNoCombate: Boolean(sup.recuperacao?.sucessoCombate),
        mortoDireto: actor.statuses.has('morto'),
        decapitacao: false,
        pdvMaxZerado: Boolean(wouldZeroMax),
        exaustao: sys.death?.exhaustion ?? 0,
        dano,
        pdvAntes: sys.resources.pdv.value,
    });
    if (motivo) return null;
    const pick = await escolhaDoDono(actor, {
        title: `Última Chance (Reação): ${actor.name}`,
        ids: [ULTIMA_CHANCE_ID],
        labels: { [ULTIMA_CHANCE_ID]: 'Tentar Última Chance (Reação)' },
        texto: 'Este ataque reduziria o Caçador a 0 PDV. Tentar a Última Chance (1d20 + FDV contra CD 15, L69) usa a Reação. Sem resposta no prazo, o ataque segue as regras de 0 PDV.',
        prazoMs: PRAZO_ULTIMA_CHANCE_MS,
    });
    if (pick !== ULTIMA_CHANCE_ID) return null;
    // Reação e a tentativa saem antes do teste: a espera pode atrasar outro pedido (L71).
    await actor.update({
        'system.actions.reacao': true,
        'system.suporte.recuperacao.tentouCombate': true,
    });
    const fdv = Math.trunc(Number(actor.system.derived?.attributes?.fdv) || 0);
    const modo = recuperacaoModoTeste({ pdrAtual: actor.system.resources.pdr.value });
    const teste = await rollToChat(
        `${modo === 'desvantagem' ? '2d20kl1' : '1d20'} + ${fdv}`,
        actor,
        `Última Chance (Reação): teste de FDV CD ${ULTIMA_CHANCE_CD}`
    );
    if (!ultimaChanceSucesso(teste.total)) {
        await postCard(
            actor,
            `<div class="nas-chat-card"><p>Última Chance falhou (CD ${ULTIMA_CHANCE_CD}): nada foi recuperado, e não há nova tentativa neste combate. O ataque segue as regras de 0 PDV.</p></div>`
        );
        return null;
    }
    const res = await aplicarRecuperacao(actor, {
        total: teste.total,
        natural: naturalDoD20(teste),
        cd: ULTIMA_CHANCE_CD,
        ultima: true,
        gravar: false,
    });
    return res.sucesso
        ? {
              pdvBase: res.pdvNovo,
              pdrNovo: res.pdrNovo,
              fadigaPendente: Boolean(res.fadigaPendente),
          }
        : null;
}

/** Ativa o Estágio 2 da Concentração Total: Ação Especial no início do próprio turno, antes de qualquer outra ação (L92, L101). */
export async function activateConcentracao(actor) {
    if (!podeAtivarSuporte(actor)) return;
    const sys = actor.system;
    const estagios = concentracaoEstagios({
        nivelRespiracao: sys.derived?.breathingLevel ?? 0,
        treinoConcluido: treinoConcluido(sys.suporte?.treino ?? {}),
    });
    const acoesGastas = ['movimento', 'ataque', 'unica', 'completa', 'especial'].filter(
        (k) => sys.actions?.[k]
    ).length;
    const motivo = concentracaoBloqueio({
        estagio2: estagios.estagio2,
        pdrAtual: sys.resources.pdr.value,
        ofegante: actor.statuses.has('ofegante'),
        ativa: Boolean(suporteDe(actor).concentracao?.ativa),
        acoesGastas,
        emCombateDoTurno: game.combat?.combatant?.actor?.id === actor.id,
    });
    if (motivo) return ui.notifications.warn(`Concentração Total: ${motivo}`);
    // FDV em rodadas (L102); FDV 0 ou menos vale 1 rodada, para a duração sempre terminar.
    const duracao = Math.max(1, Math.trunc(Number(sys.derived?.attributes?.fdv) || 0));
    await actor.update({
        'system.actions.especial': true,
        'system.suporte.concentracao.ativa': true,
        'system.suporte.concentracao.inicioRodada': game.combat.round,
        'system.suporte.concentracao.fdv': duracao,
    });
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Concentração Total · Estágio 2</h3><p>Ação Especial gasta. Dura ${duracao} rodada${duracao === 1 ? '' : 's'} (FDV, L102). VIT +2 e Movimento +1,5 m. A primeira Forma de cada rodada custa 1 PDR a menos, mínimo 1.</p><p class="nas-muted">Termina ao fim da duração (+1 Nível de Exaustão, L122), com 0 PDR (Ofegante até o próximo turno, L128-L130) ou se o Caçador ficar Ofegante.</p></div>`
    );
}

/** Encerra a Concentração: efeitos do fim (Exaustão pela duração; Ofegante pelo esgotamento; o Estágio 3 não sofre, L291-L292). */
async function encerrarConcentracao(actor, motivo) {
    if (!suporteDe(actor).concentracao?.ativa) return;
    const estagio3 = Boolean(actor.system.derived?.suporte?.estagio3);
    const efeitos = concentracaoEfeitosDoFim({ motivo, estagio3 });
    await actor.update({
        'system.suporte.concentracao.ativa': false,
        'system.suporte.concentracao.inicioRodada': 0,
        'system.suporte.concentracao.fdv': 0,
        'system.suporte.ofeganteProximoTurno': efeitos.ofeganteAteProximoTurno,
    });
    const linhas = [];
    if (efeitos.exaustao) {
        await applyExhaustion(actor, efeitos.exaustao);
        linhas.push(`+${efeitos.exaustao} Nível de Exaustão, pela duração.`);
    }
    if (efeitos.ofegante && !actor.statuses.has('ofegante')) {
        await actor.toggleStatusEffect('ofegante', { active: true });
        linhas.push('Ofegante até o início do próximo turno.');
    }
    const texto =
        {
            duracao: 'A duração terminou.',
            esgotamento: 'O PDR chegou a 0: a Concentração termina de imediato.',
            ofegante: 'O Caçador ficou Ofegante: a Concentração termina.',
        }[motivo] ?? 'A Concentração terminou.';
    const nota =
        estagio3 && motivo !== 'ofegante'
            ? '<p class="nas-muted">Estágio 3: sem Exaustão e sem Ofegante por este encerramento.</p>'
            : '';
    await postCard(
        actor,
        `<div class="nas-chat-card"><h3>Concentração Total: fim</h3><p>${esc(texto)}</p>${linhas.map((l) => `<p class="nas-muted">${esc(l)}</p>`).join('')}${nota}</div>`
    );
}

/**
 * Recuperar o fôlego (L62): gasta a Ação Especial em combate e tira o Ofegante. Fora de combate não há ação a gastar, e
 * o Ofegante sai do mesmo jeito (regra mínima: o dono tira a condição quando não há turno).
 */
export async function recuperarFolego(actor) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha recupera o fôlego.');
    if (!actor.statuses.has('ofegante'))
        return ui.notifications.warn(`${actor.name} não está Ofegante.`);
    const emCombate = Boolean(game.combat?.started);
    if (emCombate && actor.system.actions?.especial)
        return ui.notifications.warn(`${actor.name}: a Ação Especial deste turno já foi gasta.`);
    const update = { 'system.suporte.ofeganteProximoTurno': false };
    if (emCombate) update['system.actions.especial'] = true;
    await actor.update(update);
    await actor.toggleStatusEffect('ofegante', { active: false });
    await postCard(
        actor,
        `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> recupera o fôlego: ${emCombate ? 'Ação Especial gasta e ' : ''}Ofegante removido.</p></div>`
    );
}

/**
 * Ajuda de aliado adjacente (L62): um aliado adjacente ajuda o Ofegante a sair. Não gasta a Ação Especial. O dono ou o
 * Mestre confirma, porque o sistema não sabe a posição dos tokens.
 */
export async function ajudaDeAliado(actor) {
    if (!actor?.isOwner && !game.user.isGM)
        return ui.notifications.error('Só o dono da ficha ou o Mestre confirma a ajuda.');
    if (!actor.statuses.has('ofegante'))
        return ui.notifications.warn(`${actor.name} não está Ofegante.`);
    const confirmou = await DialogV2.wait(
        nasDialog({
            window: { title: 'Ajuda de aliado adjacente', icon: 'fa-solid fa-user-group' },
            content: `<div class="nas-dialog"><p>Um aliado adjacente ajudou <strong>${esc(actor.name)}</strong> a recuperar o fôlego? O Ofegante sai, sem gastar a Ação Especial.</p></div>`,
            buttons: [
                { action: 'ajuda', label: 'Confirmar ajuda', default: true, callback: () => true },
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    if (!confirmou) return;
    await actor.update({ 'system.suporte.ofeganteProximoTurno': false });
    await actor.toggleStatusEffect('ofegante', { active: false });
    await postCard(
        actor,
        `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> recebe ajuda de um aliado adjacente: Ofegante removido, sem gastar a Ação Especial.</p></div>`
    );
}

/**
 * Início e fim de combate: saem a tentativa e o sucesso da Recuperação (já zerados antes), o Ofegante marcado pelo fim da
 * Concentração, a Fadiga suspensa (L63) e o veneno ignorado (L61). O Ofegante de outra fonte não é tocado.
 */
async function limparSuporteMarcado(actor) {
    // Valores lidos antes do update: `actor.system.suporte` é o mesmo objeto, e o update o muda por dentro.
    const sup = suporteDe(actor);
    const tinhaOfegante = Boolean(sup.ofeganteProximoTurno);
    const tinhaFadiga = Boolean(sup.recuperacao?.fadigaSuspensa);
    const tinhaVeneno = Boolean(sup.recuperacao?.venenoIgnorado);
    const update = {};
    if (tinhaFadiga) update['system.suporte.recuperacao.fadigaSuspensa'] = '';
    if (tinhaVeneno) update['system.suporte.recuperacao.venenoIgnorado'] = false;
    if (tinhaOfegante) update['system.suporte.ofeganteProximoTurno'] = false;
    if (Object.keys(update).length) await actor.update(update);
    if (tinhaOfegante && actor.statuses.has('ofegante'))
        await actor.toggleStatusEffect('ofegante', { active: false });
}

/** Início do próprio turno do Caçador: sai o Ofegante do fim da Concentração (L130) e a Fadiga suspensa (L63); a duração
 *  conta por rodada (L102). Fica no GM ativo, como os outros passos de início de turno. */
async function suporteInicioDeTurno(actor, combat) {
    const sup = suporteDe(actor);
    const update = {};
    if (sup.ofeganteProximoTurno) {
        update['system.suporte.ofeganteProximoTurno'] = false;
        if (actor.statuses.has('ofegante'))
            await actor.toggleStatusEffect('ofegante', { active: false });
    }
    if (sup.recuperacao?.fadigaSuspensa) update['system.suporte.recuperacao.fadigaSuspensa'] = '';
    if (Object.keys(update).length) await actor.update(update);
    if (sup.concentracao?.ativa) {
        const motivo = concentracaoTermina({
            ativa: true,
            inicioRodada: sup.concentracao.inicioRodada,
            fdv: sup.concentracao.fdv,
            rodadaAtual: combat.round,
            pdrAtual: actor.system.resources.pdr.value,
            ofegante: actor.statuses.has('ofegante'),
        });
        if (motivo) await encerrarConcentracao(actor, motivo);
    }
}

/**
 * Mestre marca (ou desmarca, para corrigir) uma etapa do Treinamento da Mansão Borboleta. Só o Mestre. As Cabaças seguem a
 * ordem (L154): marcar exige a anterior; desmarcar uma Cabaça desmarca as seguintes.
 */
export async function marcarTreinoMansao(actor, etapa, { desmarcar = false } = {}) {
    if (!game.user.isGM) return ui.notifications.warn('Somente o Mestre.');
    if (actor?.type !== 'slayer')
        return ui.notifications.warn('Treinamento da Mansão Borboleta: escolha um Caçador.');
    const atual = suporteDe(actor).treino ?? {};
    if (etapa === 'completo') {
        // O Mestre conclui o treino de uma vez: as três Cabaças marcadas, sem passar pela ordem (L268). O Chá fica como está.
        await actor.update({ 'system.suporte.treino': treinoCompleto(atual) });
        await postCard(
            actor,
            `<div class="nas-chat-card"><p>Mestre: <strong>Treinamento da Mansão Borboleta concluído</strong> (as três Cabaças, L268). Estágio 3 disponível com Nível de Respiração 4 ou mais.</p></div>`
        );
        return;
    }
    if (!ETAPAS_TREINO.includes(etapa))
        return ui.notifications.warn(`Etapa desconhecida: ${etapa}.`);
    const { treino, erro } = desmarcar ? treinoDesmarcar(atual, etapa) : treinoMarcar(atual, etapa);
    if (erro) return ui.notifications.warn(erro);
    await actor.update({ 'system.suporte.treino': treino });
    const estagio3 =
        etapa === 'cabacaGigante' && !desmarcar
            ? ' Estágio 3 disponível com Nível de Respiração 4 ou mais.'
            : '';
    const verbo = desmarcar ? 'desmarcado (correção do Mestre)' : 'marcado como concluído';
    await postCard(
        actor,
        `<div class="nas-chat-card"><p>Mestre: <strong>${esc(TREINO[etapa].rotulo)}</strong> ${verbo} (Mansão Borboleta, L154).${esc(estagio3)}</p></div>`
    );
}

export function registerCombatAutomation() {
    // Escolha de Impacto/Mental: o dono do atacante responde por socket (escolherEfeito).
    Hooks.once(
        'ready',
        guard(
            () =>
                game.socket.on(`system.${SYSTEM_ID}`, (data, senderId) =>
                    onEscolhaSocket(data, senderId)
                ),
            { app: 'CombatActions', action: 'escolha-socket' }
        )
    );
    // Iniciativa do Combat Tracker: o core escreve o flavor em inglês ("X rolls for Initiative!"). Aqui sai em português,
    // com o atributo, e a mensagem recebe o estilo do sistema (mesmo tema dos cartões).
    Hooks.on(
        'preCreateChatMessage',
        guard((message) => {
            if (!(message.flags?.core?.initiativeRoll || message.flags?.['core.initiativeRoll']))
                return;
            const actor = message.speaker?.actor ? game.actors?.get(message.speaker.actor) : null;
            const dex = Number(actor?.system?.derived?.attributes?.dex);
            const attr = Number.isFinite(dex) ? `DEX ${dex >= 0 ? '+' : ''}${dex}` : 'DEX';
            message.updateSource({
                flavor: `Iniciativa · ${attr}`,
                [`flags.${SYSTEM_ID}.styled`]: true,
            });
        }, 'iniciativa')
    );
    Hooks.on(
        'renderChatMessageHTML',
        guard(
            (message, html) => {
                // System messages carry a flag: theme the whole chat card (dark/crimson/gold) without touching other messages.
                if (message.flags?.[SYSTEM_ID]?.styled)
                    html.closest?.('.chat-message')?.classList.add('nas-chat');
                html.querySelectorAll('[data-nas-apply]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        const tokens = targetTokens();
                        if (!tokens.length)
                            return ui.notifications.warn(
                                'Selecione ou marque como alvo os tokens que recebem.'
                            );
                        const kind = btn.dataset.nasApply;
                        // H3: o valor vem da flag do card (validada pelo core), nunca do DOM do botão.
                        const card = readDamageCard(message.flags?.[SYSTEM_ID]?.damageCard);
                        const part = card?.[kind];
                        if (!part)
                            return ui.notifications.warn(
                                'Card de dano sem dados válidos: role o dano de novo.'
                            );
                        const group = relayLedgerGroup(kind);
                        for (const token of tokens) {
                            const a = token.actor;
                            if (!a) continue;
                            const targetKey =
                                relayTargetKey({
                                    actorLink: token.document?.actorLink,
                                    actorUuid: a.uuid,
                                    tokenUuid: token.document?.uuid,
                                }) || a.uuid;
                            // Mestre ativo: aplica pelo livro de uso do relay (H2), não sem registro.
                            if (game.user?.isGM && game.users?.activeGM?.isSelf) {
                                await applyCardAsGm({
                                    message,
                                    kind,
                                    group,
                                    targetKey,
                                    actor: a,
                                    part,
                                });
                                continue;
                            }
                            // Outro Mestre (não o ativo) não aplica: o livro de uso é do Mestre ativo. Aplicar daqui marcaria
                            // só o card (que o livro não vê) e o mesmo dano sairia duas vezes (Mestre ativo + este).
                            if (game.user?.isGM) {
                                ui.notifications.warn(
                                    `${a.name}: o Mestre ativo é outro usuário; peça para ele aplicar este card.`
                                );
                                continue;
                            }
                            // O dono do token aplica direto, com ou sem Mestre ativo; a marca fica no card (Aplicar e Metade não
                            // somam). O relay é só para quem não é dono.
                            if (a.isOwner) {
                                await applyCardAsOwner({
                                    message,
                                    group,
                                    targetKey,
                                    actor: a,
                                    kind,
                                    part,
                                });
                                continue;
                            }
                            // Quem não é dono pede ao Mestre: o valor sai da flag do card.
                            requestDamageFromCard({
                                message,
                                kind,
                                targetUuid: token.document?.uuid ?? a.uuid,
                                targetName: a.name,
                            });
                        }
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
                html.querySelectorAll('[data-nas-stabilize-apply]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        if (!game.user.isGM)
                            return ui.notifications.warn(
                                'Só o Mestre aplica a estabilização no personagem de outro jogador.'
                            );
                        const target = fromUuidSync(btn.dataset.nasStabilizeApply);
                        if (!target)
                            return ui.notifications.warn('Alvo da estabilização não encontrado.');
                        btn.disabled = true;
                        await applyStabilizeResult(target, {
                            success: btn.dataset.success === '1',
                            marks: Number(btn.dataset.marks) || 0,
                            prev: Number(btn.dataset.prev) || 0,
                        });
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
                            // Recusa sem dano nem custo: o botão volta. Só o dano rolado e o Sacrifício já pago o prendem.
                            const motivo = await rollFormDamageCard(btn, message);
                            if (motivo && motivo !== 'ja-pago') btn.disabled = false;
                        } catch (err) {
                            btn.disabled = false;
                            throw err;
                        }
                    })
                );
                html.querySelectorAll('[data-nas-supressao-eclipse]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        const actor = fromUuidSync(btn.dataset.nasSupressaoEclipse);
                        if (actor) await aplicarSupressaoEclipse(actor, Number(btn.dataset.level));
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
                                `1d20 + ${sys.derived.attributes.dex} + ${(sys.derived.bonuses.acerto?.total ?? 0) + acertoStatusTotal(actor.statuses)}`,
                                actor,
                                'Espinhos Entrelaçados (vs Esquiva)'
                            );
                            const targets = targetActors();
                            await postCard(
                                actor,
                                `<div class="nas-chat-card"><h3>Espinhos Entrelaçados</h3>
      <p>Acerto <strong>${roll.total}</strong> · o inimigo <strong>não pode usar Bloqueio</strong> (vs Esquiva). Se acertou, aplica <strong>Restrição de Movimentos</strong> (escape: FOR CD ${cd}).</p>
      <div class="nas-chat-buttons"><button type="button" data-nas-veneno="spikes-apply" data-actor="${actor.uuid}"><i class="fa-solid fa-link"></i> Acertou: aplicar Restrição nos alvos</button></div>${treinoEquipado(actor) ? formaTreinoHtml(actor, { acerto: true }) : ''}</div>`
                            );
                            return;
                        }
                        if (kind === 'spikes-apply') {
                            const targets = targetActors();
                            if (!targets.length)
                                return ui.notifications.warn(
                                    'Marque os alvos que receberam a Restrição.'
                                );
                            for (const t of targets)
                                if (t.isOwner)
                                    await t.toggleStatusEffect('restricao', { active: true });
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
                                `1d20 + ${sys.derived.attributes.dex} + ${(sys.derived.bonuses.acerto?.total ?? 0) + acertoStatusTotal(actor.statuses)} + 2`,
                                actor,
                                'Bomba de Gás · acerto (+2 · crítico 18–20)'
                            );
                            const crit = roll.dice[0]?.results?.[0]?.result >= 18;
                            // Dano do nível pelo catálogo (o mesmo dado do Item tipado), com o botão padrão de Dano da Forma.
                            const danoNivel =
                                FORMS.veneno
                                    ?.find((f) => f.id === 'veneno_04')
                                    ?.levels.find((l) => l.level === level)?.damage ?? '';
                            const formulaGas = damageFormula(danoNivel, sys.derived.attributes);
                            const gasDano = formulaGas
                                ? formDamageButtonHtml({
                                      actorUuid: actor.uuid,
                                      formula: formulaGas,
                                      label: `Bomba de Gás (nível ${level})`,
                                      mode: '',
                                  })
                                : '<p class="nas-muted">Sem dano neste nível.</p>';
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
      ${treinoEquipado(actor) ? formaTreinoHtml(actor, { acerto: true }) : gasDano}</div>`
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
                                if (eff.status)
                                    await t.toggleStatusEffect(eff.status, { active: true });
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
                            if (treinoEquipado(actor)) {
                                await postCard(
                                    actor,
                                    `<div class="nas-chat-card"><h3>Estocada Venenosa</h3><p>5 tentativas opostas.</p>${formaTreinoHtml(actor, { acerto: true })}</div>`
                                );
                                return;
                            }
                            const dmg = lungeDamage(5);
                            const roll = await rollToChat(
                                dmg,
                                actor,
                                'Estocada Venenosa · 5 tentativas'
                            );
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
                        if (!actor)
                            return ui.notifications.warn('Ficha do usuário não encontrada.');
                        if (btn.dataset.nasAbility === 'absolute-roll') {
                            if ((await rollAbsolute(actor, btn.dataset.profile)) === false) return;
                            btn.disabled = true;
                            return;
                        }
                        if (btn.dataset.nasAbility === 'corte-antecipado') {
                            if (
                                (await useCorteAntecipado(actor, btn.dataset.mode || undefined)) ===
                                false
                            )
                                return;
                            btn.disabled = true;
                            return;
                        }
                        if (
                            (await useRerollAbility(actor, btn.dataset.nasAbility, btn.dataset)) ===
                            false
                        )
                            return;
                        btn.disabled = true;
                    })
                );
                html.querySelectorAll('[data-nas-weapon]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        const actor = fromUuidSync(btn.dataset.actor);
                        if (!actor)
                            return ui.notifications.warn('Ficha do atacante não encontrada.');
                        // Empty data-item = bare Acerto (no weapon): the damage dialog opens empty.
                        const item = btn.dataset.item ? actor.items.get(btn.dataset.item) : null;
                        if (btn.dataset.item && !item)
                            return ui.notifications.warn(
                                'Arma não encontrada na ficha (removida?).'
                            );
                        if (!actor.isOwner)
                            return ui.notifications.error('Só o dono da ficha rola com esta arma.');
                        if (
                            btn.dataset.nasWeapon === 'second' ||
                            btn.dataset.nasWeapon === 'hammer'
                        ) {
                            const extra =
                                btn.dataset.nasWeapon === 'second'
                                    ? { secondary: true }
                                    : { hammer: true };
                            const opts = ev.shiftKey ? {} : await askAttack(actor, item, extra);
                            if (opts) await attackWithWeapon(actor, item, {
                                ...opts,
                                ...extra,
                                chaveGolpeExtra: message.id ? `${message.id}:${btn.dataset.nasWeapon}` : '',
                            });
                            return;
                        }
                        if (item?.system?.training)
                            return ui.notifications.warn('Arma de treino: sem dano.');
                        const forja = message.flags?.[SYSTEM_ID]?.forjaMetal;
                        await confirmarAcertoForjado(actor, forja?.ativacao, forja?.chave || message.id);
                        await damageFlow(actor, item, {
                            crit: btn.dataset.crit === '1',
                            secondary: btn.dataset.secondary === '1',
                            hammer: btn.dataset.hammer === '1',
                            corteAntecipado: btn.dataset.corte === '1',
                            direct: ev.shiftKey && Boolean(item),
                        });
                    })
                );
                html.querySelectorAll('[data-nas-rito]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        const actor = fromUuidSync(btn.dataset.actor);
                        if (!actor)
                            return ui.notifications.warn('Ficha do duelista não encontrada.');
                        const kind = btn.dataset.nasRito;
                        const messageMode = btn.dataset.mode || undefined;
                        if (kind === 'zerar') {
                            return zerarRitoDuelo(actor, { combat: game.combat, messageMode });
                        }
                        if (kind === 'marcar') {
                            // Golpe ou Forma: a Marca passa pelas regras do Rito (teto por rodada, uma por Ação, duelo encerrado).
                            const rito = descritorDeCategoria(btn.dataset.categoria || 'ofensiva_um_acerto', {
                                pontuaPorUso: true,
                                permiteCriticoExtra: btn.dataset.critExtra !== '0',
                            });
                            const pontuado = await pontuarUsoRito(actor, {
                                rito,
                                crit: btn.dataset.crit === '1',
                                acaoId: btn.dataset.acao ?? '',
                                combat: game.combat,
                                messageMode,
                                origem: btn.dataset.unico ? 'Uso de Forma' : 'Golpe de arma de treino',
                            });
                            // Cartão de Forma: uma Marca por uso (Rito L65); o botão só trava se a Marca foi concedida.
                            if (btn.dataset.unico && pontuado) btn.disabled = true;
                        }
                    })
                );
                html.querySelectorAll('[data-nas-duelo]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        const ator = fromUuidSync(btn.dataset.actor);
                        if (!ator) return ui.notifications.warn('Ficha do duelista não encontrada.');
                        await acionarDueloRito(btn.dataset.nasDuelo, {
                            ator,
                            ds: btn.dataset,
                            alvo: targetActors()[0] ?? null,
                            combat: game.combat,
                            messageMode: btn.dataset.mode || undefined,
                        });
                    })
                );
            },
            { app: 'hook:renderChatMessageHTML' }
        )
    );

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
    Hooks.on(
        'combatStart',
        guard(
            async (combat) => {
                if (!isWriter()) return;
                for (const a of slayers(combat)) {
                    await a.update({
                        'system.resources.folego.value': a.system.resources.folego.max ?? 0,
                        'system.actions': resetActions,
                        'system.death.falls': 0,
                        'system.death.determinationUsed': false,
                        'system.rest.done': false,
                        'system.luaPenalidadeDex': 0,
                        // Respiração da Recuperação: uma tentativa e um sucesso por combate (L19, L71, L73); o contador de
                        // desconto da Concentração é por rodada (L110), então zera com o combate.
                        'system.suporte.recuperacao.tentouCombate': false,
                        'system.suporte.recuperacao.sucessoCombate': false,
                        'system.suporte.concentracao.ativa': false,
                        'system.suporte.concentracao.inicioRodada': 0,
                        'system.suporte.concentracao.fdv': 0,
                        'system.suporte.concentracao.descontoRodada': 0,
                        ...resetAbilityUses(),
                    });
                    await limparSuporteMarcado(a);
                    if (
                        typeof a.setFlag === 'function' &&
                        a.getFlag?.(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate')?.length
                    )
                        await a.setFlag(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate', []);
                }
            },
            { app: 'hook:combatStart' }
        )
    );

    // Supressão de Kekkijutsu criada sem a variante (Token HUD, ficha ou macro): pergunta a duração antes. Este cliente, o
    // que criou, cancela esta criação (o retorno do hook é síncrono) e recria com a flag pelo criarSupressao.
    Hooks.on(
        'preCreateActiveEffect',
        guard(
            (effect, data, _options, userId) => {
                if (userId !== game.user?.id) return undefined;
                const statuses = [...(data?.statuses ?? [])];
                if (!statuses.includes(SUPRESSAO_KEKKIJUTSU)) return undefined;
                if (Object.hasOwn(data?.flags?.[SYSTEM_ID] ?? {}, 'supressaoDuracao'))
                    return undefined;
                const actor = effect.parent;
                if (!actor) return undefined;
                aplicarSupressaoComDuracao(actor).catch((error) =>
                    reportError(error, { app: 'combat-actions', action: 'supressao-duracao' })
                );
                return false;
            },
            { app: 'hook:preCreateActiveEffect' }
        )
    );
    // Status com duração em turnos (STATUS_TURNS) ganha o contador do seu tipo ao ser aplicado, por qualquer caminho
    // (HUD, macro ou regra). Reaplicar reinicia o contador, sem somar (Diminuição de Defesas não soma consigo).
    Hooks.on(
        'createActiveEffect',
        guard(
            async (effect) => {
                if (!isWriter()) return;
                // Token não vinculado: o efeito é do ator sintético; o contador vive no ator do mundo.
                const parent = effect.parent;
                const actor = parent?.isToken ? (game.actors.get(parent.id) ?? parent) : parent;
                if (!actor?.system?.statusTimers) return;
                const updates = {};
                for (const id of effect.statuses ?? []) {
                    // Supressão de Kekkijutsu: padrão 0 (sai no próximo fim de turno de combate); Eclipse pela flag do efeito.
                    if (id === SUPRESSAO_KEKKIJUTSU)
                        updates[`system.statusTimers.${id}`] = duracaoSupressaoKekkijutsu(
                            effect.getFlag?.(SYSTEM_ID, 'supressaoDuracao')
                        );
                    else if (STATUS_TURNS[id])
                        updates[`system.statusTimers.${id}`] = STATUS_TURNS[id];
                }
                if (Object.keys(updates).length) await actor.update(updates);
            },
            { app: 'hook:createActiveEffect' }
        )
    );

    // Concentração Total (L128): o PDR chegando a 0 encerra a técnica de imediato. Um hook de atualização do ator cobre
    // todo gasto (Forma, custo, GM), em vez de cada caminho de gasto. Só o GM ativo escreve.
    Hooks.on(
        'updateActor',
        guard(
            async (actor, changes) => {
                if (!isWriter()) return;
                if (actor.type !== 'slayer' || !suporteDe(actor).concentracao?.ativa) return;
                if (changes?.system?.resources?.pdr?.value === undefined) return;
                if (Number(actor.system.resources.pdr.value) > 0) return;
                await encerrarConcentracao(actor, 'esgotamento');
            },
            { app: 'hook:updateActor:concentracao' }
        )
    );
    // Ofegante de outra fonte (L104): encerra a Concentração. O Ofegante que a própria Concentração deixa entra depois do
    // encerramento (ativa já é falsa), então não há reentrada.
    Hooks.on(
        'createActiveEffect',
        guard(
            async (effect) => {
                if (!isWriter()) return;
                const actor = effect.parent;
                if (actor?.type !== 'slayer' || !suporteDe(actor).concentracao?.ativa) return;
                if (![...(effect.statuses ?? [])].includes('ofegante')) return;
                await encerrarConcentracao(actor, 'ofegante');
            },
            { app: 'hook:createActiveEffect:ofegante' }
        )
    );

    // Start of a combatant's turn (forward only): death test and wake-penalty cleanup BEFORE actions reset and +1 Fôlego.
    Hooks.on(
        'combatTurnChange',
        guard(
            async (combat, prior, current) => {
                if (!isWriter()) return;
                const forward =
                    current.round > prior.round ||
                    (current.round === prior.round && current.turn > prior.turn);
                // Oni: o fim do turno anterior limpa a marca de dano desde o último turno; o início do turno regenera e corre o
                // dano por turno. Vem antes do guard de rodada: o Oni que abre o combate também começa com regeneração.
                if (forward) {
                    const priorActor = (
                        combat.combatants?.get?.(prior.combatantId) ?? combat.turns?.[prior.turn]
                    )?.actor;
                    // Rito (L67, L56, L78–L79): Brecha do usuário que acabou o turno; Guarda técnica declarada por quem começa
                    // o turno; e, ao virar a rodada, o limite de 5 rodadas do duelo de treino. Só o Mestre escreve.
                    if (priorActor) {
                        const usuarioRito = priorActor.isToken
                            ? (game.actors?.get?.(priorActor.id) ?? priorActor)
                            : priorActor;
                        await tickBrechaRito(usuarioRito, combat);
                    }
                    if (combat.round > prior.round) await avaliarFimDeRodadaRito(combat, prior);
                    const inicioRito = combat.combatant?.actor;
                    if (inicioRito) await expirarGuardaRito(inicioRito.isToken ? (game.actors?.get?.(inicioRito.id) ?? inicioRito) : inicioRito);
                    // Duração que termina no fim do turno do afetado (Desorientado, Status:328), para qualquer tipo de ficha.
                    if (priorActor)
                        await expireStatuses(priorActor, expiringAtTurnEnd(priorActor.statuses));
                    // Contadores de duração (Diminuição de Defesas 2 turnos; Supressão de Kekkijutsu até o fim do turno): −1 por turno.
                    if (priorActor) await tickStatusTimers(priorActor);
                    // Supressão de Kekkijutsu padrão: o fim de qualquer turno de combate encerra a que foi aplicada nele.
                    for (const ator of atoresDoCombate(combat)) await expirarSupressaoPadrao(ator);
                    if (priorActor?.type === 'oni') await oniTurnEnd(priorActor);
                    // Remoção no início do próprio turno (Desequilibrado, Distraído, Desnorteado), também para o Oni.
                    const current = combat.combatant?.actor;
                    if (current)
                        await expireStatuses(current, expiringAtTurnStart(current.statuses));
                    // Respirações de Suporte: Ofegante do fim da Concentração, Fadiga suspensa e duração por rodada (L63, L102, L130).
                    if (current?.type === 'slayer') await suporteInicioDeTurno(current, combat);
                    if (current?.type === 'oni') return oniTurnStart(current);
                }
                // Combat start (prior round 0) is handled by combatStart; running both races the Fôlego refill.
                if (!(prior?.round >= 1)) return;
                if (!forward) return;
                const a = combat.combatant?.actor;
                if (a?.type !== 'slayer') return;
                // §8: acordar de 0 PDV deixa Desequilibrado + sem Reação até o início do próximo turno (a Reação reseta junto das ações).
                if (a.system.death?.wakePenalty) {
                    await a.update({ 'system.death.wakePenalty': false });
                    if (a.statuses.has('desequilibrado'))
                        await a.toggleStatusEffect('desequilibrado', { active: false });
                }
                // Névoa · Véu Nebuloso dura até o início do próximo turno; Marca · Reflexo Marcado reseta por rodada.
                const turnCleanup = {};
                const forja = a.system.passives?.forjaMetal;
                if (forja?.turnos > 0 && forja.combate === combat.id)
                    turnCleanup['system.passives.forjaMetal.turnos'] = forja.turnos - 1;
                const curStates = a.system.breathingStates ?? [];
                if (curStates.includes('veu-nebuloso')) {
                    turnCleanup['system.breathingStates'] = curStates.filter(
                        (s) => s !== 'veu-nebuloso'
                    );
                }
                if (a.system.marca?.reflexUsedThisRound) {
                    turnCleanup['system.marca.reflexUsedThisRound'] = false;
                }
                if (Object.keys(turnCleanup).length) await a.update(turnCleanup);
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
                    await a.update({
                        'system.passives.formRd': tickFormRd(a.system.passives.formRd),
                    });
                // Recuperação "ao concluir" e manutenção por turno (Nostalgia L132-L142; Névoa Espectral L527): antes dos danos
                // contínuos, porque a meditação já concluiu e o dano do início do turno não a cancela.
                await aplicarRecuperacaoPendente(a);
                await cobrarManutencoesDoTurno(a);
                // Dano contínuo no INÍCIO do turno: Sangramento/Hemorragia/Envenenamento/Corroído/Em Chamas.
                await applyTicks(a);
                // Chamas · Fogo Fátuo 60: the weapon burns its wielder, 2 Concussão per turn.
                const burn = flameTierOf(a, equippedWeapon(a))?.selfDamage ?? 0;
                if (burn) {
                    // Dano próprio da arma no usuário: não é ataque recebido (sem Vulnerável, sem corroer RD).
                    await applyToActor(a, burn, false, ['concussao'], { tick: true });
                    await postCard(
                        a,
                        `<p><strong>${esc(a.name)}</strong>: Fogo Fátuo no máximo, a arma causa ${burn} de dano Concussivo no usuário.</p>`
                    );
                }
            },
            { app: 'hook:combatTurnChange' }
        )
    );

    // Out of combat Fôlego returns to maximum; Pedra's Quebra and Chamas' Fogo Fátuo end with the combat.
    Hooks.on(
        'deleteCombat',
        guard(
            async (combat) => {
                if (!isWriter()) return;
                // Estados de combate acabam com ele, para Caçador e Oni: Encorajado (Status:483) e Desorientado (Status:328).
                // Desequilibrado, Distraído e Desnorteado são posturas de combate: não ficam presos depois do combate.
                const fimDeCombate = [
                    'desorientado',
                    'desequilibrado',
                    'distraido',
                    'desnorteado',
                    'encorajado',
                ];
                for (const a of combat.combatants.map((c) => c.actor).filter(Boolean)) {
                    await expireStatuses(a, fimDeCombate);
                    // Chamas · Brasas Ardentes: zera ao término do combate (para Caçador e Oni).
                    const clearHeat = {};
                    if (a.system?.passives?.flameHeat) clearHeat['system.passives.flameHeat'] = 0;
                    if (a.getFlag?.(SYSTEM_ID, 'flameHeat') || a.flags?.[SYSTEM_ID]?.flameHeat)
                        clearHeat[`flags.${SYSTEM_ID}.flameHeat`] = 0;
                    if (
                        a.getFlag?.(SYSTEM_ID, 'flameHeatSource') ||
                        a.flags?.[SYSTEM_ID]?.flameHeatSource
                    )
                        clearHeat[`flags.${SYSTEM_ID}.flameHeatSource`] = null;
                    if (Object.keys(clearHeat).length) await a.update(clearHeat);
                }
                for (const a of slayers(combat)) {
                    await a.update({
                        'system.resources.folego.value': a.system.resources.folego.max ?? 0,
                        'system.actions': resetActions,
                        'system.death.falls': 0,
                        'system.death.determinationUsed': false,
                        'system.breathingResources': clearBreathingResourcesOnCombatEnd(
                            a.system.breathingResources
                        ),
                        'system.breathingStates': [],
                        'system.passives.forjaMetal': novaForja(),
                        'system.passives.forjaFinalMetal': '',
                        // Congelar (Neve): os acúmulos saem com o combate. A fonte (Respiração da Neve.md L46-60; Tipos de Status.md
                        // L524-527) não diz se persistem depois; decisão do coordenador, registrada no relatório. O espelho em
                        // breathingResources.congelar já sai por clearBreathingResourcesOnCombatEnd.
                        'system.passives.freeze': 0,
                        'system.luaPenalidadeDex': 0,
                        // Concentração Total termina com o combate, sem Exaustão nem Ofegante (a fonte não diz; regra mínima
                        // registrada no relatório). O Ofegante marcado, a Fadiga suspensa e o veneno ignorado saem com o combate.
                        'system.suporte.concentracao.ativa': false,
                        'system.suporte.concentracao.inicioRodada': 0,
                        'system.suporte.concentracao.fdv': 0,
                        'system.suporte.concentracao.descontoRodada': 0,
                        'system.suporte.recuperacao.tentouCombate': false,
                        'system.suporte.recuperacao.sucessoCombate': false,
                        ...resetAbilityUses(),
                        ...resetMarcaCombatUses(),
                    });
                    await limparSuporteMarcado(a);
                    const usadasLua = a.getFlag?.(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate');
                    if (Array.isArray(usadasLua) && usadasLua.length) {
                        const penLua = penalidadeFormasHumanasLua(usadasLua, {
                            corrompido: ehExterminadorCorrompido(a),
                        });
                        if (penLua.aplica && penLua.exaustao > 0) {
                            await applyExhaustion(a, penLua.exaustao);
                            await postCard(
                                a,
                                `<div class="nas-chat-card"><h3>Respiração da Lua · Desgaste</h3><p>Usou ${penLua.distintas} Formas Humanas diferentes no combate: +${penLua.exaustao} Ponto de Exaustão ao final do confronto.</p></div>`
                            );
                        }
                        if (typeof a.setFlag === 'function')
                            await a.setFlag(PERGAMINHO_FLAG_SCOPE, 'luaFormasHumanasCombate', []);
                    }
                    // Buffs de Forma contados em turnos acabam com o combate que os contou (usados fora dele não têm relógio).
                    if ((a.system.reminders ?? []).some((r) => r.turns > 0))
                        await a.update({
                            'system.reminders': dropTimedReminders(a.system.reminders),
                        });
                    if (a.system.passives?.formRd?.turns > 0)
                        await a.update({
                            'system.passives.formRd': {
                                amount: 0,
                                turns: 0,
                                types: [],
                                source: '',
                            },
                        });
                    // §7: Estabilizado vale só no combate; some quando ele acaba.
                    if (a.statuses.has('estabilizado'))
                        await a.toggleStatusEffect('estabilizado', { active: false });
                    const broken = a.items
                        .filter(
                            (i) =>
                                i.type === 'weapon' &&
                                (i.system.stoneBreak > 0 || i.system.heat > 0)
                        )
                        .map((i) => ({ _id: i.id, 'system.stoneBreak': 0, 'system.heat': 0 }));
                    if (broken.length) await a.updateEmbeddedDocuments('Item', broken);
                }
            },
            { app: 'hook:deleteCombat' }
        )
    );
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
    // O espelho em breathingResources.congelar zera junto: buildExecContext pega o máximo entre os dois, e um espelho
    // antigo ressuscitaria o acúmulo gasto (Congelar).
    await actor.update({
        'system.passives.freeze': 0,
        'system.breathingResources.congelar': 0,
        'system.actions.unica': true,
    });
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
