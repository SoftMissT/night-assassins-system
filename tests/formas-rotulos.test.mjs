/**
 * Nome das Formas e dos combos vem do título da própria ficha: rótulo ("Estilo", "Forma", "Pacto", "Presa", "Hora")
 * e gênero do ordinal (º/ª). Vale para as 43 Respirações, tipadas ou não.
 *
 * - Cada Forma começa com "<ordinal><º|ª> <Rótulo> - " igual ao título H1/H2 numerado de onde saiu (tools/lib/formas.mjs).
 * - Casos fixos: Chamas (Estilo, º), Sangue (Pacto), Lobo ("9. 4ª Forma" sem o prefixo), Macaco (dois-pontos),
 *   Vagalume e Insetos (sem hífen), Besta (Presa) e Tempo (Hora).
 * - Combo: o _id continua vindo do nome-base da transcrição; só o nome de exibição muda.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildAll, SHEETS_DIR } from '../tools/build-formas-sources.mjs';
import { SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';
import { BATCH_ALL, rotulosDaFicha, slugOf, tituloDaForma } from '../tools/lib/formas.mjs';
import { compendioId } from '../tools/lib/compendio.mjs';
const SHARED = SOURCE_OK ? buildAll() : null;
const itemsOf = (key, type = 'form') =>
    SHARED ? SHARED.items.filter((i) => i.system.breathing === key && i.type === type) : [];
const namesOf = (key, ordinal) =>
    itemsOf(key)
        .filter((i) => i.system.order === ordinal)
        .map((i) => i.name);
describe('Formas: rótulo e gênero vêm da ficha (todas as 43 Respirações)', sourceOpts(), () => {
    test('toda Forma começa com "<ordinal><º|ª> <Rótulo> - " do título numerado da própria ficha', () => {
        const bad = [];
        for (const b of BATCH_ALL) {
            const rotulos = rotulosDaFicha(readFileSync(join(SHEETS_DIR, b.file), 'utf8'));
            for (const f of itemsOf(b.key)) {
                const r = rotulos.get(f.system.order);
                const prefix = `${f.system.order}${r?.gender ?? '?'} ${r?.label ?? '?'} - `;
                if (!r || !f.name.startsWith(prefix))
                    bad.push(
                        `${b.key} ${f.system.order}: "${f.name}" (esperado prefixo "${prefix}")`
                    );
            }
        }
        assert.deepEqual(bad, []);
    });
    test('casos fixos: Chamas, Sangue, Lobo, Macaco, Vagalume, Insetos, Besta, Tempo e Vento', () => {
        assert.deepEqual(namesOf('chamas', 1), [
            '1º Estilo - Fogo Desconhecido / Tempestade Ígnea',
        ]);
        assert.deepEqual(namesOf('chamas', 9), ['9º Estilo - Rengoku']);
        assert.deepEqual(namesOf('lobo', 4), ['4ª Forma - O Canto dos Lobos']);
        assert.deepEqual(namesOf('macaco', 1), ['1ª Forma - Salto da Nuvem Voadora']);
        assert.deepEqual(namesOf('vagalume', 1), ['1º Estilo - Brilho Incógnito']);
        assert.deepEqual(namesOf('insetos', 3), [
            '3º Estilo - Dança da Libélula: Olho Hexagonal',
            '3º Estilo - Dança da Libélula: Olho Hexagonal - Variação Usuários de Veneno',
        ]);
        assert.deepEqual(namesOf('besta', 1), ['1ª Presa - Perfurar e Extrair']);
        assert.deepEqual(namesOf('tempo', 2), ['2ª Hora - Estação do Limbo']);
        // Variações: mais de um Item por ordinal (Sangue 1, Sangue 8, Vento 3). Confere-se a presença, não a posição.
        assert.ok(
            namesOf('sangue', 1).includes('1º Pacto - Coagulação Sanguínea - Modo Lâmina Coagulada')
        );
        assert.ok(
            namesOf('sangue', 8).includes(
                '8º Pacto - O Último Sacrifício - Modo I Última Transfusão'
            )
        );
        assert.ok(
            namesOf('vento', 3).includes(
                '3º Estilo - Árvore da Tempestade Serena - 1º Uso - Ataque Circular'
            )
        );
    });
    test('combos: nome de exibição segue o rótulo; _id continua do nome-base da transcrição', () => {
        const combo = itemsOf('chamas', 'form-combo').find((c) =>
            c.name.startsWith('Combinação 1º + 9º')
        );
        assert.equal(combo?.name, 'Combinação 1º + 9º Estilo');
        assert.equal(
            combo._id,
            compendioId('formas.combo', `chamas.${slugOf('Combinação 1ª + 9ª')}`)
        );
        const nevoa = itemsOf('nevoa', 'form-combo')
            .map((c) => c.name)
            .sort();
        assert.deepEqual(nevoa, [
            'Combinação 1ª + 2ª Forma',
            'Combinação 4ª + 2ª Forma',
            'Combinação 7ª + 2ª Forma',
            'Combinação 7ª + 5ª Forma',
        ]);
    });
    test('tituloDaForma lê ordinal, rótulo e gênero (sem depender da ficha)', () => {
        assert.deepEqual(tituloDaForma('9. 4ª Forma - O Canto dos Lobos'), {
            ordinal: 4,
            rotulo: {
                label: 'Forma',
                gender: 'ª',
            },
            nome: 'O Canto dos Lobos',
        });
        assert.deepEqual(tituloDaForma('1º PACTO COAGULAÇÃO SANGUÍNEA'), {
            ordinal: 1,
            rotulo: {
                label: 'Pacto',
                gender: 'º',
            },
            nome: 'COAGULAÇÃO SANGUÍNEA',
        });
        assert.deepEqual(tituloDaForma('5º Estilo Universo Brilhante'), {
            ordinal: 5,
            rotulo: {
                label: 'Estilo',
                gender: 'º',
            },
            nome: 'Universo Brilhante',
        });
        assert.equal(tituloDaForma('Passiva Especial - Status de Quebra'), null);
        assert.equal(
            tituloDaForma('1º Tipo - Cipó Florido'),
            null,
            'variação em H3 ("Tipo") não é Forma numerada'
        );
    });
});
