import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { hasNorm } from './helpers/norm.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
import { buildMetaisNichirin } from '../tools/build-metais-j.mjs';
import { buildContext } from '../module/core/journal-data.mjs';
import {
    NICHIRIN_CORES,
    NICHIRIN_METAIS,
    NICHIRIN_VAZIO,
    corPorD12,
    nichirinTexto,
    personagemView,
    pickPersonagemId,
} from '../module/core/character-journal.mjs';

const ROOT = new URL('../', import.meta.url);
const readRel = (rel) => readFileSync(fileURLToPath(new URL(rel, ROOT)), 'utf8');
const LIVRO_SISTEMA = JSON.parse(readRel('module/catalogs/livro-sistema.json'));
const LIVRO_MESTRE_ENTRY = JSON.parse(readRel('src-packs/livro-mestre/477802369f1e1527.json'));
const MESTRE_LIVRO = {
    paginas: [...LIVRO_MESTRE_ENTRY.pages]
        .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
        .map((p) => ({ id: p._id, titulo: p.name, html: p.text?.content ?? '' })),
};

const NOMES_METAIS_FONTE = [
    'Ferro de Areia Solar',
    'Aço Estelar',
    'Bronze de Sino',
    'Prata de Luto',
    'Aço de Trilho',
    'Ferro Negro de Relicário',
];

const NOMES_CORES_FONTE = [
    'Cinza',
    'Laranja',
    'Azul',
    'Verde',
    'Branca',
    'Preta',
    'Dourada',
    'Roxa',
    'Coral',
    'Rosa',
    'Vermelha',
    'Âmbar',
];

const SUBPAGINAS_ESPERADAS = [
    'Seis Metais',
    '12 Cores',
    'Batismo e Integração',
    'Aetherion',
];

