/**
 * Pareamento por número da Forma (B): cada Item tipado sem catalogId recebe o catálogo de mesma Respiração e mesmo número.
 *
 * - Número do Item: o título começa com "Nª Forma/Estilo/Hora/Presa/Pacto" (ex.: "4ª Forma - Infecção" -> 4).
 * - Número do catálogo: `order` menos os passivos anteriores (entradas cujo nome começa com "Passiva"). A ordem do
 *   catálogo inclui a passiva no topo; sem esse ajuste 82 de 281 pares existentes não batem com o título.
 * - Só um candidato: número único, Item base (sem variantLabel) e catálogo ainda livre. Um catálogo nunca recebe dois Itens.
 * - Nome: não é chave. Serve de conferência de identidade: se o nome do Item não confere com o do catálogo, o par é recusado
 *   (o catálogo legado do Tigre tem o mesmo número para outra técnica; ver tigre_01 e tigre_03).
 * - Itens sem par ficam sem catalogId e a execução segue pelo próprio Item.
 */

const TITULO_RE = /^\s*(\d+)\s*(?:ª|º)\s*(?:Forma|Estilo|Hora|Presa|Pacto)\b/i;
const PREFIXO_RE = /^\s*\d+\s*(?:ª|º)\s*(?:Forma|Estilo|Hora|Presa|Pacto)\s*[-–]\s*/i;

/** Número da Forma no título do Item, ou null (passiva, combinação, técnica sem número). */
export function numeroDoTitulo(nome) {
    const m = String(nome ?? '').match(TITULO_RE);
    return m ? Number(m[1]) : null;
}

/** Número da Forma no catálogo: order menos as passivas com order menor. */
export function numerosDoCatalogo(formas) {
    const ordenadas = [...formas].sort((a, b) => a.order - b.order);
    let passivas = 0;
    const saida = [];
    for (const f of ordenadas) {
        if (/^Passiva/i.test(f.name ?? '')) {
            passivas += 1;
            continue;
        }
        saida.push({ id: f.id, nome: f.name, numero: f.order - passivas });
    }
    return saida;
}

const normal = (s) =>
    String(s ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9 ]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

/** Conferência de identidade: um contém o outro, ou as duas primeiras palavras batem. */
export function nomeConfere(nomeDoItem, nomeDoCatalogo) {
    const a = normal(nomeDoItem.replace(PREFIXO_RE, ''));
    const b = normal(nomeDoCatalogo);
    if (!a || !b) return false;
    if (a.includes(b) || b.includes(a)) return true;
    return a.split(' ').slice(0, 2).join(' ') === b.split(' ').slice(0, 2).join(' ');
}

/**
 * Atribui catalogId aos Itens sem ele, in place. `itens` são os system dos Items da Respiração (com `name`), `formas` as
 * Formas do catálogo dessa Respiração. Devolve o relatório: pares feitos e Itens sem par, com a razão.
 */
export function parearPorNumero(itens, formas) {
    const catalogo = numerosDoCatalogo(formas);
    const usados = new Set(itens.map((i) => i.system?.catalogId).filter(Boolean));
    const pares = [];
    const semPar = [];
    for (const item of itens) {
        if (item.system?.catalogId) continue;
        const numero = numeroDoTitulo(item.name);
        if (numero === null) {
            semPar.push({ nome: item.name, razao: 'sem número no título' });
            continue;
        }
        if (String(item.system?.variantLabel ?? '').trim()) {
            semPar.push({ nome: item.name, razao: 'variação (o catálogo tem só a Forma-base)' });
            continue;
        }
        const candidatos = catalogo.filter((c) => c.numero === numero && !usados.has(c.id));
        if (candidatos.length === 0) {
            semPar.push({ nome: item.name, razao: `sem Forma de catálogo ${numero} livre` });
            continue;
        }
        if (candidatos.length > 1) {
            semPar.push({ nome: item.name, razao: `candidatos ambíguos ${candidatos.map((c) => c.id).join('/')}` });
            continue;
        }
        const c = candidatos[0];
        if (!nomeConfere(item.name, c.nome)) {
            semPar.push({ nome: item.name, razao: `nome não confere com ${c.id} (${c.nome})` });
            continue;
        }
        item.system.catalogId = c.id;
        usados.add(c.id);
        pares.push({ nome: item.name, catalogId: c.id });
    }
    return { pares, semPar };
}
