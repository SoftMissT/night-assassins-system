/**
 * Quem pode ler cada trecho das fontes no Diário J. Mesma divisão dos livros (tools/lib/livros.mjs): o jogador lê só o
 * que sai do Livro Base, sem os trechos do Mestre; o Mestre lê tudo. O filtro roda na GERAÇÃO dos catálogos, arquivo
 * por arquivo (antes de juntar as fontes), para o JSON do jogador nunca conter o segredo.
 *
 * Dois vocabulários separados: o das regras (blocos de markdown) e o da Nichirin (frases do metal e da cor).
 * tests/visibilidade-j.test.mjs documenta os padrões e confere frase por frase contra as fontes.
 */
import {
    LIVRO_BASE_CHAPTERS,
    LIVRO_BASE_EXCLUDED,
    LIVRO_MESTRE_FILES,
    RESPIRACOES_FOLDER,
} from './livros.mjs';

const DOCS = 'plans/docs-sistema/';

/** Títulos de seção só do Mestre: a seção inteira sai, até o próximo título do mesmo nível ou acima. */
export const SECAO_DO_MESTRE = /Apêndice do Mestre|Notas? (?:do|ao|para o) Mestre|para o Mestre\b|Guia do Mestre/i;

/**
 * Frases que tornam um trecho (parágrafo, item, linha de tabela ou callout) só do Mestre. Citar o Batismo ou o Chamado
 * das Urnas pelo nome não é segredo; o resultado do d6 e como o Mestre escolhe a urna são.
 */
export const TRECHO_DO_MESTRE =
    /em segredo|Nota (?:do|ao|para o) Mestre|Dom Oculto|Batismo de Forja|d(?:6|12)\b[^|.]{0,30}secret|Gatilho oculto|só o Mestre sabe|o Mestre não avisa|no caso oculto|Resultado alto não é sorte|O Mestre escolhe um método|Chama a urna cuja declaração|Nota Mercer|Linha de mesa|o Mestre usa quando|Como o Demônio "lê" o Núcleo|Qualidade do Batismo|não revela o resultado|resultado do d(?:6|12)|Mestre (?:rola|rolou)\b[^.|]{0,40}\bd(?:6|12)\b|o Mestre rola ou escolhe|enquanto for segredo|Gatilho recomendado|PREÇO_DO_OLHAR|ESTIGMA_TEMA/i;

/** Seções negadas por arquivo: misturam segredo com texto comum e não citam sempre uma frase da lista acima. */
export const SECOES_NEGADAS = Object.freeze({
    '05 - Armas e Pactos/Cerimônia de Vínculo - Demônio Único.md': [
        /^0\. Fontes/, // de onde vem cada rolagem secreta
        /^F\. Primeiro Toque/, // Batismo (d6) e Cor (d12) rolados em segredo, com a tabela do que cada número faz
        /^9\. Exemplo curto/, // mostra os resultados secretos de uma cerimônia
        /^11\. O que mudou/, // notas de produção
        /^12\. Pendências/,
        /^13\. Checklist/,
    ],
});

/** O negrito e o itálico das fontes partem as frases ("escolhe **um** método"): compara sem eles. */
const ehDoMestre = (texto) => TRECHO_DO_MESTRE.test(texto.replace(/[*_]/g, ''));
const heading = (line) => /^(#{1,6})\s+(.*)$/.exec(line);
const isItem = (line) => /^\s*(?:[-*+]|\d+[.)])\s+/.test(line);
const indent = (line) => line.match(/^\s*/)[0].length;

