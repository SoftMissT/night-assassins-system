/**
 * Slayer sheet: UI wiring only. Rules live in module/core; combat automation in module/apps/combat-actions.mjs.
 * Tabs use the native ApplicationV2#changeTab (no re-render on switch).
 */
import {
    GIFTS,
    MAX_SLAYER_LEVEL,
    ORIGINS,
    catalogChoices,
    catalogLabel,
} from '../core/progression.mjs';
import {
    classAbilityRows,
    giftAbilityRows,
    originAbilityRows,
} from '../core/origin-class-abilities.mjs';
import { useOriginClassAbility } from '../apps/origin-class-use.mjs';
import { ILLUMINATION_MASTERIES, stageAbilities } from '../core/abilities.mjs';
import { originDie } from '../core/creation.mjs';
import { BONUS_CHANNELS, CHANNEL_LABELS, METALS } from '../core/bonuses.mjs';
import { allowedInPatch, catalogExecIdOf, formsFor, isOutOfPatch } from '../core/breathing.mjs';
import { effectHtml } from '../core/effect-text.mjs';
import { COMBAT_TESTS, naturalResult } from '../core/checks.mjs';
import { deathTestResult } from '../core/combat.mjs';
import { STATUSES } from '../core/statuses.mjs';
import {
    concentracaoBloqueio,
    recuperacaoBloqueio,
    recuperacaoDados,
    recuperacaoEfeitos,
    recuperacaoModoTeste,
} from '../core/respiracoes-suporte.mjs';
import { defenseWithoutBonus, statusModifiers } from '../core/status-rules.mjs';
import { SlayerCreationApp } from '../apps/slayer-creation.mjs';
import { PactoCeremonyApp, playUrnaAnimation } from '../apps/pacto-ceremony.mjs';
import { SYSTEM_ID, chatNotice, postCard, rollToChat, nasDialog, nasConfirm } from '../apps/rolls.mjs';
import { setTradeOpen, startItemTrade, startMoneyTrade } from '../apps/trade.mjs';
import { TRADE_ITEM_TYPES } from '../core/trade.mjs';
import {
    ALLY_WILL_CLASH_BONUS,
    LIBERATION_REQUIREMENTS,
    POSSESSION_PHASES,
    URNA_WEAPONS,
    advancePossession,
    canAdvanceStage,
    clampAllies,
    naturalD20,
    possessionReachedTotal,
    recoverPossession,
    rupturaResult,
    willClashResult,
} from '../core/pacto.mjs';
import {
    pactoAllyCap,
    pactoAnimationOnActivate,
    pactoAnimationOnStage,
    worldCurrency,
} from '../settings.mjs';
import { askFormItemLevel, useFormItem } from '../apps/form-item-use.mjs';
import { openIdentityConfigDialog, toggleIdentityMode } from '../apps/identity-toggle.mjs';
import { IDENTITY_MODES, normalizeIdentityMode } from '../core/identity.mjs';
import { dropTypedForm, recordRemovedForm, syncTypedForms } from '../apps/forms-items-sync.mjs';
import {
    FLAG_SCOPE,
    REMOVED_CATALOG_FLAG,
    breathingLevelsOf,
} from '../core/forms-items-sync.mjs';
import { catalogRowsOf, groupTechniquesByBreathing, techniqueRows } from '../core/forms-rows.mjs';
import {
    DOMINIO_ATRIBUTOS,
    ESTUDO_ATRIBUTOS,
    FRAGMENTOS_POR_FORMA,
    PERGAMINHO_FLAG_KEY,
    PERGAMINHO_FLAG_SCOPE,
    estadoForma,
    podeUsarForma,
    registrarDominio,
    registrarEstudo,
} from '../core/pergaminhos.mjs';
import { ITEM_TYPES } from '../core/forms-item.mjs';
import { EXHAUSTION_LEVELS } from '../core/status-ticks.mjs';
import { breathingIconPath } from '../core/breathing-icons.mjs';
import { clampBreathingResource, formSideInfo } from '../core/breathing-resources.mjs';
import {
    MARCA_PHYSICAL_ATTRS,
    MARCA_PULSE_CD,
    MARCA_REFUSE_DEATH_PDR,
    MARCA_RUPTURE_PDR,
    canRefuseDeath,
    resolveScarAttr,
} from '../core/marca.mjs';
import { deleteVariation, editVariation } from '../apps/variation-dialog.mjs';
import { CLASSES, findClass } from '../core/classes.mjs';
import { levelUp } from '../apps/level-up.mjs';
import { levelDown } from '../apps/level-down.mjs';
import { resetCharacter } from '../apps/character-reset.mjs';
import { abrirDiarioJ } from '../apps/journal-hud.mjs';
import { NICHIRIN_CORES, NICHIRIN_METAIS, corPorD12 } from '../core/character-journal.mjs';
import {
    rollCheck,
    blockedByDeath,
    applyToActor,
    applyExhaustion,
    useForm,
    askRoll,
    askFormLevel,
    askAttack,
    ataqueGasto,
    attackWithWeapon,
    toggleEquip,
    useGear,
    addWeaponFromCatalog,
    weaponThreshold,
    askDamage,
    rollDamageEntries,
    addReminder,
    removeReminder,
    useFreeze,
    windLongRest,
    stabilize,
    takeRest,
    releaseRest,
    activateField,
    activateAbsoluteForm,
    activateConcentracao,
    activateRecuperacao,
    ajudaDeAliado,
    recuperarFolego,
    rollInitiativeProposal,
} from '../apps/combat-actions.mjs';
import { FREEZE_STACKS, flameTier } from '../core/passives.mjs';
import { REMINDER_MODES, REMINDER_SCOPES, reminderSummary } from '../core/reminders.mjs';
import { breathingOptions, dualBreathingContext, secondaryUpdate } from './dual-breathing-ui.mjs';
import { animateBars, makeTabs, maximizeSheet, minimizeSheet } from './sheet-ui.mjs';
import { proficientByLegacyName, profileLabel, weaponProficient } from '../core/weapons.mjs';
import { GEAR_CATEGORIES, RARITIES } from '../data/items.mjs';
import { DAMAGE_TYPES } from '../core/damage.mjs';
import { guardActions } from '../apps/error-log.mjs';
import { SKILLS } from '../core/skills.mjs';
import { signedBonus } from '../core/oni.mjs';
const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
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
/** Rótulo do tipo específico da arma no Inventário (separa por tipo e indica treino). */
export function weaponTypeLabel(s = {}) {
    const raw = String(s?.type ?? '').trim();
    const base = raw || (s?.category === 'especial' ? 'Arma especial' : 'Arma');
    return s?.training ? `${base} (Treino)` : base;
}
/** Salva scrollTop/scrollLeft de todos os containers roláveis dentro da janela antes do re-render. */
export function saveScrollPositions(root) {
    if (!root) return [];
    const saved = [];
    const escapeCss = (s) => globalThis.CSS?.escape?.(s) ?? String(s).replace(/([^\w-])/g, '\\$1');
    const all = [root, ...root.querySelectorAll('*')];
    for (const el of all) {
        if (!(el.scrollTop > 0 || el.scrollLeft > 0)) continue;
        let selector = null;
        if (el !== root) {
            if (el.dataset?.tab) selector = `[data-tab="${escapeCss(el.dataset.tab)}"]`;
            else {
                const cls =
                    typeof el.className === 'string'
                        ? el.className
                              .trim()
                              .split(/\s+/)
                              .filter((c) => c && c !== 'is-entering')
                              .slice(0, 2)
                              .map(escapeCss)
                              .join('.')
                        : '';
                selector = cls ? `${el.tagName.toLowerCase()}.${cls}` : el.tagName.toLowerCase();
            }
        }
        const index = selector ? [...root.querySelectorAll(selector)].indexOf(el) : 0;
        if (index >= 0) saved.push({ selector, index, top: el.scrollTop, left: el.scrollLeft });
    }
    return saved;
}
/** Restaura scrollTop/scrollLeft salvos por saveScrollPositions após o re-render. */
export function restoreScrollPositions(root, saved) {
    if (!root || !saved?.length) return;
    const apply = () => {
        if (!root.isConnected && root.isConnected !== undefined) return;
        for (const { selector, index, top, left } of saved) {
            const target = selector === null ? root : root.querySelectorAll(selector)[index];
            if (!target) continue;
            target.scrollTop = top;
            target.scrollLeft = left;
        }
    };
    apply();
    if (typeof globalThis.requestAnimationFrame === 'function')
        globalThis.requestAnimationFrame(apply);
}
/** Visibilidade do familiar (v3.0 §3.3). `oculto` = card só para Mestre e donos. */
const FAMILIAR_VISIBILITY_OPTIONS = Object.freeze([
    {
        id: 'oculto',
        label: 'Oculto (só Mestre e donos)',
    },
    {
        id: 'cacadores',
        label: 'Só Caçadores',
    },
    {
        id: 'todos',
        label: 'Todos',
    },
]);
const ATTRIBUTES = Object.freeze([
    {
        id: 'vit',
        name: 'VIT',
        full: 'Vitalidade',
        color: '#dc3e55',
    },
    {
        id: 'dex',
        name: 'DEX',
        full: 'Destreza',
        color: '#38b3e6',
    },
    {
        id: 'for',
        name: 'FOR',
        full: 'Força',
        color: '#da8b45',
    },
    {
        id: 'car',
        name: 'CAR',
        full: 'Carisma',
        color: '#ad7ce5',
    },
    {
        id: 'fdv',
        name: 'FDV',
        full: 'Força de Vontade',
        color: '#29c7c6',
    },
    {
        id: 'int',
        name: 'INT',
        full: 'Inteligência',
        color: '#d5af57',
    },
    {
        id: 'sab',
        name: 'SAB',
        full: 'Sabedoria',
        color: '#d3d0cd',
    },
]);
const ATTR = Object.fromEntries(ATTRIBUTES.map((a) => [a.id, a]));
/** Skill → attribute pairing: table rule (perguntas-abertas #4). Percepção asks visual/auditiva (bonus channels). */
const ACTION_SLOTS = Object.freeze([
    {
        key: 'movimento',
        label: 'Movimento',
        icon: 'fa-person-running',
    },
    {
        key: 'ataque',
        label: 'Ataque',
        icon: 'fa-khanda',
    },
    {
        key: 'especial',
        label: 'Especial',
        icon: 'fa-wind',
    },
    {
        key: 'unica',
        label: 'Única',
        icon: 'fa-star',
    },
    {
        key: 'completa',
        label: 'Completa',
        icon: 'fa-circle-notch',
    },
    {
        key: 'reacao',
        label: 'Reação',
        icon: 'fa-share',
    },
]);
const NAV = Object.freeze([
    {
        id: 'personagem',
        name: 'Personagem',
        icon: 'fa-user',
        subtitle: 'Identidade e atributos',
    },
    {
        id: 'combate',
        name: 'Combate',
        icon: 'fa-khanda',
        subtitle: 'Arsenal e habilidades',
    },
    {
        id: 'testes',
        name: 'Testes',
        icon: 'fa-dice-d20',
        subtitle: 'Perícias e rolagens',
    },
    {
        id: 'estados',
        name: 'Estados',
        icon: 'fa-star-of-life',
        subtitle: 'Condições e efeitos',
    },
    {
        id: 'inventario',
        name: 'Inventário',
        icon: 'fa-suitcase',
        subtitle: 'Itens e consumíveis',
    },
    {
        id: 'diario',
        name: 'Diário',
        icon: 'fa-book-open',
        subtitle: 'Anotações',
    },
    {
        id: 'configuracoes',
        name: 'Configurações',
        icon: 'fa-gear',
        subtitle: 'Ajustes da ficha',
    },
]);
/** Inventário filters (mockup 05): weapons are their own Item type; the rest is `gear` by category. */
const INV_FILTERS = Object.freeze([
    {
        id: 'all',
        label: 'Todos',
        icon: '',
    },
    {
        id: 'arma',
        label: 'Armas',
        icon: 'fa-khanda',
    },
    {
        id: 'equipamento',
        label: 'Equipamentos',
        icon: GEAR_CATEGORIES.equipamento.icon,
    },
    {
        id: 'consumivel',
        label: 'Consumíveis',
        icon: GEAR_CATEGORIES.consumivel.icon,
    },
    {
        id: 'material',
        label: 'Materiais',
        icon: GEAR_CATEGORIES.material.icon,
    },
    {
        id: 'missao',
        label: 'Missão',
        icon: GEAR_CATEGORIES.missao.icon,
    },
]);
const kg = (n) =>
    `${(Math.round(n * 10) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1 })} kg`;
const pct = (value, max) => (max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0);
const sourcesText = (sources) =>
    sources.map((s) => `${s.label} ${s.value > 0 ? '+' : ''}${s.value}`).join(' · ');
/**
 * Avanço de Liberação (I→II, II→III): só com os quatro requisitos marcados pelo Mestre.
 * Grava estágio, nome e zera os requisitos no mesmo update; cancelar o diálogo não altera nada.
 * Quem chama confere a permissão de edição (a ficha confere isEditable; a macro do Mestre confere isGM).
 */
