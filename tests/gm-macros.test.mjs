/**
 * Macros do Mestre (pack macros-sistema): conteúdo gerado, guarda de GM, imports que existem e ficha sem a criação
 * de Respiração. Lê arquivos e o gerador; a execução real dos comandos está em gm-macros-run.test.mjs.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { buildMacroFiles, GM_GUARD } from '../tools/build-macro-sources.mjs';
const root = new URL('../', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), 'utf8');
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const PREFIX = '/systems/night-assassins/module/';
const generated = buildMacroFiles();
const registro = JSON.parse(read('src-packs/macros-sistema/registro-de-erros.json'));
const every = [...generated.map(({ doc }) => doc), registro];
/** Exportações nomeadas de um arquivo do sistema (função, classe, const ou lista export { ... }). */
function exportsOf(text) {
    const names = new Set();
    for (const m of text.matchAll(
        /export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+(\w+)/g
    ))
        names.add(m[1]);
    for (const m of text.matchAll(/export\s*\{([^}]*)\}/g)) {
        for (const part of m[1].split(','))
            names.add(
                part
                    .trim()
                    .split(/\s+as\s+/)
                    .pop()
            );
    }
    return names;
}
/** Imports `const { a, b } = await import('/systems/night-assassins/module/...')` de um comando. */
function importsOf(command) {
    return [...command.matchAll(/const\s*\{([^}]+)\}\s*=\s*await\s+import\('([^']+)'\)/g)].map(
        (m) => ({
            names: m[1]
                .split(',')
                .map((n) => n.trim())
                .filter(Boolean),
            path: m[2],
        })
    );
}
describe('pack de macros: conteúdo gerado', () => {
    test('IDs de 16 alfanuméricos, únicos, e _key = !macros!<_id> (formato do CLI)', () => {
        const ids = every.map((d) => d._id);
        for (const doc of every) {
            assert.match(doc._id, /^[a-zA-Z0-9]{16}$/, doc.name);
            assert.equal(doc._key, `!macros!${doc._id}`, doc.name);
        }
        assert.equal(new Set(ids).size, ids.length, 'IDs repetidos');
    });
    test('o gerador é determinístico: mesmos IDs e comandos em duas chamadas', () => {
        const again = buildMacroFiles();
        assert.deepEqual(again, generated);
    });
    test('nomes únicos; as macros novas terminam com (Mestre)', () => {
        const names = every.map((d) => d.name);
        assert.equal(new Set(names).size, names.length, 'nomes repetidos');
        for (const doc of generated.map(({ doc }) => doc))
            assert.match(doc.name, /\(Mestre\)$/, doc.name);
    });
    test('toda macro é script, global, com ownership padrão NONE (só o GM vê) e ícone próprio', () => {
        for (const doc of every) {
            assert.equal(doc.type, 'script', doc.name);
            assert.equal(doc.scope, 'global', doc.name);
            assert.deepEqual(
                doc.ownership,
                {
                    default: 0,
                },
                doc.name
            );
            assert.match(
                doc.img,
                /^systems\/night-assassins\/assets\/icons\/macros\/[\w-]+\.webp$/,
                doc.name
            );
        }
    });
    test('todo comando começa com a guarda de GM e a mensagem exata do operador', () => {
        assert.equal(
            GM_GUARD,
            "if (!game.user.isGM) return ui.notifications.warn('Somente o Mestre.');"
        );
        for (const doc of every) assert.ok(doc.command.startsWith(GM_GUARD + '\n'), doc.name);
    });
    test('todo comando é um corpo de função async válido (parseia sem erro)', () => {
        for (const doc of every)
            assert.doesNotThrow(() => new AsyncFunction(doc.command), doc.name);
    });
    test('cada import do comando aponta para um arquivo que existe em module/ e pede nomes exportados por ele', () => {
        for (const doc of every) {
            for (const { names, path } of importsOf(doc.command)) {
                assert.ok(path.startsWith(PREFIX), `${doc.name}: caminho fora de module/: ${path}`);
                const file = new URL(`module/${path.slice(PREFIX.length)}`, root);
                assert.ok(existsSync(file), `${doc.name}: arquivo inexistente ${path}`);
                const exported = exportsOf(readFileSync(file, 'utf8'));
                for (const name of names)
                    assert.ok(
                        exported.has(name),
                        `${doc.name}: ${name} não é exportado por ${path}`
                    );
            }
        }
    });
    test('os comandos têm imports de verdade (não são só a guarda)', () => {
        for (const { doc } of generated) assert.ok(importsOf(doc.command).length >= 1, doc.name);
    });
    test('a pasta src-packs/macros-sistema bate com o gerador: sem arquivo órfão e sem divergência', () => {
        const dir = new URL('src-packs/macros-sistema/', root);
        const onDisk = readdirSync(dir)
            .filter((f) => f.endsWith('.json'))
            .sort();
        const expected = [...generated.map(({ file }) => file), 'registro-de-erros.json'].sort();
        assert.deepEqual(onDisk, expected);
        for (const { file, doc } of generated) {
            assert.deepEqual(JSON.parse(readFileSync(new URL(file, dir), 'utf8')), doc, file);
        }
    });
    test('o Registro de Erros mantém o _id e o nome de antes', () => {
        assert.equal(registro._id, 'naRegistroErros1');
        assert.equal(registro.name, 'Registro de Erros');
    });
    test('todo ícone de macro em systems/night-assassins/ aponta para um arquivo existente', () => {
        const prefix = 'systems/night-assassins/';
        for (const doc of every) {
            assert.ok(doc.img?.startsWith(prefix), `${doc.name}: img fora do sistema (${doc.img})`);
            const file = new URL(doc.img.slice(prefix.length), root);
            assert.ok(existsSync(file), `${doc.name}: ícone ausente em ${doc.img}`);
        }
    });
});
describe('ficha do Caçador: sem criação de Respiração (agora é macro do Mestre)', () => {
    const hbs = read('templates/actor/slayer-sheet.hbs');
    const dual = read('templates/actor/parts/dual-breathing.hbs');
    const js = read('module/sheets/slayer-sheet.mjs');
    const dualJs = read('module/sheets/dual-breathing-ui.mjs');
    const lang = read('lang/pt-BR.json');
    test('o botão Criar/Editar Respiração saiu do painel de Respiração', () => {
        assert.ok(!hbs.includes('data-action="createBreathing"'));
        assert.ok(!hbs.includes('hasCustomBreathing'));
    });
    test('o botão Criar/Editar Secundária própria saiu da seção de Respiração Secundária', () => {
        assert.ok(!dual.includes('data-action="createSecondaryBreathing"'));
        assert.ok(!dualJs.includes('hasOwn'));
        assert.ok(!lang.includes('NA.Dual.CreateOwn') && !lang.includes('NA.Dual.EditOwn'));
    });
    test('handlers e mapa de ações não mencionam mais a criação de Respiração', () => {
        assert.ok(
            !/createBreathing|createSecondaryBreathing|_onCreateBreathing|_onCreateSecondaryBreathing/.test(
                js
            )
        );
        assert.ok(!js.includes('import { BreathingCreator }'));
    });
    test('continuam: escolha da Respiração Secundária entre as existentes, variações e select do Mestre', () => {
        assert.ok(dual.includes('class="nas-dual-secondary"'));
        assert.ok(dual.includes('data-action="addVariation"'));
        assert.ok(dual.includes('name="system.breathingPair.compat"'));
    });
    test('o avanço do Pacto é uma função exportada que a ficha e a macro chamam (sem reimplementar)', () => {
        assert.match(js, /export async function advancePactoStage\(actor\)/);
        assert.match(
            js,
            /static async _onPactoAdvanceStage\(\) \{\s*if \(!this\.isEditable\) return;\s*await advancePactoStage\(this\.document\);/
        );
    });
});
