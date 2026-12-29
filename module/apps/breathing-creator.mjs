import { BREATHING_ACTION_OPTIONS, normalizeCustomBreathing } from '../core/breathing.mjs';
import { secondaryUpdate } from '../sheets/dual-breathing-ui.mjs';
import { guardActions } from './error-log.mjs';
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const blankLevel = (level) => ({
    level,
    cost: 0,
    damage: '',
    effect: '',
    status: '',
    buff: '',
});
const blankForm = () => ({
    name: '',
    nameJp: '',
    requiredBreathingLevel: 1,
    actionId: 'unica',
    baseDamageType: 'cortante',
    description: '',
    requirement: '',
    levels: [blankLevel(1), blankLevel(2), blankLevel(3), blankLevel(4)],
});
const actionId = (action) =>
    BREATHING_ACTION_OPTIONS.find(
        (a) =>
            a.label === action?.label &&
            a.mode === action?.mode &&
            String(a.keys) === String(action?.keys)
    )?.id ?? 'unica';
const toDraft = (raw) => ({
    name: String(raw?.name ?? ''),
    nameJp: String(raw?.nameJp ?? ''),
    requiredBreathingLevel: Number(raw?.requiredBreathingLevel) || 1,
    actionId: raw?.actionId ?? actionId(raw?.action),
    baseDamageType: String(raw?.baseDamageType ?? ''),
    description: String(raw?.description ?? ''),
    requirement: String(raw?.requirement ?? ''),
    levels: Array.isArray(raw?.levels) && raw.levels.length ? raw.levels : [blankLevel(1)],
});
export class BreathingCreator extends HandlebarsApplicationMixin(ApplicationV2) {
    /** `secondary` edits the Secundária of Usuário de Duas Respirações instead of the Primária. */
    constructor(actor, { secondary = false, ...options } = {}) {
        super({
            id: `nas-breathing-${secondary ? 'secondary-' : ''}${actor.id}`,
            ...(secondary && {
                window: {
                    title: game.i18n.localize('NA.Dual.CreatorTitle'),
                },
            }),
            ...options,
        });
        this.actor = actor;
        this.secondary = secondary;
        this.draft = null;
    }
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'nas-breathing-creator'],
        window: {
            title: 'Criador de Respiração',
            icon: 'fa-solid fa-wind',
            resizable: true,
        },
        position: {
            width: 980,
            height: 'auto',
        },
        actions: guardActions(
            {
                addForm: this.#onAddForm,
                removeForm: this.#onRemoveForm,
                save: this.#onSave,
                cancel: this.#onCancel,
            },
            'BreathingCreator'
        ),
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/apps/breathing-creator.hbs',
        },
    };
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        if (!this.draft) {
            const stored = this.secondary
                ? this.actor.system.customSecondaryBreathing
                : this.actor.system.customBreathing;
            const forms =
                Array.isArray(stored?.forms) && stored.forms.length
                    ? stored.forms.map(toDraft)
                    : [blankForm()];
            this.draft = {
                name: String(stored?.name ?? ''),
                description: String(stored?.description ?? ''),
                forms,
            };
        }
        const forms = this.draft.forms.map((form, index) => ({
            ...form,
            index,
            number: index + 1,
            actionOptions: BREATHING_ACTION_OPTIONS.map((a) => ({
                ...a,
                selected: a.id === form.actionId,
            })),
            levels: [1, 2, 3, 4].map((level, levelIndex) => ({
                ...(form.levels.find((l) => Number(l.level) === level) ?? blankLevel(level)),
                level,
                index: levelIndex,
            })),
        }));
        return {
            ...context,
            actor: this.actor,
            breathingName: this.draft.name,
            breathingDescription: this.draft.description,
            forms,
            editable: this.isEditable,
        };
    }
    _onRender(context, options) {
        super._onRender(context, options);
        const form = this.element.querySelector('form');
        form?.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#save();
        });
    }
    #readDraft() {
        const form = this.element.querySelector('form');
        const read = (name) => String(form.elements.namedItem(name)?.value ?? '').trim();
        return {
            name: read('name'),
            description: read('description'),
            forms: this.draft.forms.map((_, index) => ({
                name: read(`forms.${index}.name`),
                nameJp: read(`forms.${index}.nameJp`),
                requiredBreathingLevel: Number(read(`forms.${index}.requiredBreathingLevel`)) || 1,
                actionId: read(`forms.${index}.actionId`),
                baseDamageType: read(`forms.${index}.baseDamageType`),
                description: read(`forms.${index}.description`),
                requirement: read(`forms.${index}.requirement`),
                levels: [0, 1, 2, 3].map((levelIndex) => ({
                    level: levelIndex + 1,
                    cost: Number(read(`forms.${index}.levels.${levelIndex}.cost`)) || 0,
                    damage: read(`forms.${index}.levels.${levelIndex}.damage`),
                    effect: read(`forms.${index}.levels.${levelIndex}.effect`),
                    status: read(`forms.${index}.levels.${levelIndex}.status`),
                    buff: '',
                })),
            })),
        };
    }
    static async #onAddForm() {
        this.draft = this.#readDraft();
        this.draft.forms.push(blankForm());
        await this.render();
    }
    static async #onRemoveForm(event, target) {
        const index = Number(target.dataset.index);
        this.draft = this.#readDraft();
        if (this.draft.forms.length <= 1)
            return ui.notifications.warn('A Respiração precisa de pelo menos uma Forma.');
        this.draft.forms.splice(index, 1);
        await this.render();
    }
    static async #onCancel() {
        await this.close();
    }
    static async #onSave() {
        await this.#save();
    }
    async #save() {
        if (!this.actor.isOwner)
            return ui.notifications.error('Só o dono da ficha pode salvar a Respiração.');
        const draft = this.#readDraft();
        const result = normalizeCustomBreathing(draft);
        if (!result.ok) return ui.notifications.warn(result.errors.slice(0, 3).join(' '));
        this.draft = draft;
        if (this.secondary) {
            const { ok, errors, update } = secondaryUpdate(this.actor.system, result.value.name);
            if (!ok)
                return ui.notifications.warn(
                    errors.map((key) => game.i18n.localize(key)).join(' ')
                );
            await this.actor.update({
                'system.customSecondaryBreathing': result.value,
                ...update,
            });
        } else {
            await this.actor.update({
                'system.customBreathing': result.value,
                'system.breathing': result.value.name,
            });
        }
        ui.notifications.info(
            `Respiração "${result.value.name}" salva com ${result.value.forms.length} Forma(s).`
        );
        await this.close();
    }
}