/** Tira as seções cujo título casa com algum padrão. */
function semSecoes(lines, patterns) {
    const out = [];
    let cut = 0; // nível da seção em corte; 0 = nenhuma
    let fence = false;
    for (const line of lines) {
        if (/^\s*```/.test(line)) fence = !fence;
        const h = fence ? null : heading(line);
        if (h) {
            if (cut && h[1].length <= cut) cut = 0;
            if (!cut && patterns.some((p) => p.test(h[2].replace(/[*_]/g, '')))) cut = h[1].length;
        }
        if (!cut) out.push(line);
    }
    return out;
}

/** Itens de lista secretos saem com as continuações; o resto da lista fica. null = há segredo fora de item. */
function semItens(lines) {
    const out = [];
    for (let i = 0; i < lines.length; ) {
        let end = i + 1;
        if (isItem(lines[i])) {
            while (end < lines.length && (!isItem(lines[end]) || indent(lines[end]) > indent(lines[i]))) end += 1;
        }
        const chunk = lines.slice(i, end);
        if (!ehDoMestre(chunk.join(' '))) out.push(...chunk);
        else if (!isItem(lines[i])) return null;
        i = end;
    }
    return out;
}

/** Um bloco (linhas seguidas sem linha em branco) sem os trechos secretos; [] quando ele todo é do Mestre. */
function filtrarBloco(block) {
    if (!ehDoMestre(block.join(' '))) return block;
    if (block[0].startsWith('>')) {
        const inner = block.map((l) => l.replace(/^>\s?/, ''));
        if (ehDoMestre(inner[0])) return [];
        const kept = semItens(inner);
        const body = kept?.filter((l) => l.trim() && !/^\[!/.test(l.trim())) ?? [];
        return body.length ? kept.map((l) => (l ? `> ${l}` : '>')) : [];
    }
    if (block[0].trimStart().startsWith('|')) {
        if (ehDoMestre(block[0])) return [];
        const rows = block.filter((l) => !ehDoMestre(l));
        return rows.length > 2 ? rows : [];
    }
    return semItens(block) ?? [];
}

/** Markdown de uma fonte do Livro Base como o jogador pode ler. `rel` é relativo a plans/docs-sistema. */
export function filtrarRegras(md, rel = '') {
    const lines = semSecoes(md.split('\n'), [SECAO_DO_MESTRE, ...(SECOES_NEGADAS[rel] ?? [])]);
    const out = [];
    let block = [];
    const flush = () => {
        if (block.length) out.push(...filtrarBloco(block));
        block = [];
    };
    for (const line of lines) {
        const last = block[block.length - 1];
        // Título, tabela e citação abrem bloco próprio mesmo sem linha em branco antes.
        const kind = (l) => (heading(l) ? 'h' : l.startsWith('>') ? '>' : l.trimStart().startsWith('|') ? '|' : 't');
        if (!line.trim()) {
            flush();
            out.push('');
            continue;
        }
        if (last !== undefined && (kind(last) !== kind(line) || kind(line) === 'h')) flush();
        block.push(line);
    }
    flush();
    return out
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/** Recusa, na geração, uma fonte que não é do Livro Base: erro alto em vez de vazamento calado. */
export function exigirFonteDoJogador(relPath) {
    const rel = relPath.startsWith(DOCS) ? relPath.slice(DOCS.length) : relPath;
    const chapter = rel.split('/')[0];
    const negada =
        LIVRO_MESTRE_FILES.some((f) => f.path === rel) ||
        LIVRO_BASE_EXCLUDED.some((f) => f.path === rel) ||
        !(LIVRO_BASE_CHAPTERS.includes(chapter) || chapter === RESPIRACOES_FOLDER);
    if (negada) throw new Error(`Fonte fora do Livro Base no catálogo do jogador: ${rel}`);
    return rel;
}

/**
 * Trechos só do Mestre no texto de metal e cor: o Dom Oculto (Identidade), as cláusulas de "Aplicação" que o descrevem
 * sem citar o nome e o Batismo de Forja, que o Mestre rola em segredo.
 */
export const SEGREDO_NICHIRIN =
    /Dom Oculto|Identidade|\bOculto\b|Batismo de Forja|em segredo|Silêncio Absoluto|Três alvos|mesma aura|imunidade à surpresa|2\/3 ataques|supressão existente|RD2|pós-retorno/;

/** Texto sem as frases secretas; '' quando não sobra nada além do rótulo ("**Aplicação:**"). */
function semSegredo(trecho) {
    if (!SEGREDO_NICHIRIN.test(trecho)) return trecho;
    const [rotulo] = trecho.match(/^\s*(?:\*\*[^*]+:\*\*|Vantagem:|Custo:)\s*/) ?? [''];
    if (SEGREDO_NICHIRIN.test(rotulo)) return '';
    const resto = trecho
        .slice(rotulo.length)
        .split(/(?<=[.;])\s+/)
        .filter((frase) => !SEGREDO_NICHIRIN.test(frase))
        .join(' ')
        .replace(/;\s*$/, '.')
        .replace(/; (?=\p{Lu})/gu, '. ')
        .replace(/(^|\. )(\p{Ll})/gu, (_, antes, letra) => antes + letra.toUpperCase());
    return resto && rotulo + resto;
}

/** Metal ou cor como o jogador dono pode ler. Lista fechada de campos: campo novo da fonte não vaza sozinho. */
export function entradaDoJogador({ id, d6, d12, nome, efeito = '', texto = '' }) {
    return {
        id,
        ...(d6 === undefined ? {} : { d6 }),
        ...(d12 === undefined ? {} : { d12 }),
        nome,
        efeito: efeito.split(' | ').map(semSegredo).filter(Boolean).join(' | '),
        texto: texto.split(/\n\s*\n/).map(semSegredo).filter(Boolean).join('\n\n'),
    };
}
