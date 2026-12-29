/**
 * Markdown (dialeto Obsidian dos docs de regra) → HTML para o Diário J (Crônica e Lore).
 *
 * CÓPIA de tools/lib/markdown-html.mjs. O módulo do sistema não importa de tools/ (essa pasta não vai junto
 * na instalação). Diferenças da cópia: sem `throw` por `[[` (um wikilink sem fechar não pode derrubar o
 * Diário) e sem `\u0000` na entrada (o conversor usa esse caractere como marcador). Mantenha em sincronia
 * as correções de conversão com a fonte.
 *
 * Sem dependências. Cobre o que plans/docs-sistema usa:
 * títulos, parágrafos, listas aninhadas, tabelas, citações, callouts, cercas, linha horizontal,
 * ênfase, código inline, links e wikilinks.
 *  - Wikilinks viram texto: `[[x]]` é rolagem inline no Foundry, então nenhum `[[` sobra no HTML.
 *  - Front matter e comentários HTML somem.
 *  - Todo texto é escapado: o resultado não contém HTML vindo da fonte. O sanitizador de journal-rich.mjs
 *    ainda filtra os links (`[texto](javascript:...)` passa por aqui como href).
 */
const escapeHtml = (text) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FRONT_MATTER = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/;
const COMMENT = /<!--[\s\S]*?-->/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR = /^ {0,3}((\*[ \t]*){3,}|(-[ \t]*){3,}|(_[ \t]*){3,})$/;
const SETEXT_1 = /^ {0,3}=+[ \t]*$/;
const SETEXT_2 = /^ {0,3}-+[ \t]*$/;
const QUOTE = /^ {0,3}>/;
const LIST = /^( *)([-*+]|\d{1,9}[.)])(?:[ \t]+|$)(.*)$/;
const DELIMITER_ROW = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const CALLOUT = /^\[!([\w-]+)\][+-]?[ \t]*(.*)$/;
/** Remove o front matter YAML do topo, só quando o bloco tem cara de metadado (chave: valor). */
export function stripFrontMatter(source) {
    const match = FRONT_MATTER.exec(source);
    if (!match || !/^[\w"'-]+\s*:/m.test(match[1])) return source;
    return source.slice(match[0].length);
}
/** Texto que a conversão e a divisão em seções enxergam: sem front matter, sem comentário, LF e tab de 4. */
export const normalizeMarkdown = (source) =>
    stripFrontMatter(source.replace(/\r\n?/g, '\n')).replace(COMMENT, '').replace(/\t/g, '    ');
const isBlank = (line) => line.trim() === '';
const indentOf = (line) => /^ */.exec(line)[0].length;
/** Rótulo de wikilink sem alias: `[[#Seção]]` (mesma página) mostra só a seção; `[[Pasta/Arq#Seção]]` mostra "Arq › Seção". */
const wikiLabel = (target) => {
    const [file, heading] = target.split('#');
    const name = file.replace(/\.md$/i, '').split('/').pop().trim();
    if (!name) return heading?.trim() ?? '';
    return heading?.trim() ? `${name} › ${heading.trim()}` : name;
};
const WIKILINK = /!?\[\[([^\]|\n]+?)(?:\|([^\]\n]+))?\]\]/g;
/** Troca todo wikilink pelo seu rótulo de texto. Vale também dentro de código: o Foundry enriquece `[[...]]` mesmo em <code>. */
const wikiInText = (text) =>
    text.replace(WIKILINK, (_, target, alias) => alias?.trim() || wikiLabel(target));