export async function advancePactoStage(actor) {
    const p = actor.system.pacto ?? {};
    const gate = canAdvanceStage({
        stage: p.stage,
        liberation: p.liberation,
    });
    if (!gate.ok) return ui.notifications.warn(gate.reason);
    const name = await DialogV2.wait(
        nasDialog({
            window: {
                title: `${gate.nextLabel} · ${p.demonName || 'Demônio'}`,
            },
            content: `<div class="nas-dialog">
            <p>Os quatro requisitos estão marcados. Dê um nome a esta Liberação (opcional): ele aparece na ficha e no card.</p>
            <label class="nas-dialog-field">Nome da Liberação<input type="text" name="name" maxlength="60" value=""></label>
        </div>`,
            buttons: [
                {
                    action: 'advance',
                    label: `Avançar para ${gate.nextLabel}`,
                    default: true,
                    callback: (e, b) => String(b.form.elements.name.value ?? '').trim(),
                },
                // Callback que devolve false: o Foundry troca retorno null por action ('cancel'); false passa intacto.
                {
                    action: 'cancel',
                    label: 'Cancelar',
                    callback: () => false,
                },
            ],
            rejectClose: false,
        })
    );
    if (name === null || name === false) return;
    // Revalida: o estado pode ter mudado com o diálogo aberto.
    const fresh = actor.system.pacto ?? {};
    const again = canAdvanceStage({
        stage: fresh.stage,
        liberation: fresh.liberation,
    });
    if (!again.ok) return ui.notifications.warn(again.reason);
    const update = {
        'system.pacto.stage': again.next,
        [again.next === 2 ? 'system.pacto.firstLiberationName' : 'system.pacto.trueLiberationName']:
            name || again.nextLabel,
    };
    for (const r of LIBERATION_REQUIREMENTS) update[`system.pacto.liberation.${r.key}`] = false;
    await actor.update(update);
    const title = again.nextLabel;
    await chatNotice(
        actor,
        `<div class="nas-chat-card nas-chat-card--pacto">
            <h3>${esc(title)} · ${esc(fresh.weaponName || 'Arma de Pacto')}</h3>
            <p><strong>${esc(actor.name)}</strong> cumpriu os quatro requisitos${name ? ` e nomeia a Liberação <em>${esc(name)}</em>` : ''}.</p>
            <p class="nas-muted">Os requisitos da próxima Liberação voltam a ser marcados pelo Mestre.</p>
        </div>`
    );
    if (pactoAnimationOnStage()) {
        void playUrnaAnimation({
            title,
            subtitle: name || `${fresh.weaponName || 'A arma'} se transforma.`,
            weaponName: fresh.weaponName || 'Arma de Pacto',
            demonName: fresh.demonName || '',
            broadcast: true,
        });
    }
}
/**
 * Painel "Respirações de Suporte" (02 - Combate/Respirações de Suporte): Recuperação (Ação Especial), Concentração Total
 * (Estágio 2 com Ação Especial no início do turno; Estágio 3 pelo treino) e o treino da Mansão Borboleta, que só o Mestre
 * marca (macro com guarda de GM). Monta só dados para o template; regra fica em core/respiracoes-suporte.mjs.
 */
