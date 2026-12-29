/**
 * Paleta roxa da ficha do Oni (inspirada em Muzan). Guardas de CSS, sem navegador:
 *  - a paleta roxa está no escopo .oni-sheet e o vermelho antigo (#b40d19 e os brilhos de 180/121/240) saiu dele;
 *  - PDV em carmim-rosado e PDK em ametista, com seletor mais específico que o da casca compartilhada;
 *  - as variáveis do Slayer (bloco `.nas-sheet, .oni-sheet`) não mudaram: o hash do bloco é o da linha de base;
 *  - os pares de texto sobre os painéis passam de 4,5:1 (WCAG AA), calculados a partir dos valores do CSS.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const base = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, base), 'utf8').replace(/\r\n?/g, '\n');
const oniCss = file('styles/oni-sheet.css');
const sharedCss = file('styles/night-assassins.css');
/** Corpo do bloco `.oni-sheet { ... }` (primeira ocorrência, o bloco de variáveis). */
const oniVarsBlock = (() => {
    const start = oniCss.indexOf('.oni-sheet {\n');
    assert.ok(start >= 0, 'bloco .oni-sheet { existe');
    return oniCss.slice(start, oniCss.indexOf('\n}', start));
})();
const varOf = (name) => {
    const m = oniVarsBlock.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{3,6})\\s*;`));
    assert.ok(m, `variável ${name} definida em .oni-sheet com hex`);
    return m[1];
};
// WCAG 2.x: luminância relativa e razão de contraste.
const rgb = (hex) => {
    const n = hex.replace('#', '');
    const v =
        n.length === 3
            ? n
                  .split('')
                  .map((c) => c + c)
                  .join('')
            : n;
    return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
};
const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = (hex) => {
    const [r, g, b] = rgb(hex).map(lin);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};
describe('paleta roxa no escopo do Oni', () => {
    test('.oni-sheet define a paleta roxa (ameixa-preto, painéis roxo-profundo, rosa e ametista)', () => {
        assert.equal(varOf('--ink'), '#0a0510');
        assert.equal(varOf('--panel'), '#170d22');
        assert.equal(varOf('--panel-2'), '#21102f');
        assert.equal(varOf('--blood-hot'), '#ff6b9d', 'PDV: carmim-rosado');
        assert.equal(varOf('--toxic'), '#b48cff', 'PDK: ametista');
    });
    test('o vermelho antigo não é mais usado na ficha: sem #b40d19, sem #f03a46 e sem os brilhos antigos', () => {
        // A criação do Oni (.oni-creation) é a exceção: mantém a placa carmesim, por isso o bloco dela sai da conta.
        const sheetOnly = oniCss
            .replace(/\.oni-sheet\.oni-creation[\s\S]*?\n\}\n/g, '')
            .replace(/\.oni-sheet\.oni-creation \.window-content[\s\S]*?\n\}\n/g, '');
        assert.doesNotMatch(sheetOnly, /#b40d19/i);
        assert.doesNotMatch(sheetOnly, /#f03a46/i);
        assert.doesNotMatch(sheetOnly, /180, 13, 25|121, 201, 138|240, 58, 70|201, 168, 106/);
        assert.match(
            oniCss,
            /\.oni-sheet\.oni-creation \{[\s\S]*--mag-rgb: 180, 13, 25;/,
            'criação mantém o carmesim, de propósito'
        );
        assert.doesNotMatch(oniVarsBlock, /#120c0d|#1b1011|#070405/);
    });
    test('o fundo tem brilho magenta no alto à esquerda e ametista no canto inferior direito, com veias em SVG inline', () => {
        const win = oniCss.slice(
            oniCss.indexOf('.oni-sheet .window-content {'),
            oniCss.indexOf('}', oniCss.indexOf('.oni-sheet .window-content {'))
        );
        assert.match(win, /radial-gradient\(70% 55% at 22% 0%, rgba\(var\(--mag-rgb\), 0\.34\)/);
        assert.match(win, /radial-gradient\(52% 46% at 100% 100%, rgba\(var\(--ame-rgb\), 0\.2\)/);
        assert.match(win, /url\("data:image\/svg\+xml,/);
        assert.doesNotMatch(
            win,
            /url\(\s*['"]?https?:/,
            'veias sem imagem externa (o xmlns do SVG não é recurso)'
        );
    });
    test("marca d'água 鬼 em roxo (ametista), não em ouro", () => {
        const mark = oniCss.slice(
            oniCss.indexOf('.oni-sheet .oni-app::after'),
            oniCss.indexOf('}', oniCss.indexOf('.oni-sheet .oni-app::after'))
        );
        assert.match(mark, /鬼/);
        assert.match(mark, /rgba\(var\(--ame-rgb\),\s*0\.035\)/);
    });
    test('ouro fica só em títulos e números: o token --gold segue existindo para isso', () => {
        assert.equal(varOf('--gold'), '#c9a86a');
        assert.doesNotMatch(
            oniCss.slice(oniCss.indexOf('--line:'), oniCss.indexOf('--line:') + 60),
            /201, 168, 106/
        );
    });
    test('foco do teclado e botões primários são roxos no Oni', () => {
        assert.match(oniCss, /--na-focus: var\(--toxic\);/);
        assert.match(oniCss, /--na-red: #6d2a8f;/);
        assert.match(oniCss, /--ne-action: #6d2a8f;/);
        assert.match(oniCss, /outline: 2px solid var\(--toxic\);/);
        assert.match(sharedCss, /outline: 2px solid var\(--na-focus, var\(--na-gold\)\);/);
    });
});
describe('barras do Oni', () => {
    test('PDV (carmim-rosado) e PDK (ametista) com seletores acima da casca (0,4,0)', () => {
        assert.match(
            oniCss,
            /\.oni-sheet \.nas-bars > \.nas-bar:not\(\.nas-bar-pdk\) \{\s*--bar-from: #7a1c5c;\s*--bar-to: #ff6b9d;/
        );
        assert.match(
            oniCss,
            /\.oni-sheet \.nas-bars \.nas-bar\.nas-bar-pdk \{\s*--bar-from: #4a2a7a;\s*--bar-to: #b48cff;/
        );
    });
    test('a casca compartilhada mantém as cores antigas das barras (o Slayer não muda)', () => {
        assert.match(
            sharedCss,
            /:is\(\.nas-sheet, \.oni-sheet\) \.nas-bars \.nas-bar \{\s*--bar-from: #7e0812;\s*--bar-to: #f03a46;/
        );
        assert.match(
            sharedCss,
            /:is\(\.nas-sheet, \.oni-sheet\) \.nas-bars \.nas-bar-pdk \{\s*--bar-from: #2b6b4a;\s*--bar-to: #79c98a;/
        );
    });
});
describe('Slayer inalterado', () => {
    test('o bloco de variáveis compartilhado `.nas-sheet, .oni-sheet` tem o hash da linha de base', () => {
        // Mesma extração da linha de base: os dois blocos (variáveis e `.nas-sheet`), unidos por '\n---\n'.
        const variables = sharedCss.match(/^\.nas-sheet,\n\.oni-sheet\s*\{[\s\S]*?^\}/m)?.[0];
        const sizing = sharedCss.match(/^\.nas-sheet\s*\{[\s\S]*?^\}/m)?.[0];
        assert.ok(variables && sizing, 'os dois blocos existem');
        const hash = createHash('sha256').update([variables, sizing].join('\n---\n')).digest('hex');
        // Linha de base (antes da paleta roxa), calculada sobre o arquivo original.
        assert.equal(hash, '526087aa8c1fef045a26e23f881c7d98979bc1664c54d076626e835e8f291757');
    });
    test('a regra `.nas-sheet { min-width }` do Slayer continua igual', () => {
        assert.match(
            sharedCss,
            /\.nas-sheet \{\s*color: var\(--na-text\);\s*font-family: var\(--na-body\);\s*min-width: 960px;\s*min-height: 640px;\s*\}/
        );
    });
});
describe('contraste WCAG AA da paleta roxa (valores lidos do CSS)', () => {
    const panel = varOf('--panel');
    const panel2 = varOf('--panel-2');
    const ink = varOf('--ink');
    const bone = varOf('--bone');
    const boneDim = varOf('--bone-dim');
    const gold = varOf('--gold');
    const rose = varOf('--blood-hot');
    const ame = varOf('--toxic');
    test('texto corpo, rótulos esmaecidos, ouro, PDV e PDK passam 4,5:1 sobre os painéis', () => {
        for (const [name, fg, bg] of [
            ['corpo sobre painel', bone, panel],
            ['corpo sobre painel 2', bone, panel2],
            ['rótulo esmaecido sobre painel', boneDim, panel],
            ['rótulo esmaecido sobre painel 2', boneDim, panel2],
            ['ouro sobre painel', gold, panel],
            ['PDV carmim-rosado sobre painel', rose, panel],
            ['PDK ametista sobre painel', ame, panel],
            ['rótulo esmaecido sobre fundo da janela', boneDim, ink],
        ]) {
            assert.ok(ratio(fg, bg) >= 4.5, `${name}: ${ratio(fg, bg).toFixed(2)}:1`);
        }
    });
    test('botão primário: texto claro sobre o roxo da ação passa 4,5:1', () => {
        assert.ok(ratio('#f4efe8', '#6d2a8f') >= 4.5);
    });
    test('foco dourado/ametista sobre o painel passa 3:1 (não-texto)', () => {
        assert.ok(ratio(varOf('--toxic'), panel) >= 3, 'foco ametista');
    });
});
