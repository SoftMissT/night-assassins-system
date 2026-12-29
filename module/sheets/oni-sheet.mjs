/**
 * Oni sheet: abas no padrão da ficha Slayer (makeTabs, changeTab sem re-render). Rules live in `core/oni.mjs`,
 * `core/status-ticks.mjs` and `data/oni.mjs`; this class prepares the view and runs the actions.
 * Structure (nível, origem, especialização, atributos, artes) starts locked. The lock belongs to this sheet
 * instance and is never written to the actor.
 */
import {
    ONI_MAX_LEVEL,
    ONI_ORIGINS,
    ONI_SPECIALIZATIONS,
    kekkijutsuRoll,
    oniPendingPdvLevels,
    oniRegenerationBlock,
    signedBonus,
} from '../core/oni.mjs';
import { rollPendingOniPdv } from '../apps/oni-pdv-auto.mjs';
import { oniLevelDown } from '../apps/level-down.mjs';
import { oniLevelUpPlan } from '../core/oni-levels.mjs';
import { MINION_MAX_LEVEL, isMinionOni } from '../core/oni-creation.mjs';
import { resetCharacter } from '../apps/character-reset.mjs';
import { SKILLS } from '../core/skills.mjs';
import {
    oniFeature,
    originAbilityCost,
    originEntry,
    regenerationDice,
    specializationGrades,
    unarmedAt,
} from '../core/oni-catalog.mjs';
import {
    ONI_ABILITIES,
    abilityCd,
    canUseAbility,
    legendaryPerRound,
    resetAbilityUses,
} from '../core/oni-abilities.mjs';
import {
    BLOOD_SOURCES,
    COMPULSIONS,
    METAMORPHOSIS_PATHS,
    RITUAL_TESTS,
    STABILITY,
    applyRitualTest,
    metamorphosisCd,
    ritualCharacterLevel,
    ritualOutcome,
    ritualTestResult,
    ritualTestsDone,
} from '../core/metamorphosis.mjs';
import { healingReceived, statusModifiers } from '../core/status-rules.mjs';
import { KekkijutsuCreator } from '../apps/kekkijutsu-creator.mjs';
import { OniCreationApp } from '../apps/oni-creation.mjs';
import {
    askRoll,
    blockedByDeath,
    rollCheck,
    rollDamage,
    rollInitiativeProposal,
} from '../apps/combat-actions.mjs';
import { postCard, rollToChat, nasDialog, nasConfirm } from '../apps/rolls.mjs';
import { addTick, isTickStatus, solarLockTurn, TICK_STATUSES } from '../core/status-ticks.mjs';
import { damageTerm, naturalResult } from '../core/checks.mjs';
import { effectHtml } from '../core/effect-text.mjs';
import { DAMAGE_TYPES, normalizeDamageType } from '../core/damage.mjs';
import { animateBars, makeTabs, maximizeSheet, minimizeSheet } from './sheet-ui.mjs';
import { restoreScrollPositions, saveScrollPositions } from './slayer-sheet.mjs';
import { openIdentityConfigDialog, toggleIdentityMode } from '../apps/identity-toggle.mjs';
import { IDENTITY_MODES, normalizeIdentityMode } from '../core/identity.mjs';
import { guardActions } from '../apps/error-log.mjs';
const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
const ATTRIBUTES = [
    {
        id: 'vit',
        name: 'VIT',
        full: 'Vitalidade',
        color: '#e05663',
    },
    {
        id: 'dex',
        name: 'DEX',
        full: 'Destreza',
        color: '#54b9e8',
    },
    {
        id: 'for',
        name: 'FOR',
        full: 'Força',
        color: '#e09a52',
    },
    {
        id: 'car',
        name: 'CAR',
        full: 'Carisma',
        color: '#b48be8',
    },
    {
        id: 'fdv',
        name: 'FDV',
        full: 'Força de Vontade',
        color: '#79c98a',
    },
    {
        id: 'int',
        name: 'INT',
        full: 'Inteligência',
        color: '#d9c16a',
    },
    {
        id: 'sab',
        name: 'SAB',
        full: 'Sabedoria',
        color: '#d4d0c8',
    },
];
/** Abas da ficha do Oni, na ordem do mock 08. Nomes são chaves de lang, traduzidas em _prepareContext. */
const NAV = Object.freeze([
    {
        id: 'oni',
        icon: 'fa-user',
        name: 'NA.Oni.Nav.oni',
        subtitle: 'NA.Oni.Nav.oniSub',
    },
    {
        id: 'kekkijutsu',
        icon: 'fa-droplet',
        name: 'NA.Oni.Nav.kekkijutsu',
        subtitle: 'NA.Oni.Nav.kekkijutsuSub',
    },
    {
        id: 'combate',
        icon: 'fa-khanda',
        name: 'NA.Oni.Nav.combate',
        subtitle: 'NA.Oni.Nav.combateSub',
    },
    {
        id: 'testes',
        icon: 'fa-dice-d20',
        name: 'NA.Oni.Nav.testes',
        subtitle: 'NA.Oni.Nav.testesSub',
    },
    {
        id: 'estados',
        icon: 'fa-star-of-life',
        name: 'NA.Oni.Nav.estados',
        subtitle: 'NA.Oni.Nav.estadosSub',
    },
    {
        id: 'metamorfose',
        icon: 'fa-moon',
        name: 'NA.Oni.Nav.metamorfose',
        subtitle: 'NA.Oni.Nav.metamorfoseSub',
    },
    {
        id: 'diario',
        icon: 'fa-book-open',
        name: 'NA.Oni.Nav.diario',
        subtitle: 'NA.Oni.Nav.diarioSub',
    },
    {
        id: 'ajustes',
        icon: 'fa-gear',
        name: 'NA.Oni.Nav.ajustes',
        subtitle: 'NA.Oni.Nav.ajustesSub',
    },
]);
/** Listas de defesa por tipo de dano, editáveis só pelo Mestre (mesma regra da Slayer). */
const DEFENSE_LISTS = Object.freeze(['resistances', 'vulnerabilities']);
const pct = (value, max) => (max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0);
const esc = (t) =>
    String(t ?? '').replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c]
    );