function suporteContext(actor, data, d) {
    const sup = data.suporte ?? {};
    const emCombate = Boolean(game.combat?.started);
    const especialGasta = Boolean(data.actions?.especial);
    const dados = recuperacaoDados(data.level);
    const bloqueioRec = recuperacaoBloqueio({
        ofegante: actor.statuses.has('ofegante'),
        aBeiraDaMorte: actor.statuses.has('beira_da_morte'),
        sucessoNoCombate: Boolean(sup.recuperacao?.sucessoCombate),
    });
    const motivoRec = !emCombate
        ? 'Ative em combate.'
        : (bloqueioRec ?? (especialGasta ? 'A Ação Especial deste turno já foi gasta.' : ''));
    const acoesGastas = ['movimento', 'ataque', 'unica', 'completa', 'especial'].filter(
        (k) => data.actions?.[k]
    ).length;
    const motivoConc = !emCombate
        ? 'Ative em combate.'
        : concentracaoBloqueio({
              estagio2: Boolean(d.suporte?.estagio2),
              pdrAtual: data.resources.pdr.value,
              ofegante: actor.statuses.has('ofegante'),
              ativa: Boolean(sup.concentracao?.ativa),
              acoesGastas,
              emCombateDoTurno: game.combat?.combatant?.actor?.id === actor.id,
          });
    const nomeFadiga = (id) => STATUSES.find((s) => s.id === id)?.name ?? id;
    const treino = sup.treino ?? {};
    const efeitos = recuperacaoEfeitos(data.level);
    return {
        emCombate,
        recuperacao: {
            nivel: dados.nivel,
            cd: dados.cd,
            pdv: dados.pdv.formula,
            pdr: dados.pdr.formula,
            podeAtivar: !motivoRec,
            motivo: motivoRec,
            tentou: Boolean(sup.recuperacao?.tentouCombate),
            sucesso: Boolean(sup.recuperacao?.sucessoCombate),
            venenoIgnorado: Boolean(sup.recuperacao?.venenoIgnorado),
            fadigaSuspensa: sup.recuperacao?.fadigaSuspensa
                ? nomeFadiga(sup.recuperacao.fadigaSuspensa)
                : '',
            desvantagem:
                recuperacaoModoTeste({
                    pdrAtual: data.resources.pdr.value,
                }) === 'desvantagem',
            sangramento: efeitos.removeSangramento,
            veneno: efeitos.ignoraVeneno,
            fadiga: efeitos.suspendeFadiga,
        },
        concentracao: {
            estagio2: Boolean(d.suporte?.estagio2),
            estagio3: Boolean(d.suporte?.estagio3),
            ativa: Boolean(d.suporte?.concentracaoAtiva),
            fdv: sup.concentracao?.fdv ?? 0,
            // Última rodada da duração (a ativação conta como a primeira, L102): o número não envelhece entre renders.
            ateRodada: sup.concentracao?.ativa
                ? (Number(sup.concentracao.inicioRodada) || 0) +
                  Math.max(1, Number(sup.concentracao.fdv) || 0) -
                  1
                : null,
            podeAtivar: Boolean(d.suporte?.estagio2) && !motivoConc && !sup.concentracao?.ativa,
            motivo: motivoConc,
            bonusVit: d.suporte?.bonusVit ?? 0,
            bonusMovimento: d.suporte?.bonusMovimento ?? 0,
        },
        ofegante: actor.statuses.has('ofegante'),
        treino: {
            concluido: Boolean(d.suporte?.treinoConcluido),
            etapas: [
                {
                    id: 'cabacaPequena',
                    rotulo: 'Cabaça Pequena (VIT, CD 14)',
                    marcado: Boolean(treino.cabacaPequena),
                },
                {
                    id: 'cabacaMedia',
                    rotulo: 'Cabaça Média (VIT + FDV, CD 16)',
                    marcado: Boolean(treino.cabacaMedia),
                },
                {
                    id: 'cabacaGigante',
                    rotulo: 'Cabaça Gigante (VIT + FDV, CD 18)',
                    marcado: Boolean(treino.cabacaGigante),
                },
                {
                    id: 'cha',
                    rotulo: 'Copo de Chá (DEX, CD 20, opcional)',
                    marcado: Boolean(treino.cha),
                },
            ],
            gm: game.user.isGM,
        },
    };
}
export class SlayerSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
    tabGroups = {
        primary: 'personagem',
    };
    // Inventário UI state kept across re-renders (filter, search and selection run in the DOM, no re-render).
    _nasInv = {
        filter: 'all',
        search: '',
        selected: null,
    };
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'nas-slayer-sheet'],
        // Janela padrão 798×928 (medida da ficha em uso); o conteúdo se adapta pela largura da janela.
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
                attribute: this._onAttribute,
                skill: this._onSkill,
                combat: this._onCombat,
                initiative: this._onInitiative,
                useForm: this._onUseForm,
                toggleStatus: this._onToggleStatus,
                toggleAction: this._onToggleAction,
                resetTurn: this._onResetTurn,
                deathMark: this._onDeathMark,
                fall: this._onFall,
                exhaustion: this._onExhaustion,
                toggleEpic: this._onToggleEpic,
                selfDamage: this._onSelfDamage,
                startCreation: this._onStartCreation,
                addVariation: this._onAddVariation,
                editVariation: this._onEditVariation,
                removeVariation: this._onRemoveVariation,
                levelUp: this._onLevelUp,
                levelDown: this._onLevelDown,
                abrirDiario: this._onAbrirDiario,
                resetCharacter: this._onResetCharacter,
                unfinished: this._onUnfinished,
                invFilter: this._onInvFilter,
                invSelect: this._onInvSelect,
                equipItem: this._onEquipItem,
                toggleProficient: this._onToggleProficient,
                attackWeapon: this._onAttackWeapon,
                useItem: this._onUseItem,
                editItem: this._onEditItem,
                deleteItem: this._onDeleteItem,
                addCatalogWeapon: this._onAddCatalogWeapon,
                createItem: this._onCreateItem,
                setProfile: this._onSetProfile,
                rollDamageDialog: this._onRollDamageDialog,
                addReminder: this._onAddReminder,
                removeReminder: this._onRemoveReminder,
                addResistance: this._onAddResistance,
                removeResistance: this._onRemoveResistance,
                addVulnerability: this._onAddVulnerability,
                removeVulnerability: this._onRemoveVulnerability,
                useFreeze: this._onUseFreeze,
                windLongRest: this._onWindLongRest,
                stabilize: this._onStabilize,
                deathTest: this._onDeathTest,
                rest: this._onRest,
                restRelease: this._onRestRelease,
                field: this._onField,
                absoluteForm: this._onAbsoluteForm,
                suporteRecuperacao: this._onSuporteRecuperacao,
                suporteConcentracao: this._onSuporteConcentracao,
                suporteFolego: this._onSuporteFolego,
                suporteAliado: this._onSuporteAliado,
                awakenMundoTransparente: this._onAwakenMundoTransparente,
                evolveMundoTransparente: this._onEvolveMundoTransparente,
                awakenMarca: this._onAwakenMarca,
                activateMarca: this._onActivateMarca,
                deactivateMarca: this._onDeactivateMarca,
                marcaExtraAttack: this._onMarcaExtraAttack,
                marcaCorte: this._onMarcaCorte,
                marcaRefuseDeath: this._onMarcaRefuseDeath,
                marcaReflex: this._onMarcaReflex,
                openPactoCeremony: this._onOpenPactoCeremony,
                replayUrnaVideo: this._onReplayUrnaVideo,
                togglePactoActive: this._onTogglePactoActive,
                pactoRuptura: this._onPactoRuptura,
                pactoWillClash: this._onPactoWillClash,
                pactoRecoverPossession: this._onPactoRecoverPossession,
                pactoAdvanceStage: this._onPactoAdvanceStage,
                pactoConcession: this._onPactoConcession,
                pactoFamiliar: this._onPactoFamiliar,
                pactWeapon: this._onPactWeapon,
                useFormItem: this._onUseFormItem,
                useClassOriginAbility: this._onUseClassOriginAbility,
                adjBreathingResource: this._onAdjBreathingResource,
                toggleBreathingState: this._onToggleBreathingState,
                sendItem: this._onSendItem,
                sendMoney: this._onSendMoney,
                toggleTradeOpen: this._onToggleTradeOpen,
                rollNichirinColor: this._onRollNichirinColor,
                estudarPergaminho: this._onEstudarPergaminho,
                dominarPergaminho: this._onDominarPergaminho,
                toggleIdentity: this._onToggleIdentity,
                configureIdentity: this._onConfigureIdentity,
            },
            'SlayerSheet'
        ),
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/actor/slayer-sheet.hbs',
            scrollable: [
                '.nas-tab',
                '.nas-identity',
                '.nas-inv-list',
                '.nas-inv-detail',
                '.nas-forms-wrap',
            ],
        },
    };
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const actor = this.document;
        const data = actor.system;
        const d = data.derived;
        const level = data.level;
        const active = this.tabGroups.primary ?? 'personagem';
        const resources = [
            {
                id: 'pdv',
                name: 'PDV',
                className: 'pdv',
                icon: 'fa-heart',
            },
            {
                id: 'pdr',
                name: 'PDR',
                className: 'pdr',
                icon: 'fa-fire-flame-curved',
            },
            {
                id: 'folego',
                name: 'Fôlego',
                className: 'folego',
                icon: 'fa-wind',
            },
        ].map((r) => {
            const { value, max, bonus } = data.resources[r.id];
            return {
                ...r,
                value,
                max,
                bonus,
                hasMax: max !== null,
                percent: pct(value, max ?? 0),
            };
        });
        const className = findClass(data.classId)?.name;
        const b = d.bonuses;
        const acertoStatus = statusModifiers(actor.statuses, {
            channel: 'acerto',
            melee: null,
        });
        // Defesas: mesma soma de status que a rolagem (Esquiva por DEX, Bloqueio por FOR); Desnorteado zera a defesa.
        const bloqueioStatus = statusModifiers(actor.statuses, {
            channel: 'bloqueio',
            attrId: 'for',
            melee: null,
        });
        const esquivaStatus = statusModifiers(actor.statuses, {
            channel: 'esquiva',
            attrId: 'dex',
            melee: null,
        });
        const semBonusDefesa = (channel) => defenseWithoutBonus(actor.statuses, channel);
        const breathing = d.breathing;
        const forms = breathing ? formsFor(breathing, d.breathingLevel) : [];
        const activeStatuses = actor.statuses;
        const groups = [...new Set(STATUSES.map((s) => s.group))];
        const inventory = await this._inventoryContext();
        return {
            ...context,
            ...inventory,
            actor,
            system: data,
            d,
            identityMode: normalizeIdentityMode(data.identity?.mode),
            identityIsCivil: normalizeIdentityMode(data.identity?.mode) === IDENTITY_MODES.CIVILIAN,
            editable: this.isEditable,
            isGM: game.user.isGM,
            gmEditable: this.isEditable && game.user.isGM,
            // Troca entre fichas (apps/trade.mjs): quem é dono da ficha envia; o Mestre libera NPCs para jogadores.
            canSend: this.document.isOwner,
            hasPlayerOwner: Boolean(this.document.hasPlayerOwner),
            tradeOpen: this.document.getFlag(SYSTEM_ID, 'tradeOpen') === true,
            notCreated: level < 1,
            canLevelUp: this.isEditable && level >= 1 && level < MAX_SLAYER_LEVEL,
            canLevelDown: this.isEditable && level > 1 && level <= MAX_SLAYER_LEVEL,
            canReset: this.isEditable && level >= 1,
            ...makeTabs(NAV, active),
            resources,
            attributes: ATTRIBUTES.map((a) => ({
                ...a,
                base: data.attributes[a.id],
                total: d.attributes[a.id],
                sources: sourcesText(d.attributeSources[a.id]),
            })),
            skills: SKILLS.map((s) => ({
                ...s,
                attrLabel: ATTR[s.attr].name,
                color: ATTR[s.attr].color,
                value: d.attributes[s.attr],
                valueText: signedBonus(d.attributes[s.attr]),
            })),
            // Cabeçalho: Origem de Caçador, Classe, Rank e Respiração (o texto completo fica no Diário J).
            identityLine: [
                catalogLabel(ORIGINS, data.originId) || null,
                d.classVisible && className ? className : null,
                d.classRank ? `Rank ${d.classRank}` : null,
                breathing?.name ?? (data.breathing || null),
            ]
                .filter(Boolean)
                .join(' · '),
            classShown: d.classVisible,
            className: className ?? '',
            breathingName: breathing?.name ?? data.breathing,
            breathingIcon: breathing && !breathing.custom ? breathingIconPath(breathing.key) : '',
            // Respiração guardada fora do patch atual: a ficha segue usando-a, só avisa.
            breathingOutOfPatch:
                Boolean(breathing) && !breathing.custom && isOutOfPatch(breathing.key),
            // Moeda do mundo (nome e símbolo) para o bloco de dinheiro do Inventário.
            currency: worldCurrency(),
            breathingPassives: this._passivesContext(forms),
            techniqueGroups: groupTechniquesByBreathing(
                techniqueRows({
                    items: actor.items.contents,
                    levels: breathingLevelsOf(d),
                    catalogRows: this._catalogRows(d),
                    primaryKey: d.breathing?.key ?? '',
                    pergaminhos: actor.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {},
                    removedCatalogIds: actor.getFlag(FLAG_SCOPE, REMOVED_CATALOG_FLAG) ?? [],
                }),
                { primary: breathing, secondary: d.secondaryBreathing }
            ).map((group) => ({
                ...group,
                rows: group.rows.map((row) => ({
                    ...row,
                    effect: effectHtml(row.effect),
                    detail: effectHtml(row.detail),
                })),
            })),
            formsMissing:
                Boolean(breathing) &&
                !breathing.formsCatalogued &&
                !breathing.custom &&
                !allowedInPatch(breathing.key),
            combatStats: [
                {
                    label: 'Acerto',
                    icon: 'fa-crosshairs',
                    test: 'acerto',
                    // Mesmo total que a rolagem de Acerto usa (combat-actions attackRoll): bônus do canal + status do Acerto.
                    value: signedBonus(
                        Math.max(d.attributes.for, d.attributes.dex) +
                            b.acerto.total +
                            acertoStatus.total
                    ),
                    hint: `FOR ${d.attributes.for} ou DEX ${d.attributes.dex}${b.acerto.total ? ` · ${sourcesText(b.acerto.sources)}` : ''}${acertoStatus.parts.length ? ` · ${acertoStatus.parts.map((p) => `${p.label} ${p.value}`).join(', ')}` : ''}`,
                },
                {
                    label: 'Bloqueio',
                    icon: 'fa-shield-halved',
                    test: 'bloqueio',
                    // Mesmo total da rolagem de Bloqueio (rollCheck): canal + status; Desnorteado zera a defesa.
                    value: signedBonus(
                        semBonusDefesa('bloqueio')
                            ? 0
                            : d.attributes.for + b.bloqueio.total + bloqueioStatus.total
                    ),
                    hint: `FOR ${d.attributes.for}${b.bloqueio.total ? ` · ${sourcesText(b.bloqueio.sources)}` : ''}${bloqueioStatus.parts.length ? ` · ${bloqueioStatus.parts.map((p) => `${p.label} ${p.value}`).join(', ')}` : ''}`,
                },
                {
                    label: 'Esquiva',
                    icon: 'fa-person-running',
                    test: 'esquiva',
                    value: signedBonus(
                        semBonusDefesa('esquiva')
                            ? 0
                            : d.attributes.dex + b.esquiva.total + esquivaStatus.total
                    ),
                    hint: `DEX ${d.attributes.dex}${b.esquiva.total ? ` · ${sourcesText(b.esquiva.sources)}` : ''}${esquivaStatus.parts.length ? ` · ${esquivaStatus.parts.map((p) => `${p.label} ${p.value}`).join(', ')}` : ''}`,
                },
            ],
            initiative: {
                value: signedBonus(d.attributes.dex + b.iniciativa.total),
                hint: `Proposta de mesa: 1d20 + DEX ${d.attributes.dex}${b.iniciativa.total ? ` · ${sourcesText(b.iniciativa.sources)}` : ''}`,
            },
            bonusList: BONUS_CHANNELS.map((c) => ({
                id: c,
                label: CHANNEL_LABELS[c],
                fixed: data.bonuses[c],
                total: b[c].total,
                sources: sourcesText(b[c].sources),
            })),
            // Completa não é reserva própria: está gasta quando Movimento ou Ataque já foram (Tipos de ação.md:64-68).
            actionSlots: ACTION_SLOTS.map((s) => ({
                ...s,
                used:
                    s.key === 'completa'
                        ? Boolean(data.actions.movimento || data.actions.ataque)
                        : data.actions[s.key],
            })),
            deathPips: [1, 2, 3].map((n) => ({
                n,
                on: data.death.marks >= n,
            })),
            exhaustionPips: EXHAUSTION_LEVELS.map((row) => ({
                ...row,
                on: (data.death.exhaustion ?? 0) >= row.level,
            })),
            exhaustionActiveEffects: EXHAUSTION_LEVELS.filter(
                (row) => (data.death.exhaustion ?? 0) >= row.level
            ),
            statusGroups: groups.map((g) => ({
                name: g,
                statuses: STATUSES.filter((s) => s.group === g).map((s) => ({
                    ...s,
                    on: activeStatuses.has(s.id),
                })),
            })),
            activeStatusCount: STATUSES.filter((s) => activeStatuses.has(s.id)).length,
            abilities: {
                ...stageAbilities(level),
                used: {
                    intencao: Boolean(data.abilities?.intencaoUsed),
                    iluminacao: Boolean(data.abilities?.iluminacaoUsed),
                    campo: Boolean(data.abilities?.campoUsed),
                    unidade: Boolean(data.abilities?.unidadeUsed),
                    formaAbsoluta: Boolean(data.abilities?.formaAbsolutaUsed),
                },
                illuminationForm: data.abilities?.illuminationForm ?? '',
                illuminationMastery: data.abilities?.illuminationMastery ?? '',
                campoAspect: data.abilities?.campoAspect ?? '',
                formaAbsolutaProfile: data.abilities?.formaAbsoluta ?? '',
                masteries: Object.entries(ILLUMINATION_MASTERIES).map(([id, m]) => ({
                    id,
                    ...m,
                })),
                forms: forms
                    .filter((f) => f.unlocked)
                    .map((f) => ({
                        id: f.id,
                        name: f.name,
                    })),
            },
            suporte: suporteContext(actor, data, d),
            mundoTransparente: {
                visible:
                    level >= 7 ||
                    Boolean(d.mundoTransparente?.awakened) ||
                    (d.mundoTransparente?.grade ?? 0) > 0,
                ...(d.mundoTransparente ?? {}),
                pontoVitalUsed: Boolean(data.mundoTransparente?.pontoVitalUsed),
                corteAntecipadoUsed: Boolean(data.mundoTransparente?.corteAntecipadoUsed),
            },
            // Habilidades de Origem e de Classe: rótulo da fonte e botão Usar só onde a regra tem custo ou rolagem.
            giftName: catalogLabel(GIFTS, data.gift),
            originAbilities: originAbilityRows(data.originId, level),
            classAbilities: classAbilityRows(data.classId, level),
            giftAbilities: giftAbilityRows(data.gift, level),
            // A stored id removed from the catalog stays selected, so submitOnChange does not erase it.
            origins: catalogChoices(ORIGINS, data.originId),
            gifts: catalogChoices(GIFTS, data.gift),
            classes: CLASSES.map(({ id, name }) => ({
                id,
                name,
                selected: id === data.classId,
            })),
            // Lists the stored/own Breathing too: a select without it would submit "" and erase it.
            breathings: breathingOptions({
                stored: breathing ?? data.breathing,
                custom: data.customBreathing,
            }),
            dual: dualBreathingContext(data, {
                editable: this.isEditable,
                isGM: game.user.isGM,
            }),
            metals: Object.entries(METALS).map(([id, name]) => ({
                id,
                name,
                selected: id === data.metal,
            })),
            nichirinMetais: NICHIRIN_METAIS.map((m) => ({
                id: m.id,
                nome: m.nome,
                selected: m.id === (data.nichirin?.metal ?? ''),
            })),
            nichirinCores: NICHIRIN_CORES.map((c) => ({
                id: c.id,
                nome: c.nome,
                selected: c.id === (data.nichirin?.cor ?? ''),
            })),
            metalUnlocked: level >= 2,
            originName: catalogLabel(ORIGINS, data.originId),
            // Historical die: only sheets created on catalog version 2 (v0.0.4) rolled the Origin on a d22.
            originDie: originDie(data.creation?.catalogVersion),
            versions: {
                system: game.system.version,
                core: game.version,
            },
            reminders: (data.reminders ?? []).map((r) => ({
                ...r,
                scopeLabel: REMINDER_SCOPES[r.scope] ?? r.scope,
                summary: reminderSummary(r),
                isManual: r.source === 'manual',
            })),
            reminderScopes: Object.entries(REMINDER_SCOPES).map(([id, label]) => ({
                id,
                label,
            })),
            reminderModes: Object.entries(REMINDER_MODES).map(([id, label]) => ({
                id,
                label,
            })),
            damagePresetCount: data.damagePresets?.length ?? 0,
            damageTypes: Object.entries(DAMAGE_TYPES).map(([id, label]) => ({
                id,
                label,
            })),
            resistances: (data.resistances ?? []).map((t) => ({
                id: t,
                label: DAMAGE_TYPES[t] ?? t,
            })),
            vulnerabilities: (data.vulnerabilities ?? []).map((t) => ({
                id: t,
                label: DAMAGE_TYPES[t] ?? t,
            })),
            alma: {
                ...(d.alma ?? {}),
                raw: data.alma ?? {},
            },
            pacto: {
                ...(d.pacto ?? {}),
                raw: data.pacto ?? {},
                relationMarks: (data.pacto?.relationMarks ?? []).filter(Boolean),
                familiarVisibility: FAMILIAR_VISIBILITY_OPTIONS.map((o) => ({
                    ...o,
                    selected: o.id === (data.pacto?.familiarVisible || 'cacadores'),
                })),
            },
            marca: {
                visible: level >= 12 || Boolean(data.marca?.awakened) || game.user.isGM,
                ...(d.marca ?? {}),
                raw: data.marca ?? {},
                scarLabel: d.marca?.scarAttr ? d.marca.scarAttr.toUpperCase() : '—',
                canRefuseDeath: canRefuseDeath({
                    active: d.marca?.active,
                    used: data.marca?.refuseDeathUsed,
                    pdr: data.resources?.pdr?.value ?? 0,
                    hasReaction: !data.actions?.reacao,
                }),
                scarChoices: MARCA_PHYSICAL_ATTRS.map((id) => ({
                    id,
                    label: id.toUpperCase(),
                    selected: id === d.marca?.scarAttr,
                })),
            },
            breathingTrackers: d.breathingTrackers ?? {
                resources: [],
                states: [],
            },
        };
    }
    /** Lado da ficha (principal ou secundária) de uma chave de Respiração, com o nível atual dele. Nulo se não há. */
    _catalogSide(key) {
        const d = this.document.system.derived;
        const k = String(key ?? '').toLowerCase();
        const secondaryKey = String(d.secondaryBreathing?.key ?? '').toLowerCase();
        const primaryKey = String(d.breathing?.key ?? '').toLowerCase();
        if (secondaryKey && k === secondaryKey && k !== primaryKey) {
            return {
                source: d.secondaryBreathing,
                level: d.secondaryLevel,
            };
        }
        return d.breathing
            ? {
                  source: d.breathing,
                  level: d.breathingLevel,
              }
            : null;
    }
    /** Formas do catálogo das Respirações ativas (principal e secundária), no nível de cada uma. Sem Item, só o catálogo as lista. */
    _catalogRows(d) {
        return catalogRowsOf(d, this.document.system.resources.pdr.value, {
            sistema: this.document.system,
            rodada: game.combat?.started ? game.combat.round : 0,
        });
    }
    /**
     * Soltar um item de outra ficha (arma ou gear) inicia a troca, em vez de copiar: a origem é a ficha de onde veio.
     * Qualquer ficha aceita o drop (a permissão é checada na troca). Formas do compêndio ou de outro ator entram
     * se a Respiração for da ficha; o resto só copia numa ficha editável.
     */
    _canDragDrop() {
        return true;
    }
    async _onDropItem(event, item) {
        if (
            TRADE_ITEM_TYPES.includes(item.type) &&
            item.parent &&
            item.parent.documentName === 'Actor' &&
            item.parent !== this.document
        ) {
            await startItemTrade({
                source: item.parent,
                item,
                destination: this.document,
            });
            return null;
        }
        if (ITEM_TYPES.includes(item.type) && item.parent !== this.document) {
            if (!this.isEditable) return null;
            return dropTypedForm(this.document, item);
        }
        if (!this.isEditable) return null;
        return super._onDropItem(event, item);
    }
    /** Enviar um item desta ficha para outra (arma ou gear). */
    static async _onSendItem(event, target) {
        const item = this._itemFrom(target);
        if (item && this.document.isOwner)
            await startItemTrade({
                source: this.document,
                item,
            });
    }
    /** Enviar dinheiro (mundo ou Moedas de Honra) para outra ficha de Caçador. */
    static async _onSendMoney() {
        if (this.document.isOwner)
            await startMoneyTrade({
                source: this.document,
            });
    }
    /** Mestre libera ou fecha esta ficha de NPC para receber trocas dos jogadores. */
    static async _onToggleTradeOpen() {
        if (!game.user.isGM) return;
        await setTradeOpen(
            this.document,
            !(this.document.getFlag(SYSTEM_ID, 'tradeOpen') === true)
        );
    }
    /**
     * Breathing passives (always on): rule text + live state for the automated ones. Pedra's Quebra has no catalog
     * entry (legacy passive), so it is listed when the breathing is Pedra.
     */
    _passivesContext(forms) {
        const actor = this.document;
        const p = actor.system.passives;
        const key = actor.system.derived.breathing?.key;
        const weapon = actor.items.find((i) => i.type === 'weapon' && i.system.equipped);
        const state = (f) => {
            if (f.id === 'chamas_01') {
                if (!weapon)
                    return {
                        auto: true,
                        text: 'Equipe uma arma: Fogo Fátuo acumula nela.',
                    };
                const t = flameTier(weapon.system.heat);
                return {
                    auto: true,
                    text: `${weapon.name}: Esquentar ${t.heat}/60 · acerto +${t.hit} · dano da arma +${t.weaponDamage}${t.techniqueDie ? ` · técnicas +${t.techniqueDie}` : ''}${t.multiplier > 1 ? ' · ×1,5 e 2 de dano por turno' : ''}`,
                };
            }
            if (f.id === 'metal_05')
                return {
                    auto: true,
                    text: 'Automático: no crítico de ataque, o cartão oferece o ataque do Martelo.',
                };
            if (f.id === 'vento_01')
                return {
                    auto: true,
                    wind: true,
                    text: `Batalha: ${p.windCut} Cortante/Perfurante · ${p.windBleed} Sangramento/Infecção · Cicatrizes +${p.scars} CAR · Resistência Vital +${p.windVit} VIT`,
                };
            if (f.id === 'neve_08')
                return {
                    auto: true,
                    freeze: true,
                    ready: p.freeze >= FREEZE_STACKS,
                    text: `Congelar ${p.freeze}/${FREEZE_STACKS} (sobe ao confirmar o acerto da 1ª Forma no chat)`,
                };
            return {
                auto: false,
                text: 'Regra escrita: aplique com um lembrete ou pelo Mestre.',
            };
        };
        const list = forms
            .filter((f) => f.passive)
            .map((f) => ({
                id: f.id,
                name: f.name.replace(/\s*\*\(.*?\)\*\s*/, ''),
                description: f.description,
                ...state(f),
            }));
        if (key === 'pedra') {
            list.unshift({
                id: 'pedra_quebra',
                name: 'Quebra (passiva da Pedra)',
                auto: true,
                description:
                    'Cada ação que causa dano de Concussão com a arma dá 1 Quebra nela, até o valor de FOR. Cada Quebra reduz em 1 a margem de crítico da arma. Zera no fim do combate.',
                text: weapon
                    ? `${weapon.name}: Quebra ${weapon.system.stoneBreak} · crítico ${weaponThreshold(actor, weapon)}+`
                    : 'Equipe uma arma de Concussão.',
            });
        }
        return list;
    }
    /** Inventário rows, details and the equipped weapon (Combate panel). */
    async _inventoryContext() {
        const actor = this.document;
        const sys = actor.system;
        const enrich = (html, item) =>
            foundry.applications.ux.TextEditor.implementation.enrichHTML(html ?? '', {
                relativeTo: item,
            });
        // Mockup order: weapons (ordered by type), consumables, equipment, materials, mission items; then manual sort, then name.
        const ORDER = ['weapon', 'consumivel', 'equipamento', 'material', 'missao'];
        const rank = (i) => ORDER.indexOf(i.type === 'weapon' ? 'weapon' : i.system.category);
        const items = actor.items.contents
            .filter((i) => i.type === 'weapon' || i.type === 'gear')
            .sort((a, b) => {
                const r = rank(a) - rank(b);
                if (r !== 0) return r;
                if (a.type === 'weapon' && b.type === 'weapon') {
                    const t = weaponTypeLabel(a.system).localeCompare(
                        weaponTypeLabel(b.system),
                        'pt-BR',
                        { sensitivity: 'base' }
                    );
                    if (t !== 0) return t;
                }
                return a.sort - b.sort || a.name.localeCompare(b.name, 'pt-BR');
            });
        if (!items.some((i) => i.id === this._nasInv.selected))
            this._nasInv.selected = items[0]?.id ?? null;
        const rows = await Promise.all(
            items.map(async (item) => {
                const s = item.system;
                const isWeapon = item.type === 'weapon';
                const meta = isWeapon
                    ? {
                          label: weaponTypeLabel(s),
                          icon: 'fa-khanda',
                      }
                    : (GEAR_CATEGORIES[s.category] ?? GEAR_CATEGORIES.equipamento);
                const profile = isWeapon ? s.profile : null;
                const proficient = isWeapon && weaponProficient(sys, item);
                const facts = isWeapon
                    ? [
                          profile?.name
                              ? {
                                    label: 'Perfil',
                                    value: profile.name,
                                }
                              : null,
                          profile
                              ? {
                                    label: 'Dano',
                                    value: profileLabel(s, profile, sys.level),
                                }
                              : null,
                          profile
                              ? {
                                    label: 'Crítico',
                                    value: `${weaponThreshold(actor, item, profile)}–20${s.stoneBreak ? ` (Quebra ${s.stoneBreak})` : ''}`,
                                }
                              : null,
                          s.range
                              ? {
                                    label: 'Alcance',
                                    value: s.range,
                                }
                              : null,
                          s.properties
                              ? {
                                    label: 'Propriedades',
                                    value: s.properties,
                                }
                              : null,
                          {
                              label: 'Proficiência',
                              value: proficient ? 'Sim' : 'Não: sem atributo no acerto e no dano',
                          },
                          s.heat
                              ? {
                                    label: 'Esquentar',
                                    value: `${s.heat}/60 (Fogo Fátuo)`,
                                }
                              : null,
                          s.requirement
                              ? {
                                    label: 'Requisito',
                                    value: s.requirement,
                                }
                              : null,
                      ].filter(Boolean)
                    : [
                          s.heal
                              ? {
                                    label: 'Cura',
                                    value: s.heal,
                                }
                              : null,
                          s.effect
                              ? {
                                    label: 'Efeito',
                                    value: s.effect,
                                }
                              : null,
                      ].filter(Boolean);
                return {
                    id: item.id,
                    name: item.name,
                    searchName: item.name.toLocaleLowerCase('pt-BR'),
                    img: item.img,
                    isWeapon,
                    category: isWeapon ? 'arma' : s.category,
                    typeLabel: meta.label,
                    typeIcon: meta.icon,
                    quantity: s.quantity,
                    weight: s.weight ? kg(s.weight) : '',
                    total: s.quantity * s.weight,
                    rarity: s.rarity,
                    rarityLabel: RARITIES[s.rarity] ?? s.rarity,
                    equipped: s.equipped,
                    usable:
                        !isWeapon &&
                        (s.category === 'consumivel' || Boolean(s.heal) || Boolean(s.effect)),
                    selected: item.id === this._nasInv.selected,
                    facts,
                    profiles: isWeapon
                        ? s.profiles.map((p, i) => ({
                              index: i,
                              name: p.name || `Perfil ${i + 1}`,
                              active: i === s.profileIndex,
                          }))
                        : [],
                    profileName: profile?.name ?? '',
                    damage: profile ? profileLabel(s, profile, sys.level) : '',
                    crit: profile ? weaponThreshold(actor, item, profile) : null,
                    twoStrikes: (profile?.attacks ?? 1) > 1,
                    proficient,
                    // Legacy name on the sheet text: the weapon is proficient by name and the toggle stays locked.
                    proficientLocked: isWeapon && proficientByLegacyName(sys, item),
                    descriptionHTML: await enrich(s.description, item),
                };
            })
        );
        return {
            inventory: rows,
            inventoryWeight: kg(rows.reduce((t, r) => t + r.total, 0)),
            inventoryCount: rows.reduce((t, r) => t + r.quantity, 0),
            invFilters: INV_FILTERS.map((f) => ({
                ...f,
                active: f.id === this._nasInv.filter,
            })),
            invSearch: this._nasInv.search,
            equippedWeapon: rows.find((r) => r.isWeapon && r.equipped) ?? null,
        };
    }
    /** Filter + search in the DOM (no re-render); hides rows that do not match. */
    _applyInventoryFilter() {
        const { filter, search } = this._nasInv;
        const q = search.trim().toLocaleLowerCase('pt-BR');
        let shown = 0;
        this.element.querySelectorAll('.nas-inv-row').forEach((row) => {
            const ok =
                (filter === 'all' || row.dataset.category === filter) &&
                (!q || row.dataset.name.includes(q));
            row.hidden = !ok;
            if (ok) shown++;
        });
        const empty = this.element.querySelector('.nas-inv-noresult');
        if (empty) empty.hidden = shown > 0 || !this.document.items.size;
    }
    /** Minimize/restore through sheet-ui: the sheet's CSS minimums otherwise keep an empty frame on screen. */
    async minimize(...args) {
        return minimizeSheet(this, () => super.minimize(...args));
    }
    async maximize(...args) {
        return maximizeSheet(
            this,
            () => super.maximize(...args),
            SlayerSheet.DEFAULT_OPTIONS.position
        );
    }
    /** Guarda quais <details data-keep> estavam abertos e a posição de rolagem: re-render fecha blocos e zera scrollTop. */
    async _preRender(context, options) {
        await super._preRender(context, options);
        this._openKeep = new Set(
            [...(this.element?.querySelectorAll('details[data-keep][open]') ?? [])].map(
                (el) => el.dataset.keep
            )
        );
        this._savedScroll = saveScrollPositions(this.element);
    }
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.element?.querySelectorAll('details[data-keep]').forEach((el) => {
            el.open = this._openKeep?.has(el.dataset.keep) ?? false;
        });
        animateBars(this);
        restoreScrollPositions(this.element, this._savedScroll);
        if (this.isEditable) {
            const levels = breathingLevelsOf(this.document.system.derived);
            const syncKey = JSON.stringify(levels);
            if (Object.keys(levels).length && syncKey !== this._lastSyncedBreathing) {
                this._lastSyncedBreathing = syncKey;
                syncTypedForms(this.document).catch((error) =>
                    console.error('[night-assassins] liberação de Formas falhou', error)
                );
            }
        }
        const search = this.element.querySelector('.nas-inv-search input');
        if (search) {
            // Nameless field: keep it out of submitOnChange and filter as the user types.
            search.addEventListener('change', (ev) => ev.stopPropagation());
            search.addEventListener('input', (ev) => {
                this._nasInv.search = ev.target.value;
                this._applyInventoryFilter();
            });
        }
        this._applyInventoryFilter();
        // Reminder form fields are nameless drafts: keep their changes out of submitOnChange.
        this.element
            .querySelector('.nas-reminder-form')
            ?.addEventListener('change', (ev) => ev.stopPropagation());
        // Resistance/Vulnerability selects are nameless drafts too.
        this.element
            .querySelectorAll('.nas-resv-form')
            .forEach((f) => f.addEventListener('change', (ev) => ev.stopPropagation()));
        this.element
            .querySelector('.nas-dual-secondary')
            ?.addEventListener('change', (ev) => this.#onSecondaryChange(ev));
    }
    _itemFrom(target) {
        return this.document.items.get(target.closest('[data-item-id]')?.dataset.itemId) ?? null;
    }
    static _onInvFilter(event, target) {
        this._nasInv.filter = target.dataset.filter;
        this.element.querySelectorAll("[data-action='invFilter']").forEach((b) => {
            const on = b === target;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', String(on));
        });
        this._applyInventoryFilter();
    }
    static _onInvSelect(event, target) {
        const id = target.closest('[data-item-id]')?.dataset.itemId;
        if (!id) return;
        this._nasInv.selected = id;
        this.element.querySelectorAll('.nas-inv-row').forEach((r) => {
            r.classList.toggle('is-selected', r.dataset.itemId === id);
            r.setAttribute('aria-selected', String(r.dataset.itemId === id));
        });
        this.element.querySelectorAll('.nas-inv-detail').forEach((d) => {
            d.hidden = d.dataset.itemId !== id;
        });
    }
    static async _onEquipItem(event, target) {
        const item = this._itemFrom(target);
        if (item && this.isEditable) await toggleEquip(this.document, item);
    }
    /** Liga/desliga a proficiência da arma (flag do item). Com o nome escrito na ficha legada, fica travado. */
    static async _onToggleProficient(event, target) {
        const item = this._itemFrom(target);
        if (!item || !this.isEditable || item.type !== 'weapon') return;
        if (proficientByLegacyName(this.document.system, item)) return;
        await item.update({
            'system.proficient': !weaponProficient(this.document.system, item),
        });
    }
    /** Attack with the clicked weapon, else the equipped one, else bare Acerto (crit 20). Shift skips the dialog. */
    static async _onAttackWeapon(event, target) {
        const actor = this.document;
        // Ação de Ataque já gasta: barra antes do diálogo (aviso em attackWithWeapon, sem rolagem).
        if (ataqueGasto(actor))
            return ui.notifications.warn(`${actor.name}: Ação de Ataque já usada neste turno.`);
        const item =
            this._itemFrom(target) ??
            actor.items.find((i) => i.type === 'weapon' && i.system.equipped) ??
            null;
        const opts = event.shiftKey
            ? {
                  mode: 'normal',
              }
            : await askAttack(actor, item, {
                  mode: 'normal',
              });
        if (opts) await attackWithWeapon(actor, item, opts);
    }
    static async _onUseItem(event, target) {
        const item = this._itemFrom(target);
        if (item) await useGear(this.document, item);
    }
    static _onEditItem(event, target) {
        this._itemFrom(target)?.sheet.render({
            force: true,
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
    static async _onDeleteItem(event, target) {
        const item = this._itemFrom(target);
        if (!item || !this.isEditable) return;
        const ok = await nasConfirm({
            window: {
                title: 'Descartar item',
            },
            content: `<p>Descartar <strong>${item.name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}</strong>${item.system.quantity > 1 ? ` (${item.system.quantity} unidades)` : ''}? Não dá para desfazer.</p>`,
            rejectClose: false,
        });
        if (ok) {
            await item.delete();
            if (ITEM_TYPES.includes(item.type)) await recordRemovedForm(this.document, item);
        }
    }
    static async _onAddCatalogWeapon() {
        if (!this.isEditable) return;
        const [created] = (await addWeaponFromCatalog(this.document)) ?? [];
        if (created) this._nasInv.selected = created.id;
    }
    static async _onCreateItem() {
        if (!this.isEditable) return;
        const [item] = await this.document.createEmbeddedDocuments('Item', [
            {
                name: 'Novo item',
                type: 'gear',
            },
        ]);
        this._nasInv.selected = item.id;
        item.sheet.render({
            force: true,
        });
    }
    static async _onSetProfile(event, target) {
        const item = this._itemFrom(target);
        if (item && this.isEditable)
            await item.update({
                'system.profileIndex': Number(target.dataset.index) || 0,
            });
    }
    /** Native tab switch, no re-render. The entrance fade runs only here, never when a saved field re-renders. */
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
    static async _onAttribute(event, target) {
        const attrId = target.dataset.attribute;
        if (!ATTR[attrId]) return;
        await this._roll(event, {
            label: `Teste de ${ATTR[attrId].full}`,
            attrId,
            channel: 'teste',
        });
    }
    static async _onSkill(event, target) {
        const skill = SKILLS.find((s) => s.name === target.dataset.skill);
        if (!skill) return;
        let channel = 'teste';
        if (skill.name === 'Percepção') {
            channel = await DialogV2.wait(
                nasDialog({
                    window: {
                        title: 'Percepção',
                    },
                    content: '<p>Qual sentido?</p>',
                    buttons: [
                        {
                            action: 'percepcaoVisual',
                            label: 'Visual',
                            default: true,
                        },
                        {
                            action: 'percepcaoAuditiva',
                            label: 'Auditiva',
                        },
                        {
                            action: 'teste',
                            label: 'Geral',
                        },
                        {
                            action: 'cancel',
                            label: 'Cancelar',
                            callback: () => false,
                        },
                    ],
                    rejectClose: false,
                })
            );
            if (!channel) return;
        }
        const label =
            channel === 'percepcaoVisual'
                ? 'Percepção visual'
                : channel === 'percepcaoAuditiva'
                  ? 'Percepção auditiva'
                  : skill.name;
        await this._roll(event, {
            label,
            attrId: skill.attr,
            channel,
        });
    }
    /** Bloqueio/Esquiva go through the test dialog; Acerto is the attack sequence (equipped weapon or bare). */
    static async _onCombat(event, target) {
        const test = COMBAT_TESTS[target.dataset.test];
        if (!test) return;
        if (target.dataset.test === 'acerto')
            return SlayerSheet._onAttackWeapon.call(this, event, target);
        await this._roll(event, {
            label: test.label,
            attrId: test.attrs[0],
            channel: target.dataset.test,
            critFolego: true,
        });
    }
    static async _onInitiative(event) {
        const opts = {
            label: 'Iniciativa (proposta de mesa)',
            attrId: 'dex',
            channel: 'iniciativa',
        };
        return rollInitiativeProposal(this.document, event, {
            rollOutOfCombat: (e) => this._roll(e, opts),
        });
    }
    /** Every d20 test goes through the pre-roll dialog (reminders, manual bonus, CD, mode); Shift-click rolls straight away. */
    async _roll(event, opts) {
        const choice = event?.shiftKey
            ? {
                  mode: 'normal',
                  manual: '',
              }
            : await askRoll(this.document, {
                  ...opts,
                  mode: 'normal',
              });
        if (!choice) return;
        await rollCheck(this.document, {
            ...opts,
            ...choice,
        });
    }
    /** Free damage roll (legacy damage dialog): entries, weapon damage, presets, PDR, critical. */
    static async _onRollDamageDialog() {
        const res = await askDamage(this.document, {
            title: 'Rolar dano',
        });
        if (res) await rollDamageEntries(this.document, res);
    }
    /** Reminder form in the Estados tab: nameless inputs (kept out of submitOnChange), read on click. */
    static async _onAddReminder(event, target) {
        if (!this.isEditable) return;
        const box = target.closest('.nas-reminder-form');
        const val = (cls) => box.querySelector(cls)?.value ?? '';
        const label = val('.r-label').trim();
        if (!label)
            return ui.notifications.warn(
                'Dê um nome ao lembrete (ex.: Manobra: Vantagem no próximo acerto).'
            );
        const mode = val('.r-mode');
        const bonus = val('.r-bonus').trim();
        if (!mode && !bonus)
            return ui.notifications.warn(
                'O lembrete precisa de um modo (Vantagem/Desvantagem) ou de um bônus.'
            );
        await addReminder(this.document, {
            label,
            scope: val('.r-scope'),
            mode,
            bonus,
            uses: Math.max(0, Math.trunc(Number(val('.r-uses')) || 0)),
        });
    }
    static async _onRemoveReminder(event, target) {
        if (this.isEditable) await removeReminder(this.document, target.dataset.id);
    }
    /** Resistência/Vulnerável por tipo de dano (Tipos de Dano): editável só pelo Mestre. */
    static async _addDefense(target, key) {
        if (!this.isEditable || !game.user.isGM) return;
        const type = target.closest('.nas-resv-form')?.querySelector('.resv-type')?.value;
        if (!type) return;
        const sys = this.document.system;
        const list = sys[key] ?? [];
        if (list.includes(type))
            return ui.notifications.info(
                `${this.document.name}: ${DAMAGE_TYPES[type] ?? type} já está na lista.`
            );
        await this.document.update({
            [`system.${key}`]: [...list, type],
        });
    }
    static async _removeDefense(target, key) {
        if (!this.isEditable || !game.user.isGM) return;
        const sys = this.document.system;
        await this.document.update({
            [`system.${key}`]: (sys[key] ?? []).filter((t) => t !== target.dataset.type),
        });
    }
    static _onAddResistance(event, target) {
        return this._addDefense(target, 'resistances');
    }
    static _onRemoveResistance(event, target) {
        return this._removeDefense(target, 'resistances');
    }
    static _onAddVulnerability(event, target) {
        return this._addDefense(target, 'vulnerabilities');
    }
    static _onRemoveVulnerability(event, target) {
        return this._removeDefense(target, 'vulnerabilities');
    }
    static async _onUseFreeze() {
        if (this.isEditable) await useFreeze(this.document);
    }
    /** Usar de Origem ou Classe (module/apps/origin-class-use.mjs): debita PDR quando a fonte dá custo e posta o card. */
    static async _onUseClassOriginAbility(event, target) {
        if (!this.isEditable) return;
        await useOriginClassAbility(this.document, target.dataset.key, target.dataset.option ?? '');
    }
    static async _onWindLongRest() {
        if (!this.isEditable) return;
        const ok = await nasConfirm({
            window: {
                title: 'Sangue Especial · descanso longo',
            },
            content:
                '<p>Consolidar o dano da última batalha em Cicatrizes (+CAR) e Resistência Vital (+VIT)? O contador da batalha zera.</p>',
            rejectClose: false,
        });
        if (ok) await windLongRest(this.document);
    }
    /** Estabilizar (Vida e Morte §7): o estabilizador gasta a Ação Única; o alvo é o token marcado (ou ele mesmo). */
    static async _onStabilize() {
        if (!this.isEditable) return;
        await stabilize(this.document);
    }
    static async _onDeathTest() {
        const actor = this.document;
        if (!this.isEditable || actor.system.death?.dead || actor.statuses.has('morto')) return;
        const sys = actor.system;
        const roll = await rollToChat('1d20', actor, `Teste de Morte · ${actor.name} · 1d20 puro`);
        const natural = naturalResult(roll.dice[0]?.results ?? []);
        const res = deathTestResult(natural, {
            marks: sys.death?.marks ?? 0,
            vit: sys.derived.attributes.vit,
        });
        if (res.result === 'stabilized') {
            await postCard(
                actor,
                `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3><p>${esc(actor.name)} está estabilizado e não precisa rolar Teste de Morte.</p></div>`
            );
            return;
        }
        if (res.result === 'wake') {
            const heal = (await new foundry.dice.Roll(res.pdvFormula).evaluate()).total;
            const ex = await applyExhaustion(actor, res.exhaustion, { keepPdv: true });
            if (ex >= 8) {
                await postCard(
                    actor,
                    `<div class="nas-chat-card"><p><strong>${esc(actor.name)}</strong> chega à <strong>Exaustão 8</strong> ao voltar de 0 PDV: morte (Vida e Morte §11). Não desperta.</p></div>`
                );
                return;
            }
            for (const id of ['beira_da_morte', 'estabilizado'])
                if (actor.statuses.has(id)) await actor.toggleStatusEffect(id, { active: false });
            await actor.update({
                'system.resources.pdv.value': Math.max(
                    sys.resources.pdv.value ?? 0,
                    (sys.resources.pdv.value ?? 0) + heal
                ),
                'system.death.marks': 0,
            });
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
        const postDeathImminent = async (reason) => {
            if (actor.system.death?.determinationUsed) {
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
        };
        if (res.result === 'mark') {
            await actor.update({ 'system.death.marks': res.marks });
            if (res.death) {
                const dfAvailable = !actor.system.death?.determinationUsed;
                await postCard(
                    actor,
                    `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
            <p>O corpo luta para continuar vivo. Resultado <strong>${natural}</strong> (natural).</p>
            <p>${esc(actor.name)} ganha <strong>1 Marca de Morte</strong> (${res.marks}/3).</p>
            ${dfAvailable ? `<p><strong>3 Marcas de Morte:</strong> a morte chega; tente a Determinação Final no cartão abaixo.</p>` : ''}</div>`
                );
                await postDeathImminent(`${esc(actor.name)} chega a <strong>3 Marcas de Morte</strong>.`);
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
        const dfAvailable = !actor.system.death?.determinationUsed;
        await postCard(
            actor,
            `<div class="nas-chat-card"><h3>Teste de Morte · ${esc(actor.name)}</h3>
        <p>O corpo luta para continuar vivo. Resultado <strong>20</strong> (natural).</p>
        <p><strong>20 natural:</strong> a morte chega. ${dfAvailable ? `${esc(actor.name)} pode tentar a <strong>Determinação Final</strong>.` : 'Determinação Final já usada neste combate.'}</p></div>`
        );
        await postDeathImminent('A morte chega. <strong>20 natural</strong>.');
    }
    /** Descanso (Mecanica de Descanso.md): 1 benefício por cena; o botão bloqueia enquanto `rest.done`. */
    static async _onRest(event, target) {
        if (!this.isEditable) return;
        await takeRest(this.document, target.dataset.type);
    }
    static async _onRestRelease() {
        if (!this.isEditable || !game.user.isGM) return;
        await releaseRest(this.document);
    }
    static async _onUseForm(event, target) {
        const side = this._catalogSide(target.dataset.breathing);
        const form = side
            ? formsFor(side.source, side.level).find((f) => f.id === target.dataset.form)
            : null;
        if (!form?.unlocked)
            return ui.notifications.warn('Forma ainda não liberada no seu nível de Respiração.');
        const acesso = podeUsarForma(this.document, form.id, {
            breathing: target.dataset.breathing,
        });
        if (!acesso.ok) return ui.notifications.warn(`${form.name}: ${acesso.motivo}`);
        const choice = await askFormLevel(this.document, form);
        if (!choice) return;
        await useForm(this.document, form, choice.level, choice.manual, {
            reminders: choice.reminders,
            messageMode: choice.messageMode,
        });
    }
    static async _onToggleStatus(event, target) {
        if (!this.isEditable) return;
        const id = target.dataset.status;
        if (id === 'exaustao') {
            const cur = this.document.system.death?.exhaustion ?? 0;
            if (this.document.statuses.has('exaustao')) {
                if (cur > 0) return applyExhaustion(this.document, -cur);
            } else if (cur === 0) {
                return applyExhaustion(this.document, 1);
            }
        }
        await this.document.toggleStatusEffect(id);
    }
    static async _onToggleAction(event, target) {
        const key = target.dataset.key;
        if (!this.isEditable || !ACTION_SLOTS.some((s) => s.key === key)) return;
        const actions = this.document.system.actions;
        // Completa = Movimento + Ataque (Tipos de ação.md:64-68): marcar gasta os dois; já gasta por qualquer um, não marca.
        if (key === 'completa') {
            if (actions.movimento || actions.ataque)
                return ui.notifications.warn(
                    'Ação Completa indisponível: Movimento ou Ataque já foi gasto neste turno.'
                );
            if (blockedByDeath(this.document, 'movimento')) return;
            return this.document.update({
                'system.actions.movimento': true,
                'system.actions.ataque': true,
            });
        }
        const used = actions[key];
        // §1: marcar é gastar a ação, e caído não gasta. Desmarcar é correção e continua livre.
        // Reação tem trava própria (Desorientado, Distraído, Desnorteado, Inconsciente, Sonhando): Atordoamento perde o
        // turno, mas a fonte não diz que tira a Reação (Tipos de Status:205-207).
        const kind = key === 'movimento' ? 'movimento' : key === 'reacao' ? 'reacao' : 'agir';
        if (!used && blockedByDeath(this.document, kind)) return;
        await this.document.update({
            [`system.actions.${key}`]: !used,
        });
    }
    static async _onResetTurn() {
        if (!this.isEditable) return;
        await this.document.update(
            Object.fromEntries(ACTION_SLOTS.map((s) => [`system.actions.${s.key}`, false]))
        );
    }
    static async _onDeathMark(event, target) {
        if (!this.isEditable) return;
        const marks = Math.min(
            3,
            Math.max(0, this.document.system.death.marks + Number(target.dataset.delta))
        );
        await this.document.update({
            'system.death.marks': marks,
        });
    }
    static async _onFall(event, target) {
        if (!this.isEditable) return;
        const falls = Math.max(0, this.document.system.death.falls + Number(target.dataset.delta));
        await this.document.update({
            'system.death.falls': falls,
        });
    }
    static async _onExhaustion(event, target) {
        if (!this.isEditable) return;
        const delta = Math.trunc(Number(target.dataset.delta) || 0);
        if (!delta) return;
        await applyExhaustion(this.document, delta);
    }
    /** Ação Épica: spends 5 Fôlego and restores all PDR (Mecanicas_Centrais §Ação Épica); undo only by GM. */
    static async _onToggleEpic() {
        const actor = this.document;
        const sys = actor.system;
        if (!this.isEditable) return;
        if (sys.epic.usedThisArc) {
            if (!game.user.isGM)
                return ui.notifications.warn(
                    'Só o Mestre libera a Ação Épica de novo (novo arco).'
                );
            return actor.update({
                'system.epic.usedThisArc': false,
            });
        }
        if (blockedByDeath(actor, 'agir')) return;
        if (sys.resources.folego.value < 5)
            return ui.notifications.warn('A Ação Épica custa 5 de Fôlego de Combate.');
        const ok = await nasConfirm({
            window: {
                title: 'Ação Épica',
            },
            content:
                '<p>Gastar 5 Fôlego, narrar o Flashback/Memória e recuperar todo o PDR? Depois do golpe vem o Colapso Total.</p>',
            rejectClose: false,
        });
        if (!ok || blockedByDeath(actor, 'agir')) return;
        await actor.update({
            'system.epic.usedThisArc': true,
            'system.resources.folego.value': sys.resources.folego.value - 5,
            'system.resources.pdr.value': sys.resources.pdr.max ?? sys.resources.pdr.value,
        });
        await ChatMessage.implementation.create({
            speaker: ChatMessage.implementation.getSpeaker({
                actor,
            }),
            content: `<p><strong>${actor.name}</strong> usa a <strong>Ação Épica</strong>: −5 Fôlego, PDR cheio, Forma Final. O golpe é Crítico Indefensável; depois, Colapso Total.</p>`,
        });
    }
    /** Damage or healing typed on the sheet (e.g. from a GM narration), through the same rules as the chat cards. */
    static async _onSelfDamage(event, target) {
        const healing = target.dataset.mode === 'heal';
        const amount = await DialogV2.prompt(
            nasDialog({
                window: {
                    title: healing ? 'Curar PDV' : 'Receber dano',
                },
                content: `<label>Quantidade <input type="number" name="amount" min="0" value="0" autofocus></label>`,
                ok: {
                    label: healing ? 'Curar' : 'Aplicar',
                    callback: (ev, button) => Number(button.form.elements.amount.value) || 0,
                },
                rejectClose: false,
            })
        );
        // Aplicação manual pela ficha não é ataque: a Última Chance não se aplica (L69).
        if (amount)
            await applyToActor(this.document, amount, healing, [], {
                naoEAtaque: true,
            });
    }
    static async _onStartCreation() {
        if (!this.isEditable) return;
        const app =
            foundry.applications.instances.get(`nas-creation-${this.document.id}`) ??
            new SlayerCreationApp(this.document);
        await app.render({
            force: true,
        });
    }
    /** Nameless select: the choice is validated here instead of going through submitOnChange. */
    async #onSecondaryChange(event) {
        event.stopPropagation();
        if (!this.isEditable) return;
        const { ok, errors, update } = secondaryUpdate(
            this.document.system,
            event.currentTarget.value
        );
        if (ok) {
            await this.document.update(update);
            syncTypedForms(this.document).catch((error) =>
                console.error('[night-assassins] liberação de Formas falhou', error)
            );
        } else {
            ui.notifications.warn(errors.map((key) => game.i18n.localize(key)).join(' '));
            await this.render();
        }
    }
    static async _onAddVariation() {
        if (this.isEditable) await editVariation(this.document);
    }
    static async _onEditVariation(event, target) {
        const id = target.closest('[data-variation-id]')?.dataset.variationId;
        if (this.isEditable && id) await editVariation(this.document, id);
    }
    static async _onRemoveVariation(event, target) {
        const id = target.closest('[data-variation-id]')?.dataset.variationId;
        if (this.isEditable && id) await deleteVariation(this.document, id);
    }
    static async _onLevelUp() {
        if (!this.isEditable) return;
        await levelUp(this.document);
    }
    /** Descer de nível: desfaz o último nível pelas escolhas gravadas (apps/level-down.mjs). */
    /** Diário: a ficha não tem caderno próprio; as anotações do jogador ficam no Diário J (aba Anotações). */
    static _onAbrirDiario() {
        abrirDiarioJ('notes');
    }
    static async _onLevelDown() {
        if (!this.isEditable) return;
        await levelDown(this.document);
    }
    /** Resetar ficha: duas confirmações, volta à pré-criação (apps/character-reset.mjs). */
    static async _onResetCharacter() {
        if (!this.isEditable) return;
        await resetCharacter(this.document, 'slayer');
    }
    static async _onField() {
        if (!this.isEditable) return;
        await activateField(this.document);
    }
    static async _onAbsoluteForm() {
        if (!this.isEditable) return;
        await activateAbsoluteForm(this.document);
    }
    static async _onSuporteRecuperacao() {
        if (!this.isEditable) return;
        await activateRecuperacao(this.document);
    }
    static async _onSuporteConcentracao() {
        if (!this.isEditable) return;
        await activateConcentracao(this.document);
    }
    static async _onSuporteFolego() {
        if (!this.isEditable) return;
        await recuperarFolego(this.document);
    }
    static async _onSuporteAliado() {
        if (!this.isEditable) return;
        await ajudaDeAliado(this.document);
    }
    static async _onAwakenMundoTransparente() {
        if (!this.isEditable) return;
        const mt = this.document.system.derived?.mundoTransparente;
        if (!mt?.canAwaken) {
            return ui.notifications.warn(
                'Requisitos do Despertar: nível 7+, INT/SAB/FDV permanente ≥ 5 e reconhecimento do Mestre.'
            );
        }
        await this.document.update({
            'system.mundoTransparente.awakened': true,
            'system.mundoTransparente.grade': 1,
        });
        ui.notifications.info(
            `${this.document.name}: Mundo Transparente desperto (Grau I — Despertar).`
        );
    }
    static async _onEvolveMundoTransparente() {
        if (!this.isEditable) return;
        const mt = this.document.system.derived?.mundoTransparente;
        if (!mt?.canEvolve || !mt.nextGrade) {
            return ui.notifications.warn(
                `Evolução exige grau anterior dominado, nível ${mt?.nextMinLevel ?? 12}+ e reconhecimento do Mestre.`
            );
        }
        const roll = await rollCheck(this.document, {
            label: `Mundo Transparente · Evolução para Grau ${mt.nextGrade}`,
            attrId: 'fdv',
            cd: 20,
        });
        if (!roll) return;
        if (roll.total >= 20) {
            await this.document.update({
                'system.mundoTransparente.grade': mt.nextGrade,
            });
            ui.notifications.info(
                `${this.document.name}: Mundo Transparente evoluiu para o Grau ${mt.nextGrade}!`
            );
        } else {
            ui.notifications.info(
                `${this.document.name}: FDV ${roll.total} < CD 20. Mantém o Grau ${mt.grade} sem penalidade.`
            );
        }
    }
    static async _onAwakenMarca() {
        if (!this.isEditable) return;
        const m = this.document.system.derived?.marca;
        if (!m?.canAwaken) {
            return ui.notifications.warn(
                'Despertar a Marca exige nível 12+ e reconhecimento da cena pelo Mestre.'
            );
        }
        const sys = this.document.system;
        let passed = m.nascidoMarcado;
        if (!passed) {
            const roll = await rollCheck(this.document, {
                label: `Marca do Caçador · Despertar (FDV CD ${m.awakenCd})`,
                attrId: 'fdv',
                cd: m.awakenCd,
            });
            if (!roll) return;
            passed = roll.total >= m.awakenCd;
        }
        if (!passed) {
            return ui.notifications.info(
                `${this.document.name}: falhou no despertar da Marca (CD ${m.awakenCd}).`
            );
        }
        let scarAttr = resolveScarAttr({
            scarAttr: sys.marca?.scarAttr,
            gift: sys.gift,
            giftAttr: sys.giftAttr,
        });
        if (!scarAttr) {
            scarAttr = await foundry.applications.api.DialogV2.wait(
                nasDialog({
                    window: {
                        title: 'Marca do Caçador · Atributo da Cicatriz',
                    },
                    content: `<div class="nas-dialog">
                    <p>Escolha o <strong>Atributo da Cicatriz</strong> (+1 adicional enquanto a Marca estiver ativa):</p>
                    <label class="nas-dialog-field">Atributo
                        <select name="scar">
                            ${MARCA_PHYSICAL_ATTRS.map((a) => `<option value="${a}">${a.toUpperCase()}</option>`).join('')}
                        </select>
                    </label>
                </div>`,
                    buttons: [
                        {
                            action: 'ok',
                            label: 'Confirmar',
                            default: true,
                            callback: (e, b) => b.form.elements.scar.value,
                        },
                        {
                            action: 'cancel',
                            label: 'Cancelar',
                            callback: () => false,
                        },
                    ],
                    rejectClose: false,
                })
            );
            if (!scarAttr) return;
        }
        await this.document.update({
            'system.marca.awakened': true,
            'system.marca.scarAttr': scarAttr,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Ressonância da Marca · ${m.nascidoMarcado ? 'Nascido Marcado' : 'Marca Desperta'}</h3>
                <p><strong>${this.document.name}</strong> despertou a Marca do Caçador! Cicatriz: <strong>${scarAttr.toUpperCase()}</strong>.</p>
                <p><strong>Alcance da Ressonância:</strong> ${m.resonanceMeters} m · ${m.nascidoMarcado ? 'Aliados Exterminadores recebem Pulso sem teste; Onis comuns Paralisados até o fim do próximo turno; Luas Inferiores com Desvantagem na próxima Defesa.' : `Aliados Exterminadores testam <strong>FDV CD ${MARCA_PULSE_CD}</strong> para Pulso da Marca; Onis comuns sofrem -1 no próximo ataque; Luas Inferiores -1 na próxima Defesa.`}</p>
            </div>`
        );
    }
    static async _onActivateMarca() {
        if (!this.isEditable) return;
        const sys = this.document.system;
        const m = sys.derived?.marca;
        if (!m?.awakened) return ui.notifications.warn('A Marca ainda não foi desperta.');
        if (m.active) return;
        if (blockedByDeath(this.document, 'habilidade')) return;
        if (sys.marca?.usedThisCombat) {
            return ui.notifications.warn('A Marca só pode ser ativada 1× por combate.');
        }
        if (sys.marca?.needsRestApproval && !game.user.isGM) {
            return ui.notifications.warn(
                'Reativar a Marca sem Descanso Completo exige autorização do Mestre.'
            );
        }
        await this.document.update({
            'system.marca.active': true,
            'system.marca.usedThisCombat': true,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Marca do Caçador Ativa · ${m.nascidoMarcado ? 'Corpo Perfeito' : 'Corpo Marcado'}</h3>
                <p><strong>${this.document.name}</strong> ativou a Marca (Ação Livre · 0 PDR). Crítico vs Oni: <strong>${m.critThresholdOni}–20</strong> · Resistência a Congelante e Mental.</p>
            </div>`
        );
    }
    static async _onDeactivateMarca() {
        if (!this.isEditable) return;
        const sys = this.document.system;
        const m = sys.derived?.marca;
        if (!m?.active) return;
        const price = m.endPrice;
        await this.document.update({
            'system.marca.active': false,
            'system.marca.needsRestApproval': true,
        });
        await applyExhaustion(this.document, price.exhaustion);
        let necHtml = '';
        if (
            price.necroticFormula &&
            (this.document.system.resources?.pdv?.value ?? 0) > 0 &&
            !this.document.statuses.has('morto')
        ) {
            const roll = await rollToChat(
                price.necroticFormula,
                this.document,
                'Preço da Marca · Dano Necrótico Irredutível'
            );
            const curPdv = this.document.system.resources?.pdv?.value ?? 0;
            const nextPdv = Math.max(0, curPdv - roll.total);
            await this.document.update({
                'system.resources.pdv.value': nextPdv,
                'system.death.necrotic': (this.document.system.death?.necrotic ?? 0) + roll.total,
            });
            necHtml = ` e sofreu <strong>${roll.total}</strong> de Dano Necrótico Irredutível (${curPdv} → ${nextPdv} PDV)`;
        }
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Marca Encerrada · Preço Aplicado</h3>
                <p><strong>${this.document.name}</strong> encerrou a Marca: <strong>+${price.exhaustion} Exaustão</strong>${necHtml}.${price.maldicaoFinal ? ' (Lembrete: Maldição Final se morrer definitivamente pelo desgaste.)' : ''}</p>
            </div>`
        );
    }
    static async _onMarcaExtraAttack() {
        if (!this.isEditable) return;
        const sys = this.document.system;
        if (!sys.derived?.marca?.active || sys.marca?.extraAttackUsed) return;
        await this.document.update({
            'system.marca.extraAttackUsed': true,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card"><h3>Frequência Cardíaca Elevada</h3><p><strong>${this.document.name}</strong> realiza +1 Ataque Padrão gratuito após sua Ação de Ataque (1×/combate; não repete Nitoryu/Ryōtō/Terceiro Corte).</p></div>`
        );
    }
    static async _onMarcaCorte() {
        if (!this.isEditable) return;
        const sys = this.document.system;
        const corte = sys.derived?.marca?.corte;
        if (!corte?.usable) {
            return ui.notifications.warn(
                `${corte?.name ?? 'Corte'} exige Marca ativa, 1×/combate e ${MARCA_RUPTURE_PDR} PDR.`
            );
        }
        await this.document.update({
            'system.resources.pdr.value': Math.max(
                0,
                (sys.resources.pdr.value ?? 0) - MARCA_RUPTURE_PDR
            ),
            'system.marca.corteUsed': true,
        });
        await rollToChat(
            corte.formula,
            this.document,
            `${corte.name} (${MARCA_RUPTURE_PDR} PDR · após multiplicadores de crítico vs Oni; não combina com Forma Absoluta–Ruptura / Ação Épica)`
        );
    }
    static async _onMarcaRefuseDeath() {
        if (!this.isEditable) return;
        const sys = this.document.system;
        if (
            !canRefuseDeath({
                active: sys.derived?.marca?.active,
                used: sys.marca?.refuseDeathUsed,
                pdr: sys.resources?.pdr?.value ?? 0,
                hasReaction: !sys.actions?.reacao,
            })
        ) {
            return ui.notifications.warn(
                `Corpo que Recusa a Morte exige Marca ativa, ${MARCA_REFUSE_DEATH_PDR} PDR e Reação disponível.`
            );
        }
        await this.document.update({
            'system.resources.pdr.value': Math.max(
                0,
                (sys.resources.pdr.value ?? 0) - MARCA_REFUSE_DEATH_PDR
            ),
            'system.actions.reacao': true,
            'system.marca.refuseDeathUsed': true,
            'system.resources.pdv.value': Math.max(1, sys.resources.pdv.value ?? 0),
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto"><h3>Corpo que Recusa a Morte</h3><p><strong>${this.document.name}</strong> gastou ${MARCA_REFUSE_DEATH_PDR} PDR e Reação para permanecer com <strong>1 PDV</strong> (não protege contra o preço da própria Marca).</p></div>`
        );
    }
    static async _onMarcaReflex() {
        if (!this.isEditable) return;
        const sys = this.document.system;
        if (!sys.derived?.marca?.active || sys.marca?.reflexUsedThisRound) return;
        await this.document.update({
            'system.marca.reflexUsedThisRound': true,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card"><h3>Reflexo Marcado</h3><p><strong>${this.document.name}</strong> declara <strong>Vantagem</strong> na próxima Defesa desta rodada (1×/rodada).</p></div>`
        );
    }
    static async _onOpenPactoCeremony() {
        if (!this.isEditable) return;
        const app =
            foundry.applications.instances.get(`nas-pacto-ceremony-${this.document.id}`) ??
            new PactoCeremonyApp(this.document);
        await app.render({
            force: true,
        });
    }
    static async _onReplayUrnaVideo() {
        const p = this.document.system.pacto ?? {};
        await playUrnaAnimation({
            title: 'Ritual de Sangue',
            subtitle: p.declaration
                ? `“${p.declaration.slice(0, 90)}”`
                : 'O selo da Urna se rompe.',
            weaponName: p.weaponName || 'Arma de Pacto',
            demonName: p.demonName || '',
            broadcast: true,
        });
    }
    static async _onTogglePactoActive() {
        if (!this.isEditable) return;
        const p = this.document.system.pacto ?? {};
        if ((p.stage ?? 0) < 1) {
            return ui.notifications.warn(
                'Realize primeiro a Cerimônia de Vínculo (Pacto Inicial).'
            );
        }
        const next = !p.active;
        await this.document.update({
            'system.pacto.active': next,
        });
        // Ativação é gratuita e frequente: o vídeo só toca se a setting estiver ligada (padrão desligado). Sem await.
        if (next && pactoAnimationOnActivate()) {
            void playUrnaAnimation({
                title: 'Pacto Desperto',
                subtitle: `${p.demonName || 'O Demônio'} responde ao próprio nome.`,
                weaponName: p.weaponName || 'Arma de Pacto',
                demonName: p.demonName || '',
                broadcast: true,
            });
        }
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>${next ? 'Pacto Desperto' : 'Pacto Recolhido'} · ${p.weaponName || 'Arma de Pacto'}</h3>
                <p><strong>${this.document.name}</strong> ${next ? `pronuncia o nome de <strong>${p.demonName || 'seu Demônio'}</strong> (sem custo de ação, sem PDR).` : `recolhe o poder de <strong>${p.demonName || 'seu Demônio'}</strong>.`}</p>
            </div>`
        );
    }
    static async _onPactoRuptura() {
        if (!this.isEditable) return;
        const p = this.document.system.pacto ?? {};
        const cd = Math.max(1, Number(p.rupturaCd) || 15);
        const fdv = this.document.system.derived?.attributes?.fdv ?? 0;
        const roll = await rollToChat(
            `1d20 + ${fdv}`,
            this.document,
            `Ruptura Temporária · ${p.demonName || 'Demônio'} (FDV vs CD ${cd})`
        );
        const res = rupturaResult({
            total: roll.total,
            cd,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Ruptura Temporária · ${res.success ? 'Sucesso' : 'Falha'}</h3>
                <p>FDV <strong>${res.total}</strong> contra CD individual <strong>${res.cd}</strong>. ${res.success ? 'O portador sustenta o excesso de poder.' : 'O poder não se firma — o Demônio pode reagir ou iniciar uma Disputa de Vontades (Possessão não é automática).'}</p>
                <p class="nas-muted">Só amplia o poder já conhecido: não desbloqueia Liberação (Guia §5, item 4).</p>
            </div>`
        );
    }
    static async _onPactoWillClash() {
        if (!this.isEditable) return;
        const p = this.document.system.pacto ?? {};
        const fdv = this.document.system.derived?.attributes?.fdv ?? 0;
        const demonMod = Number(p.demonWillMod) || 0;
        const cap = pactoAllyCap();
        const allies = await foundry.applications.api.DialogV2.wait(
            nasDialog({
                window: {
                    title: `Disputa de Vontades · ${p.demonName || 'Demônio'}`,
                },
                content: `<div class="nas-dialog">
                <p><strong>Portador:</strong> 1d20 + FDV (${fdv}) + aliados × ${ALLY_WILL_CLASH_BONUS}<br><strong>Demônio:</strong> 1d20 + ${demonMod}</p>
                <label class="nas-dialog-field">Aliados com vínculo intervindo (+${ALLY_WILL_CLASH_BONUS} cada, teto ${cap})<input type="number" name="allies" min="0" max="${cap}" value="0"></label>
                <p class="nas-muted">Cada aliado conta uma vez por cena. O Mestre confere; o sistema não rastreia isso.</p>
            </div>`,
                buttons: [
                    {
                        action: 'roll',
                        label: 'Rolar Disputa',
                        default: true,
                        callback: (e, b) => Number(b.form.elements.allies.value) || 0,
                    },
                    // Callback que devolve false: o Foundry troca retorno null por action ('cancel'); false passa intacto.
                    {
                        action: 'cancel',
                        label: 'Cancelar',
                        callback: () => false,
                    },
                ],
                rejectClose: false,
            })
        );
        if (allies === null || allies === false) return;
        // O teto aplica-se ANTES da rolagem: o bônus de aliados entra no dado do portador.
        const allyCount = clampAllies(allies, cap);
        const allyBonus = allyCount * ALLY_WILL_CLASH_BONUS;
        const rBearer = await rollToChat(
            `1d20 + ${fdv}${allyBonus ? ` + ${allyBonus}` : ''}`,
            this.document,
            `Disputa de Vontades · Portador${allyBonus ? ` (+${allyBonus} aliados)` : ''}`
        );
        const rDemon = await rollToChat(
            `1d20 + ${demonMod}`,
            this.document,
            `Disputa de Vontades · ${p.demonName || 'Demônio'}`
        );
        const res = willClashResult({
            bearerTotal: rBearer.total,
            demonTotal: rDemon.total,
            allies: allyCount,
            naturalBearer: naturalD20(rBearer),
            allyCap: cap,
        });
        // Relê a ficha após as rolagens: a fase e os Marcos podem ter mudado enquanto os dados rolavam.
        const fresh = this.document.system.pacto ?? {};
        const cur = Number(fresh.possessionPhase) || 0;
        const nextPhase = res.possessionAdvances ? advancePossession(cur) : cur;
        const update = {};
        if (res.possessionAdvances) update['system.pacto.possessionPhase'] = nextPhase;
        let markLabel = '';
        if (res.relationMark) {
            // Rótulo numerado: cada 20 natural abre um Marco novo (sem deduplicação).
            const marks = [...(fresh.relationMarks ?? [])];
            const n =
                marks.filter((m) => String(m).startsWith('Disputa de Vontades: 20 natural'))
                    .length + 1;
            markLabel = `Disputa de Vontades: 20 natural #${n}`;
            marks.push(markLabel);
            update['system.pacto.relationMarks'] = marks;
        }
        if (Object.keys(update).length) await this.document.update(update);
        if (possessionReachedTotal(cur, nextPhase)) await this._pactoPhaseThreeMoment(p);
        const demon = esc(p.demonName || 'Demônio');
        const nat = res.naturalBearer !== null ? ` (natural ${res.naturalBearer})` : '';
        const verdict =
            res.reason === 'natural20'
                ? `Vitória do portador por 20 natural: abre o Marco de Relação <em>${esc(markLabel)}</em>.`
                : res.reason === 'natural1'
                  ? `1 natural do portador: o Demônio vence — Possessão Progressiva avança para fase ${nextPhase}/3.`
                  : res.reason === 'empate'
                    ? 'Empate: o portador vence (Guia §5, Opção A).'
                    : res.winner === 'portador'
                      ? 'Portador vence e resiste à tentativa.'
                      : `Demônio vence — Possessão Progressiva avança para fase ${nextPhase}/3.`;
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Disputa de Vontades</h3>
                <p>Portador <strong>${res.bearerTotal}</strong>${nat} vs ${demon} <strong>${res.demonTotal}</strong> — ${verdict}</p>
                ${res.allyCount ? `<p class="nas-muted">Aliados contados: ${res.allyCount} (teto ${cap}).</p>` : ''}
            </div>`
        );
    }
    /** Possessão Total (fase 3): vídeo opcional e aviso de segurança de mesa (v3.0 §12.4). Chamado só na transição de <3 para 3. */
    async _pactoPhaseThreeMoment(p) {
        if (pactoAnimationOnStage()) {
            void playUrnaAnimation({
                title: 'Possessão Total',
                subtitle: 'O Demônio assume o corpo.',
                weaponName: p.weaponName || 'Arma de Pacto',
                demonName: p.demonName || '',
                broadcast: true,
            });
        }
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Possessão Total · Aviso de Mesa</h3>
                <p>Antes de narrar o controle, a mesa confirma os limites de segurança combinados (v3.0 §12.4): tomada de controle, coerção, violência contra aliados e temas emocionais intensos. Quem não estiver confortável pode pedir para pausar ou ajustar a cena.</p>
            </div>`
        );
    }
    /** Avanço de Liberação: a ficha (pactoAdvanceStage) e a macro do Mestre chamam advancePactoStage. */
    static async _onPactoAdvanceStage() {
        if (!this.isEditable) return;
        await advancePactoStage(this.document);
    }
    /**
     * Concessão voluntária (v3.0 §12.1): escolha real do jogador, sem rolagem, com termos escritos.
     * Avança uma fase de Possessão. Na fase 3 não há o que conceder: só avisa.
     */
    static async _onPactoConcession() {
        if (!this.isEditable) return;
        const p = this.document.system.pacto ?? {};
        if ((Number(p.stage) || 0) < 1)
            return ui.notifications.warn('Realize primeiro a Cerimônia de Vínculo.');
        const cur = Number(p.possessionPhase) || 0;
        if (cur >= 3)
            return ui.notifications.warn('Possessão Total já alcançada: não há concessão a fazer.');
        const demon = p.demonName || 'Demônio';
        const terms = await DialogV2.wait(
            nasDialog({
                window: {
                    title: `Concessão Voluntária · ${demon}`,
                },
                content: `<div class="nas-dialog">
                <p>Concessão é uma <strong>escolha sua</strong>: aceitar a proposta do Demônio em troca de poder, informação, proteção ou vantagem. Não há rolagem. A Possessão avança uma fase.</p>
                <label class="nas-dialog-field">Termos combinados (obrigatório)<textarea name="terms" rows="3" maxlength="400" placeholder="O que foi oferecido, o que você aceita e o que custa."></textarea></label>
                <p class="nas-muted">Fase ${cur}/3 → ${Math.min(3, cur + 1)}/3.</p>
            </div>`,
                buttons: [
                    {
                        action: 'concede',
                        label: 'Aceitar concessão',
                        default: true,
                        callback: (e, b) => String(b.form.elements.terms.value ?? '').trim(),
                    },
                    // Callback que devolve false: o Foundry troca retorno null por action ('cancel'); false passa intacto.
                    {
                        action: 'cancel',
                        label: 'Cancelar',
                        callback: () => false,
                    },
                ],
                rejectClose: false,
            })
        );
        if (terms === null || terms === false) return;
        if (!terms)
            return ui.notifications.warn('Descreva os termos da concessão. Nada foi alterado.');
        const fresh = Number(this.document.system.pacto?.possessionPhase) || 0;
        if (fresh !== cur)
            return ui.notifications.warn(
                'A fase de Possessão mudou durante a confirmação. Tente de novo.'
            );
        const next = advancePossession(cur);
        await this.document.update({
            'system.pacto.possessionPhase': next,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>Concessão Voluntária · ${esc(p.weaponName || 'Arma de Pacto')}</h3>
                <p><strong>${esc(this.document.name)}</strong> aceita a proposta de <strong>${esc(demon)}</strong>. Possessão Progressiva: fase ${cur}/3 → <strong>${next}/3</strong> (${esc(POSSESSION_PHASES[next].name)}).</p>
                <p><strong>Termos:</strong> ${esc(terms)}</p>
            </div>`
        );
        if (possessionReachedTotal(cur, next)) await this._pactoPhaseThreeMoment(p);
    }
    /**
     * Manifestar / recolher o familiar (v3.0 §3). Só presença de Roleplay: sem ação, ataque, vida ou bônus.
     * Visibilidade: `oculto` manda o card só a Mestre e donos; `cacadores` e `todos` postam publicamente.
     */
    static async _onPactoFamiliar() {
        if (!this.isEditable) return;
        const p = this.document.system.pacto ?? {};
        if ((Number(p.stage) || 0) < 1)
            return ui.notifications.warn('Realize primeiro a Cerimônia de Vínculo.');
        const form = String(p.familiarForm ?? '').trim();
        if (!form)
            return ui.notifications.warn(
                'Defina a forma familiar (animal) na Cerimônia de Vínculo.'
            );
        const next = !p.familiarManifested;
        // Card oculto precisa de destinatários: confere antes de gravar, para não mudar o estado sem card.
        const oculto = (p.familiarVisible || 'cacadores') === 'oculto';
        const whisperIds = oculto
            ? game.users
                  .filter((u) => u.isGM || this.document.testUserPermission(u, 'OWNER'))
                  .map((u) => u.id)
            : [];
        if (oculto && !whisperIds.length) {
            return ui.notifications.warn(
                'Sem Mestre ou dono para ver o card oculto: nada foi alterado.'
            );
        }
        await this.document.update({
            'system.pacto.familiarManifested': next,
        });
        const demon = p.demonName || 'o Demônio';
        const visible = p.familiarVisible || 'cacadores';
        const scope =
            visible === 'todos'
                ? 'Visível a pessoas comuns (o Demônio escolheu se mostrar).'
                : visible === 'oculto'
                  ? 'Oculto: só o Mestre e os donos da ficha veem este card.'
                  : 'Visível apenas aos Caçadores.';
        const html = `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>${next ? 'Familiar Manifestado' : 'Familiar Recolhido'} · ${esc(form)}</h3>
                <p>${
                    next
                        ? `<strong>${esc(this.document.name)}</strong> manifesta ${esc(demon)} na forma de <strong>${esc(form)}</strong>, ao lado do portador.`
                        : `${esc(demon)} recolhe a forma de <strong>${esc(form)}</strong>.`
                }</p>
                <p class="nas-muted">Presença de Roleplay: sem ação extra, ataque, vida ou bônus passivo (v3.0 §3.4). ${esc(scope)}</p>
            </div>`;
        if (oculto) {
            await chatNotice(this.document, html, {
                whisper: whisperIds,
            });
        } else {
            await chatNotice(this.document, html);
        }
    }
    static async _onPactoRecoverPossession() {
        if (!this.isEditable) return;
        const cur = Number(this.document.system.pacto?.possessionPhase) || 0;
        if (cur <= 0) return;
        const next = recoverPossession(cur);
        await this.document.update({
            'system.pacto.possessionPhase': next,
        });
        ui.notifications.info(
            `${this.document.name}: Possessão Progressiva recuou para fase ${next}/3.`
        );
    }
    static async _onPactWeapon(event, target) {
        if (!this.isEditable) return;
        const item = this.document.items.get(target.closest('[data-item-id]')?.dataset.itemId);
        const wName = item?.name ?? '';
        const match = URNA_WEAPONS.find((u) => u.weapon.toLowerCase() === wName.toLowerCase());
        const existing = foundry.applications.instances.get(
            `nas-pacto-ceremony-${this.document.id}`
        );
        if (existing) await existing.close();
        const app = new PactoCeremonyApp(this.document, {
            weaponName: wName,
            demonName: match?.demon ?? '',
        });
        await app.render({
            force: true,
        });
    }
    static async _onUseFormItem(event, target) {
        if (!this.isEditable) return;
        const item = this.document.items.get(target.dataset.itemId);
        if (!item || !ITEM_TYPES.includes(item.type)) return;
        // Forma com catálogo executa pelo catálogo (buffs, Veneno, Congelar, escolha de dano). Sem catálogo, pela regra tipada.
        const catalogId = item.type === 'form' ? catalogExecIdOf(item.system) : '';
        const side = catalogId ? this._catalogSide(item.system.breathing) : null;
        const catalogForm = side
            ? formsFor(side.source, side.level).find((f) => f.id === catalogId)
            : null;
        if (catalogForm) {
            if (!catalogForm.unlocked)
                return ui.notifications.warn(
                    'Forma ainda não liberada no seu nível de Respiração.'
                );
            const acesso = podeUsarForma(this.document, catalogForm.id, {
                breathing: item.system.breathing,
            });
            if (!acesso.ok) return ui.notifications.warn(`${catalogForm.name}: ${acesso.motivo}`);
            const choice = await askFormLevel(this.document, catalogForm);
            if (!choice) return;
            await useForm(this.document, catalogForm, choice.level, choice.manual, {
                reminders: choice.reminders,
                messageMode: choice.messageMode,
            });
            return;
        }
        const picked = await askFormItemLevel(this.document, item);
        if (picked) await useFormItem(this.document, item, picked);
    }
    static async _onAdjBreathingResource(event, target) {
        if (!this.isEditable) return;
        const key = target.dataset.key;
        const delta = Number(target.dataset.delta) || 0;
        const bKey = target.dataset.breathing || this.document.system.derived?.breathing?.key || '';
        if (key === 'congelar') {
            const next = clampBreathingResource(
                'congelar',
                (this.document.system.passives?.freeze ?? 0) + delta,
                bKey
            );
            return this.document.update({
                'system.passives.freeze': next,
            });
        }
        const cur = Number(this.document.system.breathingResources?.[key]) || 0;
        // Máximo que depende da ficha (Almas Ceifadas): não deixa passar dele, nem corta o que já está gravado.
        const max = this.document.system.derived?.breathingTrackers?.resources?.find(
            (r) => r.key === key
        )?.max;
        const alvo =
            delta > 0 && Number.isFinite(max)
                ? Math.min(cur + delta, Math.max(cur, max))
                : cur + delta;
        const next = clampBreathingResource(key, alvo, bKey);
        await this.document.update({
            'system.breathingResources': {
                ...(this.document.system.breathingResources ?? {}),
                [key]: next,
            },
        });
        const weapon = this.document.items.find((i) => i.type === 'weapon' && i.system.equipped);
        if (weapon && key === 'fogo-fatuo')
            await weapon.update({
                'system.heat': next,
            });
        if (weapon && key === 'quebra')
            await weapon.update({
                'system.stoneBreak': next,
            });
    }
    static async _onToggleBreathingState(event, target) {
        if (!this.isEditable) return;
        const key = target.dataset.key;
        const states = new Set(this.document.system.breathingStates ?? []);
        if (states.has(key)) {
            states.delete(key);
        } else {
            if (key === 'metal-branco') {
                const temp = Number(this.document.system.breathingResources?.temperatura) || 0;
                if (temp < 6) {
                    return ui.notifications.warn(
                        `Metal Branco exige 6 Pontos de Temperatura (atual: ${temp}/6).`
                    );
                }
            }
            states.add(key);
        }
        await this.document.update({
            'system.breathingStates': [...states],
        });
    }
    /**
     * Rola 1d12 para definir a Cor da Nichirin.
     * Fonte: plans/docs-sistema/00 - Sistema/Metal & Cor da Nichirin.md, L50–L54
     * ("O metal não define a Cor. A Cor continua respondendo sozinha (d12 ou escolha do Mestre).").
     */
    static async _onRollNichirinColor() {
        if (!this.isEditable) return;
        const roll = await rollToChat('1d12', this.document, 'Cor da Nichirin (1d12)');
        const cor = corPorD12(roll?.total);
        if (!cor) return;
        await this.document.update({
            'system.nichirin.cor': cor.id,
        });
        await chatNotice(
            this.document,
            `<div class="nas-chat-card"><h3>Cor da Nichirin · ${esc(cor.nome)}</h3><p><strong>${esc(this.document.name)}</strong> rolou <strong>${roll.total}</strong> no 1d12: a lâmina respondeu na cor <strong>${esc(cor.nome)}</strong>.</p></div>`
        );
    }
    /**
     * Interlúdio de Estudar e Decifrar um Fragmento de Pergaminho (INT ou SAB contra CD do Mestre).
     * Fonte: plans/docs-sistema/03 - Respirações/Respiração da Lua.md, L38-L46.
     */
    static async _onEstudarPergaminho(event, target) {
        if (!this.isEditable) return;
        const catalogId = target.dataset.form;
        const formName = target.dataset.name || catalogId;
        if (!catalogId) return;
        const atuais = this.document.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {};
        const st = estadoForma(atuais, catalogId);
        if (st.aprendida || st.compreendidos >= st.fragmentos) {
            return ui.notifications.warn(
                `${formName}: nenhum Fragmento pendente de estudo (${st.compreendidos}/${st.fragmentos}).`
            );
        }
        const cd = st.cdEstudo;
        if (!cd) return ui.notifications.warn(`${formName}: o Mestre define a CD do estudo.`);
        const attrs = this.document.system.derived?.attributes ?? {};
        const escolha = await DialogV2.wait(
            nasDialog({
                window: {
                    title: `Estudar Pergaminho: ${formName}`,
                },
                content: `<div class="nas-dialog">
                    <p>Fragmentos: <strong>${st.fragmentos}/${FRAGMENTOS_POR_FORMA}</strong> · Compreendidos: <strong>${st.compreendidos}/${FRAGMENTOS_POR_FORMA}</strong></p>
                    <label class="nas-dialog-field">Atributo (INT ou SAB)
                        <select name="attr">${ESTUDO_ATRIBUTOS.map((a) => `<option value="${a}">${a} (${attrs[a.toLowerCase()] ?? 0})</option>`).join('')}</select>
                    </label>
                    <p>CD determinada pelo Mestre: <strong>${cd}</strong></p>
                </div>`,
                rejectClose: false,
                buttons: [
                    {
                        action: 'roll',
                        label: 'Rolar Estudo',
                        default: true,
                        callback: (e, b) => ({
                            attr: b.form.elements.attr.value,
                        }),
                    },
                    {
                        action: 'cancel',
                        label: 'Cancelar',
                        callback: () => false,
                    },
                ],
            })
        );
        if (!escolha) return;
        const mod = Number(attrs[escolha.attr.toLowerCase()]) || 0;
        const roll = await rollToChat(
            `1d20 + ${mod}`,
            this.document,
            `Estudar Pergaminho · ${formName} (${escolha.attr} vs CD ${cd})`
        );
        const sucesso = roll.total >= cd;
        // Relê a flag: o Mestre pode ter concedido outro Fragmento enquanto o diálogo estava aberto.
        const next = registrarEstudo(
            this.document.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {},
            catalogId,
            sucesso
        );
        await this.document.setFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY, next);
        const novo = estadoForma(next, catalogId);
        await chatNotice(
            this.document,
            `<div class="nas-chat-card"><h3>Estudar Pergaminho · ${esc(formName)}</h3><p>${esc(escolha.attr)} <strong>${roll.total}</strong> vs CD <strong>${cd}</strong>: ${sucesso ? `<strong>Sucesso</strong> — Fragmento compreendido (${novo.compreendidos}/${FRAGMENTOS_POR_FORMA}).` : '<strong>Falha</strong> — não decifrou completamente; continue os estudos.'}</p></div>`
        );
    }
    /**
     * Interlúdio de Dominar a Forma após compreender os 3 Fragmentos (FOR, DEX ou VIT contra CD do Mestre).
     * Fonte: plans/docs-sistema/03 - Respirações/Respiração da Lua.md, L48-L58.
     */
    static async _onDominarPergaminho(event, target) {
        if (!this.isEditable) return;
        const catalogId = target.dataset.form;
        const formName = target.dataset.name || catalogId;
        if (!catalogId) return;
        const atuais = this.document.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {};
        const st = estadoForma(atuais, catalogId);
        if (st.aprendida) return ui.notifications.info(`${formName}: Forma já aprendida.`);
        if (st.compreendidos < FRAGMENTOS_POR_FORMA) {
            return ui.notifications.warn(
                `${formName}: compreenda os ${FRAGMENTOS_POR_FORMA} Fragmentos antes de dominar (${st.compreendidos}/${FRAGMENTOS_POR_FORMA}).`
            );
        }
        const cd = st.cdDominio;
        if (!cd) return ui.notifications.warn(`${formName}: o Mestre define a CD do domínio.`);
        const attrs = this.document.system.derived?.attributes ?? {};
        const escolha = await DialogV2.wait(
            nasDialog({
                window: {
                    title: `Dominar Forma: ${formName}`,
                },
                content: `<div class="nas-dialog">
                    <p>Todos os <strong>${FRAGMENTOS_POR_FORMA}/${FRAGMENTOS_POR_FORMA}</strong> Fragmentos compreendidos. Teste físico de domínio:</p>
                    <label class="nas-dialog-field">Atributo (FOR, DEX ou VIT)
                        <select name="attr">${DOMINIO_ATRIBUTOS.map((a) => `<option value="${a}">${a} (${attrs[a.toLowerCase()] ?? 0})</option>`).join('')}</select>
                    </label>
                    <p>CD determinada pelo Mestre: <strong>${cd}</strong></p>
                </div>`,
                rejectClose: false,
                buttons: [
                    {
                        action: 'roll',
                        label: 'Rolar Domínio',
                        default: true,
                        callback: (e, b) => ({
                            attr: b.form.elements.attr.value,
                        }),
                    },
                    {
                        action: 'cancel',
                        label: 'Cancelar',
                        callback: () => false,
                    },
                ],
            })
        );
        if (!escolha) return;
        const mod = Number(attrs[escolha.attr.toLowerCase()]) || 0;
        const roll = await rollToChat(
            `1d20 + ${mod}`,
            this.document,
            `Dominar Forma · ${formName} (${escolha.attr} vs CD ${cd})`
        );
        const sucesso = roll.total >= cd;
        const next = registrarDominio(
            this.document.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {},
            catalogId,
            sucesso
        );
        await this.document.setFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY, next);
        await chatNotice(
            this.document,
            `<div class="nas-chat-card"><h3>Dominar Forma · ${esc(formName)}</h3><p>${esc(escolha.attr)} <strong>${roll.total}</strong> vs CD <strong>${cd}</strong>: ${sucesso ? '<strong>Sucesso</strong> — Forma aprendida (respeitando o requisito de Nível de Respiração).' : '<strong>Falha</strong> — não conseguiu dominá-la; continue treinando.'}</p></div>`
        );
    }
    static _onUnfinished() {
        ui.notifications.info(
            'Função reservada para uma etapa posterior do Night Assassins. Nenhuma alteração realizada.'
        );
    }
}
