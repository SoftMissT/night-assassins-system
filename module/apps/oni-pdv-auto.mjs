/**
 * PDV automático do Oni: ao subir de nível, rola o dado do(s) nível(is) novo(s) com `rollToChat` (cartão no chat, com
 * Dice So Nice) e grava o total em `system.pdvRolls.<n>`. A regra pura é `oniPendingPdvLevels` (core/oni.mjs).
 *
 * - Só o cliente que originou o update executa: o preUpdateActor anota o nível antigo em `options.nasPdvAuto[uuid]`
 *   com o token da sessão; o updateActor confere token e userId. Outras abas e outros usuários não rolam.
 * - Uma fila por ator (`uuid`): a rolagem espera a animação, então dois updates seguidos não rolam o mesmo nível.
 * - Antes de cada dado confere-se o nível atual e os valores já gravados; depois da animação confere-se de novo, para
 *   que um valor digitado à mão no meio vença e não seja sobrescrito.
 * - Sem loop: o update que grava `pdvRolls` não mexe em `system.level`, então não é marcado nem rola.
 * - Descida de nível não rola. Criação (apps/oni-creation.mjs) passa `ONI_PDV_AUTO_SKIP` e não rola nada.
 */
import { ONI_LEVEL_GAINS, oniPendingPdvLevels } from '../core/oni.mjs';
import { isMinionOni } from '../core/oni-creation.mjs';
import { rollToChat } from './rolls.mjs';
import { guard } from './error-log.mjs';
/** Option do update: mapa uuid → { client, from }, gravado no preUpdateActor e lido no updateActor. */
export const ONI_PDV_AUTO = 'nasPdvAuto';
/** Option do update de criação do Oni: o nível é gravado sem rolar PDV automático. */
export const ONI_PDV_AUTO_SKIP = 'nasSkipPdvAuto';
/** Fila de rolagens por ator (uuid). Cada job espera o anterior; a entrada sai quando a fila esvazia. */
const queues = new Map();
let session = null;
/** Token desta sessão de cliente: separa o cliente que originou o update das outras abas do mesmo usuário. */
const sessionToken = () => (session ??= foundry.utils.randomID());
const levelOf = (actor) => Math.trunc(Number(actor.system.level)) || 1;
/** preUpdateActor: anota o nível antigo do ator, só nos updates de Oni que mudam `system.level`. Não retorna nada. */
export function markPdvLevelChange(actor, change, options) {
    if (!options || actor?.type !== 'oni' || change?.system?.level === undefined) return;
    if (options[ONI_PDV_AUTO_SKIP] || isMinionOni(actor)) return;
    const marks = (options[ONI_PDV_AUTO] ??= {});
    marks[actor.uuid] = {
        client: sessionToken(),
        from: levelOf(actor),
    };
}
/** Rola e grava os níveis devidos desde `from`, conferindo o estado atual antes e depois de cada dado. */
async function rollPendingPdv(actor, from) {
    if (isMinionOni(actor)) return;
    for (const n of oniPendingPdvLevels(from, levelOf(actor), actor.system.pdvRolls)) {
        if (n > levelOf(actor) || Number(actor.system.pdvRolls?.[n]) > 0) continue;
        const dice = ONI_LEVEL_GAINS[n].pdvDice;
        const roll = await rollToChat(dice, actor, `PDV automático · nível ${n} · ${dice}`);
        // Durante a animação o nível pode ter voltado ou o valor pode ter sido digitado à mão: nesse caso não grava.
        if (n > levelOf(actor) || Number(actor.system.pdvRolls?.[n]) > 0) continue;
        const gain = Math.max(0, Math.trunc(Number(roll.total) || 0));
        const currentPdv = Number(actor.system.resources?.pdv?.value) || 0;
        await actor.update({
            [`system.pdvRolls.${n}`]: roll.total,
            'system.resources.pdv.value': Math.max(0, currentPdv + gain),
        });
    }
}
/**
 * Enfileira o job do ator. A fila segue mesmo se um job falhar (`settled` nunca rejeita), e o erro sai pela promise
 * devolvida, que o `guard` do hook reporta e relança como nos outros hooks do sistema.
 */
function enqueue(uuid, job) {
    const run = (queues.get(uuid) ?? Promise.resolve()).then(job);
    const settled = run.catch(() => {});
    queues.set(uuid, settled);
    settled.then(() => {
        if (queues.get(uuid) === settled) queues.delete(uuid);
    });
    return run;
}
/**
 * updateActor: só o cliente de origem (token da sessão e mesmo userId) enfileira a rolagem. Devolve a promise da fila
 * (para os testes aguardarem) ou undefined quando não há nada a fazer.
 */
export function autoRollPdvOnLevelUp(actor, change, options, userId) {
    if (actor?.type !== 'oni' || change?.system?.level === undefined) return undefined;
    if (isMinionOni(actor)) return undefined;
    const mark = options?.[ONI_PDV_AUTO]?.[actor.uuid];
    if (!mark || mark.client !== sessionToken() || userId !== game.user?.id) return undefined;
    return enqueue(actor.uuid, () => rollPendingPdv(actor, mark.from));
}
/**
 * Botão "Rolar PDV pendente" da ficha: rola só os níveis sem valor gravado, pela mesma fila e pelas mesmas conferências
 * da rolagem automática. Devolve a promise da fila (para os testes aguardarem).
 */
export function rollPendingOniPdv(actor) {
    if (isMinionOni(actor)) return Promise.resolve();
    return enqueue(actor.uuid, () => rollPendingPdv(actor, 1));
}
/** Liga os dois hooks do PDV automático (chamado uma vez no init do sistema). */
export function registerOniPdvAuto() {
    Hooks.on(
        'preUpdateActor',
        guard(
            (actor, change, options) => {
                markPdvLevelChange(actor, change, options);
            },
            {
                app: 'hook:preUpdateActor:oni-pdv',
            }
        )
    );
    Hooks.on(
        'updateActor',
        guard(
            (actor, change, options, userId) =>
                autoRollPdvOnLevelUp(actor, change, options, userId),
            {
                app: 'hook:updateActor:oni-pdv',
            }
        )
    );
}
