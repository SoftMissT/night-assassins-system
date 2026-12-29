import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const base = new URL('../', import.meta.url);
const file = (relative) => readFileSync(new URL(relative, base), 'utf8');

test('combat automation module parses before Foundry imports it', () => {
    const path = fileURLToPath(new URL('module/apps/combat-actions.mjs', base));
    const result = spawnSync(process.execPath, ['--check', path], { encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
});

// Version-neutral, safe static checks: do not require a Foundry world.
test('manifest is a native v14 Foundry system with slayer and oni subtypes', () => {
    const manifest = JSON.parse(file('system.json'));
    assert.equal(manifest.id, 'night-assassins');
    assert.equal(manifest.type, 'system');
    assert.equal(manifest.compatibility.minimum, '14');
    assert.ok(Object.hasOwn(manifest.documentTypes.Actor, 'slayer'));
    assert.ok(Object.hasOwn(manifest.documentTypes.Actor, 'oni'));
    assert.ok(manifest.esmodules.every((p) => existsSync(new URL(p, base))));
    assert.ok(manifest.styles.every((p) => existsSync(new URL(p, base))));
    const main = file('module/night-assassins.mjs');
    assert.match(main, /CONFIG\.Actor\.dataModels\.oni = OniData/);
    assert.match(main, /OniSheet/);
});

test(
    'local .env stays out of Git; only the empty .env.example is versioned',
    { skip: !existsSync(new URL('.git', base)) },
    () => {
        const ignore = file('.gitignore');
        assert.match(ignore, /^\.env$/m);
        assert.match(ignore, /^\.env\.\*$/m);
        assert.match(ignore, /^!\.env\.example$/m);
        const example = file('.env.example');
        for (const key of [
            'FOUNDRY_QA_GM_PASSWORD',
            'FOUNDRY_QA_PLAYER_PASSWORD',
            'FOUNDRY_QA_ADMIN_PASSWORD',
        ]) {
            assert.match(
                example,
                new RegExp(`^${key}=$`, 'm'),
                `${key} must stay blank in .env.example`
            );
        }
        const tracked = spawnSync('git', ['ls-files', '--error-unmatch', '.env'], {
            cwd: fileURLToPath(base),
            encoding: 'utf8',
        });
        assert.notEqual(tracked.status, 0, '.env must never be tracked');
    }
);

test('bundled Cinzel font ships with its OFL license and is referenced by the stylesheet', () => {
    const css = file('styles/night-assassins.css');
    assert.match(css, /url\(["']\.\.\/assets\/fonts\/cinzel-latin\.woff2["']\)/);
    assert.ok(existsSync(new URL('assets/fonts/cinzel-latin.woff2', base)));
    assert.match(file('assets/fonts/Cinzel-OFL.txt'), /SIL Open Font License, Version 1\.1/);
});

test('manifest media points to files that ship inside the system package', () => {
    const manifest = JSON.parse(file('system.json'));
    const types = manifest.media.map((m) => m.type);
    assert.ok(types.includes('setup') && types.includes('cover'));
    const prefix = `systems/${manifest.id}/`;
    for (const { url, thumbnail } of manifest.media) {
        for (const path of [url, thumbnail].filter(Boolean)) {
            assert.ok(path.startsWith(prefix), `${path} must live under ${prefix}`);
            assert.ok(existsSync(new URL(path.slice(prefix.length), base)), `${path} missing`);
            assert.ok(
                !path.includes('assets/references/'),
                'mockups are excluded from the release zip'
            );
        }
    }
});

test('macro pack ships the error log macro', () => {
    const manifest = JSON.parse(file('system.json'));
    const pack = manifest.packs.find(({ name }) => name === 'macros-sistema');
    assert.equal(pack?.type, 'Macro');
    assert.equal(pack.path, 'packs/macros-sistema');
    assert.deepEqual(pack.ownership, { PLAYER: 'NONE', ASSISTANT: 'OWNER' });
    assert.match(JSON.parse(file('package.json')).scripts['build:macro-pack'], /macros-sistema/);

    const macro = JSON.parse(file('src-packs/macros-sistema/registro-de-erros.json'));
    assert.equal(macro.type, 'script');
    assert.match(macro._id, /^[a-zA-Z0-9]{16}$/);
    assert.equal(macro._key, `!macros!${macro._id}`);
    assert.ok(macro.command.includes('game.nightAssassins.errorLog'));
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    assert.doesNotThrow(() => new AsyncFunction(macro.command), 'macro command must parse');
});

test('one rail and seven navigation routes, plus three resource bars', () => {
    const template = file('templates/actor/slayer-sheet.hbs');
    const sheets = file('module/sheets/slayer-sheet.mjs');
    assert.equal((template.match(/class="nas-navigation"/g) ?? []).length, 1);
    for (const tab of [
        'personagem',
        'combate',
        'testes',
        'estados',
        'inventario',
        'diario',
        'configuracoes',
    ]) {
        assert.match(sheets, new RegExp(`id: ['"]${tab}['"]`));
    }
    for (const resource of ['pdv', 'pdr', 'folego'])
        assert.match(sheets, new RegExp(`id: ['"]${resource}['"]`));
    assert.match(template, /name="system\.classId"/);
    assert.match(template, /name="system\.originId"/);
});

// Decisões de 2026-12-24: modo de rolagem só no diálogo; sem painéis de fontes de atributos nem de missões.
test('ficha Slayer sem chip de modo, sem "De onde vêm os atributos" e sem "Missões ativas"', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    const sheet = file('module/sheets/slayer-sheet.mjs');
    const css = file('styles/night-assassins.css');
    assert.doesNotMatch(hbs, /rollMode|rollChip|nas-roll-chip/);
    assert.doesNotMatch(hbs, /De onde vêm os atributos|nas-attr-sources/);
    assert.doesNotMatch(hbs, /Missões ativas/);
    assert.doesNotMatch(sheet, /_rollMode|_onRollMode|rollChip|nextRollMode/);
    assert.doesNotMatch(css, /nas-roll-chip|nas-attr-sources/);
    // O diário fica com um painel só, sem grade de duas colunas deixando meia largura vazia.
    assert.match(hbs, /<div class="nas-grid nas-journal">/);
    assert.match(hbs, /Anotações do jogador/);
});

test('aba Combate abre com as ações do turno; Acerto/Bloqueio/Esquiva/Iniciativa ficam no trilho, sem repetir', () => {
    // QA 2026-12-27 (item 5): a faixa repetida da aba Combate saiu; o trilho esquerdo tem os selos.
    const hbs = file('templates/actor/slayer-sheet.hbs');
    const start = hbs.indexOf('data-tab="combate"');
    const combat = hbs.slice(start, hbs.indexOf('data-tab="testes"'));
    const slots = combat.indexOf('{{#each actionSlots}}');
    assert.equal(combat.indexOf('data-action="initiative"'), -1, 'Iniciativa não se repete na aba');
    assert.ok(hbs.slice(0, start).includes('data-action="initiative"'), 'Iniciativa segue no trilho');
    assert.ok(slots > 0, 'ações do turno na aba');
    assert.ok(slots < combat.indexOf('Arma equipada'), 'ações antes da arma equipada');
    assert.equal(combat.match(/\{\{#each actionSlots\}\}/g)?.length, 1, 'uma faixa só na aba');
    // A aba Estados continua com os botões interativos e "Novo turno".
    const states = hbs.slice(hbs.indexOf('data-tab="estados"'), hbs.indexOf('data-tab="inventario"'));
    assert.match(states, /data-action="toggleAction"/);
    assert.match(states, /data-action="resetTurn"/);
});

test('exactly six principal reference screenshots exist (Slayer + Oni)', () => {
    const dir = new URL('assets/references/', base);
    const expected = [
        '01-personagem-visao-geral.png',
        '02-combate.png',
        '04-estados-pendente-refino.png',
        '05-inventario.png',
        '07-configuracoes.png',
        '08-oni-ficha.png',
    ];
    for (const name of expected) assert.ok(existsSync(new URL(name, dir)), name);
    assert.equal(readdirSync(dir).filter((f) => f.endsWith('.png')).length, 6);
});

test('Slayer form writes system fields rather than CSB system.props', () => {
    const js = file('module/data/slayer.mjs');
    const hbs = file('templates/actor/slayer-sheet.hbs');
    assert.ok(!js.includes('system.props'));
    assert.ok(!hbs.includes('system.props'));
    assert.match(hbs, /system\.resources\.\{\{id\}\}\.value/);
    assert.match(hbs, /system\.attributes\.\{\{id\}\}/);
});

// Família 14 inteira: compatibilidade sem teto e nenhuma API legada (V1 ou global deprecada) no módulo.
test('compatibilidade cobre todo o Foundry 14.x e o código só usa APIs V2 namespaced', () => {
    const { compatibility } = JSON.parse(file('system.json'));
    assert.equal(compatibility.minimum, '14');
    assert.match(compatibility.verified, /^14(\.|$)/);
    assert.equal(compatibility.maximum, undefined, 'maximum bloquearia builds 14.x novas');
    const legacy = [
        /\bextends\s+(?:Application|FormApplication|ActorSheet|ItemSheet|DocumentSheet)\b/,
        /\bnew\s+Dialog\s*\(/,
        /(?<![.\w])(?:renderTemplate|loadTemplates|getTemplate)\s*\(/,
        /(?<![.\w])TextEditor\./,
        /(?<![.\w])(?:Actors|Items)\.registerSheet/,
    ];
    const files = [];
    const walk = (dir) =>
        readdirSync(new URL(dir, base), { withFileTypes: true }).forEach((e) =>
            e.isDirectory()
                ? walk(`${dir}${e.name}/`)
                : e.name.endsWith('.mjs') && files.push(`${dir}${e.name}`)
        );
    walk('module/');
    for (const f of files)
        for (const re of legacy) assert.doesNotMatch(file(f), re, `${f}: API legada ${re}`);
});

test('error log: manifest opens the system socket and the module parses', () => {
    assert.equal(JSON.parse(file('system.json')).socket, true);
    const path = fileURLToPath(new URL('module/apps/error-log.mjs', base));
    const result = spawnSync(process.execPath, ['--check', path], { encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
});
