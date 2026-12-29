/**
 * Relay de dano do card de chat (pura, sem documentos). Um jogador que não é dono do alvo pede ao Mestre ativo que
 * aplique o dano de um card que ele mesmo postou. O Mestre não confia no pedido: o valor sai da flag do card (gravada
 * na rolagem), o autor da mensagem tem de ser o remetente do socket, o alvo tem de ser um token da cena (chave pelo uuid
 * canônico do token, não pelo texto enviado) e cada (card, ação, alvo) aplica uma vez. O livro de uso (`damageLedger`)
 * é uma setting de mundo: só o Mestre escreve, e fica gravado antes da aplicação (aplicação no máximo uma vez).
 *
 * Limite conhecido: quem postou a mensagem é o dono dela e pode reescrever a flag do card (o Foundry deixa o autor
 * atualizar a própria mensagem). O relay limita o valor a RELAY_MAX_AMOUNT e recusa alvo fora da cena e repetição; não
 * impede um jogador de causar dano fictício com um card próprio editado.
 */
import {
    DAMAGE_TYPES,
    MARK_DAMAGE_TYPES,
    halveComponents,
    normalizeDamageType,
} from './damage.mjs';
export const RELAY_REQUEST = 'damage-request';
export const RELAY_RESULT = 'damage-result';
/** Ações do card que o relay aplica (botões data-nas-apply). */
export const RELAY_KINDS = Object.freeze(['damage', 'half', 'heal']);
/**
 * Cura de um aliado que o jogador não possui (Última Transfusão, Hemodiálise). Não é uma ação de card com três partes:
 * o card `curaCard` guarda um valor e um alvo fixados, e o pedido precisa apontar para o mesmo alvo.
 */
export const RELAY_CURA_KIND = 'cura';
/** Grupo do livro de uso do Estabilizar (apps/stabilize-relay.mjs). */
export const RELAY_ESTABILIZAR_KIND = 'estabilizar';
/** Teto de um componente ou de uma ação em um card. Acima disso o pedido é recusado (número fora do razoável). */
export const RELAY_MAX_AMOUNT = 500;
/** Tipos de ator que o aplicador de dano conhece (applyToActor). */
export const RELAY_TARGET_TYPES = Object.freeze(['slayer', 'oni']);
/** Entradas guardadas no livro de uso; as mais antigas saem quando passa disso. */
export const RELAY_LEDGER_MAX = 300;
/** Campos que o cliente não pode mandar: o valor vem sempre do card. */
const FORGED_FIELDS = ['amount', 'components', 'types', 'healing', 'total', 'crit'];
const ALLOWED_FIELDS = ['type', 'id', 'kind', 'messageId', 'targetUuid'];
const ERRORS = Object.freeze({
    desligado: 'O Mestre desligou o relay de dano: o dano não foi aplicado.',
    payload: 'Pedido de dano inválido.',
    'valor-nao-confere': 'O valor enviado não confere com o card: o dano não foi aplicado.',
    'id-invalido': 'Pedido de dano sem identificador válido.',
    'acao-invalida': 'Ação de dano desconhecida.',
    remetente: 'Remetente do pedido não identificado.',
    'card-nao-encontrado': 'O card de dano não existe mais no chat.',
    'card-de-outro': 'Esse card não é seu: só aplica o dano quem rolou o card.',
    'card-sem-dados': 'Esse card é de antes do relay. Role o dano de novo.',
    'card-invalido': 'Os dados do card são inválidos: o dano não foi aplicado.',
    'ja-aplicado': 'Esse dano já foi aplicado a este alvo.',
    'alvo-nao-encontrado': 'Alvo não encontrado: o relay só aplica em token da cena.',
    'alvo-fora-da-cena': 'O alvo não está na cena atual.',
    'alvo-tipo': 'Esse tipo de ficha não recebe dano pelo card.',
    'alvo-do-card': 'Esse card é de outro alvo: o pedido não confere, nada foi aplicado.',
    'cura-invalida': 'Os dados da cura no card são inválidos: nada foi aplicado.',
});
/** Aviso de card repetido: o botão de cura ('heal') fala de cura, os de dano falam de dano. */
export const avisoJaAplicado = (kind = '') =>
    kind === 'heal' || kind === RELAY_CURA_KIND
        ? 'Essa cura já foi aplicada a este alvo.'
        : ERRORS['ja-aplicado'];
