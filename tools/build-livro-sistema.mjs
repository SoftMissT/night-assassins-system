// Livro do Sistema do jogador (aba SISTEMA do Diário J): gera module/catalogs/livro-sistema.json.
// Só fontes públicas: os capítulos do Livro Base já filtrados (tools/lib/visibilidade.mjs), Metais e Cores (versão do
// jogador), Recursos e Pergaminhos das Respirações e Armas de Treino. O que é só do Mestre não entra aqui: fica no pack
// livro-mestre, que o servidor não entrega ao jogador.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BREATHING_RESOURCE_DEFS } from '../module/core/breathing-resources.mjs';
import { compareNames, compendioId } from './lib/compendio.mjs';
import { RESPIRACOES_FOLDER, TITULO_DO_CATALOGO, buildLivroBase } from './lib/livros.mjs';
import { markdownToHtml } from './lib/markdown-html.mjs';
import { exigirFonteDoJogador, filtrarRegras } from './lib/visibilidade.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIVRO_SISTEMA_ID = 'livro-sistema';
export const LIVRO_SISTEMA_OUT = 'module/catalogs/livro-sistema.json';
const AETHERION_ALMA = 'plans/docs-sistema/00 - Sistema/A Alma da Lâmina - Aetherion e as 12 Cores v3.1.md';
const AETHERION_LIGA = 'plans/docs-sistema/00 - Sistema/Aetherion Liga Universal de Convergência.md';
const RITO = 'module/catalogs/rito-patente.json';
const LUA = 'plans/docs-sistema/03 - Respirações/Respiração da Lua.md';
const CLASSES_MD = 'plans/docs-sistema/01 - Regras Base/Classes.md';
const REGRAS_BASE = '01 - Regras Base';
const COMBATE = '02 - Combate';
const MARCA = '04 - Marca do Caçador';
const ARMAS = '05 - Armas e Pactos';
const STATUS = '06 - Status e Condições';
const PROGRESSAO = '08 - Progressão';
const PLAYER = '10 - Sistema Player';
const ONIS = '11 - Onis e Kekkijutsu';

/** Id estável de capítulo ou página do livro do sistema: mesma chave, mesmo id em qualquer build. */
const idDo = (tipo, chave) => compendioId(`${LIVRO_SISTEMA_ID}:${tipo}`, chave);
const unir = (textos) => textos.filter(Boolean).join('\n\n---\n\n');
const limparTitulo = (texto) =>
    String(texto ?? '')
        .replace(/^\d{2}\s*[-·]\s*/, '')
        .replace(/\s*—\s*/g, ': ')
        .replace(/\s+/g, ' ')
        .trim();

/** Tabela de recursos das Respirações (tabela "Regras do Sistema" do J), gerada do código do sistema. */
export function recursosMarkdown() {
    const resourceRows = [];
    const stateRows = [];
    for (const [key, def] of Object.entries(BREATHING_RESOURCE_DEFS)) {
        for (const r of def.resources ?? []) {
            const max = r.max == null ? 'sem teto fixo' : String(r.max);
            const round = r.perRoundMax != null ? `${r.perRoundMax}/rodada` : 'Livre';
            const clears = r.clearsAt === 'nunca' ? 'nunca (permanente)' : (r.clearsAt ?? 'combate');
            resourceRows.push(`| ${key} | ${r.name} | ${r.min ?? 0}–${max} | ${round} | ${clears} |`);
        }
        for (const s of def.states ?? []) {
            stateRows.push(`| ${key} | ${s.name} | ${s.hint ?? 'Sem observação'} |`);
        }
    }
    const parts = [
        '## Recursos Especiais das Respirações (no Praticante)',
        '',
        '| Respiração | Recurso | Faixa | Limite/rodada | Limpa |',
        '| --- | --- | --- | --- | --- |',
        ...resourceRows,
    ];
    if (stateRows.length) {
        parts.push(
            '',
            '### Estados Especiais das Respirações',
            '',
            '| Respiração | Estado | Regra |',
            '| --- | --- | --- |',
            ...stateRows
        );
    }
    parts.push(
        '',
        '### Recursos no Alvo (controle na cena/token)',
        '',
        '- **Doses de Contaminação** (`veneno`)',
        '- **Acúmulos de Centelha** (`vagalume`)',
        '- **Acúmulos de Mumificação** (`areia`)',
        '- **Marcas do Dragão** (`dragao`)',
        '- **Anéis de Cerco** (`serpente`)'
    );
    return parts.join('\n');
}

/** Regra de Pergaminhos (Lua, Sol, Sombras e Tempo): linhas 26 a 86 da Respiração da Lua, já filtradas para o jogador. */
export function pergaminhosMarkdown(root = ROOT) {
    const trecho = readFileSync(path.join(root, LUA), 'utf8')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .slice(25, 86)
        .join('\n')
        .trim();
    return [
        '## Regra de Pergaminhos (Lua, Sol, Sombras e Tempo)',
        '',
        'Aplicável às Respirações **Lua**, **Sol**, **Sombras** e **Tempo** (não se aplica à Tinta, onde "Pergaminho" é apenas o nome da 8ª Forma).',
        '',
        filtrarRegras(trecho, exigirFonteDoJogador(LUA)),
    ].join('\n');
}

