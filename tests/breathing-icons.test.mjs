/**
 * Ícones de Respiração: um caminho só (module/core/breathing-icons.mjs) para a ficha, o carregamento de Formas e o
 * pacote. Roda sempre: não depende de plans/ (fonte das regras, fora do Git).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { ITEMS_43 } from './helpers/formas-43.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    BREATHING_ICON_DIR,
    breathingIconFile,
    breathingIconPath,
} from '../module/core/breathing-icons.mjs';
import { assertBreathingIconFiles, ICON_ROOT } from '../tools/lib/breathing-icons.mjs';
import { itemImg } from '../tools/build-formas-sources.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = JSON.parse(
    readFileSync(join(ROOT, 'module', 'catalogs', 'breathings.json'), 'utf8')
).breathings;
const FORMAS = join(ROOT, 'src-packs', 'formas');
const TIPOS_ITEM = new Set(['form', 'breathing-passive', 'form-combo']);
const packItems = readdirSync(FORMAS)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(FORMAS, f), 'utf8')))
    .filter((d) => TIPOS_ITEM.has(d.type));
describe('ícones de Respiração: mapa chave → arquivo', () => {
    test('chave do catálogo vira resp_<chave>.webp, com os dois aliases (flores→flor, insetos→inseto)', () => {
        assert.equal(breathingIconFile('agua'), 'resp_agua.webp');
        assert.equal(breathingIconFile('flores'), 'resp_flor.webp');
        assert.equal(breathingIconFile('insetos'), 'resp_inseto.webp');
        assert.equal(breathingIconPath('sol'), `${BREATHING_ICON_DIR}/resp_sol.webp`);
    });
    test('chave fora de [a-z]+ falha em vez de virar caminho', () => {
        for (const bad of ['', ' ', 'Água', 'tubarão', '../x', undefined]) {
            assert.throws(
                () => breathingIconPath(bad),
                /chave de Respiração inválida/,
                String(bad)
            );
        }
    });
    test('toda chave do catálogo é [a-z]+, então a ficha nunca lança ao montar o ícone', () => {
        for (const b of CATALOG) assert.match(b.key, /^[a-z]+$/, b.key);
    });
    test('nome herdado de Object (constructor) não vira alias', () => {
        assert.equal(breathingIconFile('constructor'), 'resp_constructor.webp');
    });
});
describe('ícones de Respiração: arquivos em disco', () => {
    test('as 43 Respirações do catálogo têm resp_<chave>.webp em assets/icons/breathing', () => {
        assert.equal(CATALOG.length, 43);
        assert.equal(assertBreathingIconFiles(CATALOG.map((b) => b.key)), 43);
    });
    test('a checagem nomeia a chave cujo arquivo falta, em vez de seguir adiante', () => {
        assert.throws(
            () => assertBreathingIconFiles(['agua', 'inexistente'], ICON_ROOT),
            /inexistente/
        );
    });
    test('o único resp_*.webp sem Respiração no catálogo é resp_tubarao.webp', () => {
        const arquivos = readdirSync(ICON_ROOT).filter((f) => /^resp_.+\.webp$/.test(f));
        const semUso = arquivos.filter((f) => !CATALOG.some((b) => breathingIconFile(b.key) === f));
        assert.deepEqual(semUso, ['resp_tubarao.webp']);
    });
});
describe('ícones de Respiração: pacote commitado (sempre roda)', () => {
    test('530 Itens do patch (394 Formas, 122 passivas, 14 combos) apontam para o ícone da própria Respiração', () => {
        assert.equal(packItems.length, 530);
        assert.equal(packItems.filter((i) => i.type === 'form').length, 394);
        assert.equal(packItems.filter((i) => i.type === 'breathing-passive').length, 122);
        assert.equal(packItems.filter((i) => i.type === 'form-combo').length, 14);
        for (const it of packItems)
            assert.equal(it.img, breathingIconPath(it.system.breathing), it.name);
    });
    test('os 530 Itens das 43 Respirações (snapshot) apontam para o ícone da própria Respiração', () => {
        const items = ITEMS_43.filter((d) => TIPOS_ITEM.has(d.type));
        assert.equal(items.length, 530);
        for (const it of items)
            assert.equal(it.img, breathingIconPath(it.system.breathing), it.name);
    });
    test('todo img de Forma, passiva ou combo aponta para um resp_*.webp que existe em disco', () => {
        for (const it of packItems) {
            const m =
                /^systems\/night-assassins\/(assets\/icons\/breathing\/resp_[a-z]+\.webp)$/.exec(
                    it.img
                );
            assert.ok(m, `${it.name}: ${it.img}`);
            assert.ok(existsSync(join(ROOT, m[1])), `${it.name}: arquivo ausente ${m[1]}`);
        }
    });
    test('a regra do gerador (itemImg) produz o mesmo img do pacote commitado', () => {
        for (const it of packItems) assert.equal(itemImg(it), it.img, it.name);
    });
});
