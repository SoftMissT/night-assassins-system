/**
 * Markdown-lite renderer for the catalog effect/description texts (Breathings carry raw markdown:
 * headings, pipe tables, blockquotes and horizontal rules). Everything is HTML-escaped first and only
 * a fixed set of line-level constructs is converted, so the output is safe to render without the
 * TextEditor enrichment. Pure (no Foundry globals) so it runs under node:test.
 */
const esc = (t) =>
    String(t ?? '').replace(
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
/** Wikilink do Obsidian nunca aparece cru: [[caminho|alias]] vira alias; [[caminho/Nome]] vira Nome. */
export const semWikilinks = (t) =>
    String(t ?? '')
        .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
        .replace(/\[\[([^\]]+)\]\]/g, (_, c) =>
            c.split('/').pop().replace(/\.md$/i, '').replace(/^#/, '')
        );
const inline = (s) =>
    esc(semWikilinks(s))
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');
/** Manobra da Forma ("Tipo de Manobra: Ataque" no texto), ou '' quando o texto não diz. */
export function manobraDoEfeito(text) {
    const m = /Tipo de Manobra:\s*\**\s*([^\n*]+)/i.exec(semWikilinks(text));
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}
/**
 * Frase curta do próprio nível no texto da Forma ("Nível 2: ..."), sem o cabeçalho que se repete em cada nível e sem
 * wikilinks. Usada no diálogo de nível, para o jogador ver custo, dano e efeito sem ler o texto inteiro.
 */
export function resumoDoNivel(text, nivel, max = 180) {
    const limpo = semWikilinks(text).replace(/\*\*/g, '');
    const m = new RegExp(
        `N[ií]vel\\s*${Number(nivel)}\\s*[:\\-–—]\\s*([\\s\\S]*?)(?=\\s*N[ií]vel\\s*\\d\\s*[:\\-–—]|\\n\\n|$)`,
        'i'
    ).exec(limpo);
    // O custo já aparece no chip da linha; sai daqui para não repetir ("· Custo 3 PDR.").
    const limpa = (t) =>
        String(t ?? '')
            .replace(/\s+/g, ' ')
            .replace(/\s*[·•]?\s*Custo\s*\d+\s*PDR\.?\s*$/i, '')
            .trim();
    // Sem "Nível N:" no texto (Formas de descrição única): a frase do efeito depois da manobra, sem o custo.
    let frase = limpa(m?.[1]);
    if (!frase) {
        const depois = limpa(
            semWikilinks(text)
                .replace(/\*\*/g, '')
                .split(/Tipo de Manobra:\s*/i)[1] ?? ''
        );
        frase = limpa(
            depois
                .replace(/Custo\s+Fixo:?\s*\d+\s*PDR\.?/i, '')
                .replace(/Custo[^.]*?PDR\.?/i, '')
                .replace(/^\S+\s*/, '')
        );
    }
    return frase.length > max ? `${frase.slice(0, max - 1).trimEnd()}…` : frase;
}
/**
 * Troca o custo escrito no resumo do nível ("... neste turno. 3 PDR.", "Custo: 3 PDR") pelo custo com desconto, para não
 * contradizer o chip da linha. Só mexe no custo da própria técnica: o número tem de ser o custo do nível e abrir a frase
 * (ou vir depois de "Custo"), então "recupera 3 PDR" e "pode gastar 1 PDR" ficam como estão.
 */
export function custoNoResumo(texto, original, atual) {
    const de = Number(original);
    const para = Number(atual);
    if (!Number.isFinite(de) || !Number.isFinite(para) || de === para) return String(texto ?? '');
    return String(texto ?? '').replace(
        new RegExp(`(^|[.!?]\\s+|Custo(?:\\s+Fixo)?:?\\s*)${de}(\\s*PDR\\b)`, 'gi'),
        (_, antes, depois) => `${antes}${para}${depois}`
    );
}
/** Table separator rows (|---|---|) contain only dashes, colons and pipes. */
const isSeparator = (line) => /^[|\s:-]+$/.test(line) && line.includes('-');
/**
 * Render a catalog effect text to safe HTML blocks: paragraphs, `###` headings, `---` rules,
 * `> ` blockquotes and `| a | b |` tables (first row = header).
 */
export function effectHtml(text) {
    const lines = semWikilinks(text).replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let table = null;
    let para = [];
    const flushPara = () => {
        if (para.length) {
            out.push(`<p>${para.join('<br>')}</p>`);
            para = [];
        }
    };
    const flushTable = () => {
        if (!table) return;
        const [head, ...body] = table.rows;
        out.push(
            `<table class="nas-eff-table"><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead>` +
                `<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
        );
        table = null;
    };
    for (const raw of lines) {
        const line = raw.trim();
        if (line.startsWith('|')) {
            flushPara();
            if (isSeparator(line)) continue;
            const cells = line
                .replace(/^\||\|$/g, '')
                .split('|')
                .map((c) => inline(c.trim()));
            if (!table)
                table = {
                    rows: [],
                };
            table.rows.push(cells);
            continue;
        }
        if (!line) {
            flushPara();
            flushTable();
            continue;
        }
        flushTable();
        if (/^-{3,}\s*$/.test(line)) {
            flushPara();
            out.push('<hr>');
            continue;
        }
        const h = line.match(/^(#{1,4})\s+(.+)$/);
        if (h) {
            flushPara();
            out.push(`<h4 class="nas-eff-h">${inline(h[2])}</h4>`);
            continue;
        }
        if (line.startsWith('>')) {
            flushPara();
            out.push(
                `<blockquote class="nas-eff-quote">${inline(line.replace(/^>\s?/, ''))}</blockquote>`
            );
            continue;
        }
        para.push(inline(line));
    }
    flushPara();
    flushTable();
    return out.join('');
}