describe('A5 — Metais e Cores da Nichirin no Diário J e Ficha Slayer', () => {
    it('catálogo expõe exatamente 6 metais e 12 cores com os nomes da fonte', () => {
        assert.equal(NICHIRIN_METAIS.length, 6);
        assert.deepEqual(
            NICHIRIN_METAIS.map((m) => m.nome),
            NOMES_METAIS_FONTE
        );
        assert.equal(NICHIRIN_CORES.length, 12);
        assert.deepEqual(
            NICHIRIN_CORES.map((c) => c.nome),
            NOMES_CORES_FONTE
        );
    });

    it('aba SISTEMA do Diário J lista o capítulo "Metais e Cores da Nichirin" (público) e o Mestre vê a versão completa no pack', () => {
        const ctx = buildContext(
            {},
            { tab: 'system' },
            { isGM: true, livro: { catalogo: LIVRO_SISTEMA, mestre: MESTRE_LIVRO } }
        );
        const cap = ctx.system.livro.capitulos.find((c) => c.titulo === 'Metais e Cores da Nichirin');
        assert.ok(cap, 'capítulo Metais e Cores da Nichirin presente');
        assert.deepEqual(
            cap.paginas.map((p) => p.titulo),
            ['A Alma da Lâmina: Aetherion e as 12 Cores', 'Aetherion: Liga Universal de Convergência']
        );

        for (const page of cap.paginas) {
            assert.equal(typeof page.html, 'string');
            assert.ok(page.html.trim().length > 0, `página vazia: ${page.titulo}`);
            assert.equal(page.html.includes('[['), false, `wikilink cru sobrou em ${page.titulo}`);
        }

        const byTitle = Object.fromEntries(cap.paginas.map((p) => [p.titulo, p.html]));
        assert.ok(hasNorm(byTitle['A Alma da Lâmina: Aetherion e as 12 Cores'], 'Aetherion'));
        assert.ok(hasNorm(byTitle['A Alma da Lâmina: Aetherion e as 12 Cores'], 'Postura Azul'));
        assert.ok(hasNorm(byTitle['Aetherion: Liga Universal de Convergência'], 'Mithril'));

        // Mestre também vê a versão completa (Batismo, Integração, Aetherion e Dom Oculto) no grupo Mestre
        const grupoMestre = ctx.system.livro.capitulos.find((c) => c.id === 'mestre');
        assert.ok(grupoMestre, 'grupo Mestre presente para GM');
        const completa = grupoMestre.paginas.find((p) =>
            p.titulo.includes('Metais e Cores da Nichirin')
        );
        assert.ok(completa, 'página completa de Metais e Cores no grupo Mestre');
        assert.ok(hasNorm(completa.html, 'Silêncio Absoluto'));
        assert.ok(hasNorm(completa.html, 'Yaiba no Misogi'));
        assert.ok(hasNorm(completa.html, 'Núcleo de Liga'));
        assert.ok(hasNorm(completa.html, 'Liga Universal de Convergência'));
        assert.ok(hasNorm(completa.html, 'Dom Oculto'));
    });

    it('jogador não recebe a versão completa (Dom Oculto, Batismo, Aetherion) na aba SISTEMA, mesmo com mestre passado', () => {
        for (const opts of [
            { isGM: false, livro: { catalogo: LIVRO_SISTEMA } },
            { livro: { catalogo: LIVRO_SISTEMA } },
            { isGM: false, livro: { catalogo: LIVRO_SISTEMA, mestre: MESTRE_LIVRO } },
        ]) {
            const ctx = buildContext({}, { tab: 'system' }, opts);
            assert.equal(
                ctx.system.livro.capitulos.some((c) => c.id === 'mestre'),
                false
            );
            assert.doesNotMatch(JSON.stringify(ctx), /Dom Oculto|Batismo de Forja/);
        }
    });

    it('dono vê os 6 metais e as 12 cores sem Dom Oculto nem Batismo; o Mestre vê o texto integral', sourceOpts(), () => {
        const mestreMetais = buildMetaisNichirin();
        const segredo = /Dom Oculto|Identidade|Batismo de Forja|em segredo/i;
        for (const [campo, lista] of [
            ['metal', NICHIRIN_METAIS],
            ['cor', NICHIRIN_CORES],
        ]) {
            for (const entry of lista) {
                const actor = { system: { nichirin: { metal: '', cor: '', [campo]: entry.id } } };
                const dono = nichirinTexto(actor, { isOwner: true });
                assert.equal(dono[campo]?.nome, entry.nome);
                assert.ok(dono[campo].html.trim().length > 0, `texto vazio: ${entry.nome}`);
                assert.doesNotMatch(JSON.stringify(dono), segredo, entry.nome);
                const forjado = nichirinTexto(actor, { isOwner: true, mestre: mestreMetais });
                assert.deepEqual(forjado, dono, 'catálogo do Mestre não vale para o dono');
                const gm = nichirinTexto(actor, { isGM: true, mestre: mestreMetais });
                const integral = mestreMetais[campo === 'metal' ? 'metais' : 'cores'].find((e) => e.id === entry.id);
                assert.equal(gm[campo].texto, integral.texto, `Mestre lê tudo: ${entry.nome}`);
                if (campo === 'cor') assert.match(gm.cor.texto, /Dom Oculto/, entry.nome);
                assert.deepEqual(nichirinTexto(actor), {}, 'sem isOwner/isGM não devolve texto');
            }
        }
    });

    it('aba PERSONAGEM exibe os dois textos para o próprio personagem e oculta de outro usuário não-dono', () => {
        const proprio = {
            id: 'slayer-1',
            isOwner: true,
            system: {
                nichirin: {
                    metal: 'aco-estelar',
                    cor: 'azul',
                },
            },
        };
        assert.deepEqual(nichirinTexto(proprio), {}, 'fecha por padrão');
        const texto = nichirinTexto(proprio, { isOwner: true });
        assert.equal(texto.metal?.nome, 'Aço Estelar');
        assert.equal(texto.cor?.nome, 'Azul');
        assert.ok(hasNorm(texto.metal.html, 'meteorito caído em Gangwon-do'));
        assert.ok(hasNorm(texto.cor.html, 'Postura Azul'));

        const view = personagemView({
            name: 'Caçador Próprio',
            level: 3,
            nichirin: proprio.system.nichirin,
            isOwner: true,
        });
        assert.equal(view.created, true);
        assert.equal(view.nichirin.forjada, true);
        assert.equal(view.nichirin.metal.nome, 'Aço Estelar');
        assert.equal(view.nichirin.cor.nome, 'Azul');

        // Outro jogador não-dono NÃO vê o texto alheio (nem por nichirinTexto nem por pickPersonagemId)
        assert.deepEqual(nichirinTexto(proprio, { isOwner: false, isGM: false }), {});
        assert.deepEqual(
            nichirinTexto({
                isOwner: false,
                system: { nichirin: { metal: 'aco-estelar', cor: 'azul' } },
            }),
            {}
        );
        assert.equal(
            pickPersonagemId({
                isGM: false,
                ownId: 'slayer-2',
                selectedId: 'slayer-1',
                slayerIds: ['slayer-1', 'slayer-2'],
            }),
            'slayer-2'
        );

        // GM pode consultar qualquer Caçador
        const textoGm = nichirinTexto(proprio, { isOwner: false, isGM: true });
        assert.equal(textoGm.metal?.nome, 'Aço Estelar');
        assert.equal(textoGm.cor?.nome, 'Azul');
    });

    it('personagem sem escolha de metal nem cor exibe "Nichirin ainda não forjada"', () => {
        assert.equal(NICHIRIN_VAZIO, 'Nichirin ainda não forjada');
        const semEscolha = nichirinTexto({
            system: { nichirin: { metal: '', cor: '' } },
        });
        assert.deepEqual(semEscolha, {});

        const view = personagemView({
            name: 'Caçador Novo',
            level: 1,
            nichirin: { metal: '', cor: '' },
        });
        assert.equal(view.nichirin.forjada, false);
        assert.equal(view.nichirin.vazio, 'Nichirin ainda não forjada');
    });

    it('migração de ator antigo (sem nichirin) inicializa nichirin.metal e nichirin.cor vazios', async () => {
        class Field {
            constructor(opts = {}) {
                this.opts = opts;
            }
            fill(v) {
                return v === undefined ? this.opts.initial : v;
            }
        }
        class SchemaField extends Field {
            constructor(fields) {
                super();
                this.fields = fields;
            }
            fill(src = {}) {
                const out = {};
                for (const [k, field] of Object.entries(this.fields)) {
                    out[k] = field.fill(src?.[k]);
                }
                return out;
            }
        }
        class ArrayField extends Field {
            fill(v) {
                return Array.isArray(v) ? v : [];
            }
        }
        class ObjectField extends Field {
            fill(v) {
                return v && typeof v === 'object' ? v : structuredClone(this.opts.initial ?? {});
            }
        }
        const prevFoundry = globalThis.foundry;
        globalThis.foundry = {
            abstract: { TypeDataModel: class {} },
            data: {
                fields: {
                    SchemaField,
                    StringField: Field,
                    NumberField: Field,
                    BooleanField: Field,
                    ArrayField,
                    ObjectField,
                },
            },
        };
        try {
            const { SlayerData } = await import('../module/data/slayer.mjs');
            const schema = new SchemaField(SlayerData.defineSchema());
            const migrated = schema.fill({ level: 4, originId: 'origem_samurai' });
            assert.deepEqual(migrated.nichirin, { metal: '', cor: '' });
        } finally {
            globalThis.foundry = prevFoundry;
        }
    });

    it('rolagem da cor segue a tabela exata de 1d12 da fonte (Metal & Cor da Nichirin.md, L50–L54)', sourceOpts(), () => {
        const fonte = readRel('plans/docs-sistema/00 - Sistema/Metal & Cor da Nichirin.md');
        const linhas = fonte.replace(/\r\n?/g, '\n').split('\n');
        assert.ok(hasNorm(linhas[49] ?? '', '1 · Escolha ou dado'), 'L50 abre a seção Escolha ou dado');
        assert.ok(
            hasNorm(linhas[53] ?? '', 'A Cor continua respondendo sozinha (d12 ou escolha do Mestre)'),
            'L54 de Metal & Cor da Nichirin.md deve permitir rolagem d12 para a Cor'
        );

        for (let d12 = 1; d12 <= 12; d12 += 1) {
            const cor = corPorD12(d12);
            assert.ok(cor, `d12=${d12} deve mapear para uma Cor`);
            assert.equal(cor.d12, d12);
            assert.equal(cor.nome, NOMES_CORES_FONTE[d12 - 1]);
        }
        assert.equal(corPorD12(0), null);
        assert.equal(corPorD12(13), null);

        // Ficha Slayer expõe os selects de metal e cor e o botão "Rolar"
        const hbs = readRel('templates/actor/slayer-sheet.hbs');
        const sheetJs = readRel('module/sheets/slayer-sheet.mjs');
        assert.ok(hasNorm(hbs, 'name="system.nichirin.metal"'));
        assert.ok(hasNorm(hbs, 'name="system.nichirin.cor"'));
        assert.ok(hasNorm(hbs, 'data-action="rollNichirinColor"'));
        assert.ok(hasNorm(hbs, 'Rolar'));
        assert.ok(hasNorm(sheetJs, 'rollNichirinColor: this._onRollNichirinColor'));
        assert.ok(hasNorm(sheetJs, "rollToChat('1d12'"));
    });
});