/** Mensagem para o jogador a partir do código de erro; `kind` é o tipo do pedido (damage, half, heal). */
export const relayErrorMessage = (code, kind = '') =>
    code === 'ja-aplicado' ? avisoJaAplicado(kind) : (ERRORS[code] ?? 'Pedido de dano recusado.');
const isInt = (n) => Number.isInteger(n) && n >= 0 && n <= RELAY_MAX_AMOUNT;
const isRelayId = (id) => typeof id === 'string' && /^[A-Za-z0-9]{8,64}$/.test(id);
const isMessageId = (id) => typeof id === 'string' && /^[A-Za-z0-9]{1,64}$/.test(id);
const isAllowedType = (type) => {
    const key = normalizeDamageType(type);
    return Object.hasOwn(DAMAGE_TYPES, key) || Object.hasOwn(MARK_DAMAGE_TYPES, key);
};
/**
 * Chave de uma ação em um alvo. O uuid perde os pontos porque chave com ponto vira objeto aninhado numa setting/flag.
 */
export const relayApplyKey = (kind, targetKey) =>
    `${kind}|${String(targetKey ?? '').replaceAll('.', '~')}`;
/** Chave do livro de uso: card + ação + alvo canônico. */
export const relayLedgerKey = (messageId, kind, targetKey) =>
    `${messageId}|${relayApplyKey(kind, targetKey)}`;
/**
 * Grupo do livro para uma ação de card. Aplicar (damage) e Metade (half) são a MESMA aplicação do mesmo dano: o card só
 * aplica um deles, uma vez, por alvo. Sem isso, Aplicar + Metade somavam (H1). Cura (heal) e Estabilizar têm grupo próprio.
 */
export const relayLedgerGroup = (kind) => {
    if (kind === 'heal' || kind === RELAY_CURA_KIND) return 'heal';
    return kind === RELAY_ESTABILIZAR_KIND ? RELAY_ESTABILIZAR_KIND : 'dano';
};
/**
 * Já aplicado no livro? Conta a chave atual e as chaves de antes do H1, quando Aplicar e Metade tinham grupos próprios
 * ('damage' e 'half'). Sem isso, um livro antigo deixava o mesmo card aplicar de novo depois da atualização. Só o grupo
 * 'dano' herda chave antiga.
 */
export const jaAplicadoNoLivro = (ledger, messageId, kind, targetKey) => {
    const grupo = relayLedgerGroup(kind);
    const chaves = [relayLedgerKey(messageId, grupo, targetKey)];
    if (grupo === 'dano')
        chaves.push(
            relayLedgerKey(messageId, 'damage', targetKey),
            relayLedgerKey(messageId, 'half', targetKey)
        );
    return chaves.some((chave) => ledger?.[chave] === true);
};
/**
 * Reserva síncrona de uma aplicação em curso (corrida do livro, g ii): true se a chave estava livre e ficou reservada,
 * false se outro pedido já a tem. Chamada antes de qualquer await; quem reservou libera no finally.
 */
export const reservarAplicacao = (emCurso, chave) => {
    if (emCurso.has(chave)) return false;
    emCurso.add(chave);
    return true;
};
/** Mensagem de uma chave do livro (o primeiro segmento). */
export const relayLedgerMessageId = (key) => String(key).split('|')[0];
/**
 * Chave do alvo para o livro. Ficha vinculada tem uma só ficha (PDV compartilhado): todos os tokens dela usam a chave do
 * ator. Ficha não vinculada (token com ficha própria) usa a do token.
 */
