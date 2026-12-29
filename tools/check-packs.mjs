import { execSync } from 'node:child_process';
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHECK = join(ROOT, 'build', 'check');
const CLI = '@foundryvtt/foundryvtt-cli@3.0.4';
/** Packs do sistema e a fonte de onde cada um foi compilado. */
export const PACKS = [
    {
        name: 'armas-cacador',
        source: join(ROOT, 'build', 'compendium', 'armas-cacador'),
    },
    {
        name: 'livro-base',
        source: join(ROOT, 'src-packs', 'livro-base'),
    },
    {
        name: 'livro-mestre',
        source: join(ROOT, 'src-packs', 'livro-mestre'),
    },
    {
        name: 'livro-respiracoes',
        source: join(ROOT, 'src-packs', 'livro-respiracoes'),
    },
    {
        name: 'formas',
        source: join(ROOT, 'src-packs', 'formas'),
    },
    {
        name: 'macros-sistema',
        source: join(ROOT, 'src-packs', 'macros-sistema'),
    },
    // `pendente`: fonte pronta, pack ainda não montado. Remover a marca depois do primeiro `build:kekkijutsu-pack`.
    {
        name: 'kekkijutsus',
        source: join(ROOT, 'src-packs', 'kekkijutsus'),
    },
];
const readJsonDir = (dir) =>
    readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
const readOutput = (value) => {
    if (value == null) return '';
    return Buffer.isBuffer(value) ? value.toString('utf8') : String(value);
};

export function isChildCommandError(err) {
    if (!err || typeof err !== 'object') return false;
    return (
        typeof err.status === 'number' ||
        Boolean(err.signal) ||
        err.stderr !== undefined ||
        err.stdout !== undefined
    );
}

export function formatChildError(err) {
    const parts = [];
    if (typeof err?.status === 'number') parts.push(`código de saída ${err.status}`);
    if (err?.signal) parts.push(`sinal ${err.signal}`);
    const stderr = readOutput(err?.stderr).trim();
    const stdout = readOutput(err?.stdout).trim();
    if (stderr) parts.push(`stderr: ${stderr}`);
    if (stdout) parts.push(`stdout: ${stdout}`);
    if (parts.length === 0 && err?.message) parts.push(err.message);
    return parts.join(' | ');
}

/**
 * Executa uma operação de comando filho repetindo até `maxRetries` vezes apenas
 * quando a falha vier da execução do comando filho (ex.: crash transitório do npx).
 */
export function runWithNpxRetry(runFn, { maxRetries = 2, logger = console } = {}) {
    const maxAttempts = maxRetries + 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return runFn(attempt);
        } catch (err) {
            if (!isChildCommandError(err)) throw err;
            if (attempt < maxAttempts) {
                logger.warn?.(
                    `Tentativa ${attempt}/${maxAttempts} falhou (${formatChildError(err)}); repetindo...`
                );
                continue;
            }
            logger.error?.(
                `Falha ao executar comando filho após ${maxAttempts} tentativas: ${formatChildError(err)}`
            );
            throw err;
        }
    }
}

function createTempCheckDir(name) {
    mkdirSync(CHECK, { recursive: true });
    return mkdtempSync(join(CHECK, `${name}-${process.pid}-${Date.now()}-`));
}

/** Desempacota uma cópia do pack (o pack em packs/ nunca é aberto para escrita). */
export function unpack(name, { tempDir, runner = execSync, logger = console } = {}) {
    const baseDir = tempDir ?? createTempCheckDir(name);
    const work = join(baseDir, 'in');
    const out = join(baseDir, 'out');
    rmSync(work, { recursive: true, force: true });
    mkdirSync(work, { recursive: true });
    cpSync(join(ROOT, 'packs', name), join(work, name), {
        recursive: true,
    });
    rmSync(join(work, name, 'LOCK'), {
        force: true,
    });
    const command = `npx --yes ${CLI} package unpack --type System --id night-assassins --compendiumName ${name} --inputDirectory "${work}" --outputDirectory "${out}"`;
    runWithNpxRetry(
        () => {
            rmSync(out, { recursive: true, force: true });
            mkdirSync(out, { recursive: true });
            return runner(command, {
                stdio: 'pipe',
                encoding: 'utf8',
                cwd: ROOT,
            });
        },
        { maxRetries: 2, logger }
    );
    return out;
}

function avisaPendente(pack) {
    console.log(
        `${pack.name}: ainda não empacotado, ignorado (rode npm run build:kekkijutsu-pack)`
    );
    return [];
}
/** Compara contagem, _id, nome e (para JournalEntry) número e _id das páginas com a fonte. */
function compare(pack) {
    const problems = [];
    if (!existsSync(pack.source)) return [`fonte ausente: ${pack.source}`];
    if (!existsSync(join(ROOT, 'packs', pack.name))) {
        return pack.pendente ? avisaPendente(pack) : [`pack não compilado: packs/${pack.name}`];
    }
    const expected = readJsonDir(pack.source);
    const tempDir = createTempCheckDir(pack.name);
    let actual;
    try {
        actual = readJsonDir(unpack(pack.name, { tempDir }));
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
    // O Foundry cria um pack vazio ao abrir um mundo com o pack declarado: ainda conta como não montado.
    if (pack.pendente && actual.length === 0) return avisaPendente(pack);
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
            if (
                gotPages.length !== wantPages.length ||
                gotPages.some((id, i) => id !== wantPages[i])
            ) {
                problems.push(
                    `páginas diferentes em ${doc.name}: pack ${gotPages.length} x fonte ${wantPages.length}`
                );
            }
        }
    }
    return problems;
}
export function checkPacks(packs = PACKS) {
    const results = packs.map((pack) => ({
        name: pack.name,
        problems: compare(pack),
    }));
    for (const r of results) {
        console.log(
            r.problems.length ? `${r.name}: ${r.problems.length} problema(s)` : `${r.name}: ok`
        );
        for (const p of r.problems.slice(0, 20)) console.log(`  - ${p}`);
    }
    return results.every((r) => r.problems.length === 0);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = checkPacks() ? 0 : 1;
}
