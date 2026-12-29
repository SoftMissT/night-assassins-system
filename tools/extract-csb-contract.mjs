#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
const DEFAULT_ROOT = path.resolve('legacy/night-assassins-csb-automation');
const DEFAULT_TEMPLATES = [
    ['slayer', 'src/templates/actors/slayer-template.json'],
    ['oni', 'src/templates/actors/oni-template.json'],
    ['oni-minion', 'src/templates/actors/oni-minion-template.json'],
    ['npc', 'src/templates/actors/npc-template.json'],
];

function parseArgs(argv) {
    const args = {};
    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (arg === '--template') args.template = argv[++i];
        else if (arg === '--output') args.output = argv[++i];
        else if (arg === '--root') args.root = argv[++i];
        else if (arg === '--help' || arg === '-h') args.help = true;
        else throw new Error(`Argumento desconhecido: ${arg}`);
    }
    return args;
}

function extractFormulaReferences(value) {
    if (typeof value !== 'string') return [];
    return [...value.matchAll(/\$\{([\s\S]*?)\}\$/g)].map((match) => match[1]);
}

function scalarValue(component) {
    for (const key of ['defaultValue', 'default', 'initialValue', 'value']) {
        const value = component?.[key];
        if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
            return value;
        }
    }
    return undefined;
}

function extractTemplate(document, source) {
    const components = [];

    function visit(value, location = [], scope = []) {
        if (Array.isArray(value)) {
            value.forEach((entry, index) => visit(entry, [...location, index], scope));
            return;
        }
        if (!value || typeof value !== 'object') return;
        const nextScope =
            typeof value.name === 'string' && value.name.length > 0
                ? [...scope, value.name]
                : scope;
        if (typeof value.key === 'string' && value.key.length > 0) {
            const formulaValues = Object.entries(value).flatMap(([, entry]) =>
                extractFormulaReferences(entry)
            );
            components.push({
                key: value.key,
                type: value.type ?? null,
                defaultValue: scalarValue(value),
                formulas: [...new Set(formulaValues)].sort(),
                visibilityFormula: value.visibilityFormula ?? '',
                editableFormula: value.editableFormula ?? '',
                path: location,
                scope: nextScope,
            });
        }
        for (const [key, entry] of Object.entries(value)) {
            visit(entry, [...location, key], nextScope);
        }
    }
    visit(document);
    const counts = new Map();
    const byType = new Map();
    for (const component of components) {
        counts.set(component.key, (counts.get(component.key) ?? 0) + 1);
        const type = component.type ?? '(sem tipo)';
        byType.set(type, (byType.get(type) ?? 0) + 1);
    }
    return {
        source,
        summary: {
            totalComponents: components.length,
            uniqueKeys: counts.size,
            duplicateKeys: [...counts.values()].filter((count) => count > 1).length,
            byType: Object.fromEntries(
                [...byType.entries()].sort(([a], [b]) => a.localeCompare(b))
            ),
        },
        components,
    };
}
async function extractFile(file, output) {
    const document = JSON.parse(await fs.readFile(file, 'utf8'));
    const relativeSource = path.relative(process.cwd(), file).split(path.sep).join('/');
    const contract = extractTemplate(document.system ?? document, relativeSource);
    await fs.mkdir(path.dirname(output), {
        recursive: true,
    });
    await fs.writeFile(output, `${JSON.stringify(contract, null, 2)}\n`, 'utf8');
    return contract;
}
async function main() {
    const args = parseArgs(process.argv.slice(2));
    if (args.help) {
        console.log(
            'Uso: node tools/extract-csb-contract.mjs [--template arquivo --output arquivo] [--root legado]'
        );
        return;
    }
    if (args.template) {
        const output = args.output ?? `${args.template}.contract.json`;
        const contract = await extractFile(path.resolve(args.template), path.resolve(output));
        console.log(`${contract.source}: ${contract.summary.uniqueKeys} chaves únicas`);
        return;
    }
    const root = path.resolve(args.root ?? DEFAULT_ROOT);
    for (const [name, relative] of DEFAULT_TEMPLATES) {
        const file = path.join(root, relative);
        const output = path.resolve(`docs/contract/${name}.contract.json`);
        const contract = await extractFile(file, output);
        console.log(`${name}: ${contract.summary.uniqueKeys} chaves únicas`);
    }
}
if (import.meta.url === `file://${process.argv[1].replaceAll('\\', '/')}`) {
    await main();
}
export { extractFormulaReferences, extractTemplate, extractFile };