export const relayTargetKey = ({ actorLink, actorUuid, tokenUuid }) =>
    actorLink === true && actorUuid ? actorUuid : tokenUuid;
/**
 * Livro de uso com uma entrada a mais. Passando de `max`, sai a entrada mais antiga cujo card já não existe (`isLive`
 * falso). Entrada de card vivo fica: um card que ainda está no chat não pode ser aplicado de novo por esquecimento.
 */
export function withLedgerEntry(ledger, key, { max = RELAY_LEDGER_MAX, isLive = () => true } = {}) {
    const next = {
        ...(ledger ?? {}),
        [key]: true,
    };
    let size = Object.keys(next).length;
    for (const k of Object.keys(next)) {
        if (size <= max) break;
        if (k === key || isLive(relayLedgerMessageId(k))) continue;
        delete next[k];
        size -= 1;
    }
    return next;
}
/**
 * Aplica uma ação de card no máximo uma vez. Ordem: grava a marca; aplica; se a aplicação recusou (sem escrita, por
 * contrato de applyToActor), desfaz a marca. Se a aplicação lançar, a marca fica: a aplicação pode ter escrito parte
 * do efeito (queda a 0 PDV, card de morte), e repetir o card seria aplicar duas vezes. Devolve o retorno da aplicação.
 * `read` lê o livro atual. O desfazer relê o livro e tira só a chave própria: durante a aplicação outro card pode ter
 * gravado a marca dele, e gravar a cópia de antes apagaria essa marca.
 */
export async function applyOnceWithLedger({ read, key, save, apply, isLive }) {
    await save(
        withLedgerEntry(read(), key, {
            isLive,
        })
    );
    const outcome = await apply();
    if (!outcome?.applied) await save(withoutLedgerEntry(read(), key));
    return outcome;
}
/** Livro de uso sem a entrada (usado quando a aplicação falha depois de marcada). */
export function withoutLedgerEntry(ledger, key) {
    const next = {
        ...(ledger ?? {}),
    };
    delete next[key];
    return next;
}
/**
 * Dados do card que o relay aplica, gravados na flag da mensagem. `total` e `parts` são os mesmos valores dos botões
 * (Aplicar, Metade, Curar), e `crit` é o do botão Aplicar: o Mestre aplica o que o jogador veria no card.
 */
export function buildDamageCard({ total, parts, crit = false, cd = null, sonoroCd = null }) {
    // CDs de teste só entram no card quando existem: card sem CD tem a mesma forma de antes.
    const testes = {};
    if (cdOrNull(cd)) testes.cd = cdOrNull(cd);
    if (cdOrNull(sonoroCd)) testes.sonoroCd = cdOrNull(sonoroCd);
    const amount = Math.max(0, Math.trunc(Number(total) || 0));
    // Tipos fora da lista (ex.: "da-arma" e "indefinido" de Formas) não têm Resistência: saem do card, o valor fica.
    const list = (parts ?? []).map((p) => ({
        amount: Math.max(0, Math.trunc(Number(p.amount) || 0)),
        types: (p.types ?? []).filter(isAllowedType),
    }));
    return {
        damage: {
            amount,
            components: list,
            crit: crit === true,
            ...testes,
        },
        half: {
            amount: Math.floor(amount / 2),
            components: halveComponents(list),
            crit: false,
            ...testes,
        },
        heal: {
            amount,
            components: null,
            crit: false,
        },
    };
}
/** CD de teste guardada no card (VIT da fonte ou Sonoro): inteiro entre 1 e 40, ou null. */
const cdOrNull = (v) => (Number.isInteger(v) && v >= 1 && v <= 40 ? v : null);
/** Lê e valida a flag de um card. Devolve o card normalizado ou null (faltando ação ou com valor fora do esperado). */
export function readDamageCard(flag) {
    if (!flag || typeof flag !== 'object') return null;
    const card = {};
    for (const kind of RELAY_KINDS) {
        const entry = flag[kind];
        if (!entry || typeof entry !== 'object' || !isInt(entry.amount)) return null;
        if (kind === 'heal') {
            card[kind] = {
                amount: entry.amount,
                components: null,
                crit: false,
            };
            continue;
        }
        if (!Array.isArray(entry.components)) return null;
        const components = entry.components.map((c) => ({
            amount: c?.amount,
            types: Array.isArray(c?.types) ? c.types : null,
        }));
        if (!components.every((c) => isInt(c.amount) && c.types && c.types.every(isAllowedType)))
            return null;
        card[kind] = {
            amount: entry.amount,
            components: components.map((c) => ({
                amount: c.amount,
                types: [...c.types],
            })),
            crit: kind === 'damage' && entry.crit === true,
            ...(cdOrNull(entry.cd)
                ? {
                      cd: entry.cd,
                  }
                : {}),
            ...(cdOrNull(entry.sonoroCd)
                ? {
                      sonoroCd: entry.sonoroCd,
                  }
                : {}),
        };
    }
    return card;
}
/**
 * Valida um pedido de dano no Mestre. `request` é o que chegou pelo socket; `senderId` vem do próprio socket;
 * `message` é { id, authorId, card } lido do servidor; `target` é { type, onScene, key } do token (key = uuid canônico);
 * `ledger` é o livro de uso. Devolve { ok, plan } ou { ok: false, error }, com o código de ERRORS.
 */
