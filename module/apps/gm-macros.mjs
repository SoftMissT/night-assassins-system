/**
 * Ajudantes das macros do Mestre (compêndio "Macros do Sistema", gerado por tools/build-macro-sources.mjs).
 *
 * Cada macro confere `game.user.isGM` antes de importar isto. Aqui só se escolhe a ficha alvo e uma opção; a regra
 * de jogo fica nas funções que a macro chama (levelDown, takeRest, startItemTrade e as demais).
 */
import { nasDialog } from './rolls.mjs';
const { DialogV2 } = foundry.applications.api;
/** Mensagem quando não há token controlado, nem personagem do usuário, nem ficha do tipo pedido. */
export const NO_ACTOR_HINT = 'Selecione um token ou escolha o personagem.';
/** Mensagem quando a macro exige ao menos um token selecionado na cena. */
export const NO_TOKENS_HINT = 'Selecione pelo menos um token.';
const escapeAttr = (text) =>
    String(text ?? '').replace(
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
/** Ficha do tipo pedido vinda do token controlado da cena ou do personagem do usuário. */
export function controlledActor(types) {
    const fromToken = canvas?.tokens?.controlled
        ?.map((token) => token.actor)
        .find((a) => a && types.includes(a.type));
    if (fromToken) return fromToken;
    const own = game.user?.character;
    return own && types.includes(own.type) ? own : null;
}
/**
 * Ficha alvo da macro: token controlado, personagem do usuário, ou um diálogo com as fichas dos tipos pedidos.
 * Sem nenhuma ficha disponível avisa como escolher e devolve null. Cancelar o diálogo também devolve null.
 */
export async function pickActor({ types = ['slayer'], title = 'Escolher ficha' } = {}) {
    const found = controlledActor(types);
    if (found) return found;
    const list = game.actors.contents.filter((a) => types.includes(a.type));
    if (!list.length) {
        ui.notifications.warn(NO_ACTOR_HINT);
        return null;
    }
    const id = await DialogV2.wait(
        nasDialog({
            window: {
                title,
            },
            content: `<div class="nas-dialog">
            <label class="nas-dialog-field">Ficha<select name="actor">${list
                .map((a) => `<option value="${escapeAttr(a.id)}">${escapeAttr(a.name)}</option>`)
                .join('')}</select></label>
        </div>`,
            rejectClose: false,
            buttons: [
                {
                    action: 'ok',
                    label: 'Escolher',
                    default: true,
                    callback: (event, button) => button.form.elements.actor.value,
                },
                // Callback que devolve false: o Foundry troca retorno null por action ('cancel'); false passa intacto.
                {
                    action: 'cancel',
                    label: 'Cancelar',
                    callback: () => false,
                },
            ],
        })
    );
    if (!id) return null;
    return list.find((a) => a.id === id) ?? null;
}
/** Escolha entre opções nomeadas (valor → rótulo). Devolve o valor escolhido, ou null se cancelar. */
export async function pickChoice({ title = 'Escolher', prompt = '', choices = {} } = {}) {
    const value = await DialogV2.wait(
        nasDialog({
            window: {
                title,
            },
            content: `<div class="nas-dialog">
            <p>${escapeAttr(prompt)}</p>
            <label class="nas-dialog-field">Opção<select name="choice">${Object.entries(choices)
                .map(
                    ([v, label]) => `<option value="${escapeAttr(v)}">${escapeAttr(label)}</option>`
                )
                .join('')}</select></label>
        </div>`,
            rejectClose: false,
            buttons: [
                {
                    action: 'ok',
                    label: 'Continuar',
                    default: true,
                    callback: (event, button) => button.form.elements.choice.value,
                },
                {
                    action: 'cancel',
                    label: 'Cancelar',
                    callback: () => false,
                },
            ],
        })
    );
    return value || null;
}
/**
 * CDs do Pergaminho definidas pelo Mestre. `atual` preenche os campos com o que já está gravado.
 * Devolve `{ cdEstudo, cdDominio }` (0 = em branco, não altera a CD gravada), ou null se cancelar.
 */
export async function pickPergaminhoCds({
    title = 'CDs do Pergaminho',
    prompt = '',
    atual = {},
} = {}) {
    const campo = (name, label) =>
        `<label class="nas-dialog-field">${label}<input type="number" name="${name}" min="1" step="1" value="${escapeAttr(atual[name] ?? '')}"></label>`;
    const value = await DialogV2.wait(
        nasDialog({
            window: {
                title,
            },
            content: `<div class="nas-dialog">
            <p>${escapeAttr(prompt)}</p>
            ${campo('cdEstudo', 'CD do estudo (INT/SAB)')}
            ${campo('cdDominio', 'CD do domínio (FOR/DEX/VIT)')}
        </div>`,
            rejectClose: false,
            buttons: [
                {
                    action: 'ok',
                    label: 'Conceder',
                    default: true,
                    callback: (event, button) => ({
                        cdEstudo: Math.trunc(Number(button.form.elements.cdEstudo.value) || 0),
                        cdDominio: Math.trunc(Number(button.form.elements.cdDominio.value) || 0),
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
    return value && typeof value === 'object' ? value : null;
}
/**
 * Diálogo para o Mestre informar título, nível e texto de um marco concedido a `actor`.
 * Se `sugestoes` tiver marcos do catálogo do nível, mostra a lista como referência.
 * Devolve `{ titulo, texto, nivel }`, ou null se cancelar.
 */
export async function pickMarcoInput({ actor, sugestoes = [], title = 'Conceder Marco' } = {}) {
    const nivelAtual = Math.max(0, Math.trunc(Number(actor?.system?.level) || 0));
    const sugestaoHtml = sugestoes.length
        ? `<label class="nas-dialog-field">Marcos do nível ${nivelAtual} (referência)<select name="sugestao"><option value="">Personalizado (digitar abaixo)</option>${sugestoes
              .map(
                  (s) => `<option value="${escapeAttr(s.titulo)}">${escapeAttr(s.titulo)}</option>`
              )
              .join('')}</select></label>`
        : '';
    const value = await DialogV2.wait(
        nasDialog({
            window: {
                title,
            },
            content: `<div class="nas-dialog">
            <p>Personagem: <strong>${escapeAttr(actor?.name ?? '')}</strong></p>
            ${sugestaoHtml}
            <label class="nas-dialog-field">Título do marco<input type="text" name="titulo" maxlength="140" value="${escapeAttr(sugestoes[0]?.titulo ?? '')}"></label>
            <label class="nas-dialog-field">Nível<input type="number" name="nivel" min="0" step="1" value="${escapeAttr(nivelAtual)}"></label>
            <label class="nas-dialog-field">Texto / benefício<textarea name="texto" rows="4" maxlength="2000"></textarea></label>
        </div>`,
            rejectClose: false,
            buttons: [
                {
                    action: 'ok',
                    label: 'Conceder',
                    default: true,
                    callback: (event, button) => {
                        const f = button.form.elements;
                        const titulo =
                            String(f.titulo?.value ?? '').trim() ||
                            String(f.sugestao?.value ?? '').trim();
                        return {
                            titulo,
                            nivel: Math.trunc(Number(f.nivel?.value) || 0),
                            texto: String(f.texto?.value ?? '').trim(),
                        };
                    },
                },
                {
                    action: 'cancel',
                    label: 'Cancelar',
                    callback: () => false,
                },
            ],
        })
    );
    return value && typeof value === 'object' ? value : null;
}
/**
 * Diálogo para aplicar delta (+/-) de PDV, PDR ou PDK aos tokens selecionados.
 * Devolve `{ resource, delta }`, ou null se cancelar.
 */
export async function pickBatchResourceDelta({ title = 'PDV/PDK em lote', count = 0 } = {}) {
    const value = await DialogV2.wait(
        nasDialog({
            window: {
                title,
            },
            content: `<div class="nas-dialog">
            <p>Tokens selecionados: <strong>${escapeAttr(count)}</strong></p>
            <label class="nas-dialog-field">Recurso<select name="resource">
                <option value="pdv">PDV</option>
                <option value="pdr">PDR (Caçador)</option>
                <option value="pdk">PDK (Oni)</option>
            </select></label>
            <label class="nas-dialog-field">Delta (+ cura / - dano)<input type="number" name="delta" step="1" placeholder="Ex.: 10 ou -10"></label>
        </div>`,
            rejectClose: false,
            buttons: [
                {
                    action: 'ok',
                    label: 'Aplicar',
                    default: true,
                    callback: (event, button) => ({
                        resource: button.form.elements.resource.value,
                        delta: Math.trunc(Number(button.form.elements.delta.value) || 0),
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
    return value && typeof value === 'object' ? value : null;
}
