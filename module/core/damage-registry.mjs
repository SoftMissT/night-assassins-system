/**
 * Registro do Mestre dos pedidos de card (dano e Estabilizar), gravado na criação da mensagem pelo Mestre ativo.
 *
 * Por que existe: as flags de uma mensagem do chat ficam editáveis pelo autor depois de criada. O relay não pode
 * aplicar o que está nas flags no momento do clique: o Mestre compara com a cópia que gravou na criação. Flags que
 * mudaram depois são recusadas (dano forjado depois da rolagem). Limite: quem cria a mensagem já forjada (com um roll
 * inventado) passa, porque no Foundry a rolagem é feita no cliente de quem a envia; isso é um residual conhecido.
 *
 * Puro: não lê Foundry. O Mestre ativo chama `entradaDaMensagem` no createChatMessage e grava com `adicionarRegistro`.
 */
import { naturalResult } from './checks.mjs';
export const REGISTRO_LIMITE = 400;
const copia = (valor) => JSON.parse(JSON.stringify(valor));
/**
 * Entrada que o Mestre grava para uma mensagem recém-criada, ou null se ela não é um card de pedido. `flags` é o
 * flag do sistema da mensagem ({ damageCard } | { stabilize } | { registroRolagem }); `rolls` é a lista de rolagens.
 */
export function entradaDaMensagem({ flags, autorId, rolls, atacanteUuid = '' } = {}) {
    const f = flags ?? {};
    if (f.damageCard)
        return {
            tipo: 'dano',
            autorId: String(autorId ?? ''),
            card: copia(f.damageCard),
            atacanteUuid: String(atacanteUuid ?? ''),
        };
    if (f.curaCard)
        return {
            tipo: 'cura',
            autorId: String(autorId ?? ''),
            card: copia(f.curaCard),
        };
    if (f.stabilize)
        return {
            tipo: 'estabilizar',
            autorId: String(autorId ?? ''),
            alvoUuid: String(f.stabilize.targetUuid ?? ''),
            prev: Math.max(0, Math.trunc(Number(f.stabilize.prev) || 0)),
            rollMessageId:
                typeof f.stabilize.rollMessageId === 'string' ? f.stabilize.rollMessageId : null,
            bruto: copia(f.stabilize),
        };
    if (f.registroRolagem && rolls?.[0])
        return {
            tipo: 'rolagem',
            autorId: String(autorId ?? ''),
            total: Number(rolls[0].total),
            natural: naturalResult(rolls[0].dice?.[0]?.results ?? []),
        };
    return null;
}
/** Acrescenta a entrada (sem mexer no objeto recebido) e poda as mais antigas acima do limite. */
export function adicionarRegistro(registro, messageId, entrada, limite = REGISTRO_LIMITE) {
    const base =
        registro && typeof registro === 'object' && !Array.isArray(registro)
            ? {
                  ...registro,
              }
            : {};
    delete base[messageId];
    base[messageId] = entrada;
    const chaves = Object.keys(base);
    for (const antiga of chaves.slice(0, Math.max(0, chaves.length - limite))) delete base[antiga];
    return base;
}
/** Entrada registrada para a mensagem, se for do tipo pedido. Sem tipo certo, null. */
export function registroDe(registro, messageId, tipo) {
    const entrada = registro && typeof registro === 'object' ? registro[messageId] : null;
    return entrada && entrada.tipo === tipo ? entrada : null;
}
/**
 * Espera pela entrada do registro. `ler()` devolve a entrada ou null; relê a cada `intervaloMs` até achar ou esgotar
 * `tentativas`. Corrige a corrida: o pedido do jogador pode chegar ao Mestre antes de a criação do card ser gravada.
 * `dormir` é injetável para o teste não esperar de verdade.
 */
export async function esperarEntrada(
    ler,
    {
        tentativas = 20,
        intervaloMs = 150,
        dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    } = {}
) {
    for (let i = 0; i < tentativas; i += 1) {
        const achada = ler();
        if (achada) return achada;
        await dormir(intervaloMs);
    }
    return ler() ?? null;
}
/** JSON com chaves ordenadas: o Foundry pode reordenar as chaves de uma flag ao recarregar a mensagem do banco. */
const ordenado = (v) =>
    v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(
              Object.keys(v)
                  .sort()
                  .map((k) => [k, ordenado(v[k])])
          )
        : Array.isArray(v)
          ? v.map(ordenado)
          : v;
/** Compara o que está nas flags com o que foi registrado, ignorando a ordem das chaves. Igual = true. */
export const flagsConferem = (flagsAtuais, registrado) =>
    JSON.stringify(ordenado(flagsAtuais ?? null)) === JSON.stringify(ordenado(registrado ?? null));