export function validateDamageRequest({
    request,
    senderId,
    relayEnabled,
    message,
    target,
    ledger = {},
}) {
    if (!relayEnabled)
        return {
            ok: false,
            error: 'desligado',
        };
    if (!request || typeof request !== 'object' || Array.isArray(request))
        return {
            ok: false,
            error: 'payload',
        };
    if (FORGED_FIELDS.some((k) => Object.hasOwn(request, k)))
        return {
            ok: false,
            error: 'valor-nao-confere',
        };
    if (Object.keys(request).some((k) => !ALLOWED_FIELDS.includes(k)))
        return {
            ok: false,
            error: 'payload',
        };
    if (!isRelayId(request.id))
        return {
            ok: false,
            error: 'id-invalido',
        };
    if (!RELAY_KINDS.includes(request.kind))
        return {
            ok: false,
            error: 'acao-invalida',
        };
    if (!isMessageId(request.messageId))
        return {
            ok: false,
            error: 'payload',
        };
    if (typeof request.targetUuid !== 'string' || !request.targetUuid)
        return {
            ok: false,
            error: 'payload',
        };
    if (!senderId)
        return {
            ok: false,
            error: 'remetente',
        };
    if (!message)
        return {
            ok: false,
            error: 'card-nao-encontrado',
        };
    if (message.authorId !== senderId)
        return {
            ok: false,
            error: 'card-de-outro',
        };
    if (message.card == null)
        return {
            ok: false,
            error: 'card-sem-dados',
        };
    const card = readDamageCard(message.card);
    if (!card)
        return {
            ok: false,
            error: 'card-invalido',
        };
    if (!target || typeof target.key !== 'string' || !target.key)
        return {
            ok: false,
            error: 'alvo-nao-encontrado',
        };
    if (!target.onScene)
        return {
            ok: false,
            error: 'alvo-fora-da-cena',
        };
    if (!RELAY_TARGET_TYPES.includes(target.type))
        return {
            ok: false,
            error: 'alvo-tipo',
        };
    if (jaAplicadoNoLivro(ledger, request.messageId, request.kind, target.key))
        return {
            ok: false,
            error: 'ja-aplicado',
        };
    const entry = card[request.kind];
    return {
        ok: true,
        plan: {
            kind: request.kind,
            healing: request.kind === 'heal',
            amount: entry.amount,
            components: entry.components,
            crit: entry.crit,
            cd: entry.cd ?? null,
            sonoroCd: entry.sonoroCd ?? null,
        },
    };
}
/** Dados do card de cura gravados na flag: valor fixo e alvo (uuid do token) fixo. Sem isso, o card é inválido. */
export function buildCuraCard({ amount, targetUuid }) {
    return {
        amount: Math.max(0, Math.trunc(Number(amount) || 0)),
        targetUuid: String(targetUuid ?? ''),
    };
}
/** Lê e valida a flag `curaCard`. Devolve { amount, targetUuid } ou null. */
export function readCuraCard(flag) {
    if (!flag || typeof flag !== 'object') return null;
    const { amount, targetUuid } = flag;
    if (!isInt(amount)) return null;
    if (typeof targetUuid !== 'string' || !targetUuid || targetUuid.length > 300) return null;
    return {
        amount,
        targetUuid,
    };
}
/**
 * Valida um pedido de cura de card (`kind: 'cura'`) no Mestre. Mesmas regras de remetente, card, alvo na cena e livro de
 * uso da cura; o valor e o alvo vêm do card registrado, e o pedido tem de apontar para o mesmo token que o card guarda.
 */
