/**
 * Criação do Oni: grava origem, nível, especialização e a reserva de atributos no ator Oni que já existe (mesmo
 * padrão do SlayerCreationApp). Regras em core/oni-creation.mjs; a origem mostrada vem do catálogo. Não cria ator
 * novo e não cobre Minion nem Slayer→Oni.
 */
import { ONI_ORIGINS, ONI_SPECIALIZATIONS, ONI_ATTRIBUTE_CAP } from '../core/oni.mjs';
import {
    ONI_ATTRIBUTE_IDS,
    ONI_CREATION_BONUS_COUNT,
    ONI_CREATION_BONUS_VALUE,
    ONI_CREATION_POOL,
    attributePointsUpTo,
    oniCreationUpdate,
    oniFinalAttributes,
    startingDraft,
    validateOniCreation,
} from '../core/oni-creation.mjs';
import { originEntry } from '../core/oni-catalog.mjs';
import { guardActions } from './error-log.mjs';

const { HandlebarsApplicationMixin, ApplicationV2, DialogV2 } = foundry.applications.api;

const ATTRIBUTE_NAMES = Object.freeze({
    vit: 'Vitalidade',
    dex: 'Destreza',
    for: 'Força',
    car: 'Carisma',
    fdv: 'Força de Vontade',
    int: 'Inteligência',
    sab: 'Sabedoria',
});

export class OniCreationApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(actor, options = {}) {
        super({ id: `nas-oni-creation-${actor.id}`, ...options });
        this.actor = actor;
        const s = actor.system;
        const start = startingDraft(s.attributes);
        this.draft = {
            originId: s.originId || '',
            level: Number(s.level) || 1,
            specializationId: s.specializationId || '',
            assigned: start.assigned,
            bonus: start.bonus,
        };
    }

    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'oni-sheet', 'oni-creation'],
        window: { title: 'Criação do Oni', icon: 'fa-solid fa-scroll', resizable: true },
        position: { width: 680, height: 'auto' },
        actions: guardActions({
            apply: this.#onApply,
        }, 'OniCreationApp'),
    };

    static PARTS = {
        body: { template: 'systems/night-assassins/templates/apps/oni-creation.hbs' },
    };

    get title() {
        return `Criação do Oni: ${this.actor.name}`;
    }

    async _prepareContext() {
        const d = this.draft;
        const check = validateOniCreation(d);
        const origin = originEntry(d.originId);
        return {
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
                options: [0, 1, 2, 3, 4].map((value) => ({ value, selected: value === d.assigned[id] })),
            })),
            bonusSlots: Array.from({ length: ONI_CREATION_BONUS_COUNT }, (_, i) => ({
                field: `bonus_${i}`,
                label: `Atributo ${i + 1} do +${ONI_CREATION_BONUS_VALUE}`,
                options: [{ id: '', name: '—', selected: !d.bonus[i] }].concat(
                    ONI_ATTRIBUTE_IDS.map((id) => ({
                        id,
                        name: `${ATTRIBUTE_NAMES[id]} (${id})`,
                        selected: d.bonus[i] === id,
                    }))
                ),
            })),
            finals: ONI_ATTRIBUTE_IDS.map((id) => ({
                id,
                value: oniFinalAttributes(d.assigned, d.bonus)[id],
            })),
            bonusValue: ONI_CREATION_BONUS_VALUE,
            level: d.level,
            pointsUpTo: attributePointsUpTo(d.level),
            pool: ONI_CREATION_POOL.join(' / '),
            cap: ONI_ATTRIBUTE_CAP,
            origin: origin
                ? { passive: origin.passive.name, ability: origin.ability.name }
                : null,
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
        if (field === 'originId' || field === 'specializationId') this.draft[field] = value;
        else if (field === 'level') this.draft.level = Math.trunc(Number(value)) || 1;
        else if (field.startsWith('att_')) this.draft.assigned[field.slice(4)] = Math.trunc(Number(value));
        else if (field.startsWith('bonus_')) this.draft.bonus[Number(field.slice(6))] = value;
        this.render();
    }

    /** Grava a criação no ator, se a reserva e os campos estiverem válidos. */
    static async #onApply() {
        if (!this.actor.isOwner) return ui.notifications.warn('Sem permissão para editar este Oni.');
        const result = oniCreationUpdate(this.draft);
        if (!result.ok) return ui.notifications.warn(`Criação do Oni: ${result.errors.join(' ')}`);
        // Atributos já gravados e diferentes do total final (reserva mais o +1): pede confirmação antes de substituí-los.
        const current = this.actor.system.attributes ?? {};
        const final = oniFinalAttributes(this.draft.assigned, this.draft.bonus);
        const overwrites = ONI_ATTRIBUTE_IDS.some((id) => (Number(current[id]) || 0) !== final[id]);
        const hasValues = ONI_ATTRIBUTE_IDS.some((id) => (Number(current[id]) || 0) > 0);
        if (hasValues && overwrites) {
            const ok = await DialogV2.confirm({
                window: { title: 'Substituir atributos' },
                content: '<p>Os atributos atuais deste Oni serão substituídos pela reserva e pelo +1 escolhidos. Continuar?</p>',
                rejectClose: false,
            });
            if (!ok) return;
        }
        await this.actor.update(result.update);
        // Criação deixa PDV e PDK no máximo, como a Slayer faz ao terminar a criação.
        const { pdv, pdk } = this.actor.system.resources;
        const fill = {};
        if (pdv.max !== null && pdv.max !== undefined) fill['system.resources.pdv.value'] = pdv.max;
        if (pdk.max !== null && pdk.max !== undefined) fill['system.resources.pdk.value'] = pdk.max;
        if (Object.keys(fill).length) await this.actor.update(fill);
        ui.notifications.info(`${this.actor.name}: origem, nível, especialização e atributos gravados.`);
        return this.close();
    }
}