/** Páginas das 43 Respirações (plans/docs-sistema/03 - Respirações/*.md), filtradas para o jogador. */
function respiracoesPaginas(root = ROOT) {
    const dir = path.join(root, 'plans/docs-sistema', RESPIRACOES_FOLDER);
    const files = readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.md'))
        .map((e) => e.name)
        .sort(compareNames);
    return files.map((file) => {
        const baseName = file.slice(0, -3);
        const titulo = TITULO_DO_CATALOGO[baseName] ?? baseName;
        const rel = `${RESPIRACOES_FOLDER}/${file}`;
        const md = readFileSync(path.join(dir, file), 'utf8');
        const filtrado = filtrarRegras(md, rel);
        return {
            id: idDo('respiracao', baseName),
            titulo,
            html: markdownToHtml(filtrado),
        };
    });
}

/** Separa Classes.md em visão geral + 1 página por Classe (Especialização de Exterminador). */
function classesPaginas(root = ROOT) {
    const raw = filtrarRegras(
        readFileSync(path.join(root, CLASSES_MD), 'utf8').replace(/\r\n/g, '\n'),
        exigirFonteDoJogador(CLASSES_MD)
    );
    const resumoIdx = raw.search(/^##\s+Resumo rápido de todas as progressões/m);
    const corpo = resumoIdx >= 0 ? raw.slice(0, resumoIdx).trim() : raw.trim();
    const resumo = resumoIdx >= 0 ? raw.slice(resumoIdx).trim() : '';
    const blocos = corpo.split(/(?=^#\s+\d+\.\s+)/m).map((s) => s.trim()).filter(Boolean);
    const intro = blocos.length && !/^#\s+\d+\.\s+/.test(blocos[0]) ? blocos.shift() : '';
    const paginas = [];
    if (intro || resumo) {
        paginas.push({
            id: idDo('classe', 'visao-geral'),
            titulo: 'Visão Geral e Progressão das Classes',
            html: markdownToHtml([intro, resumo].filter(Boolean).join('\n\n---\n\n')),
        });
    }
    for (const bloco of blocos) {
        const heading = bloco.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? 'Classe';
        paginas.push({
            id: idDo('classe', heading),
            titulo: limparTitulo(heading),
            html: markdownToHtml(bloco),
        });
    }
    return paginas;
}

/** Catálogo do Livro do Sistema do jogador: { id, capitulos: [{ id, titulo, paginas: [{ id, titulo, html }] }] }. */
export function buildLivroSistema({ root = ROOT } = {}) {
    const base = buildLivroBase({ root: path.join(root, 'plans/docs-sistema') }).map((entry) => ({
        id: entry._id,
        titulo: entry.name,
        paginas: entry.pages.map((p) => ({
            id: p._id,
            titulo: limparTitulo(p.name),
            html: p.text.content,
        })),
    }));
    const porTitulo = (nome) => base.find((c) => c.titulo === nome);

    const baseCap = porTitulo(REGRAS_BASE);
    const nucleoTitulos = new Set(['Mecânicas Centrais', 'Mecânica de Vida e Morte', 'Mecânica de Descanso']);
    const regrasBasePaginas = (baseCap?.paginas ?? []).filter((p) => nucleoTitulos.has(p.titulo));
    const donsPagina = (baseCap?.paginas ?? []).find((p) => p.titulo.startsWith('Habilidades Especiais'));
    const origensPaginas = (baseCap?.paginas ?? [])
        .filter(
            (p) =>
                !nucleoTitulos.has(p.titulo) &&
                p.titulo !== 'Especializações de Exterminador' &&
                !p.titulo.startsWith('Habilidades Especiais') &&
                !p.titulo.endsWith('(Origens)')
        )
        .map((p) => ({
            ...p,
            titulo: p.titulo.replace(/\s*\(Artista Marcial\)$/, ''),
        }))
        .sort((a, b) => compareNames(a.titulo, b.titulo));

    const combateCap = porTitulo(COMBATE);
    const rito = JSON.parse(readFileSync(path.join(root, RITO), 'utf8'));
    const combatePaginas = [
        ...(combateCap?.paginas ?? []),
        {
            id: idDo('rito', 'armas-treino'),
            titulo: 'Armas de Treino',
            html: markdownToHtml(rito.armasTreino.texto),
        },
    ];

    const armasCap = porTitulo(ARMAS);
    const armasIgnorar = new Set([
        'A ALMA DA LÂMINA',
        'Metal & Cor da Nichirin',
        'Lâmina Carmesim (Lamina_Carmesim_v2.1)',
        'Respiração da Recuperação',
        'Respiração de Concentração Total',
    ]);
    const armasPaginas = (armasCap?.paginas ?? []).filter((p) => !armasIgnorar.has(p.titulo));
    const aetherionPaginas = [
        {
            id: idDo('metais', 'alma-da-lamina-aetherion'),
            titulo: 'A Alma da Lâmina: Aetherion e as 12 Cores',
            html: markdownToHtml(filtrarRegras(readFileSync(path.join(root, AETHERION_ALMA), 'utf8'), '00 - Sistema/A Alma da Lâmina - Aetherion e as 12 Cores v3.1.md')),
        },
        {
            id: idDo('metais', 'aetherion-liga-universal'),
            titulo: 'Aetherion: Liga Universal de Convergência',
            html: markdownToHtml(filtrarRegras(readFileSync(path.join(root, AETHERION_LIGA), 'utf8'), '00 - Sistema/Aetherion Liga Universal de Convergência.md')),
        },
    ];

    const onisCap = porTitulo(ONIS);
    const ehOrigemOni = (p) => /^\d{2}\.\s*/.test(p.titulo);
    const onisOrigensPaginas = (onisCap?.paginas ?? [])
        .filter(ehOrigemOni)
        .sort((a, b) => Number(a.titulo.slice(0, 2)) - Number(b.titulo.slice(0, 2)))
        .map((p) => ({ ...p, titulo: p.titulo.replace(/^(\d{2})\.\s*/, '$1. ') }));
    const onisRegrasPaginas = (onisCap?.paginas ?? []).filter((p) => !ehOrigemOni(p));

    const capitulos = [
        {
            id: baseCap?.id ?? idDo('capitulo', 'regras-base'),
            titulo: 'Regras Base',
            paginas: regrasBasePaginas,
        },
        {
            id: idDo('capitulo', 'origens'),
            titulo: 'Origens do Caçador',
            paginas: origensPaginas,
        },
        {
            id: idDo('capitulo', 'classes'),
            titulo: 'Classes',
            paginas: classesPaginas(root),
        },
        ...(donsPagina
            ? [{ id: idDo('capitulo', 'dons-do-sangue'), titulo: 'Dons do Sangue', paginas: [donsPagina] }]
            : []),
        {
            id: combateCap?.id ?? idDo('capitulo', 'combate'),
            titulo: 'Combate',
            paginas: combatePaginas,
        },
        {
            id: idDo('capitulo', 'respiracoes'),
            titulo: 'Respirações',
            paginas: [
                {
                    id: idDo('respiracoes', 'recursos'),
                    titulo: 'Recursos Especiais das Respirações',
                    html: markdownToHtml(recursosMarkdown()),
                },
                {
                    id: idDo('respiracoes', 'pergaminhos'),
                    titulo: 'Regra de Pergaminhos',
                    html: markdownToHtml(pergaminhosMarkdown(root)),
                },
                ...respiracoesPaginas(root),
            ],
        },
        ...(porTitulo(MARCA)
            ? [{ id: porTitulo(MARCA).id, titulo: 'Marca do Caçador', paginas: porTitulo(MARCA).paginas }]
            : []),
        {
            id: armasCap?.id ?? idDo('capitulo', 'armas-pactos'),
            titulo: 'Armas e Pactos',
            paginas: armasPaginas,
        },
        {
            id: idDo('capitulo', 'metais-nichirin'),
            titulo: 'Metais e Cores da Nichirin',
            paginas: aetherionPaginas,
        },
        ...(porTitulo(STATUS)
            ? [{ id: porTitulo(STATUS).id, titulo: 'Status e Condições', paginas: porTitulo(STATUS).paginas }]
            : []),
        ...(porTitulo(PROGRESSAO)
            ? [{ id: porTitulo(PROGRESSAO).id, titulo: 'Progressão e Interlúdio', paginas: porTitulo(PROGRESSAO).paginas }]
            : []),
        ...(porTitulo(PLAYER)
            ? [{ id: porTitulo(PLAYER).id, titulo: 'Sistema Player', paginas: porTitulo(PLAYER).paginas }]
            : []),
        ...(onisRegrasPaginas.length
            ? [{ id: onisCap?.id ?? idDo('capitulo', 'onis'), titulo: 'Onis e Kekkijutsu', paginas: onisRegrasPaginas }]
            : []),
        ...(onisOrigensPaginas.length
            ? [{ id: idDo('capitulo', 'onis-origens'), titulo: 'Origens de Oni', paginas: onisOrigensPaginas }]
            : []),
    ];
    const ids = capitulos.flatMap((c) => [c.id, ...c.paginas.map((p) => p.id)]);
    if (new Set(ids).size !== ids.length) throw new Error('id repetido no Livro do Sistema');
    return { id: LIVRO_SISTEMA_ID, capitulos };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const data = buildLivroSistema();
    writeFileSync(path.join(ROOT, LIVRO_SISTEMA_OUT), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    const paginas = data.capitulos.reduce((n, c) => n + c.paginas.length, 0);
    console.log(`Livro do Sistema gravado em ${LIVRO_SISTEMA_OUT}: ${data.capitulos.length} capítulos, ${paginas} páginas.`);
}
