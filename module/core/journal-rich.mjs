/**
 * Texto rico do Diário J (Crônica e Lore): Markdown ou HTML → HTML sanitizado.
 *
 * Regras de entrada:
 *  - Texto com alguma tag HTML conhecida é HTML, e o Markdown dentro dele não é convertido.
 *  - Sem tag conhecida, é Markdown: converte com o conversor em uso (o showdown do Foundry no navegador, se
 *    existir; a cópia local em journal-markdown.mjs no Node dos testes e de fallback).
 *  - Toda saída passa por sanitizeHtml, inclusive a que o conversor devolve (o showdown deixa HTML bruto passar).
 *
 * sanitizeHtml reconstrói a saída: só emite tags e atributos da allowlist, reescapa os valores, balanceia as
 * tags com uma pilha e descarta o conteúdo de tags perigosas (script, style, iframe, svg...). Não usa DOM,
 * então roda no Node dos testes.
 */
import { markdownToHtml } from './journal-markdown.mjs';
/** Entrada máxima antes de sanitizar: corta antes de tokenizar, então nenhuma tag sai pela metade. */
const MAX_INPUT = 30000;
const VOID = new Set(['br', 'hr', 'img']);
const ALLOWED = new Set([
    'p',
    'br',
    'hr',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'del',
    'mark',
    'small',
    'sub',
    'sup',
    'code',
    'pre',
    'blockquote',
    'ul',
    'ol',
    'li',
    'a',
    'img',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'span',
    'div',
]);
/** Atributos permitidos por tag. Qualquer outro (id, class, data-*, on*, style) sai. */
const ATTRS = {
    a: ['href', 'title'],
    img: ['src', 'alt', 'title'],
    ol: ['start'],
    th: ['style'],
    td: ['style'],
};
const ALIGN = /text-align:\s*(left|right|center|justify)/i;
/** Estas tags somem junto com o conteúdo. */
const DROP_CONTENT = new Set([
    'script',
    'style',
    'iframe',
    'svg',
    'math',
    'object',
    'embed',
    'template',
    'noscript',
    'textarea',
    'title',
    'select',
    'button',
    'form',
    'frame',
    'frameset',
    'canvas',
    'audio',
    'video',
    'picture',
    'xmp',
    'noembed',
    'noframes',
]);
// Tokens: comentário, <!doctype>/<?...?>, tag (com os grupos de barra, nome, atributos e barra final), "<" solto, texto.
const TOKEN =
    /<!--[\s\S]*?-->|<[!?][^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|<|[^<]+/g;
const ATTR = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const HTML_TAG =
    /<\/?(?:p|br|hr|h[1-6]|strong|b|em|i|u|s|del|mark|small|sub|sup|code|pre|blockquote|ul|ol|li|a|img|table|thead|tbody|tr|th|td|span|div)(?:\s[^<>]*)?\/?>/i;
const NAMED = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    colon: ':',
    sol: '/',
    tab: '\t',
    newline: '\n',
    nbsp: ' ',
    lpar: '(',
    rpar: ')',
    semi: ';',
    equals: '=',
    num: '#',
    period: '.',
    quest: '?',
};
/** Decodifica entidades como o navegador faria antes de ler a URL. Entidade desconhecida vira U+FFFD. */
function decode(value) {
    return value.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);?/g, (_, entity) => {
        if (entity[0] === '#') {
            const code =
                entity[1] === 'x' || entity[1] === 'X'
                    ? parseInt(entity.slice(2), 16)
                    : parseInt(entity.slice(1), 10);
            return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
                ? String.fromCodePoint(code)
                : '\uFFFD';
        }
        return NAMED[entity.toLowerCase()] ?? '\uFFFD';
    });
}
/**
 * URL segura: http(s), relativa (sem esquema) e, só em <a>, mailto. Qualquer outro esquema (javascript:, data:,
 * vbscript:...) devolve null. Controle e espaço saem antes da checagem, como o navegador faz.
 */
function safeUrl(raw, { mailto = false } = {}) {
    const value = decode(raw).replace(/[\u0000-\u0020\u007f-\u009f]/g, '');
    if (/^https?:/i.test(value)) return value;
    if (mailto && /^mailto:/i.test(value)) return value;
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
    return value;
}
const escapeAttr = (value) =>
    value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
