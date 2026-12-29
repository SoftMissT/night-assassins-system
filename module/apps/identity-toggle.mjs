/**
 * Adaptador Foundry para troca Civil ↔ Traje (4 slots de imagem + atualização de tokens em cena).
 */
import {
    IDENTITY_MODES,
    groupTokenUpdatesByScene,
    normalizeIdentityMode,
    oppositeIdentityMode,
    resolveIdentityTarget,
} from '../core/identity.mjs';
import { nasDialog } from './rolls.mjs';

const locks = new Map();

function runExclusive(key, task) {
    const prev = locks.get(key) ?? Promise.resolve();
    const run = prev.catch(() => {}).then(task);
    locks.set(key, run);
    return run.finally(() => {
        if (locks.get(key) === run) locks.delete(key);
    });
}

const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Alterna ou aplica os 4 slots de imagem (Traje/Civil × Retrato/Token), atualizando o Actor,
 * o prototypeToken e todos os tokens vinculados nas cenas em lote.
 */
export function setIdentityMode(actor, mode, overrides = null) {
    if (!actor) return Promise.resolve(null);
    const key = actor.uuid ?? actor.id ?? 'actor';
    return runExclusive(key, async () => {
        if (!actor.isOwner && !game.user?.isGM) return null;

        const resolved = resolveIdentityTarget(actor, mode, overrides);
        await actor.update(resolved.actorUpdate);

        if (!Object.keys(resolved.tokenUpdate).length) return resolved;

        const canModify = (doc) =>
            typeof doc?.canUserModify !== 'function' || doc.canUserModify(game.user, 'update');

        if (actor.isToken && actor.token) {
            if (canModify(actor.token)) await actor.token.update(resolved.tokenUpdate);
        } else {
            const dependent =
                typeof actor.getDependentTokens === 'function'
                    ? actor.getDependentTokens({ linked: true })
                    : typeof actor.getActiveTokens === 'function'
                      ? actor.getActiveTokens(true, true)
                      : [];
            const modifiable = dependent.filter(canModify);
            const byScene = groupTokenUpdatesByScene(modifiable, resolved.tokenUpdate);
            for (const [scene, batch] of byScene.entries()) {
                await scene.updateEmbeddedDocuments('Token', batch);
            }
        }
        return resolved;
    });
}

/** Alterna entre modo Traje e modo Civil. */
export function toggleIdentityMode(actor) {
    return setIdentityMode(actor, oppositeIdentityMode(actor?.system?.identity?.mode));
}

/** Diálogo para configurar os 4 slots de imagem (Retrato/Token × Traje/Civil) com FilePicker. */
export async function openIdentityConfigDialog(actor) {
    if (!actor || (!actor.isOwner && !game.user?.isGM)) return null;
    const { DialogV2 } = foundry.applications.api;
    const id = actor.system?.identity ?? {};
    const mode = normalizeIdentityMode(id.mode);
    const isOni = actor.type === 'oni';
    const suitLabel = isOni ? 'Forma Oni' : 'Traje';
    const civilLabel = isOni ? 'Disfarce Humano' : 'Civil';

    const slotRow = (name, label, value) => `
      <label class="nas-dialog-field">${label}
        <span class="nas-id-slot-row">
          <input type="text" name="${name}" value="${esc(value)}" placeholder="caminho/da/imagem.webp">
          <button type="button" class="nas-inline-btn" data-pick="${name}" title="Escolher imagem"><i class="fa-solid fa-file-image" aria-hidden="true"></i></button>
        </span>
      </label>`;

    const result = await DialogV2.wait(
        nasDialog({
            window: { title: `${actor.name}: Imagens ${suitLabel} / ${civilLabel}` },
            position: { width: 480 },
            content: `<div class="nas-dialog nas-id-dialog">
              <p class="nas-muted">Configure as imagens de retrato e token para cada modo. Se um slot de token ficar vazio, ele usa o retrato do mesmo modo.</p>
              <label class="nas-dialog-field">Modo ativo
                <select name="mode">
                  <option value="${IDENTITY_MODES.SUIT}" ${mode === IDENTITY_MODES.SUIT ? 'selected' : ''}>${suitLabel}</option>
                  <option value="${IDENTITY_MODES.CIVILIAN}" ${mode === IDENTITY_MODES.CIVILIAN ? 'selected' : ''}>${civilLabel}</option>
                </select>
              </label>
              ${slotRow('suitImg', `Retrato (${suitLabel})`, id.suitImg || (mode === IDENTITY_MODES.SUIT ? actor.img : ''))}
              ${slotRow('suitTokenImg', `Token (${suitLabel})`, id.suitTokenImg || (mode === IDENTITY_MODES.SUIT ? actor.prototypeToken?.texture?.src : ''))}
              ${slotRow('civilianImg', `Retrato (${civilLabel})`, id.civilianImg || (mode === IDENTITY_MODES.CIVILIAN ? actor.img : ''))}
              ${slotRow('civilianTokenImg', `Token (${civilLabel})`, id.civilianTokenImg || (mode === IDENTITY_MODES.CIVILIAN ? actor.prototypeToken?.texture?.src : ''))}
            </div>`,
            render: (event, dialog) => {
                const root = dialog.element ?? event?.target?.element;
                if (!root) return;
                for (const btn of root.querySelectorAll('[data-pick]')) {
                    btn.addEventListener('click', () => {
                        const fieldName = btn.dataset.pick;
                        const input = root.querySelector(`input[name="${fieldName}"]`);
                        const Picker =
                            foundry.applications?.apps?.FilePicker?.implementation ??
                            foundry.applications?.apps?.FilePicker ??
                            globalThis.FilePicker;
                        if (!Picker) return;
                        new Picker({
                            type: 'image',
                            current: input?.value ?? '',
                            callback: (path) => {
                                if (input) input.value = path;
                            },
                        }).render(true);
                    });
                }
            },
            buttons: [
                {
                    action: 'save',
                    label: 'Salvar e aplicar',
                    default: true,
                    icon: 'fa-solid fa-check',
                    callback: (ev, btn) => {
                        const f = btn.form.elements;
                        return {
                            mode: f.mode.value,
                            suitImg: f.suitImg.value,
                            suitTokenImg: f.suitTokenImg.value,
                            civilianImg: f.civilianImg.value,
                            civilianTokenImg: f.civilianTokenImg.value,
                        };
                    },
                },
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    if (!result) return null;
    return setIdentityMode(actor, result.mode, {
        suitImg: result.suitImg,
        suitTokenImg: result.suitTokenImg,
        civilianImg: result.civilianImg,
        civilianTokenImg: result.civilianTokenImg,
    });
}