/** Texto de nome (título de página): sem marcação, sem wikilink, sem HTML. */
export function plainText(markdown) {
    return markdown
        .replace(
            /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
            (_, t, alias) => alias?.trim() || wikiLabel(t)
        )
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/\*\*|__|~~|==|`/g, '')
        .replace(/\\(.)/g, '$1')
        .trim();
}
/** Inline: código, escapes, wikilinks, links e ênfase. Trechos já resolvidos ficam fora da escapagem. */
export function inlineHtml(text) {
    const held = [];
    const hold = (html) => `\u0000${held.push(html) - 1}\u0000`;
    let s = text;
    s = s.replace(/`([^`\n]+)`/g, (_, code) =>
        hold(`<code>${escapeHtml(wikiInText(code))}</code>`)
    );
    s = s.replace(/\\([\\`*_{}[\]()#+\-.!|<>~=&$])/g, (_, ch) => hold(escapeHtml(ch)));
    s = s.replace(WIKILINK, (_, target, alias) =>
        hold(escapeHtml(alias?.trim() || wikiLabel(target)))
    );
    s = s.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (_, label, url) =>
        hold(`<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`)
    );
    s = escapeHtml(s);
    s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>');
    s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<s>$1</s>');
    s = s.replace(/==(?=\S)([^=\n]*?\S)==/g, '<mark>$1</mark>');
    s = s.replace(/(^|[^*])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^\w])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1<em>$2</em>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, n) => held[Number(n)]);
}
const startsBlock = (line) =>
    ATX.test(line) || FENCE.test(line) || HR.test(line) || QUOTE.test(line) || LIST.test(line);
/**
 * Converte o Markdown de um campo de texto em HTML. Não lança: um `[[` sem fechar vira texto comum.
 * O `\u0000` sai da entrada, porque o conversor usa esse caractere como marcador interno.
 */
export function markdownToHtml(source) {
    const clean = String(source ?? '').replace(/\u0000/g, '');
    return renderBlocks(normalizeMarkdown(clean).split('\n')).join('\n');
}

function renderBlocks(lines) {
    const out = [];
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        if (isBlank(line)) {
            i++;
            continue;
        }
        const fence = FENCE.exec(line);
        if (fence) {
            i = renderFence(lines, i, fence, out);
            continue;
        }
        const atx = ATX.exec(line);
        if (atx) {
            const level = atx[1].length;
            out.push(`<h${level}>${inlineHtml(atx[2] ?? '')}</h${level}>`);
            i++;
            continue;
        }
        if (HR.test(line)) {
            out.push('<hr>');
            i++;
            continue;
        }
        if (QUOTE.test(line)) {
            i = renderQuote(lines, i, out);
            continue;
        }
        if (isTableStart(lines, i)) {
            i = renderTable(lines, i, out);
            continue;
        }
        if (LIST.test(line)) {
            i = renderList(lines, i, out);
            continue;
        }
        i = renderParagraph(lines, i, out);
    }
    return out;
}

function renderFence(lines, i, match, out) {
    const marker = match[1];
    const closing = new RegExp(
        `^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}[ \\t]*$`
    );
    const body = [];
    let j = i + 1;
    while (j < lines.length && !closing.test(lines[j])) body.push(lines[j++]);
    const info = match[2].trim().split(/\s+/)[0];
    const cls = info && /^[\w+#.-]+$/.test(info) ? ` class="language-${escapeHtml(info)}"` : '';
    out.push(`<pre><code${cls}>${escapeHtml(wikiInText(body.join('\n')))}</code></pre>`);
    return j + 1;
}

function renderQuote(lines, i, out) {
    const inner = [];
    let j = i;
    while (j < lines.length) {
        const line = lines[j];
        if (QUOTE.test(line)) {
            inner.push(line.replace(/^ {0,3}> ?/, ''));
            j++;
            continue;
        }
        const last = inner[inner.length - 1];
        if (!isBlank(line) && last !== undefined && !isBlank(last) && !startsBlock(line)) {
            inner.push(line);
            j++;
            continue;
        }
        break;
    }
    const callout = CALLOUT.exec(inner[0] ?? '');
    if (callout) {
        const type = callout[1].toLowerCase();
        const title = callout[2].trim() || type.charAt(0).toUpperCase() + type.slice(1);
        out.push(
            `<blockquote class="callout callout-${escapeHtml(type)}">`,
            `<p><strong>${inlineHtml(title)}</strong></p>`,
            ...renderBlocks(inner.slice(1)),
            '</blockquote>'
        );
    } else {
        out.push('<blockquote>', ...renderBlocks(inner), '</blockquote>');
    }
    return j;
}

function splitRow(line) {
    let s = line.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
    const cells = [];
    let cell = '';
    for (let k = 0; k < s.length; k++) {
        if (s[k] === '\\' && s[k + 1] === '|') {
            cell += '|';
            k++;
        } else if (s[k] === '|') {
            cells.push(cell.trim());
            cell = '';
        } else {
            cell += s[k];
        }
    }
    cells.push(cell.trim());
    return cells;
}

function isTableStart(lines, i) {
    const header = lines[i];
    const delimiter = lines[i + 1];
    return (
        header !== undefined &&
        delimiter !== undefined &&
        header.includes('|') &&
        delimiter.includes('|') &&
        DELIMITER_ROW.test(delimiter) &&
        splitRow(header).length === splitRow(delimiter).length
    );
}

function renderTable(lines, i, out) {
    const head = splitRow(lines[i]);
    const aligns = splitRow(lines[i + 1]).map((c) => {
        if (c.startsWith(':') && c.endsWith(':')) return 'center';
        if (c.endsWith(':')) return 'right';
        if (c.startsWith(':')) return 'left';
        return '';
    });
    const rows = [];
    let j = i + 2;
    while (
        j < lines.length &&
        !isBlank(lines[j]) &&
        lines[j].includes('|') &&
        !startsBlock(lines[j])
    ) {
        rows.push(splitRow(lines[j]));
        j++;
    }
    const columns = Math.max(head.length, ...rows.map((r) => r.length));
    const cell = (tag, text, k) => {
        const align = aligns[k];
        const style = align ? ` style="text-align:${align}"` : '';
        return `<${tag}${style}>${inlineHtml(text ?? '')}</${tag}>`;
    };
    out.push('<table>', '<thead>');
    out.push(
        `<tr>${Array.from({ length: columns }, (_, k) => cell('th', head[k], k)).join('')}</tr>`
    );
    out.push('</thead>', '<tbody>');
    for (const row of rows) {
        out.push(
            `<tr>${Array.from({ length: columns }, (_, k) => cell('td', row[k], k)).join('')}</tr>`
        );
    }
    out.push('</tbody>', '</table>');
    return j;
}

function renderList(lines, i, out) {
    const first = LIST.exec(lines[i]);
    const baseIndent = indentOf(lines[i]);
    const ordered = /\d/.test(first[2]);
    const start = ordered ? Number.parseInt(first[2], 10) : 1;
    const items = [];
    let j = i;
    while (j < lines.length) {
        const line = lines[j];
        const m = LIST.exec(line);
        if (!m || indentOf(line) !== baseIndent || /\d/.test(m[2]) !== ordered) break;
        const markerEnd = m[1].length + m[2].length;
        const gap = /^ */.exec(line.slice(markerEnd))[0].length;
        const contentColumn = markerEnd + (gap >= 1 && gap <= 4 ? gap : 1);
        const chunk = [m[3]];
        j++;
        while (j < lines.length) {
            const next = lines[j];
            if (isBlank(next)) {
                let k = j;
                while (k < lines.length && isBlank(lines[k])) k++;
                if (k < lines.length && indentOf(lines[k]) > baseIndent) {
                    for (let q = j; q < k; q++) chunk.push('');
                    j = k;
                    continue;
                }
                break;
            }
            if (indentOf(next) > baseIndent) {
                chunk.push(next.slice(Math.min(indentOf(next), contentColumn)));
                j++;
                continue;
            }
            const last = chunk[chunk.length - 1];
            if (!startsBlock(next) && last !== '' && last !== undefined) {
                chunk.push(next.trim());
                j++;
                continue;
            }
            break;
        }
        items.push(chunk);
    }
    const tag = ordered ? 'ol' : 'ul';
    out.push(`<${tag}${ordered && start !== 1 ? ` start="${start}"` : ''}>`);
    for (const chunk of items) {
        // Lista justa: o primeiro parágrafo do item fica sem <p>, mesmo com sublista logo abaixo.
        const blocks = renderBlocks(chunk);
        if (blocks[0]?.startsWith('<p>') && blocks[0].endsWith('</p>'))
            blocks[0] = blocks[0].slice(3, -4);
        out.push(`<li>${blocks.join('\n')}</li>`);
    }
    out.push(`</${tag}>`);
    return j;
}

function renderParagraph(lines, i, out) {
    const para = [lines[i].trim()];
    let j = i + 1;
    while (j < lines.length) {
        const line = lines[j];
        if (isBlank(line)) break;
        if (SETEXT_1.test(line) || SETEXT_2.test(line)) {
            const level = SETEXT_1.test(line) ? 1 : 2;
            out.push(`<h${level}>${inlineHtml(para.join(' '))}</h${level}>`);
            return j + 1;
        }
        if (startsBlock(line) || isTableStart(lines, j)) break;
        para.push(line.trim());
        j++;
    }
    // Quebra simples dentro do parágrafo vira <br>: o Obsidian (padrão) mostra a quebra, o HTML não.
    out.push(`<p>${inlineHtml(para.join('\n')).split('\n').join('<br>\n')}</p>`);
    return j;
}