const escapeText = (value) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Atributos da tag que sobrevivem. Valores são decodificados e reescapados, então nada sai com aspas sobrando. */
function attributesOf(name, raw) {
    const allowed = ATTRS[name] ?? [];
    if (!allowed.length) return name === 'a' ? ' target="_blank" rel="noopener noreferrer"' : '';
    const parts = [];
    for (const [, key, dq, sq, bare] of raw.matchAll(ATTR)) {
        const attr = key.toLowerCase();
        if (!allowed.includes(attr)) continue;
        const value = dq ?? sq ?? bare ?? '';
        if (attr === 'href' || attr === 'src') {
            const url = safeUrl(value, {
                mailto: name === 'a',
            });
            if (url === null) continue;
            parts.push(` ${attr}="${escapeAttr(url)}"`);
        } else if (attr === 'style') {
            const align = ALIGN.exec(decode(value));
            if (align) parts.push(` style="text-align:${align[1].toLowerCase()}"`);
        } else if (attr === 'start') {
            if (/^\d{1,6}$/.test(value.trim())) parts.push(` start="${value.trim()}"`);
        } else {
            parts.push(` ${attr}="${escapeAttr(decode(value))}"`);
        }
    }
    if (name === 'a') parts.push(' target="_blank" rel="noopener noreferrer"');
    return parts.join('');
}
/**
 * Sanitiza HTML. Nunca lança: entrada estranha vira texto escapado.
 * O resultado só tem tags da allowlist, atributos da lista de ATTRS, URLs seguras e tags fechadas.
 */
export function sanitizeHtml(input) {
    const source = String(input ?? '')
        .replace(/\u0000/g, '')
        .slice(0, MAX_INPUT);
    const out = [];
    const open = [];
    let skipping = null;
    for (const [token, slash, rawName, attrs = '', selfClose] of source.matchAll(TOKEN)) {
        if (token.startsWith('<!') || token.startsWith('<?')) continue;
        if (rawName === undefined) {
            if (!skipping) out.push(token === '<' ? '&lt;' : token);
            continue;
        }
        const name = rawName.toLowerCase();
        const closing = slash === '/';
        if (skipping) {
            if (closing && name === skipping) skipping = null;
            continue;
        }
        if (!closing && DROP_CONTENT.has(name)) {
            if (!selfClose) skipping = name;
            continue;
        }
        if (closing) {
            const at = ALLOWED.has(name) ? open.lastIndexOf(name) : -1;
            if (at === -1) continue;
            while (open.length > at) out.push(`</${open.pop()}>`);
            continue;
        }
        if (!ALLOWED.has(name)) continue; // tag desconhecida sai; o texto dela fica
        const opening = attributesOf(name, attrs);
        if (name === 'img' && !opening.includes(' src="')) continue; // imagem sem URL segura não fica
        out.push(`<${name}${opening}>`);
        if (!VOID.has(name)) open.push(name);
    }
    while (open.length) out.push(`</${open.pop()}>`);
    return out.join('');
}
/** Conversor de Markdown em uso. journal-hud troca pelo showdown do Foundry quando ele existe. */
let converter = markdownToHtml;
export function setRichConverter(fn) {
    converter = typeof fn === 'function' ? fn : markdownToHtml;
}
/** Tem alguma tag HTML conhecida? `HP < 10` e `<3` não contam. */
export const hasHtmlTags = (source) => HTML_TAG.test(String(source ?? ''));
/**
 * Texto do registro → HTML seguro para exibir. Vazio devolve ''.
 * Falha do conversor cai no texto escapado com quebras de linha, nunca num erro de render.
 */
export function richHtml(source) {
    const raw = String(source ?? '')
        .replace(/\u0000/g, '')
        .replace(/\r\n?/g, '\n')
        .slice(0, MAX_INPUT);
    if (!raw.trim()) return '';
    if (hasHtmlTags(raw)) return sanitizeHtml(raw);
    try {
        return sanitizeHtml(converter(raw));
    } catch {
        return sanitizeHtml(`<p>${escapeText(raw).split('\n').join('<br>')}</p>`);
    }
}
