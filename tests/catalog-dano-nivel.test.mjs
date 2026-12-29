/**
 * Dano por nível no catálogo (module/catalogs/breathings.json, campo `levels[].damage`) conferido contra a ficha.
 *
 * Fonte: plans/docs-sistema/03 - Respirações/Respiração da Névoa.md (2ª Forma: 3d6, 4d6, 5d6, 6d6; 4ª Forma: 1d6, 2d6,
 * 3d6, 4d6). Antes, as duas Formas tinham o mesmo dado em todos os níveis (5d6 e 3d6). O Item tipado de cada Forma já
 * segue a ficha; aqui o catálogo, que a Forma de catálogo e o teste de acerto leem, precisa seguir também.
 *
 * Fora desta tabela, de propósito: Névoa 5ª e 6ª (a ficha dá dano, mas mudar o dano muda a regra de acerto, que o operador aprovou só nos 14 níveis: pendente de decisão), Pedra 5ª (dano
 * de Contra-Impacto: exige Bloqueio bem-sucedido e falha do alvo em FOR) e Névoa 3ª (redução de dano, não dano).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const cat = JSON.parse(
    readFileSync(
        fileURLToPath(new URL('../module/catalogs/breathings.json', import.meta.url)),
        'utf8'
    )
);
const FICHA = Object.freeze({
    nevoa_02: {
        1: '3d6',
        2: '4d6',
        3: '5d6',
        4: '6d6',
    },
    nevoa_04: {
        1: '1d6',
        2: '2d6',
        3: '3d6',
        4: '4d6',
    },
});
for (const [id, porNivel] of Object.entries(FICHA)) {
    test(`catálogo ${id}: dano de cada nível segue a ficha da Névoa`, () => {
        const forma = cat.forms.nevoa.find((f) => f.id === id);
        assert.ok(forma, `${id} existe no catálogo`);
        const obtido = Object.fromEntries(forma.levels.map((l) => [l.level, l.damage]));
        assert.deepEqual(
            obtido,
            Object.fromEntries(Object.entries(porNivel).map(([n, d]) => [n, d]))
        );
    });
}
test('catálogo: as duas Formas da Névoa crescem com o nível (dano não repetido)', () => {
    for (const id of ['nevoa_02', 'nevoa_04']) {
        const danos = cat.forms.nevoa.find((f) => f.id === id).levels.map((l) => l.damage);
        assert.equal(
            new Set(danos).size,
            danos.length,
            `${id}: cada nível tem um dado próprio (${danos.join(', ')})`
        );
    }
});
