/**
 * Patch das 43 Respirações: todas as 43 Respirações do catálogo entram nas escolhas novas (criação,
 * Respiração secundária, select do Mestre), na sincronização e no arraste de Formas, e no compêndio.
 * Respiração própria (homebrew) segue aceita sem aviso "fora do patch atual".
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    BREATHINGS,
    PATCH_BREATHINGS,
    allowedInPatch,
    findBreathing,
    isOutOfPatch,
    patchBreathingsFor,
} from '../module/core/breathing.mjs';
import { breathingOptions } from '../module/sheets/dual-breathing-ui.mjs';
import { dropDecision, planBreathingSync } from '../module/core/forms-items-sync.mjs';
import { patchPackOnly } from '../tools/build-formas-sources.mjs';
import { FOLDERS_43, ITEMS_43 } from './helpers/formas-43.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const COMMITTED = join(ROOT, 'src-packs', 'formas');

const PATCH_43_ESPERADO = [
    'chamas',
    'neve',
    'nevoa',
    'pedra',
    'metal',
    'sangue',
    'magma',
    'nevasca',
    'vento',
    'ameixeira',
    'lua',
    'sol',
    'sombras',
    'tempo',
    'trovao',
    'agua',
    'luz',
    'eclipse',
    'som',
    'tormenta',
    'estrelas',
    'cristal',
    'dragao',
    'besta',
    'tigre',
    'lobo',
    'raposa',
    'serpente',
    'aranha',
    'corvo',
    'macaco',
    'tartaruga',
    'insetos',
    'vagalume',
    'veneno',
    'areia',
    'madeira',
    'grama',
    'cerejeira',
    'flores',
    'tinta',
    'amor',
    'sonhos',
];
const NOMES_DO_CATALOGO = BREATHINGS.map((b) => b.name).sort();
const namesOf = (list) => list.map((o) => o.name).sort();

describe('Patch das 43 Respirações: constante e helpers', () => {
    test('PATCH_BREATHINGS contém todas as 43 chaves do catálogo, sem duplicatas', () => {
        assert.equal(PATCH_BREATHINGS.length, 43);
        assert.equal(new Set(PATCH_BREATHINGS).size, 43);
        assert.deepEqual([...PATCH_BREATHINGS], PATCH_43_ESPERADO);
        for (const key of PATCH_BREATHINGS) {
            const b = BREATHINGS.find((x) => x.key === key);
            assert.ok(b, key);
        }
        assert.deepEqual(
            BREATHINGS.filter((b) => PATCH_BREATHINGS.includes(b.key))
                .map((b) => b.name)
                .sort(),
            NOMES_DO_CATALOGO
        );
    });

    test('allowedInPatch: todas as 43 do catálogo, própria, vazia ou desconhecida são aceitas', () => {
        for (const key of PATCH_BREATHINGS) assert.equal(allowedInPatch(key), true, key);
        assert.equal(allowedInPatch('areia'), true);
        assert.equal(allowedInPatch('vento'), true);
        assert.equal(allowedInPatch('tinta'), true);
        assert.equal(allowedInPatch('custom'), true, 'Respiração própria');
        assert.equal(allowedInPatch(''), true, 'vazio não é fora do patch');
        assert.equal(allowedInPatch('inexistente'), true, 'desconhecida não é fora do patch');
    });

    test('isOutOfPatch: nenhuma das 43 Respirações do catálogo dispara aviso fora do patch', () => {
        for (const b of BREATHINGS) {
            assert.equal(isOutOfPatch(b.name), false, b.key);
        }
        assert.equal(isOutOfPatch('Respiração da Areia'), false);
        assert.equal(isOutOfPatch('Respiração da Chamas'), false);
        assert.equal(isOutOfPatch('Respiração do Magma'), false);
        assert.equal(isOutOfPatch('Minha Respiração Própria'), false, 'própria não tem aviso');
        assert.equal(isOutOfPatch(''), false);
    });

    test('patchBreathingsFor lista todas as 43 Respirações sem duplicar valor guardado', () => {
        assert.deepEqual(namesOf(patchBreathingsFor('')), NOMES_DO_CATALOGO);
        const withArea = patchBreathingsFor('Respiração da Areia');
        assert.equal(withArea.length, 43);
        assert.ok(withArea.some((b) => b.key === 'areia'));
        assert.equal(findBreathing('Respiração da Areia').key, 'areia');
    });
});

describe('Patch: escolhas novas (criação, secundária e select do Mestre)', () => {
    test('breathingOptions sem valor guardado lista todas as 43 (Mestre e secundária usam a mesma lista)', () => {
        assert.deepEqual(namesOf(breathingOptions()), NOMES_DO_CATALOGO);
    });

    test('breathingOptions mantém a Respiração guardada e marca como selecionada', () => {
        const opts = breathingOptions({ stored: 'Respiração da Areia' });
        assert.equal(opts.length, 43);
        const areia = opts.find((o) => o.name === 'Respiração da Areia');
        assert.ok(areia, 'o valor salvo entra na lista');
        assert.equal(areia.selected, true);
    });

    test('a Respiração própria continua disponível, marcada como própria', () => {
        const custom = { name: 'Vento Meu', forms: [{ name: 'Forma 1' }] };
        const opts = breathingOptions({ custom });
        const own = opts.find((o) => o.name === 'Vento Meu');
        assert.ok(own, 'homebrew aparece');
        assert.equal(own.own, true);
    });

    test('a lista de escolha não repete nome, com ou sem valor guardado do patch', () => {
        const opts = breathingOptions({ stored: 'Respiração da Chamas' });
        assert.equal(new Set(namesOf(opts)).size, opts.length);
        assert.equal(opts.length, 43);
    });
});

describe('Patch: sincronização e arraste de Formas', () => {
    test('planBreathingSync com o patch libera Itens de qualquer uma das 43 Respirações', () => {
        const plan = planBreathingSync({
            sources: ITEMS_43,
            levels: { areia: 8, chamas: 8 },
            existing: [],
            patch: allowedInPatch,
        });
        assert.ok(plan.length > 0, 'as Formas do patch entram');
        assert.ok(plan.every((i) => PATCH_BREATHINGS.includes(i.system.breathing)), 'só o patch');
        assert.ok(plan.some((i) => i.system.breathing === 'chamas'));
        assert.ok(plan.some((i) => i.system.breathing === 'areia'));
    });

    test('planBreathingSync com predicado restritivo ainda bloqueia Respiração fora do recorte', () => {
        const onlyChamas = (k) => k === 'chamas';
        const plan = planBreathingSync({
            sources: ITEMS_43,
            levels: { areia: 8, chamas: 8 },
            existing: [],
            patch: onlyChamas,
        });
        assert.ok(plan.some((i) => i.system.breathing === 'chamas'));
        assert.ok(plan.every((i) => i.system.breathing === 'chamas'));
    });

    test('dropDecision aceita Itens de qualquer uma das 43 Respirações e respeita predicado restritivo', () => {
        const areia = ITEMS_43.find((i) => i.system.breathing === 'areia' && i.type === 'form');
        const chamas = ITEMS_43.find((i) => i.system.breathing === 'chamas' && i.type === 'form');
        const levels = { areia: 4, chamas: 4 };
        assert.equal(dropDecision(areia, { levels, patch: allowedInPatch }).ok, true);
        assert.equal(dropDecision(chamas, { levels, patch: allowedInPatch }).ok, true);
        assert.deepEqual(
            dropDecision(areia, { levels, patch: (k) => k === 'chamas' }),
            { ok: false, reason: 'patch', breathing: 'areia' }
        );
    });
});

describe('Patch: recorte do compêndio de Formas', () => {
    test('patchPackOnly com as 43 chaves inclui todas as 43 pastas e todos os Itens do snapshot', () => {
        const patch = patchPackOnly({ folders: FOLDERS_43, items: ITEMS_43 });
        assert.equal(patch.folders.length, 43);
        assert.equal(patch.items.length, ITEMS_43.length);
        assert.ok(patch.items.every((i) => PATCH_BREATHINGS.includes(i.system.breathing)));
    });

    test('patchPackOnly com subconjunto explícito recorta exatamente as chaves pedidas', () => {
        const patch7 = patchPackOnly(
            { folders: FOLDERS_43, items: ITEMS_43 },
            ['chamas', 'neve', 'nevoa', 'pedra', 'metal', 'sangue', 'magma']
        );
        assert.equal(patch7.folders.length, 7);
        assert.equal(patch7.items.length, 84);
    });

    test('o pacote commitado contém somente documentos válidos do recorte do patch, com mesmo conteúdo', () => {
        const patch = patchPackOnly({ folders: FOLDERS_43, items: ITEMS_43 });
        const byId = new Map([...patch.folders, ...patch.items].map((d) => [d._id, d]));
        const onDisk = readdirSync(COMMITTED).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();
        assert.ok(onDisk.length > 0);
        for (const id of onDisk) {
            assert.ok(byId.has(id), `documento ${id} em src-packs/formas não pertence ao patch`);
            const committed = JSON.parse(readFileSync(join(COMMITTED, `${id}.json`), 'utf8'));
            assert.deepEqual(JSON.parse(JSON.stringify(byId.get(id))), committed, committed.name);
        }
    });

    test('o snapshot das 43 cobre o catálogo inteiro', () => {
        assert.equal(FOLDERS_43.length, 43);
        assert.equal(new Set(ITEMS_43.map((i) => i.system.breathing)).size, 43);
    });
});