/** Opções das Ações Lendárias liberadas (I; com 17+ também II; com 19+ também III), em HTML da fonte. */
function legendaryHtml(max) {
    const tiers = ['', 'Ação Lendária I', 'Ação Lendária II', 'Ação Lendária III'];
    const parts = [];
    for (let n = 1; n <= max; n++) {
        const f = oniFeature(tiers[n]);
        if (f) parts.push(`### ${f.name}\n\n${f.text}`);
    }
    return parts.length ? effectHtml(parts.join('\n\n')) : '';
}
/** Soma com sinal para uma fórmula: `1d20 + 3`, `1d20 - 1`. */
const signed = (n) => (n < 0 ? ` - ${-n}` : ` + ${n}`);
/** Card de chat de habilidade/arte: título, linha de custo e texto (escapado por effectHtml). */
const card = (title, meta, bodyHtml = '') =>
    `<div class="nas-chat-card oni-card"><h3>${esc(title)}</h3><p class="nas-muted">${esc(meta)}</p>${bodyHtml}</div>`;
/** Pre-roll dialog and d20 test, as in the Slayer sheet; Shift-click rolls straight away. */
async function rollOni(sheet, event, opts) {
    const actor = sheet.document;
    const choice = event?.shiftKey
        ? {
              mode: 'normal',
              manual: '',
          }
        : await askRoll(actor, {
              ...opts,
              mode: 'normal',
          });
    if (!choice) return;
    await rollCheck(actor, {
        ...opts,
        ...choice,
    });
}
export class OniSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
    tabGroups = {
        primary: 'oni',
    };
    // Trava da estrutura: fica na instância da ficha. Abrir a ficha de novo volta ao travado.
    _unlocked = false;
    static DEFAULT_OPTIONS = {
        classes: ['oni-sheet'],
        // Mesma janela padrão da ficha do Caçador (798×928).
        position: {
            width: 798,
            height: 928,
        },
        window: {
            resizable: true,
        },
        form: {
            submitOnChange: true,
            closeOnSubmit: false,
        },
        actions: guardActions(
            {
                nav: this._onNav,
                toggleLock: this._onToggleLock,
                levelUp: this._onLevelUp,
                levelDown: this._onLevelDown,
                resetCharacter: this._onResetCharacter,
                attribute: this._onAttribute,
                combatRoll: this._onCombatRoll,
                defenseRoll: this._onDefenseRoll,
                initiative: this._onInitiative,
                skill: this._onSkill,
                rollPendingPdv: this._onRollPendingPdv,
                unarmedDamage: this._onUnarmedDamage,
                useOriginAbility: this._onUseOriginAbility,
                regeneration: this._onRegeneration,
                metamorphosisTest: this._onMetamorphosisTest,
                metamorphosisStability: this._onMetamorphosisStability,
                metamorphosisReset: this._onMetamorphosisReset,
                openCreation: this._onOpenCreation,
                useAbility: this._onUseAbility,
                useLegendary: this._onUseLegendary,
                newRound: this._onNewRound,
                newCombat: this._onNewCombat,
                kekkijutsuDamage: this._onKekkijutsuDamage,
                useKekkijutsu: this._onUseKekkijutsu,
                removeKekkijutsu: this._onRemoveKekkijutsu,
                createKekkijutsu: this._onCreateKekkijutsu,
                addTick: this._onAddTick,
                removeTick: this._onRemoveTick,
                addDefense: this._onAddDefense,
                removeDefense: this._onRemoveDefense,
                toggleIdentity: this._onToggleIdentity,
                configureIdentity: this._onConfigureIdentity,
            },
            'OniSheet'
        ),
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/actor/oni-sheet.hbs',
            scrollable: ['.nas-tab', '.nas-identity', '.nas-forms-wrap'],
        },
    };
    /** Estrutura editável só com a ficha editável e destravada nesta instância. */
    _canEditStructure() {
        return this.isEditable && this._unlocked;
    }
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const actor = this.document;
        const data = actor.system;
        const d = data.derived;
        const structureEditable = this._canEditStructure();
        const attributes = ATTRIBUTES.map((a) => ({
            ...a,
            value: data.attributes[a.id],
            total: d.attributes[a.id],
        }));
        const origins = Object.entries(ONI_ORIGINS).map(([id, o]) => ({
            id,
            name: o.name,
            selected: id === data.originId,
        }));
        const isCorrupted = data.originId === 'exterminador_corrompido';
        const specializations = ONI_SPECIALIZATIONS.map((s) => ({
            ...s,
            selected: s.id === data.specializationId,
        }));
        // Níveis sem PDV rolado (pendentes): só eles aparecem na ficha, com o botão "Rolar PDV pendente" (Minion não rola PDV).
        const isMinion = isMinionOni(actor);
        const maxLevel = isMinion ? MINION_MAX_LEVEL : ONI_MAX_LEVEL;
        const pdvPending = isMinion ? [] : oniPendingPdvLevels(1, Number(data.level) || 1, data.pdvRolls);
        const pdvPendingLead = pdvPending.length === 1 ? 'no nível' : 'nos níveis';
        // Faixa de rolagens de combate, na ordem da Slayer (Acerto, Bloqueio, Esquiva, Iniciativa). O Acerto do Oni
        // é FOR ou DEX à escolha do jogador (regra do Oni), então a célula tem os dois botões.
        // Acerto do Oni = bônus do canal + status do Acerto (o mesmo total que a rolagem de Acerto usa).
        const acertoAdj =
            (d.bonuses?.acerto?.total ?? 0) +
            statusModifiers(actor.statuses, {
                channel: 'acerto',
                melee: null,
            }).total;
        const esquivaAdj = d.bonuses?.esquiva?.total ?? 0;
        const bloqueioAdj = d.bonuses?.bloqueio?.total ?? 0;
        const readonly = !this.isEditable;
        const acertoHint = (attr) =>
            `${attr.name} ${d.attributes[attr.id]}${acertoAdj ? ` · Ajuste de Acerto ${signedBonus(acertoAdj)}` : ''}`;
        const combatBand = [
            {
                split: true,
                label: 'Acerto',
                icon: 'fa-crosshairs',
                options: ['for', 'dex'].map((id) => {
                    const attr = ATTRIBUTES.find((a) => a.id === id);
                    return {
                        name: attr.name,
                        attribute: id,
                        full: attr.full,
                        value: signedBonus(d.attributes[id] + acertoAdj),
                        hint: acertoHint(attr),
                        disabled: readonly,
                    };
                }),
            },
            {
                label: 'Bloqueio',
                icon: 'fa-shield-halved',
                action: 'defenseRoll',
                channel: 'bloqueio',
                value: signedBonus(d.attributes.for + bloqueioAdj),
                hint: `FOR ${d.attributes.for}${bloqueioAdj ? ` · Bloqueio ${signedBonus(bloqueioAdj)}` : ''}`,
                disabled: readonly,
            },
            {
                label: 'Esquiva',
                icon: 'fa-person-running',
                action: 'defenseRoll',
                channel: 'esquiva',
                value: signedBonus(d.attributes.dex + esquivaAdj),
                hint: `DEX ${d.attributes.dex}${esquivaAdj ? ` · Esquiva ${signedBonus(esquivaAdj)}` : ''}`,
                disabled: readonly,
            },
            {
                label: 'Iniciativa',
                icon: 'fa-angles-up',
                action: 'initiative',
                value: signedBonus(d.attributes.dex),
                hint: `Proposta de mesa: 1d20 + DEX ${d.attributes.dex}`,
                disabled: readonly,
            },
        ];
        // Perícias: mesma lista da Slayer (regra de mesa, 1d20 + atributo).
        const skills = SKILLS.map((s) => ({
            ...s,
            attrLabel: ATTRIBUTES.find((a) => a.id === s.attr)?.name ?? s.attr,
            color: ATTRIBUTES.find((a) => a.id === s.attr)?.color,
            value: d.attributes[s.attr],
            valueText: signedBonus(d.attributes[s.attr]),
        }));
        const originEntryData = originEntry(data.originId);
        const origin = originEntryData
            ? {
                  name: originEntryData.name,
                  passiveName: originEntryData.passive.name,
                  passiveHtml: effectHtml(originEntryData.passive.text),
                  abilityName: originEntryData.ability.name,
                  abilityHtml: effectHtml(originEntryData.ability.text),
                  abilityAction: originEntryData.ability.action ?? '',
                  abilityCost: originEntryData.ability.cost ?? '',
                  abilityCostPdk: originAbilityCost(originEntryData),
                  abilityFields: Object.entries(originEntryData.ability.fields ?? {}).map(
                      ([label, value]) => ({
                          label,
                          value,
                      })
                  ),
              }
            : null;
        const gradeView = specializationGrades(data.specializationId, data.level);
        const specialization = gradeView
            ? {
                  name: gradeView.name,
                  function: gradeView.function,
                  attributes: gradeView.attributes,
                  grades: gradeView.grades.map((g) => ({
                      ...g,
                      html: effectHtml(g.text),
                  })),
              }
            : null;
        const unarmedRow = unarmedAt(data.level);
        const regenDice = regenerationDice(data.level);
        // G: só a Origem Comum (automática, +2 PDV por turno) tem regeneração numérica; as outras 19 origens ficam manual.
        const regenManual = data.originId !== 'oni_comum';
        const regeneration = {
            dice: regenDice ?? '',
            manual: regenManual,
            available: regenDice !== null && !regenManual,
            // Motivo do bloqueio (fonte), ou vazio quando a Regeneração Oni pode rolar.
            blocked:
                oniRegenerationBlock({
                    statuses: actor.statuses,
                    exhaustion: data.death.exhaustion,
                    solarLock: data.death.solarLock,
                    hitSinceTurn: data.death.hitSinceTurn,
                }) ?? '',
        };
        const meta = data.metamorphosis ?? {};
        const metaTests = ritualTestsDone(meta);
        const metaSuccesses = Number(meta.successes) || 0;
        // CD pelo nível do personagem (fonte §4): nível na queda, ou o nível do Oni sem queda gravada (pendência).
        const ritualLevel = ritualCharacterLevel({
            level: data.level,
            fallLevel: data.fallLevel,
        });
        // Habilidades com custo em PDK e uso limitado (fonte: features do catálogo, pelo nome).
        const usesNow = [...(data.abilityUses ?? [])];
        const abilities = ONI_ABILITIES.map((a) => {
            const check = canUseAbility(a, {
                level: data.level,
                pdk: data.resources.pdk.value,
                uses: usesNow,
            });
            const feature = oniFeature(a.name);
            const cd = abilityCd(a, d.attributes);
            let testLine = '';
            if (a.test?.who === 'oni') testLine = `Teste do Oni: 1d20 + FDV contra CD ${cd}`;
            else if (a.test) testLine = `Alvo faz teste de FDV, CD ${cd}`;
            return {
                id: a.id,
                name: a.name,
                level: a.level,
                cost: a.cost,
                limitLabel:
                    a.limit === 'rodada'
                        ? '1 vez por rodada'
                        : a.limit === 'combate'
                          ? '1 vez por combate'
                          : 'sem limite na fonte',
                testLine,
                html: feature ? effectHtml(feature.text) : '',
                usable: check.ok && this.isEditable,
                reason: check.reason,
                used: usesNow.includes(a.id),
                unlocked: (Number(data.level) || 0) >= a.level,
            };
        });
        const legendaryMax = legendaryPerRound(data.level);
        const legendarySpent = Number(data.legendarySpent) || 0;
        const legendary = {
            max: legendaryMax,
            spent: legendarySpent,
            left: Math.max(0, legendaryMax - legendarySpent),
            html: legendaryHtml(legendaryMax),
        };
        const metamorphosis = {
            cd: metamorphosisCd(ritualLevel.level, meta.bloodSource),
            cdLevelSource: ritualLevel.source,
            tests: metaTests,
            testsLeft: Math.max(0, RITUAL_TESTS - metaTests),
            successes: metaSuccesses,
            failures: Number(meta.failures) || 0,
            outcome: metaTests >= RITUAL_TESTS ? ritualOutcome(metaSuccesses) : null,
            bloodSources: BLOOD_SOURCES.map((s) => ({
                ...s,
                selected: s.id === (meta.bloodSource || 'comum'),
            })),
            paths: METAMORPHOSIS_PATHS,
            stability: STABILITY,
            compulsions: COMPULSIONS,
        };
        // Kekkijutsu são Itens (tipo `kekkijutsu`). O array antigo `system.kekkijutsu` só conta para o aviso de migração.
        const kekkijutsu = actor.items
            .filter((i) => i.type === 'kekkijutsu')
            .map((item) => {
                const k = item.system;
                const roll = kekkijutsuRoll(
                    k.damage,
                    d.attributes,
                    d.bonuses?.danoFixo?.total ?? 0
                );
                return {
                    id: item.id,
                    name: item.name,
                    rank: k.rank,
                    cost: k.cost,
                    action: k.action,
                    damage: k.damage,
                    effect: effectHtml(k.effect || k.detail),
                    rollable: !roll.error,
                    damageNote: roll.error ?? '',
                };
            });
        const legacyKekkijutsu = (data.kekkijutsu ?? []).length;
        const ticks = (data.ticks ?? []).map((t, index) => ({
            ...t,
            index,
            label: TICK_STATUSES[t.id]?.label ?? t.id,
            // Duração aberta (null): dura até o status sair, sem contagem de turnos.
            turnsText: t.turns === null ? 'até o status sair' : `${t.turns} turno(s)`,
        }));
        const tickOptions = Object.entries(TICK_STATUSES).map(([id, t]) => ({
            id,
            label: t.label,
        }));
        const damageTypes = Object.entries(DAMAGE_TYPES).map(([id, label]) => ({
            id,
            label,
        }));
        const defenseList = (key) =>
            (data[key] ?? []).map((id) => ({
                id,
                label: DAMAGE_TYPES[id] ?? id,
            }));
        const navItems = NAV.map((n) => ({
            id: n.id,
            icon: n.icon,
            name: game.i18n.localize(n.name),
            subtitle: game.i18n.localize(n.subtitle),
        }));
        return {
            ...context,
            ...makeTabs(navItems, this.tabGroups.primary ?? 'oni'),
            actor,
            system: data,
            d,
            identityMode: normalizeIdentityMode(data.identity?.mode),
            identityIsCivil: normalizeIdentityMode(data.identity?.mode) === IDENTITY_MODES.CIVILIAN,
            attributes,
            origins,
            specializations,
            isCorrupted,
            pdvPending,
            pdvPendingLead,
            combatBand,
            skills,
            origin,
            specialization,
            unarmed: unarmedRow,
            regeneration,
            metamorphosis,
            abilities,
            legendary,
            kekkijutsu,
            legacyKekkijutsu,
            ticks,
            tickOptions,
            damageTypes,
            resistances: defenseList('resistances'),
            vulnerabilities: defenseList('vulnerabilities'),
            pctPdv: pct(data.resources.pdv.value, data.resources.pdv.max),
            pctPdk: pct(data.resources.pdk.value, data.resources.pdk.max),
            editable: this.isEditable,
            structureEditable,
            canToggleLock: this.isEditable,
            gmEditable: this.isEditable && game.user.isGM,
            // Nível muda só por Subir/Descer (cadeado destravado); o botão aparece com o Oni editável e fica desabilitado travado.
            canLevelUp: this.isEditable && data.level < maxLevel,
            canLevelDown: this.isEditable && data.level > 1,
            canReset: this.isEditable,
        };
    }
    async _preRender(context, options) {
        await super._preRender(context, options);
        this._savedScroll = saveScrollPositions(this.element);
    }
    async _onRender(context, options) {
        await super._onRender(context, options);
        animateBars(this);
        restoreScrollPositions(this.element, this._savedScroll);
    }
    /** Minimize/restore through sheet-ui, as in the Slayer sheet. */
    async minimize(...args) {
        return minimizeSheet(this, () => super.minimize(...args));
    }
    async maximize(...args) {
        return maximizeSheet(
            this,
            () => super.maximize(...args),
            OniSheet.DEFAULT_OPTIONS.position
        );
    }
    /** Native tab switch, no re-render (as in the Slayer sheet). */
    static _onNav(event, target) {
        const tab = target.dataset.tab;
        if (!NAV.some((n) => n.id === tab)) return;
        this.changeTab(tab, 'primary', {
            event,
        });
        this.element.querySelectorAll('.nas-tab').forEach((s) => {
            s.classList.toggle('is-entering', s.dataset.tab === tab);
        });
        this.element.querySelectorAll('.nas-nav-item').forEach((b) => {
            const on = b.dataset.tab === tab;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-current', on ? 'page' : 'false');
        });
    }
    static async _onToggleLock() {
        if (!this.isEditable) return;
        this._unlocked = !this._unlocked;
        await this.render();
    }
    /** Subir de nível do Oni (+1; o PDV do nível novo rola pelo hook automático). Só com a estrutura destravada. */
    static async _onLevelUp() {
        if (!this._canEditStructure())
            return ui.notifications.warn('Destrave a estrutura (cadeado) para mudar o nível.');
        const plan = oniLevelUpPlan(this.document.system, {
            flags: this.document.flags,
            actor: this.document,
        });
        if (!plan.ok) return ui.notifications.info(plan.reason);
        await this.document.update(plan.update);
    }
    /** Descer de nível do Oni: apaga o PDV rolado do nível removido e recalcula (apps/level-down.mjs). */
    static async _onLevelDown() {
        if (!this._canEditStructure())
            return ui.notifications.warn('Destrave a estrutura (cadeado) para mudar o nível.');
        await oniLevelDown(this.document);
    }
    /** Resetar ficha do Oni: duas confirmações, estrutura destravada (apps/character-reset.mjs). */
    static async _onResetCharacter() {
        if (!this._canEditStructure())
            return ui.notifications.warn('Destrave a estrutura (cadeado) para resetar a ficha.');
        await resetCharacter(this.document, 'oni');
    }
    /** Teste de atributo: sempre livre, mesmo travado e À Beira da Morte (Vida e Morte §1). */
    static async _onAttribute(event, target) {
        const attr = ATTRIBUTES.find((a) => a.id === target.dataset.attribute);
        if (!attr) return;
        await rollOni(this, event, {
            label: `Teste de ${attr.full}`,
            attrId: attr.id,
            channel: '',
        });
    }
    /** Acerto com FOR ou DEX (COMBAT_TESTS.acerto). Bloqueado À Beira da Morte, como o ataque da Slayer. */
    static async _onCombatRoll(event, target) {
        const attrId = target.dataset.attribute;
        if (!['for', 'dex'].includes(attrId)) return;
        if (blockedByDeath(this.document, 'ataque')) return;
        await rollOni(this, event, {
            label: 'Acerto',
            attrId,
            channel: 'acerto',
        });
    }
    /** Esquiva (DEX) e Bloqueio (FOR): mesmo teste de atributo da Slayer, com a trava À Beira da Morte antes do diálogo. */
    static async _onDefenseRoll(event, target) {
        const channel = target.dataset.channel;
        if (!['esquiva', 'bloqueio'].includes(channel)) return;
        if (blockedByDeath(this.document, channel)) return;
        const attrId = channel === 'esquiva' ? 'dex' : 'for';
        const label = channel === 'esquiva' ? 'Esquiva' : 'Bloqueio';
        await rollOni(this, event, {
            label,
            attrId,
            channel,
        });
    }
    /**
     * "Rolar PDV pendente": rola só os níveis sem PDV gravado, pela mesma fila da rolagem automática
     * (apps/oni-pdv-auto.mjs). Não sobrescreve valor já gravado; o ganho de PDV atual já é aplicado em `rollPendingPdv`.
     */
    static async _onRollPendingPdv() {
        if (!this.isEditable) return;
        await rollPendingOniPdv(this.document);
    }
    /** Iniciativa como na Slayer (proposta de mesa): 1d20 + DEX, com a Exaustão já no DEX (oniRollDerived). */
    static async _onInitiative(event) {
        const opts = {
            label: 'Iniciativa (proposta de mesa)',
            attrId: 'dex',
            channel: 'iniciativa',
        };
        return rollInitiativeProposal(this.document, event, {
            baseFormula: '1d20 + @derived.attributes.dex',
            rollOutOfCombat: (e) => rollOni(this, e, opts),
        });
    }
    /** Teste de perícia (lista da Slayer): 1d20 + atributo. Percepção rola sem a escolha visual/auditiva da Slayer (pendência). */
    static async _onSkill(event, target) {
        const skill = SKILLS.find((s) => s.name === target.dataset.skill);
        if (!skill) return;
        await rollOni(this, event, {
            label: `Teste de ${skill.name}`,
            attrId: skill.attr,
            channel: '',
        });
    }
    /** Dano desarmado do nível: "luta" com FOR, "garras" com DEX; dano fixo da Exaustão entra depois dos dados. */
    static async _onUnarmedDamage(event, target) {
        if (!this.isEditable) return;
        const actor = this.document;
        const row = unarmedAt(actor.system.level);
        if (!row) return;
        const garras = target.dataset.kind === 'garras';
        const base = garras ? row.garras : row.luta;
        const d = actor.system.derived;
        const formula = damageTerm(
            base.replace(/\bFOR\b/, '@for').replace(/\bDEX\b/, '@dex'),
            d.attributes
        );
        if (!formula) return ui.notifications.warn('Fórmula de dano desarmado inválida.');
        const label = garras ? 'Garras (DEX)' : 'Ataque marcial (FOR)';
        // Sem o dano fixo na fórmula: rollDamage soma o danoFixo (Exaustão) uma vez e posta o card com Aplicar/Metade/Curar.
        // A fonte não diz o tipo do dano desarmado, então o card sai sem tipo (pendência).
        await rollDamage(actor, formula, `${label} · ${row.feature}`, [], '', {});
    }
    /** Habilidade 1 da Origem: debita o custo em PDK quando a fonte dá um inteiro e posta o card. */
    static async _onUseOriginAbility() {
        if (!this.isEditable) return;
        const actor = this.document;
        const entry = originEntry(actor.system.originId);
        if (!entry)
            return ui.notifications.warn('Origem fora do catálogo: sem Habilidade 1 para usar.');
        const cost = originAbilityCost(entry);
        const pdk = actor.system.resources.pdk;
        if (cost !== null) {
            if (pdk.value < cost)
                return ui.notifications.warn(`${entry.ability.name}: faltam PDK (custo ${cost}).`);
            await actor.update({
                'system.resources.pdk.value': pdk.value - cost,
            });
        }
        const meta = [
            entry.ability.action,
            cost !== null
                ? `${cost} PDK`
                : `custo: ${entry.ability.cost ?? 'ver a fonte'} (aplique manualmente)`,
            entry.ability.duration,
        ]
            .filter(Boolean)
            .join(' · ');
        await postCard(
            actor,
            card(entry.ability.name, `${entry.name} · ${meta}`, effectHtml(entry.ability.text)),
            null
        );
    }
    /**
     * Regeneração Oni (nível 2+): bloqueios da fonte antes de rolar (`oniRegenerationBlock`: morto, Regeneração
     * Suprimida, Solar/Glicínia/Nichirin desde o último turno, Supressão de Cura, Exaustão 8). Depois, teste de VIT CD 12
     * e VIT + dado do nível, com a cura passando por `healingReceived` (Corrupção pela metade). Teto: máximo − Necrótico.
     * Decisão do Nelson (2026-12-24): a Regeneração não cura Necrótico em batalha; o teto máximo − Necrótico vale como
     * regra. O limite de uma vez por turno fica com o Mestre.
     */
    static async _onRegeneration() {
        if (!this.isEditable) return;
        const actor = this.document;
        if (actor.system.originId !== 'oni_comum')
            return ui.notifications.info(
                `${actor.name}: a regeneração desta origem é manual (sem rolagem numérica na ficha).`
            );
        const dice = regenerationDice(actor.system.level);
        if (!dice) return ui.notifications.warn('A Regeneração Oni começa no nível 2.');
        const death = actor.system.death;
        const blocked = oniRegenerationBlock({
            statuses: actor.statuses,
            exhaustion: death.exhaustion,
            solarLock: death.solarLock,
            hitSinceTurn: death.hitSinceTurn,
        });
        if (blocked) return ui.notifications.warn(`Regeneração Oni: ${blocked}`);
        const vit = actor.system.derived.attributes.vit;
        const test = await rollToChat(
            `1d20${signed(vit)}`,
            actor,
            'Regeneração Oni · teste de VIT, CD 12'
        );
        if (test.total < 12) {
            await postCard(
                actor,
                card('Regeneração Oni', `Falhou: ${test.total} contra CD 12`),
                null
            );
            return;
        }
        const heal = await rollToChat(
            `${dice}${signed(vit)}`,
            actor,
            `Regeneração Oni · ${dice} + VIT`
        );
        const healed = healingReceived(heal.total, actor.statuses, {
            oni: true,
            exhaustion: death.exhaustion,
        });
        if (healed.note) await postCard(actor, card('Regeneração Oni', healed.note), null);
        // Teto: máximo − Necrótico (decisão do Nelson, 2026-12-24). Sem máximo definido, soma sem teto.
        const pdv = actor.system.resources.pdv;
        const necrotic = Number(death.necrotic) || 0;
        const sum = pdv.value + healed.amount;
        const next =
            pdv.max === null
                ? sum
                : Math.max(pdv.value, Math.min(Math.max(0, pdv.max - necrotic), sum));
        await actor.update({
            'system.resources.pdv.value': Math.max(0, next),
        });
    }
    /**
     * Um dos 3 testes do Julgamento do Sangue: caminho escolhido pelo jogador (`data-path`), 1d20 + atributo contra a
     * CD da fonte. Os contadores são gravados e o resultado final sai no card quando o terceiro teste termina.
     */
    static async _onMetamorphosisTest(event, target) {
        if (!this.isEditable) return;
        const actor = this.document;
        const path = METAMORPHOSIS_PATHS.find((p) => p.id === target.dataset.path);
        if (!path) return;
        const meta = actor.system.metamorphosis;
        const done = ritualTestsDone(meta);
        if (done >= RITUAL_TESTS)
            return ui.notifications.warn(
                'O Julgamento do Sangue já tem os 3 testes. Reinicie para outro ritual.'
            );
        const cd = metamorphosisCd(
            ritualCharacterLevel({
                level: actor.system.level,
                fallLevel: actor.system.fallLevel,
            }).level,
            meta.bloodSource
        );
        const attrValue = actor.system.derived.attributes[path.attr];
        const roll = await rollToChat(
            `1d20${signed(attrValue)}`,
            actor,
            `Julgamento do Sangue · ${path.full} · CD ${cd}`
        );
        const natural = naturalResult(roll.dice?.[0]?.results ?? []);
        const result = ritualTestResult({
            total: roll.total,
            natural,
            cd,
        });
        // Testes derivados (fichas antigas sem o contador `tests`) entram aqui, para o 4º teste não começar do zero.
        const next = applyRitualTest(
            {
                tests: done,
                successes: meta.successes,
                failures: meta.failures,
            },
            result
        );
        await actor.update({
            'system.metamorphosis.tests': next.tests,
            'system.metamorphosis.successes': next.successes,
            'system.metamorphosis.failures': next.failures,
        });
        const lines = [
            `Teste ${next.tests} de ${RITUAL_TESTS}: ${roll.total} (dado ${natural ?? '—'}) contra CD ${cd}.`,
            `Este teste: +${result.successes} sucesso(s), +${result.failures} falha(s). Acumulado: ${next.successes} sucesso(s), ${next.failures} falha(s).`,
        ];
        if (next.tests >= RITUAL_TESTS) {
            const outcome = ritualOutcome(next.successes);
            lines.push(`Resultado: ${outcome.title}, ${outcome.resultado}.`);
        }
        const body = lines.map((l) => `<p>${esc(l)}</p>`).join('');
        await postCard(actor, card('Julgamento do Sangue', path.full, body), null);
    }
    /** Teste de Estabilidade (Besta Acorrentada): 1d20 + FDV contra CD 15. Falha lista o Frenesi da fonte. */
    static async _onMetamorphosisStability() {
        if (!this.isEditable) return;
        const actor = this.document;
        const fdv = actor.system.derived.attributes.fdv;
        const roll = await rollToChat(
            `1d20${signed(fdv)}`,
            actor,
            `Teste de Estabilidade · CD ${STABILITY.cd}`
        );
        const passed = roll.total >= STABILITY.cd;
        const body = passed
            ? '<p>Estável. Nenhum Frenesi.</p>'
            : '<p><strong>Frenesi por 1 rodada.</strong> Ataca a criatura mais próxima; se houver humano ferido visível, prioriza o humano; causa +FDV no primeiro acerto; sem defesas voluntárias, sem negociar, recuar ou poupar alvo. Ao fim do Frenesi, recupera 1d10 + VIT PDV (role no chat).</p>';
        await postCard(
            actor,
            card(
                'Teste de Estabilidade',
                `${roll.total} contra CD ${STABILITY.cd}: ${passed ? 'estável' : 'falhou'}`,
                body
            ),
            null
        );
    }
    /** Zera o ritual (testes, sucessos e falhas). Pede confirmação: apaga o progresso do Julgamento em curso. */
    static async _onMetamorphosisReset() {
        if (!this.isEditable) return;
        const ok = await nasConfirm({
            window: {
                title: 'Reiniciar o Julgamento do Sangue',
            },
            content:
                '<p>Zera os testes, sucessos e falhas do ritual atual. Os textos da ficha não mudam.</p>',
            rejectClose: false,
        });
        if (!ok) return;
        await this.document.update({
            'system.metamorphosis.tests': 0,
            'system.metamorphosis.successes': 0,
            'system.metamorphosis.failures': 0,
        });
    }
    /** Abre a Criação do Oni (origem, nível, especialização, reserva de atributos). Reaproveita a janela aberta sem descartar o rascunho. */
    static async _onOpenCreation() {
        if (!this._canEditStructure()) {
            return ui.notifications.warn(
                'Destrave a estrutura (cadeado) para usar a Criação do Oni.'
            );
        }
        const appId = `nas-oni-creation-${this.document.id ?? this.document.uuid}`;
        const existing = foundry.applications?.instances?.get(appId);
        if (existing) {
            if (typeof existing.bringToFront === 'function') existing.bringToFront();
            return existing.render({
                focus: true,
            });
        }
        return new OniCreationApp(this.document).render({
            force: true,
        });
    }
    /**
     * Habilidade de Oni (Pressão, Aura, Semente, Recusar a Queda...): checa nível, uso no escopo e PDK, debita o custo,
     * marca o uso e posta o card com o texto da fonte. Se o teste é do Oni, rola 1d20 + FDV contra a CD.
     */
    static async _onUseAbility(event, target) {
        if (!this.isEditable) return;
        const actor = this.document;
        const ability = ONI_ABILITIES.find((a) => a.id === target.dataset.id);
        if (!ability) return;
        const sys = actor.system;
        const uses = [...(sys.abilityUses ?? [])];
        const check = canUseAbility(ability, {
            level: sys.level,
            pdk: sys.resources.pdk.value,
            uses,
        });
        if (!check.ok) return ui.notifications.warn(`${ability.name}: ${check.reason}`);
        const update = ability.limit
            ? {
                  'system.abilityUses': [...uses, ability.id],
              }
            : {};
        if (ability.cost > 0)
            update['system.resources.pdk.value'] = sys.resources.pdk.value - ability.cost;
        await actor.update(update);
        const cd = abilityCd(ability, sys.derived.attributes);
        const meta = [
            ability.cost ? `${ability.cost} PDK` : 'sem custo em PDK',
            ability.limit === 'rodada'
                ? '1 vez por rodada'
                : ability.limit === 'combate'
                  ? '1 vez por combate'
                  : '',
        ]
            .filter(Boolean)
            .join(' · ');
        let testLine = '';
        if (ability.test?.who === 'oni') {
            const roll = await rollToChat(
                `1d20${signed(sys.derived.attributes[ability.test.attr])}`,
                actor,
                `${ability.name} · teste de FDV · CD ${cd}`
            );
            testLine = `<p>Resultado: ${roll.total} contra CD ${cd}: ${roll.total >= cd ? 'sucesso' : 'falha'}.</p>`;
        } else if (ability.test) {
            testLine = `<p>O alvo faz teste de FDV, CD ${cd}.</p>`;
        }
        const feature = oniFeature(ability.name);
        const body = testLine + (feature ? effectHtml(feature.text) : '');
        await postCard(actor, card(ability.name, meta, body), null);
    }
    /** Ação Lendária: gasta uma da rodada (13: 1, 17: 2, 19: 3) e posta o texto da opção da fonte para o tier. */
    static async _onUseLegendary() {
        if (!this.isEditable) return;
        const actor = this.document;
        const max = legendaryPerRound(actor.system.level);
        if (max === 0) return ui.notifications.warn('Ações Lendárias começam no nível 13.');
        const spent = Number(actor.system.legendarySpent) || 0;
        if (spent >= max) return ui.notifications.warn('Ações Lendárias da rodada já gastas.');
        await actor.update({
            'system.legendarySpent': spent + 1,
        });
        await postCard(
            actor,
            card(
                `Ação Lendária ${spent + 1} de ${max}`,
                'Ao fim do turno de um Caçador. Não repete a mesma opção na rodada.',
                legendaryHtml(max)
            ),
            null
        );
    }
    /**
     * Nova rodada: libera as habilidades de 1 vez por rodada e as Ações Lendárias. Fora de combate, a janela de Solar
     * (`solarLock`) anda um turno por rodada e a marca `hitSinceTurn` sai no lock 2 → 1. Dentro de combate iniciado, a
     * janela anda com o turno do Oni (oniTurnStart, automação) e a nova rodada não mexe nela nem na marca: limpar em toda
     * rodada perderia um golpe dado depois do último turno do Oni (a marca sai no fim do turno do Oni, oniTurnEnd).
     */
    static async _onNewRound() {
        if (!this.isEditable) return;
        const actor = this.document;
        const sys = actor.system;
        const update = {
            'system.abilityUses': resetAbilityUses(sys.abilityUses ?? [], 'rodada'),
            'system.legendarySpent': 0,
        };
        const lock = Number(sys.death?.solarLock) || 0;
        const inCombat = (game.combats?.contents ?? []).some(
            (c) => c.started && c.combatants?.contents?.some((x) => x.actorId === actor.id)
        );
        if (lock > 0 && !inCombat) {
            const next = solarLockTurn(lock);
            update['system.death.solarLock'] = next.lock;
            if (!next.suppressed && actor.statuses.has('regeneracao_suprimida'))
                await actor.toggleStatusEffect('regeneracao_suprimida', {
                    active: false,
                });
            if (lock === 2) update['system.death.hitSinceTurn'] = 0;
        }
        await actor.update(update);
    }
    /** Novo combate: libera todas as habilidades limitadas e as Ações Lendárias. */
    static async _onNewCombat() {
        if (!this.isEditable) return;
        await this.document.update({
            'system.abilityUses': [],
            'system.legendarySpent': 0,
        });
    }
    /** Item `kekkijutsu` apontado pelo botão (data-item-id), do próprio ator. Nulo se não for um Kekkijutsu. */
    _kekkijutsuItem(target) {
        const item = this.document.items.get(target.dataset.itemId);
        return item?.type === 'kekkijutsu' ? item : null;
    }
    /** Uso de um Kekkijutsu (Item): debita o custo em PDK (se houver) e posta o card com dano e efeito. */
    static async _onUseKekkijutsu(event, target) {
        if (!this.isEditable) return;
        const actor = this.document;
        const item = this._kekkijutsuItem(target);
        if (!item) return;
        // Supressão de Kekkijutsu: o Oni não usa Kekkijutsu enquanto durar (Tipos de Status, Status:445-447).
        if (blockedByDeath(actor, 'kekkijutsu')) return;
        const art = item.system;
        const cost = Math.max(0, Math.trunc(Number(art.cost) || 0));
        const pdk = actor.system.resources.pdk;
        if (cost > 0) {
            if (pdk.value < cost)
                return ui.notifications.warn(
                    `${item.name || 'Kekkijutsu'}: faltam PDK (custo ${cost}).`
                );
            await actor.update({
                'system.resources.pdk.value': pdk.value - cost,
            });
        }
        const meta = [art.rank ? `Rank ${art.rank}` : '', art.action, cost ? `${cost} PDK` : '']
            .filter(Boolean)
            .join(' · ');
        const text = art.effect || art.detail;
        const body = [
            art.damage ? `<p><strong>Dano:</strong> ${esc(art.damage)}</p>` : '',
            text ? effectHtml(text) : '',
        ].join('');
        await postCard(actor, card(item.name || 'Kekkijutsu', meta, body), null);
    }
    /** Dano de uma arte: valida a fórmula antes de rolar. A rolagem não debita PDK (ver `_onUseKekkijutsu`). */
    static async _onKekkijutsuDamage(event, target) {
        if (!this.isEditable) return;
        const actor = this.document;
        const item = this._kekkijutsuItem(target);
        if (!item) return;
        const d = actor.system.derived;
        // Fixo (Exaustão) fica de fora da fórmula: rollDamage soma o danoFixo uma vez e posta o card com os botões.
        const roll = kekkijutsuRoll(item.system.damage, d.attributes, 0);
        if (roll.error) return ui.notifications.warn(`${item.name || 'Kekkijutsu'}: ${roll.error}`);
        // O rótulo depois da fórmula vira tipo só quando é um tipo conhecido ("2d6 Cortante"); senão fica como texto.
        const typesOf = (text) => {
            const kind = normalizeDamageType(text);
            return Object.hasOwn(DAMAGE_TYPES, kind) ? [kind] : [];
        };
        const label = `${item.name || 'Kekkijutsu'}${roll.label ? ` · ${roll.label}` : ''}`;
        // Dois ou mais tipos ("5d12 trovejante + 5d4 sonoro"): cada parcela rola e aplica com o próprio tipo.
        const [first, ...rest] = roll.parts ?? [roll];
        await rollDamage(actor, first.formula, label, typesOf(first.label), '', {
            ...(rest.length
                ? {
                      extraParts: rest.map((p) => ({
                          formula: p.formula,
                          types: typesOf(p.label),
                      })),
                  }
                : {}),
        });
    }
    /** Arrastar um Kekkijutsu (Item) para o Oni: copia a arte. Exige estrutura destravada, como criar. Sem repetir o nome. */
    async _onDropItem(event, item) {
        if (item.type !== 'kekkijutsu' || item.parent === this.document)
            return super._onDropItem(event, item);
        if (!this._canEditStructure()) {
            ui.notifications.warn('Destrave a estrutura (cadeado) para adicionar artes.');
            return null;
        }
        if (this.document.items.some((i) => i.type === 'kekkijutsu' && i.name === item.name)) {
            ui.notifications.info(`${item.name} já está no Oni.`);
            return null;
        }
        const { _id, ...data } = item.toObject();
        const [created] = await this.document.createEmbeddedDocuments('Item', [data]);
        return created ?? null;
    }
    /** Remoção pede confirmação; o Item é o mesmo apontado antes e depois do diálogo. */
    static async _onRemoveKekkijutsu(event, target) {
        if (!this._canEditStructure())
            return ui.notifications.warn('Destrave a estrutura (cadeado) para remover artes.');
        const item = this._kekkijutsuItem(target);
        if (!item) return;
        const ok = await nasConfirm({
            window: {
                title: game.i18n.localize('NA.Oni.Kek.removeTitle'),
            },
            content: `<p>${esc(game.i18n.localize('NA.Oni.Kek.removeBody'))} <strong>${esc(item.name || 'Sem nome')}</strong></p>`,
            rejectClose: false,
        });
        if (!ok) return;
        const current = this._kekkijutsuItem(target);
        if (current) await current.delete();
    }
    static async _onCreateKekkijutsu() {
        if (!this.document.isOwner)
            return ui.notifications.error('Só o dono da ficha pode criar um Kekkijutsu.');
        if (!this._canEditStructure()) return;
        new KekkijutsuCreator(this.document).render(true);
    }
    /** Dano por turno: fórmula com @atributo resolvida e turnos ≥ 1; o status correspondente acompanha o tick. */
    static async _onAddTick(event, target) {
        if (!this.isEditable) return;
        const form = target.closest('.oni-tick-form');
        if (!form) return;
        const id = form.querySelector('.oni-tick-id')?.value;
        if (!isTickStatus(id)) return ui.notifications.warn('Escolha um dano por turno da lista.');
        const formula = damageTerm(
            form.querySelector('.oni-tick-formula')?.value,
            this.document.system.derived.attributes
        );
        if (!formula)
            return ui.notifications.warn(
                'Fórmula inválida: use dados e números, por exemplo 1d4 ou 1d6 + 2.'
            );
        const turns = Math.trunc(Number(form.querySelector('.oni-tick-turns')?.value));
        if (!(turns >= 1)) return ui.notifications.warn('Informe pelo menos 1 turno.');
        const actor = this.document;
        await actor.update({
            'system.ticks': addTick(actor.system.ticks, id, {
                formula,
                turns,
            }),
        });
        if (!actor.statuses.has(id))
            await actor.toggleStatusEffect(id, {
                active: true,
            });
    }
    static async _onRemoveTick(event, target) {
        if (!this.isEditable) return;
        const actor = this.document;
        const ticks = [...(actor.system.ticks ?? [])];
        const [removed] = ticks.splice(Number(target.dataset.index), 1);
        if (!removed) return;
        await actor.update({
            'system.ticks': ticks,
        });
        if (!ticks.some((t) => t.id === removed.id) && actor.statuses.has(removed.id))
            await actor.toggleStatusEffect(removed.id, {
                active: false,
            });
    }
    static async _onAddDefense(event, target) {
        const key = target.dataset.list;
        if (!this.isEditable || !game.user.isGM || !DEFENSE_LISTS.includes(key)) return;
        const type = target.closest('.oni-defense-form')?.querySelector('.oni-defense-type')?.value;
        if (!Object.hasOwn(DAMAGE_TYPES, type)) return;
        const list = [...(this.document.system[key] ?? [])];
        if (list.includes(type))
            return ui.notifications.info(
                `${this.document.name}: ${DAMAGE_TYPES[type]} já está na lista.`
            );
        await this.document.update({
            [`system.${key}`]: [...list, type],
        });
    }
    static async _onRemoveDefense(event, target) {
        const key = target.dataset.list;
        if (!this.isEditable || !game.user.isGM || !DEFENSE_LISTS.includes(key)) return;
        await this.document.update({
            [`system.${key}`]: (this.document.system[key] ?? []).filter(
                (t) => t !== target.dataset.type
            ),
        });
    }
    static async _onToggleIdentity() {
        if (!this.isEditable) return;
        await toggleIdentityMode(this.document);
    }
    static async _onConfigureIdentity() {
        if (!this.isEditable) return;
        await openIdentityConfigDialog(this.document);
    }
}
