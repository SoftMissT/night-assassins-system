import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PACKS } from '../tools/check-packs.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), 'utf8');
const manifest = JSON.parse(read('system.json'));
const pkg = JSON.parse(read('package.json'));
const ci = read('.github/workflows/ci.yml');
const release = read('.github/workflows/release.yml');

/** Cada pack declarado no manifesto precisa de um script de build que o compila. */
const scriptFor = (name) =>
    Object.entries(pkg.scripts).find(([, cmd]) => cmd.includes(`--compendiumName ${name} `))?.[0];

test('todo pack de system.json tem script de compilação em package.json', () => {
    for (const pack of manifest.packs) {
        assert.ok(scriptFor(pack.name), `sem script de build para o pack ${pack.name}`);
    }
});

test('todo pack compilado é executado em CI e em release', () => {
    for (const pack of manifest.packs) {
        const script = scriptFor(pack.name);
        assert.ok(ci.includes(`npm run ${script}`), `CI não roda ${script} (${pack.name})`);
        assert.ok(release.includes(`npm run ${script}`), `release não roda ${script} (${pack.name})`);
    }
});

test('todo pack do manifesto é copiado para o pacote de release, com LOCK/LOG removidos', () => {
    for (const pack of manifest.packs) {
        assert.ok(
            release.includes(`cp -R packs/${pack.name} dist/system/packs/`),
            `release não copia packs/${pack.name}`
        );
        assert.ok(
            release.includes(`rm -f dist/system/packs/${pack.name}/{LOCK,LOG,LOG.old}`),
            `release não limpa LOCK/LOG de ${pack.name}`
        );
    }
});

test('packs do manifesto têm caminho packs/<nome> e tipo válido do Foundry', () => {
    for (const pack of manifest.packs) {
        assert.equal(pack.path, `packs/${pack.name}`, pack.name);
        assert.ok(['Item', 'Macro', 'JournalEntry'].includes(pack.type), `${pack.name}: ${pack.type}`);
    }
});

/** Packs que não são compilados por check-packs.mjs: macros vêm do build:macro-pack (sem livro). */
const BUILT_ELSEWHERE = new Set(['macros-sistema']);

test('ownership: livros de regra são OBSERVER para jogadores; Livro do Mestre é NONE e só o dono vê', () => {
    const byName = new Map(manifest.packs.map((p) => [p.name, p]));
    for (const name of ['livro-base', 'livro-respiracoes']) {
        assert.equal(byName.get(name).ownership.PLAYER, 'OBSERVER', name);
    }
    assert.equal(byName.get('livro-mestre').ownership.PLAYER, 'NONE');
    assert.equal(byName.get('livro-mestre').ownership.ASSISTANT, 'OWNER');
});

test('check-packs cobre todo pack do manifesto, exceto os que o build:macro-pack compila', () => {
    const covered = new Set(PACKS.map((p) => p.name));
    for (const pack of manifest.packs) {
        if (BUILT_ELSEWHERE.has(pack.name)) continue;
        assert.ok(covered.has(pack.name), `check-packs não verifica ${pack.name}`);
    }
});
