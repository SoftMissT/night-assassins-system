/**
 * Z1/Z4: ação (action.keys) e dano por nível das Formas das 7 Respirações do patch (chamas, neve, névoa, pedra,
 * metal, sangue, magma) conferidos contra plans/docs-sistema/03 - Respirações/*.md. A conferência em si fica em
 * tools/lib/form-sources.mjs (também usada por tools/check-form-actions.mjs). Sem a pasta de fontes, estes testes pulam.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
    ARQUIVO_CATALOGO,
    CHAVES_PATCH,
    DIR_FONTES,
    carregarFontes,
    compararRespiracao,
    lerManobra,
    serializarCatalogo,
} from '../tools/lib/form-sources.mjs';
const temFontes = existsSync(DIR_FONTES);
const textoCatalogo = readFileSync(ARQUIVO_CATALOGO, 'utf8');
const catalogo = JSON.parse(textoCatalogo);
const fontes = temFontes ? carregarFontes(CHAVES_PATCH) : new Map();
const linhas = (chave) => compararRespiracao(chave, catalogo.forms[chave], fontes.get(chave) ?? []);
const forma = (id) => catalogo.forms[id.split('_')[0]].find((f) => f.id === id);
test('lerManobra: alternativa, combinação e manobra simples', () => {
    assert.deepEqual(lerManobra('Ataque **ou** Única, à escolha no momento de usar.'), {
        label: 'Ataque ou Única',
        mode: 'or',
        keys: ['ataque', 'unica'],
    });
    assert.deepEqual(lerManobra('Ataque + Especial'), {
        label: 'Ataque + Especial',
        mode: 'and',
        keys: ['ataque', 'especial'],
    });
    assert.deepEqual(lerManobra('**Reação**'), {
        label: 'Reação',
        mode: 'one',
        keys: ['reacao'],
    });
    assert.deepEqual(lerManobra('Passiva'), {
        label: 'Passiva',
        mode: 'one',
        keys: ['passiva'],
    });
});
test('serializador reproduz breathings.json byte a byte (qualquer escrita futura passa por aqui)', () => {
    assert.equal((serializarCatalogo(catalogo) + '\r\n').replace(/\r\n/g, '\n'), textoCatalogo.replace(/\r\n/g, '\n'));
});
test(
    'as 7 Respirações do patch: toda Forma com Tipo de Manobra na fonte tem ação não vazia e igual à fonte',
    {
        skip: !temFontes && 'sem pasta de fontes',
    },
    () => {
        const pendencias = [];
        for (const chave of CHAVES_PATCH) {
            for (const l of linhas(chave)) {
                if (!l.fonte) continue; // passiva sem Tipo na fonte (ex.: Passiva da Neve, Passiva do Metal): fora da conferência
                if (l.estado !== 'OK')
                    pendencias.push(
                        `${l.id}: ${l.estado} (catálogo ${JSON.stringify(l.catalogo.keys)}, fonte ${JSON.stringify(l.fonte.manobra?.keys)})`
                    );
            }
        }
        assert.deepEqual(pendencias, []);
    }
);
test(
    'Névoa: ações pela fonte (1ª, 4ª e 7ª Especiais; 2ª e 5ª Ataques; 3ª Reação; 6ª Completa; 8ª Única)',
    {
        skip: !temFontes && 'sem pasta de fontes',
    },
    () => {
        const esperado = {
            nevoa_01: ['especial'], // Respiração da Névoa.md:76
            nevoa_02: ['ataque'], // :97
            nevoa_03: ['reacao'], // :118
            nevoa_04: ['especial'], // :141
            nevoa_05: ['ataque'], // :162 (catálogo tinha Reação, herança da v1.1)
            nevoa_06: ['completa'], // :185
            nevoa_07: ['especial'], // :208
            nevoa_08: ['unica'], // :233
        };
        for (const [id, keys] of Object.entries(esperado))
            assert.deepEqual(forma(id).action.keys, keys, id);
    }
);
test(
    'Névoa: dano por nível igual à fonte (2ª e 5ª por alvo; 4ª adicional; 6ª por alvo)',
    {
        skip: !temFontes && 'sem pasta de fontes',
    },
    () => {
        const danos = (id) => forma(id).levels.map((lv) => lv.damage);
        assert.deepEqual(danos('nevoa_02'), ['3d6', '4d6', '5d6', '6d6']); // Respiração da Névoa.md:101-107
        assert.deepEqual(danos('nevoa_04'), ['1d6', '2d6', '3d6', '4d6']); // :145-151
        assert.deepEqual(danos('nevoa_05'), ['3d6', '4d6', '5d6', '6d6']); // :166-172
        assert.deepEqual(danos('nevoa_06'), ['4d6', '5d6', '6d6', '8d6']); // :189-195
    }
);
test(
    'as 7 Respirações do patch: nenhum dano por nível divergente da fonte',
    {
        skip: !temFontes && 'sem pasta de fontes',
    },
    () => {
        const divergentes = CHAVES_PATCH.flatMap((chave) =>
            linhas(chave)
                .filter((l) => l.dano.estado === 'DIVERGE')
                .map(
                    (l) =>
                        `${l.id}: ${JSON.stringify(l.dano.niveis.filter((n) => n.estado === 'DIVERGE'))}`
                )
        );
        assert.deepEqual(divergentes, []);
    }
);
