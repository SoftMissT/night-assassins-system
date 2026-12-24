import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GIFTS, ORIGINS, originMilestones } from '../module/core/progression.mjs';
import {
    GIFT_TEXTS,
    ORIGIN_TEXTS,
    creationLevelOneTexts,
    giftMilestones,
    originAbilityText,
} from '../module/core/origin-texts.mjs';
import { effectHtml } from '../module/core/effect-text.mjs';

const DOCS = fileURLToPath(new URL('../plans/docs-sistema/01 - Regras Base/', import.meta.url));
const ORIGIN_FILES = {
    origem_artista_marcial: 'Artista Marcial',
    origem_civilizado: 'Civilizado',
    origem_corsario: 'Corsário',
    origem_criado_ex_hashira: 'Criado por Ex-Hashira',
    origem_descendente_perdido: 'Descendente Perdido',
    origem_estrangeiro: 'Estrangeiro',
    origem_isolado: 'Isolado',
    origem_militar: 'Militar',
    origem_monge: 'Monge',
    origem_ninja: 'Ninja',
    origem_samurai: 'Samurai',
    origem_tsuguko: 'Tsuguko',
};
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n?/g, '\n');
// Same markup normalization the data file states: list markers -> "• ", inline-code backticks removed.
const norm = (t) =>
    t
        .replace(/^(\s*)[*-] /gm, '$1• ')
        .replace(/`([^`\n]+)`/g, '$1')
        .trim();

test('every Origin has rules text at levels 1 and 6, and only those', () => {
    assert.deepEqual(Object.keys(ORIGIN_TEXTS), Object.keys(ORIGINS));
    for (const [id, levels] of Object.entries(ORIGIN_TEXTS)) {
        assert.deepEqual(Object.keys(levels), ['1', '6'], id);
        for (const lvl of [1, 6])
            assert.ok(originAbilityText(id, lvl)?.text.length > 40, `${id} ${lvl}`);
    }
});

test('every Habilidade Especial has text at its levels: Sem Habilidade 1; the others 1, 6 and 12', () => {
    assert.deepEqual(Object.keys(GIFT_TEXTS), Object.keys(GIFTS));
    for (const [id, levels] of Object.entries(GIFT_TEXTS)) {
        assert.deepEqual(
            Object.keys(levels),
            id === 'sem_habilidade' ? ['1'] : ['1', '6', '12'],
            id
        );
        for (const entry of Object.values(levels)) {
            assert.ok(entry.name && entry.text, id);
            assert.ok(!entry.name.includes('*'), `${id}: name without markup`);
        }
    }
});

test('gift levels unlock by Slayer level; Origin texts pair with originMilestones', () => {
    assert.deepEqual(
        giftMilestones('tsuyoi', 6).map(({ level, name, unlocked }) => [level, name, unlocked]),
        [
            [1, 'Constituição de Ferro', true],
            [6, 'Limiar de Dor Invertido', true],
            [12, 'Recusa Biológica', false],
        ]
    );
    assert.deepEqual(
        giftMilestones('sem_habilidade', 20).map((m) => m.level),
        [1]
    );
    for (const m of originMilestones(ORIGINS.origem_samurai, 1))
        assert.ok(originAbilityText('origem_samurai', m.level), m.name);
    assert.equal(originAbilityText('origem_samurai', 6).subtitle, 'O Golpe do Desembainhar');
    assert.equal(originAbilityText('origem_corsario', 1).subtitle, 'A Arte do Golpe Sujo');
});

test('legacy vanilla ids and empty ids yield no text and do not throw', () => {
    for (const id of [
        'vanilla_aldeao',
        'vanilla_marechi',
        '',
        undefined,
        null,
        'toString',
        '__proto__',
    ]) {
        assert.equal(originAbilityText(id, 1), null, String(id));
        assert.deepEqual(giftMilestones(id, 12), [], String(id));
    }
    assert.equal(originAbilityText('origem_ninja', 12), null, 'no Origin ability at 12');
});

test('rendered texts are escaped HTML with no raw markdown markers', () => {
    const html = effectHtml(GIFT_TEXTS.marca_do_destino[12].text);
    assert.match(html, /<h4 class="nas-eff-h">Custo A Marca é Visível<\/h4>/);
    assert.match(html, /<strong>14<\/strong>/);
    assert.ok(!/\*\*|`|###/.test(html));
    assert.equal(effectHtml('<script>x</script>'), '<p>&lt;script&gt;x&lt;/script&gt;</p>');
    const all = [...Object.values(ORIGIN_TEXTS), ...Object.values(GIFT_TEXTS)].flatMap((levels) =>
        Object.values(levels)
    );
    assert.equal(all.length, 12 * 2 + 1 + 9 * 3);
    for (const { text } of all) assert.ok(!/\*|`|###/.test(effectHtml(text)), text.slice(0, 40));
});

test('creation wizard: level-1 Origin and Habilidade Especial texts, escaped like the sheet', () => {
    for (const originId of Object.keys(ORIGINS)) {
        for (const giftId of Object.keys(GIFTS)) {
            const t = creationLevelOneTexts(originId, giftId);
            assert.equal(t.originHtml, effectHtml(ORIGIN_TEXTS[originId][1].text), originId);
            assert.equal(t.originSubtitle, ORIGIN_TEXTS[originId][1].subtitle ?? '', originId);
            assert.equal(t.giftHtml, effectHtml(GIFT_TEXTS[giftId][1].text), giftId);
            assert.ok(t.originHtml && t.giftHtml, `${originId} + ${giftId}`);
        }
    }
    assert.equal(
        creationLevelOneTexts('origem_corsario', '').originSubtitle,
        'A Arte do Golpe Sujo'
    );
    assert.match(
        creationLevelOneTexts('', 'sem_habilidade').giftHtml,
        /^<p><strong>Sem Dom:<\/strong>/
    );
    for (const id of [
        'vanilla_aldeao',
        'vanilla_marechi',
        '',
        undefined,
        null,
        'toString',
        '__proto__',
    ]) {
        assert.deepEqual(
            creationLevelOneTexts(id, id),
            { originSubtitle: '', originHtml: '', giftHtml: '' },
            String(id)
        );
    }
});

test('creation template shows the level-1 texts unescaped only from the pre-rendered fields; gift.effect is gone', () => {
    const hbs = read(
        fileURLToPath(new URL('../templates/apps/slayer-creation.hbs', import.meta.url))
    );
    assert.ok(!hbs.includes('gift.effect'));
    assert.ok(hbs.includes('{{{levelOne.originHtml}}}'));
    assert.ok(hbs.includes('{{{levelOne.giftHtml}}}'));
    const triple = hbs.match(/\{\{\{[^}]+\}\}\}/g) ?? [];
    assert.deepEqual(triple, ['{{{levelOne.originHtml}}}', '{{{levelOne.giftHtml}}}']);
    const app = read(fileURLToPath(new URL('../module/apps/slayer-creation.mjs', import.meta.url)));
    assert.match(app, /levelOne: creationLevelOneTexts\(s\.originId, s\.gift\)/);
});

test('Marca do Destino 12 carries the Custo section and leaves out the Marca do Caçador interactions', () => {
    const t = GIFT_TEXTS.marca_do_destino[12].text;
    assert.ok(t.includes('### Custo A Marca é Visível'));
    assert.ok(t.includes('• mudarem de fase ou estratégia mais cedo.'));
    for (const excluded of [
        'Nascido Marcado',
        'Maldição dos 25',
        '+1d12 adicional',
        'Regra de Mesa',
    ])
        assert.ok(!t.includes(excluded), excluded);
});

test('Tsuyoi keeps the table (+2/+3/+4) and the PDV calculation is untouched by the texts', () => {
    assert.match(GIFT_TEXTS.tsuyoi[1].text, /^\+2 PDV máximo por nível/);
    assert.match(GIFT_TEXTS.tsuyoi[6].text, /\+3 PDV\/nível/);
    assert.match(GIFT_TEXTS.tsuyoi[12].text, /\+4 PDV\/nível/);
    assert.ok(
        !Object.values(GIFT_TEXTS.tsuyoi).some((e) => /no nvl/.test(e.text)),
        'the loose note below the table is not used'
    );
});

const originDocs = existsSync(`${DOCS}Origens`);
test(
    "Origin texts match the 'Habilidades Especiais' section of each Origin file verbatim",
    { skip: !originDocs && 'plans/docs-sistema ausente (pasta ignorada pelo git)' },
    () => {
        for (const [id, file] of Object.entries(ORIGIN_FILES)) {
            const md = read(`${DOCS}Origens/${file}.md`);
            const section = md.split(/^## Habilidades Especiais\s*$/m)[1].split(/^## /m)[0];
            const [intro, ...parts] = section.split(/^### /m);
            assert.equal(intro.trim(), '', `${id}: no text before the first ability is dropped`);
            assert.equal(parts.length, 2, id);
            for (const part of parts) {
                const lvl = Number(part.match(/Desbloqueado no Nível (\d+) de Personagem/)[1]);
                const heading = part
                    .split('\n')[0]
                    .replace(/\s*Desbloqueado no Nível \d+ de Personagem\s*$/, '')
                    .trim();
                const body = part
                    .split('\n')
                    .slice(1)
                    .join('\n')
                    .replace(/^\s*\*\*Desbloqueado no Nível \d+ de Personagem\*\*\s*$/m, '');
                const name = ORIGINS[id][`hab${lvl}`];
                assert.ok(heading.startsWith(name), `${id} ${lvl}: ${heading}`);
                assert.equal(
                    ORIGIN_TEXTS[id][lvl].subtitle ?? '',
                    heading.slice(name.length).trim(),
                    `${id} ${lvl} subtitle`
                );
                assert.equal(ORIGIN_TEXTS[id][lvl].text, norm(body), `${id} ${lvl} text`);
            }
        }
    }
);

const giftDoc = existsSync(`${DOCS}Habilidades Especiais.md`);
test(
    'Habilidade Especial texts match the level tables of Habilidades Especiais.md',
    { skip: !giftDoc && 'plans/docs-sistema ausente (pasta ignorada pelo git)' },
    () => {
        const md = read(`${DOCS}Habilidades Especiais.md`);
        const rows = md
            .split('\n')
            .filter((l) => l.trim().startsWith('|'))
            .map((l) =>
                l
                    .trim()
                    .replace(/^\||\|$/g, '')
                    .split('|')
                    .map((c) => c.trim())
            );
        const byName = new Map(
            rows
                .filter((r) => r.length === 3)
                .map(([lvl, name, effect]) => [
                    name.replace(/\*\*/g, ''),
                    { lvl: lvl.replace(/\*\*/g, ''), effect },
                ])
        );
        for (const [id, levels] of Object.entries(GIFT_TEXTS)) {
            if (id === 'sem_habilidade') continue;
            for (const [lvl, entry] of Object.entries(levels)) {
                const row = byName.get(entry.name);
                assert.ok(row, `${id} ${lvl}: ${entry.name}`);
                assert.equal(row.lvl, lvl, `${id} ${entry.name} level`);
                const expected = norm(row.effect);
                assert.ok(
                    lvl === '12' && id === 'marca_do_destino'
                        ? entry.text.startsWith(`${expected}\n\n### Custo`)
                        : entry.text === expected,
                    `${id} ${lvl}`
                );
            }
        }
        const custo = norm(md.split('### Custo A Marca é Visível')[1].split(/\n---\n/)[0]);
        assert.ok(GIFT_TEXTS.marca_do_destino[12].text.endsWith(custo));
        // Sem Habilidade: the three numbered rows (not levels) become one level-1 description.
        const sem = rows.filter((r) => r.length === 2 && /^\d\s/.test(r[0]));
        assert.equal(sem.length, 3);
        assert.equal(
            GIFT_TEXTS.sem_habilidade[1].text,
            sem.map(([n, e]) => `**${n.replace(/^\d+\s+/, '')}:** ${e}`).join('\n')
        );
    }
);
