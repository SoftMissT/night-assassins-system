/**
 * Criação do Oni: grava origem, nível, especialização e a reserva de atributos no ator Oni que já existe (mesmo
 * padrão do SlayerCreationApp). Regras em core/oni-creation.mjs; a origem mostrada vem do catálogo. Cobre Oni
 * completo, Exterminador Corrompido e Minion Oni, além de Kekkijutsu inicial opcional do compêndio.
 */
import { ONI_ORIGINS, ONI_SPECIALIZATIONS, ONI_ATTRIBUTE_CAP } from '../core/oni.mjs';
import {
    MINION_ATTACKS,
    MINION_MAX_LEVEL,
    MINION_PACKAGES,
    MINION_TIERS,
    MINION_WEAKNESSES,
    ONI_ATTRIBUTE_IDS,
    ONI_CREATION_BONUS_COUNT,
    ONI_CREATION_BONUS_VALUE,
    ONI_CREATION_POOL,
    attributePointsUpTo,
    filterInitialKekkijutsus,
    isMinionOni,
    kekkijutsuCreationEligibility,
    oniCreationPreview,
    oniCreationUpdate,
    oniFinalAttributes,
    startingDraft,
    validateOniCreation,
} from '../core/oni-creation.mjs';
import { originEntry } from '../core/oni-catalog.mjs';
import { effectHtml } from '../core/effect-text.mjs';
import { guardActions } from './error-log.mjs';
import { ONI_PDV_AUTO_SKIP } from './oni-pdv-auto.mjs';
import { nasConfirm } from './rolls.mjs';
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const ATTRIBUTE_NAMES = Object.freeze({
    vit: 'Vitalidade',
    dex: 'Destreza',
    for: 'Força',
    car: 'Carisma',
    fdv: 'Força de Vontade',
    int: 'Inteligência',
    sab: 'Sabedoria',
});
const SCALE_LABELS = Object.freeze({
    minion: 'Minion',
    oni_comum: 'Oni Comum',
});
async function loadCompendiumKekkijutsus() {
    const pack = globalThis.game?.packs?.get?.('night-assassins.kekkijutsus');
    if (!pack) return [];
    const docs = await pack.getDocuments();
    return filterInitialKekkijutsus(docs);
}
export class OniCreationApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(actor, options = {}) {
        super({
            id: `nas-oni-creation-${actor.id ?? actor.uuid}`,
            ...options,
        });
        this.actor = actor;
        const s = actor.system;
        const start = startingDraft(s.attributes);
        const creationFlag =
            typeof actor.getFlag === 'function'
                ? actor.getFlag('night-assassins', 'oniCreation')
                : actor.flags?.['night-assassins']?.oniCreation;
        const isMinion = isMinionOni(actor);
        this.draft = {
            creationType: isMinion ? 'minion' : 'oni',
            originId: s.originId || '',
            level: Number(s.level) || 1,
            specializationId: s.specializationId || '',
            assigned: start.assigned,
            bonus: start.bonus,
            fallLevel: Number(s.fallLevel) || 1,
            formerPdrMax: Number(s.formerPdrMax) || 0,
            minionTier: creationFlag?.minionTier || 'comum',
            minionPackage: creationFlag?.minionPackage || 'bruto',
            minionAttack: MINION_ATTACKS[0].id,
            minionTrait: '',
            minionWeakness: MINION_WEAKNESSES[0],
            kekkijutsuId: '',
        };
    }
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'oni-sheet', 'oni-creation'],
        window: {
            title: 'Criação do Oni',
            icon: 'fa-solid fa-scroll',
            resizable: true,
        },
        position: {
            width: 680,
            height: 'auto',
        },
        actions: guardActions(
            {
                apply: this.#onApply,
                cancel: this.#onCancel,
            },
            'OniCreationApp'
        ),
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/apps/oni-creation.hbs',
        },
    };
    get title() {
        return `Criação do Oni: ${this.actor.name}`;
    }
    async _prepareContext() {
        const d = this.draft;
        const check = validateOniCreation(d);
        const origin = originEntry(d.originId);
        const isMinion = d.creationType === 'minion';
        const isCorrupted = !isMinion && d.originId === 'exterminador_corrompido';
        const preview = oniCreationPreview(d);
        const kekkijutsuDocs = await loadCompendiumKekkijutsus();
        const kekkijutsuEligibility = kekkijutsuCreationEligibility(d);
        return {
            creationTypes: [
                {
                    id: 'oni',
                    name: 'Oni Completo',
                    selected: !isMinion,
                },
                {
                    id: 'minion',
                    name: 'Minion Oni (Criação Rápida)',
                    selected: isMinion,
                },
            ],
            isMinion,
            isCorrupted,
            fallLevel: d.fallLevel,
            formerPdrMax: d.formerPdrMax,
            minionTiers: Object.values(MINION_TIERS).map((t) => ({
                id: t.id,
                name: t.name,
                selected: t.id === d.minionTier,
            })),
            minionPackages: Object.values(MINION_PACKAGES).map((p) => ({
                id: p.id,
                name: p.name,
                selected: p.id === d.minionPackage,
            })),
            minionAttacks: MINION_ATTACKS.map((a) => ({
                id: a.id,
                name: `${a.name} (${a.desc})`,
                selected: a.id === d.minionAttack,
            })),
            minionTrait: d.minionTrait,
            minionWeaknesses: MINION_WEAKNESSES.map((w) => ({
                value: w,
                selected: w === d.minionWeakness,
            })),
            origins: Object.entries(ONI_ORIGINS).map(([id, o]) => ({
                id,
                name: o.name,
                selected: id === d.originId,
            })),
            specializations: ONI_SPECIALIZATIONS.map((s) => ({
                id: s.id,
                name: s.name,
                selected: s.id === d.specializationId,
            })),
            attributes: ONI_ATTRIBUTE_IDS.map((id) => ({
                id,
                full: ATTRIBUTE_NAMES[id],
                options: [0, 1, 2, 3, 4].map((value) => ({
                    value,
                    selected: value === d.assigned[id],
                })),
            })),
            bonusSlots: Array.from(
                {
                    length: ONI_CREATION_BONUS_COUNT,
                },
                (_, i) => ({
                    field: `bonus_${i}`,
                    label: `Atributo ${i + 1} do +${ONI_CREATION_BONUS_VALUE}`,
                    options: [
                        {
                            id: '',
                            name: '—',
                            selected: !d.bonus[i],
                        },
                    ].concat(
                        ONI_ATTRIBUTE_IDS.map((id) => ({
                            id,
                            name: `${ATTRIBUTE_NAMES[id]} (${id})`,
                            selected: d.bonus[i] === id,
                        }))
                    ),
                })
            ),
            finals: ONI_ATTRIBUTE_IDS.map((id) => ({
                id,
                value: preview.attributes[id],
            })),
            bonusValue: ONI_CREATION_BONUS_VALUE,
            level: d.level,
            maxLevel: isMinion ? MINION_MAX_LEVEL : 20,
            pointsUpTo: attributePointsUpTo(d.level),
            pool: ONI_CREATION_POOL.join(' / '),
            cap: ONI_ATTRIBUTE_CAP,
            origin: origin
                ? {
                      passive: origin.passive.name,
                      passiveHtml: effectHtml(origin.passive.text),
                      ability: origin.ability.name,
                  }
                : null,
            preview,
            kekkijutsus: kekkijutsuDocs.map((item) => ({
                id: item.id,
                name: item.name,
                scale: SCALE_LABELS[item.system?.escala] ?? item.system?.escala ?? '',
                cost: item.system?.cost ?? 0,
                selected: item.id === d.kekkijutsuId,
            })),
            kekkijutsuEligibility,
            errors: check.errors,
            ok: check.ok,
        };
    }
    _onRender(context, options) {
        super._onRender(context, options);
        for (const el of this.element.querySelectorAll('[data-field]')) {
            el.addEventListener('change', (event) => this._onField(event.currentTarget));
        }
    }
    /** Atualiza o rascunho a partir de um campo e redesenha. Nada é gravado no ator aqui. */
    _onField(el) {
        const field = el.dataset.field;
        const value = el.value;
        if (field === 'creationType') {
            this.draft.creationType = value === 'minion' ? 'minion' : 'oni';
            if (this.draft.creationType === 'minion') {
                this.draft.level = Math.max(1, Math.min(MINION_MAX_LEVEL, this.draft.level || 1));
                if (!this.draft.originId) this.draft.originId = 'oni_comum';
            }
        } else if (
            field === 'originId' ||
            field === 'specializationId' ||
            field === 'minionTier' ||
            field === 'minionPackage' ||
            field === 'minionAttack' ||
            field === 'minionTrait' ||
            field === 'minionWeakness' ||
            field === 'kekkijutsuId'
        ) {
            this.draft[field] = value;
        } else if (field === 'level') {
            this.draft.level = Math.trunc(Number(value)) || 1;
        } else if (field === 'fallLevel' || field === 'formerPdrMax') {
            this.draft[field] = Math.trunc(Number(value)) || 0;
        } else if (field.startsWith('att_')) {
            this.draft.assigned[field.slice(4)] = Math.trunc(Number(value));
        } else if (field.startsWith('bonus_')) {
            this.draft.bonus[Number(field.slice(6))] = value;
        }
        this.render();
    }
    /** Fecha a janela de criação sem gravar nada no ator nem criar itens. */
    static async #onCancel() {
        return this.close();
    }
    /** Grava a criação no ator, se a reserva e os campos estiverem válidos. */
    static async #onApply() {
        if (!this.actor.isOwner)
            return ui.notifications.warn('Sem permissão para editar este Oni.');
        const result = oniCreationUpdate(this.draft);
        if (!result.ok) return ui.notifications.warn(`Criação do Oni: ${result.errors.join(' ')}`);
        // Atributos já gravados e diferentes do total final (reserva mais o +1, ou pacote de Minion): pede confirmação antes de substituí-los.
        const current = this.actor.system.attributes ?? {};
        const final =
            this.draft.creationType === 'minion'
                ? MINION_PACKAGES[this.draft.minionPackage].attributes
                : oniFinalAttributes(this.draft.assigned, this.draft.bonus);
        const overwrites = ONI_ATTRIBUTE_IDS.some((id) => (Number(current[id]) || 0) !== final[id]);
        const hasValues = ONI_ATTRIBUTE_IDS.some((id) => (Number(current[id]) || 0) > 0);
        if (hasValues && overwrites) {
            const ok = await nasConfirm({
                window: {
                    title: 'Substituir atributos',
                },
                content:
                    '<p>Os atributos atuais deste Oni serão substituídos pela reserva e pelo +1 escolhidos. Continuar?</p>',
                rejectClose: false,
            });
            if (!ok) return;
        }
        // A criação grava o nível sem rolar o PDV automático (ao subir de nível pela ficha, sim): ver oni-pdv-auto.mjs.
        await this.actor.update(result.update, {
            [ONI_PDV_AUTO_SKIP]: true,
        });
        // Criação deixa PDV e PDK no máximo, como a Slayer faz ao terminar a criação.
        const { pdv, pdk } = this.actor.system.resources;
        const fill = {};
        if (pdv.max !== null && pdv.max !== undefined) fill['system.resources.pdv.value'] = pdv.max;
        if (pdk.max !== null && pdk.max !== undefined) fill['system.resources.pdk.value'] = pdk.max;
        if (Object.keys(fill).length) await this.actor.update(fill);
        if (this.draft.kekkijutsuId) {
            const docs = await loadCompendiumKekkijutsus();
            const chosen = docs.find((item) => item.id === this.draft.kekkijutsuId);
            if (chosen) {
                const raw =
                    typeof chosen.toObject === 'function'
                        ? chosen.toObject()
                        : foundry.utils.duplicate(chosen);
                delete raw._id;
                await this.actor.createEmbeddedDocuments('Item', [raw]);
            }
        }
        ui.notifications.info(
            `${this.actor.name}: origem, nível, especialização e atributos gravados.`
        );
        return this.close();
    }
}
