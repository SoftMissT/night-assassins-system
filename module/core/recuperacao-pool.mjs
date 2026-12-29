/**
 * Recuperação de PDR e PDV de um nível, e manutenção por turno (cost.upkeep). Puro: sem Foundry, roda no Node.
 *
 * Pool do ator: `system.resources.pdr.value` e `system.resources.pdv.value`, limitados por `max`. Nunca
 * `breathingResources` (chave que nada lê; é de onde saía a recuperação antes desta regra).
 *
 * - Uso, para si, sem condição de evento: aplica na execução.
 * - "Ao concluir" (Nostalgia, Tinta 7ª N1) e turno, para si: pendente até o início do próximo turno do ator
 *   (combat-actions, combatTurnChange); dano recebido antes cancela (applyToActor marca `interrompida`).
 * - Condição de evento (acerto, dano sofrido, bloqueio, teste, contra-ataque, Respiração de Recuperação), alvo
 *   aliado ou inimigo, e gatilho inativo: não aplica. Ficam em `fora`, com a condição, para o cartão e o QA.
 */

const CHAVE = Object.freeze({ PDR: 'pdr', PDV: 'pdv' });
/**
 * Marcadores de condição de evento (texto livre da ficha): acerto, dano sofrido, bloqueio, teste, contra-ataque,
 * "somente se", "com Respiração", alvo aliado ou inimigo. Sem marcador, a recuperação vale no uso.
 */
const EVENTO = /somente se|\bse\b|\bcom\b|quando|sucesso|falha|acerto|dano|bloque|teste|contra|finalizar|receber|aliad|inimig|adjacente/i;

/** Nível do Item que recupera "ao concluir" (Nostalgia: todos; Tinta 7ª: o Nível 1, L245). */
export function aoConcluirDoNivel(catalogId, level) {
    if (catalogId === 'grama_05') return true;
    if (catalogId === 'tinta_08' && Number(level) === 1) return true;
    return false;
}

/**
 * Separa as recuperações de PDR e PDV de um plano (plan.resource). `aoConcluir` manda as de uso para o pendente.
 * Devolve { imediatas, pendentes, fora }; cada aplicação é { key: 'pdr' | 'pdv', delta, nome, condicao }.
 */
export function classificarRecuperacoes(resources = [], { aoConcluir = false } = {}) {
    const imediatas = [];
    const pendentes = [];
    const fora = [];
    for (const r of resources ?? []) {
        const key = CHAVE[String(r?.name ?? '').toUpperCase()];
        if (!key) continue;
        const delta = Math.trunc(Number(r.delta) || 0);
        const condicao = String(r.condition ?? '').trim();
        // O plano traz o dado resolvido ({ count, sides }); o contrato traz o texto ("1d4"). Sem dado útil, vazio.
        const dado =
            typeof r.dice === 'string'
                ? r.dice.trim()
                : r.dice?.count > 0 && r.dice?.sides > 0
                  ? `${r.dice.count}d${r.dice.sides}`
                  : '';
        const item = { key, delta, nome: r.name, condicao, dado, when: r.when ?? '', target: r.target ?? '' };
        const semEvento = !EVENTO.test(condicao);
        if (r.active === false || r.target !== 'self' || delta <= 0 || !semEvento) {
            fora.push(item);
        } else if (r.when === 'uso') {
            (aoConcluir ? pendentes : imediatas).push(item);
        } else if (r.when === 'turno') {
            pendentes.push(item);
        } else {
            fora.push(item);
        }
    }
    return { imediatas, pendentes, fora };
}

/** Pool do ator: soma `delta` ao valor atual e limita em [0, max]. `max` null ou ausente não limita por cima. */
export function aplicarNoPool(atual, delta, max = null) {
    const v = Math.max(0, Math.trunc(Number(atual) || 0) + Math.trunc(Number(delta) || 0));
    return Number.isFinite(Number(max)) && max !== null && max !== undefined ? Math.min(v, Math.trunc(Number(max))) : v;
}

/** Soma o total de cada chave (pdr, pdv) de uma lista de aplicações. */
export function totaisPorChave(aplicacoes = []) {
    const t = { pdr: 0, pdv: 0 };
    for (const a of aplicacoes) if (a.key in t) t[a.key] += Math.trunc(Number(a.delta) || 0);
    return t;
}

/** Recuperação pendente do ator, somada à nova (mesmo turno de espera). Interrompida recomeça do zero. */
export function mesclarPendente(atual, pdr, pdv, nome) {
    const base = atual && !atual.interrompida ? atual : { pdr: 0, pdv: 0 };
    return {
        pdr: Math.max(0, (Number(base.pdr) || 0) + Math.trunc(pdr)),
        pdv: Math.max(0, (Number(base.pdv) || 0) + Math.trunc(pdv)),
        interrompida: false,
        nome: nome ?? base.nome ?? '',
    };
}

/** Manutenção (cost.upkeep) lida do campo JSON do ator. Texto inválido vira lista vazia. */
export function lerManutencoes(texto) {
    try {
        const v = JSON.parse(String(texto || '[]'));
        return Array.isArray(v) ? v.filter((m) => m && Number(m.qtd) > 0) : [];
    } catch {
        return [];
    }
}

/** Acrescenta (ou substitui pela mesma forma) uma manutenção. Devolve o novo JSON. `recurso`: 'pdr' ou 'pdv'. */
export function gravarManutencao(lista, { id, nome, recurso, qtd }) {
    const sem = lista.filter((m) => m.id !== id);
    return JSON.stringify([...sem, { id, nome, recurso: recurso === 'pdv' ? 'pdv' : 'pdr', qtd: Math.trunc(Number(qtd) || 0) }]);
}

/**
 * Cobrança das manutenções no início do turno, em PDR ou PDV conforme `recurso`. Se faltar o recurso, a Forma se
 * encerra (a manutenção sai da lista). `pool` = { pdr, pdv } atuais. Devolve { pagas, encerradas, pdrFinal, pdvFinal }.
 */
export function cobrarManutencoes(lista, pool = {}) {
    const saldo = {
        pdr: Math.max(0, Math.trunc(Number(pool.pdr) || 0)),
        pdv: Math.max(0, Math.trunc(Number(pool.pdv) || 0)),
    };
    const pagas = [];
    const encerradas = [];
    for (const m of lista) {
        const k = m.recurso === 'pdv' ? 'pdv' : 'pdr';
        if (saldo[k] >= m.qtd) {
            saldo[k] -= m.qtd;
            pagas.push(m);
        } else {
            encerradas.push(m);
        }
    }
    return { pagas, encerradas, pdrFinal: saldo.pdr, pdvFinal: saldo.pdv };
}
