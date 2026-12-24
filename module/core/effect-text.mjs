/**
 * Markdown-lite renderer for the catalog effect/description texts (Breathings carry raw markdown:
 * headings, pipe tables, blockquotes and horizontal rules). Everything is HTML-escaped first and only
 * a fixed set of line-level constructs is converted, so the output is safe to render without the
 * TextEditor enrichment. Pure (no Foundry globals) so it runs under node:test.
 */
const esc = (t) =>
    String(t ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
const inline = (s) =>
    esc(s)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');

/** Table separator rows (|---|---|) contain only dashes, colons and pipes. */
const isSeparator = (line) => /^[|\s:-]+$/.test(line) && line.includes('-');

/**
 * Render a catalog effect text to safe HTML blocks: paragraphs, `###` headings, `---` rules,
 * `> ` blockquotes and `| a | b |` tables (first row = header).
 */
export function effectHtml(text) {
    const lines = String(text ?? '')
        .replace(/\r\n?/g, '\n')
        .split('\n');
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
            if (!table) table = { rows: [] };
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
