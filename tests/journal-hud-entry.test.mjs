import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    richHtml,
    sanitizeHtml,
    setRichConverter,
    hasHtmlTags,
} from '../module/core/journal-rich.mjs';
import {
    ENTRY_KINDS,
    buildContext,
    entryData,
    entryFormHtml,
    normalizeList,
    thumbHtml,
} from '../module/core/journal-data.mjs';

const LIVRO_SISTEMA = JSON.parse(
    readFileSync(new URL('../module/catalogs/livro-sistema.json', import.meta.url), 'utf8')
);
// ---------- sanitizador: a barreira de XSS do texto rico ----------
test('sanitizador: script sai com o conteúdo e handlers on* não passam', () => {
    const out = sanitizeHtml(
        '<p onclick="x()">oi</p><script>alert(1)</script><img src="x" onerror="alert(2)">'
    );
    assert.equal(out, '<p>oi</p><img src="x">');
});
test('sanitizador: javascript: sai em href, inclusive com entidade, tab e maiúsculas', () => {
    const attacks = [
        '<a href="javascript:alert(1)">a</a>',
        '<a href="&#106;avascript:alert(1)">b</a>',
        '<a href="java&#x09;script:alert(1)">c</a>',
        '<a href=" javascript:alert(1)">d</a>',
        '<a href="JaVaScRiPt:alert(1)">e</a>',
        '<a href="javascript&colon;alert(1)">f</a>',
    ];
    for (const html of attacks) {
        const out = sanitizeHtml(html);
        assert.equal(
            /javascript/i.test(out) && /href/.test(out),
            false,
            `vazou: ${html} -> ${out}`
        );
        assert.ok(out.includes('>'), 'o texto do link continua');
    }
    assert.equal(
        sanitizeHtml('<a href="https://ok.example/x">f</a>'),
        '<a href="https://ok.example/x" target="_blank" rel="noopener noreferrer">f</a>'
    );
});
test('sanitizador: data:, vbscript: e esquema desconhecido saem; mailto só em link', () => {
    assert.equal(sanitizeHtml('<img src="data:image/svg+xml;base64,AAAA">'), '');
    assert.equal(sanitizeHtml('<img src="vbscript:msgbox">'), '');
    assert.equal(
        sanitizeHtml('<a href="vbscript:x">v</a>'),
        '<a target="_blank" rel="noopener noreferrer">v</a>'
    );
    assert.equal(
        sanitizeHtml('<a href="mailto:a@b.c">m</a>'),
        '<a href="mailto:a@b.c" target="_blank" rel="noopener noreferrer">m</a>'
    );
});
test('sanitizador: tags perigosas somem com o conteúdo inteiro', () => {
    const dangerous =
        '<style>p{}</style><iframe src="x">texto</iframe><svg><script>x</script></svg>' +
        '<object data="y">z</object><template><b>t</b></template><math>m</math>';
    assert.equal(sanitizeHtml(dangerous), '');
});
test('sanitizador: atributos fora da lista somem; só o alinhamento de célula fica', () => {
    assert.equal(
        sanitizeHtml('<p id="x" class="y" data-action="z" style="color:red">t</p>'),
        '<p>t</p>'
    );
    assert.equal(
        sanitizeHtml('<table><tr><td style="text-align:center;color:red">c</td></tr></table>'),
        '<table><tr><td style="text-align:center">c</td></tr></table>'
    );
});
test('sanitizador: fecha o que ficou aberto e descarta fechamento solto (não quebra o container)', () => {
    assert.equal(sanitizeHtml('<div><p>um</div></span></p>'), '<div><p>um</p></div>');
    assert.equal(sanitizeHtml('<p>sem fechar'), '<p>sem fechar</p>');
});
test('sanitizador: "<" solto vira entidade, comentário e doctype somem, \\u0000 sai', () => {
    assert.equal(sanitizeHtml('a\u0000b<p'), 'ab&lt;p');
    assert.equal(sanitizeHtml('<!-- x --><!DOCTYPE html><p>ok</p>'), '<p>ok</p>');
});
test('sanitizador: tags desconhecidas somem e o texto delas fica', () => {
    assert.equal(sanitizeHtml('<blink>pisca</blink> <marquee>fim</marquee>'), 'pisca fim');
    // form é tag de conteúdo descartado: o texto dentro some junto, de propósito
    assert.equal(sanitizeHtml('<form action="x"><input name="a">fim</form>'), '');
});
// ---------- conversão: Markdown, HTML, texto e fallback ----------
test('texto rico: Markdown vira HTML (título, negrito, lista)', () => {
    const html = richHtml('# Título\n\n**negrito** e texto\n\n- um\n- dois');
    assert.ok(html.includes('<h1>Título</h1>'), html);
    assert.ok(html.includes('<strong>negrito</strong>'), html);
    assert.ok(html.includes('<li>um</li>') && html.includes('<li>dois</li>'), html);
});
test('texto rico: texto com tag HTML conhecida é HTML e o script some', () => {
    assert.equal(richHtml('<p>Oi <b>mundo</b></p><script>x</script>'), '<p>Oi <b>mundo</b></p>');
    assert.equal(hasHtmlTags('HP < 10 e <3'), false, '< solto e <3 não são tag');
});
test('texto rico: mistura (Markdown com tag HTML) é lida como HTML, sem converter o Markdown', () => {
    assert.equal(richHtml('**forte** <br> fim'), '**forte** <br> fim');
});
test('texto rico: "<" solto no texto comum fica escapado, não vira tag', () => {
    const html = richHtml('HP < 10 e <3');
    assert.ok(html.includes('HP &lt; 10'), html);
    assert.ok(html.includes('&lt;3'), html);
});
test('texto rico: link javascript: em Markdown sai do HTML', () => {
    const html = richHtml('[clique](javascript:alert(1))');
    assert.ok(html.includes('clique'));
    assert.equal(/javascript/i.test(html), false, html);
});
test('texto rico: [[ sem fechar não lança e vira texto', () => {
    const html = richHtml('veja [[ solto');
    assert.ok(html.includes('veja'), html);
});
test('texto rico: vazio vira "", e falha do conversor cai no texto escapado com quebras', () => {
    assert.equal(richHtml(''), '');
    assert.equal(richHtml('   \n  '), '');
    try {
        setRichConverter(() => {
            throw new Error('conversor quebrou');
        });
        assert.equal(richHtml('linha um\nlinha dois'), '<p>linha um<br>linha dois</p>');
    } finally {
        setRichConverter();
    }
});
test('texto rico: o conversor do Foundry entra no lugar da cópia local, e a saída ainda é sanitizada', () => {
    try {
        setRichConverter((markdown) => `<h2>${markdown}</h2><img src="x" onerror="alert(1)">`);
        assert.equal(richHtml('titulo'), '<h2>titulo</h2><img src="x">');
    } finally {
        setRichConverter();
    }
});
// ---------- registro: flag rich, sem HTML gravado, HTML só do registro aberto ----------
test('registro: rich vale só para Crônica/Lore; o HTML nunca é gravado e a imagem passa pelo filtro', () => {
    assert.deepEqual(ENTRY_KINDS, ['chronicle', 'lore']);
    const [entry] = normalizeList('chronicle', [
        {
            id: 'c',
            title: 't',
            text: 'x',
            rich: true,
            html: '<script>x</script>',
            visible: true,
            image: 'javascript:alert(1)',
        },
    ]);
    assert.equal(entry.rich, true);
    assert.equal(Object.hasOwn(entry, 'html'), false, 'html não vai para o registro');
    assert.equal(entry.image, '', 'imagem com esquema é descartada');
    const [legacy] = normalizeList('lore', [
        {
            id: 'l',
            title: 't',
            text: 'a\nb',
        },
    ]);
    assert.equal(legacy.rich, false, 'registro antigo não tem a marca');
});
test('contexto: só o registro aberto recebe html; o de texto puro segue como antes', () => {
    const data = {
        chronicle: [
            {
                id: 'r',
                title: 'Nova',
                text: '**x**',
                rich: true,
                visible: true,
            },
            {
                id: 'v',
                title: 'Velha',
                text: 'linha',
                visible: true,
            },
        ],
    };
    const opened = buildContext(
        data,
        {
            selected: {
                chronicle: 'r',
            },
        },
        {
            isGM: false,
        }
    );
    assert.equal(opened.chronicle.selected.html, '<p><strong>x</strong></p>');
    assert.ok(
        opened.chronicle.entries.every((entry) => !Object.hasOwn(entry, 'html')),
        'lista não carrega html'
    );
    const legacy = buildContext(
        data,
        {
            selected: {
                chronicle: 'v',
            },
        },
        {
            isGM: false,
        }
    );
    assert.equal(Object.hasOwn(legacy.chronicle.selected, 'html'), false);
    assert.deepEqual(legacy.chronicle.selected.paragraphs, ['linha']);
});
test('contexto: jogador não recebe registro oculto de Crônica mesmo com o texto rico', () => {
    const data = {
        chronicle: [
            {
                id: 'o',
                title: 'Oculta',
                text: '**segredo**',
                rich: true,
                visible: false,
            },
        ],
    };
    const player = buildContext(
        data,
        {
            selected: {
                chronicle: 'o',
            },
        },
        {
            isGM: false,
        }
    );
    assert.equal(player.chronicle.selected, null);
    assert.ok(!JSON.stringify(player).includes('segredo'));
    // Com a aba SISTEMA aberta (cada capítulo do Livro do Sistema para jogador) o resultado é o mesmo.
    for (const cap of LIVRO_SISTEMA.capitulos) {
        const primeira = cap.paginas[0];
        const system = buildContext(
            data,
            { tab: 'system', selected: { chronicle: 'o' } },
            { isGM: false, livro: { catalogo: LIVRO_SISTEMA, selecionada: `pag:${primeira.id}` } }
        );
        assert.equal(system.system.livro.selecionada.id, primeira.id);
        assert.ok(system.system.livro.selecionada.html);
        assert.ok(!JSON.stringify(system).includes('segredo'), cap.titulo);
    }
});
// ---------- formulário e leitura do diálogo ----------
test('formulário: rótulo vem antes do campo, título tem autofocus e o toggle é um switch', () => {
    const html = entryFormHtml({
        title: 'Noite',
        subtitle: '',
        text: '',
        image: '',
        visible: true,
    });
    assert.ok(html.indexOf('Título') < html.indexOf('name="title"'), 'rótulo antes do campo');
    assert.match(html, /<input type="text" name="title" class="naj-entry-title" autofocus/);
    assert.equal(html.split('autofocus').length - 1, 1, 'só um autofocus');
    assert.match(
        html,
        /<label class="naj-switch"><input type="checkbox" name="visible" value="1" checked>/
    );
    assert.match(html, /Visível aos jogadores/);
    assert.match(html, /<textarea name="text" class="naj-entry-text"/);
    assert.ok(html.includes('Aceita Markdown ou HTML'), 'dica de Markdown ou HTML');
});
test('formulário: os botões internos são type="button" e o oculto aparece como oculto', () => {
    const html = entryFormHtml({
        visible: false,
    });
    const buttons = [...html.matchAll(/<button\b([^>]*)>/g)];
    assert.ok(buttons.length >= 4);
    assert.ok(
        buttons.every((m) => m[1].includes('type="button"')),
        'nenhum botão submete o formulário'
    );
    assert.equal(/name="visible" value="1" checked/.test(html), false);
    assert.match(html, /Oculto dos jogadores/);
});
test('formulário: valores são escapados nos campos', () => {
    const html = entryFormHtml({
        title: '"><img src=x onerror=1>',
        text: '</textarea><script>x</script>',
    });
    assert.equal(html.includes('<img src=x'), false);
    assert.equal(html.includes('<script>'), false);
    assert.ok(html.includes('&quot;&gt;&lt;img'));
});
test('miniatura: caminho seguro vira imagem; sem caminho ou com esquema vira ícone', () => {
    assert.equal(
        thumbHtml('systems/night-assassins/a.webp'),
        '<img src="systems/night-assassins/a.webp" alt="">'
    );
    assert.match(thumbHtml(''), /fa-image/);
    assert.match(thumbHtml('javascript:alert(1)'), /fa-image/);
});
test('leitura do formulário: valores vêm como o registro espera, visível vira booleano', () => {
    assert.deepEqual(
        entryData({
            title: 'a',
            visible: true,
            text: '*t*',
        }),
        {
            title: 'a',
            subtitle: '',
            text: '*t*',
            image: '',
            visible: true,
            rich: true,
        }
    );
    assert.equal(
        entryData({
            visible: 'on',
        }).visible,
        false,
        'checkbox cru não vale: o HUD lê .checked'
    );
    assert.deepEqual(Object.keys(entryData({})).sort(), [
        'image',
        'rich',
        'subtitle',
        'text',
        'title',
        'visible',
    ]);
});
// ---------- template ----------
test('template: o leitor usa {{{html}}} só no ramo do texto rico, com fallback de parágrafos', () => {
    const hbs = readFileSync(
        new URL('../templates/apps/journal-hud/journal-hud.hbs', import.meta.url),
        'utf8'
    );
    assert.match(
        hbs,
        /\{\{#if html\}\}\s*<div class="naj-sheet-body naj-rich">\{\{\{html\}\}\}<\/div>\s*\{\{else\}\}\s*<div class="naj-sheet-body">\{\{> najParagraphs paragraphs=paragraphs fallback=text\}\}<\/div>\s*\{\{\/if\}\}/
    );
    assert.equal(hbs.includes('{{#>'), false, 'nenhum parcial com bloco');
});
// ---------- fluxo do diálogo: Salvar grava, Cancelar e fechar não gravam ----------
const world = new Map();
const answers = [];
const notices = [];
let glueCount = 0;
async function glueEntry() {
    world.clear();
    answers.length = 0;
    notices.length = 0;
    world.set('journal.chronicle', []);
    globalThis.foundry = {
        applications: {
            api: {
                ApplicationV2: class {
                    async render() {
                        return this;
                    }
                    async close() {
                        return this;
                    }
                },
                HandlebarsApplicationMixin: (Base) => Base,
                DialogV2: {
                    input: async () => null,
                    // resposta função = efeito colateral durante o diálogo aberto (como nos outros testes)
                    wait: async () => {
                        const next = answers.shift();
                        return typeof next === 'function' ? next() : next;
                    },
                    confirm: async () => true,
                },
            },
            ux: {
                TextEditor: {
                    getDragEventData: () => null,
                },
            },
        },
        utils: {
            randomID: () => 'entrada-nova',
        },
    };
    globalThis.CONST = {
        KEYBINDING_PRECEDENCE: {
            PRIORITY: 0,
        },
    };
    globalThis.Hooks = {
        once: () => {},
        on: () => {},
    };
    globalThis.game = {
        user: {
            isGM: true,
            name: 'Mestre',
            getFlag: () => undefined,
            setFlag: async () => {},
        },
        settings: {
            register: () => {},
            get: (ns, key) => world.get(key),
            set: async (ns, key, value) => {
                world.set(key, value);
            },
        },
        socket: {
            on: () => {},
            emit: () => {},
        },
        actors: [],
    };
    globalThis.ui = {
        notifications: {
            warn: (m) => notices.push(m),
            error: (m) => notices.push(m),
        },
    };
    globalThis.ChatMessage = {
        create: async () => {},
    };
    globalThis.fromUuid = async () => null;
    return import(`../module/apps/journal-hud.mjs?entry=${++glueCount}`);
}
test('diálogo: Salvar grava o texto como digitado, com rich, sem html', async () => {
    const module = await glueEntry();
    const hud = new module.JournalHud();
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    answers.push({
        title: 'Noite 1',
        subtitle: 'Chuva',
        text: '# Abertura\n\n**sangue** no chão',
        image: '',
        visible: true,
    });
    await actions.create.call(
        hud,
        {},
        {
            dataset: {
                kind: 'chronicle',
            },
        }
    );
    const [stored] = world.get('journal.chronicle');
    assert.equal(stored.title, 'Noite 1');
    assert.equal(stored.subtitle, 'Chuva');
    assert.equal(
        stored.text,
        '# Abertura\n\n**sangue** no chão',
        'o Markdown original fica para editar'
    );
    assert.equal(stored.rich, true);
    assert.equal(stored.visible, true);
    assert.equal(Object.hasOwn(stored, 'html'), false);
});
test('diálogo: Cancelar ("cancel" é truthy) e fechar no X não gravam nada', async () => {
    const module = await glueEntry();
    const hud = new module.JournalHud();
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    answers.push('cancel');
    await actions.create.call(
        hud,
        {},
        {
            dataset: {
                kind: 'chronicle',
            },
        }
    );
    answers.push(null);
    await actions.create.call(
        hud,
        {},
        {
            dataset: {
                kind: 'chronicle',
            },
        }
    );
    assert.deepEqual(world.get('journal.chronicle'), []);
});
test('diálogo: com outro diálogo aberto, Novo registro avisa e não grava', async () => {
    const module = await glueEntry();
    const hud = new module.JournalHud();
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    answers.push(async () => {
        await actions.create.call(
            hud,
            {},
            {
                dataset: {
                    kind: 'lore',
                },
            }
        );
        return {
            title: 'de dentro',
            visible: true,
        };
    });
    await actions.create.call(
        hud,
        {},
        {
            dataset: {
                kind: 'chronicle',
            },
        }
    );
    assert.ok(notices.some((m) => /Feche a janela aberta/.test(m)));
    assert.deepEqual(world.get('journal.lore') ?? [], []);
});