export function validateCuraRequest({
    request,
    senderId,
    relayEnabled,
    message,
    target,
    ledger = {},
}) {
    if (!relayEnabled)
        return {
            ok: false,
            error: 'desligado',
        };
    if (!request || typeof request !== 'object' || Array.isArray(request))
        return {
            ok: false,
            error: 'payload',
        };
    if (FORGED_FIELDS.some((k) => Object.hasOwn(request, k)))
        return {
            ok: false,
            error: 'valor-nao-confere',
        };
    if (Object.keys(request).some((k) => !ALLOWED_FIELDS.includes(k)))
        return {
            ok: false,
            error: 'payload',
        };
    if (!isRelayId(request.id))
        return {
            ok: false,
            error: 'id-invalido',
        };
    if (request.kind !== RELAY_CURA_KIND)
        return {
            ok: false,
            error: 'acao-invalida',
        };
    if (
        !isMessageId(request.messageId) ||
        typeof request.targetUuid !== 'string' ||
        !request.targetUuid
    )
        return {
            ok: false,
            error: 'payload',
        };
    if (!senderId)
        return {
            ok: false,
            error: 'remetente',
        };
    if (!message)
        return {
            ok: false,
            error: 'card-nao-encontrado',
        };
    if (message.authorId !== senderId)
        return {
            ok: false,
            error: 'card-de-outro',
        };
    if (message.card == null)
        return {
            ok: false,
            error: 'card-sem-dados',
        };
    const card = readCuraCard(message.card);
    if (!card)
        return {
            ok: false,
            error: 'cura-invalida',
        };
    if (card.targetUuid !== request.targetUuid)
        return {
            ok: false,
            error: 'alvo-do-card',
        };
    if (!target || typeof target.key !== 'string' || !target.key)
        return {
            ok: false,
            error: 'alvo-nao-encontrado',
        };
    if (!target.onScene)
        return {
            ok: false,
            error: 'alvo-fora-da-cena',
        };
    if (!RELAY_TARGET_TYPES.includes(target.type))
        return {
            ok: false,
            error: 'alvo-tipo',
        };
    if (ledger?.[relayLedgerKey(request.messageId, 'heal', target.key)] === true)
        return {
            ok: false,
            error: 'ja-aplicado',
        };
    return {
        ok: true,
        plan: {
            kind: 'heal',
            healing: true,
            amount: card.amount,
            components: [
                {
                    amount: card.amount,
                    types: [],
                },
            ],
            crit: false,
            cd: null,
            sonoroCd: null,
        },
    };
}
/**
 * Trava de clique no cliente: uma ação já pendente para o mesmo (card, ação, alvo) não manda outro pedido. Evita o
 * clique duplo antes de a resposta do Mestre chegar. `end` libera depois da resposta (ou de um erro).
 */
export function createPendingGate() {
    const pending = new Set();
    return {
        begin(key) {
            if (pending.has(key)) return false;
            pending.add(key);
            return true;
        },
        end(key) {
            pending.delete(key);
        },
        has(key) {
            return pending.has(key);
        },
    };
}
