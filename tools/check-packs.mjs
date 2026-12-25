import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHECK = join(ROOT, 'build', 'check');
const CLI = '@foundryvtt/foundryvtt-cli@3.0.4';

/** Packs do sistema e a fonte de onde cada um foi compilado. */
export const PACKS = [
    { name: 'armas-cacador', source: join(ROOT, 'build', 'compendium', 'armas-cacador') },
    { name: 'livro-base', source: join(ROOT, 'src-packs', 'livro-base') },
    { name: 'livro-mestre', source: join(ROOT, 'src-packs', 'livro-mestre') },
    { name: 'livro-respiracoes', source: join(ROOT, 'src-packs', 'livro-respiracoes') },
    { name: 'formas', source: join(ROOT, 'src-packs', 'formas') },
];

const readJsonDir = (dir) =>
    readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));

/** Desempacota uma cópia do pack (o pack em packs/ nunca é aberto para escrita). */
function unpack(name) {
    const work = join(CHECK, `${name}-in`);
    const out = join(CHECK, `${name}-out`);
    rmSync(work, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
    mkdirSync(work, { recursive: true });
    cpSync(join(ROOT, 'packs', name), join(work, name), { recursive: true });
    rmSync(join(work, name, 'LOCK'), { force: true });
    execSync(
        `npx --yes ${CLI} package unpack --type System --id night-assassins --compendiumName ${name} --inputDirectory "${work}" --outputDirectory "${out}"`,
        { stdio: 'pipe', cwd: ROOT }
    );
    return out;
}

/** Compara contagem, _id, nome e (para JournalEntry) número e _id das páginas com a fonte. */
function compare(pack) {
    const problems = [];
    if (!existsSync(pack.source)) return [`fonte ausente: ${pack.source}`];
    if (!existsSync(join(ROOT, 'packs', pack.name))) return [`pack não compilado: packs/${pack.name}`];
    const expected = readJsonDir(pack.source);
    const actual = readJsonDir(unpack(pack.name));
    if (actual.length !== expected.length) {
        problems.push(`contagem: pack ${actual.length} x fonte ${expected.length}`);
    }
    const byId = new Map(actual.map((d) => [d._id, d]));
    for (const doc of expected) {
        const got = byId.get(doc._id);
        if (!got) {
            problems.push(`ausente no pack: ${doc._id} (${doc.name})`);
            continue;
        }
        if (got.name !== doc.name) problems.push(`nome diferente: ${doc._id}`);
        if (Array.isArray(doc.pages)) {
            const gotPages = (got.pages ?? []).map((p) => p._id);
            const wantPages = doc.pages.map((p) => p._id);
            if (gotPages.length !== wantPages.length || gotPages.some((id, i) => id !== wantPages[i])) {
                problems.push(`páginas diferentes em ${doc.name}: pack ${gotPages.length} x fonte ${wantPages.length}`);
            }
        }
    }
    return problems;
}

export function checkPacks(packs = PACKS) {
    const results = packs.map((pack) => ({ name: pack.name, problems: compare(pack) }));
    for (const r of results) {
        console.log(r.problems.length ? `${r.name}: ${r.problems.length} problema(s)` : `${r.name}: ok`);
        for (const p of r.problems.slice(0, 20)) console.log(`  - ${p}`);
    }
    return results.every((r) => r.problems.length === 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = checkPacks() ? 0 : 1;
}
