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
const METAIS_JOGADOR = 'module/catalogs/metais-nichirin.json';
const RITO = 'module/catalogs/rito-patente.json';
const LUA = 'plans/docs-sistema/03 - Respirações/Respiração da Lua.md';
const COMBATE = '02 - Combate';
const ARMAS = '05 - Armas e Pactos';

/** Id estável de capítulo ou página do livro do sistema: mesma chave, mesmo id em qualquer build. */
const idDo = (tipo, chave) => compendioId(`${LIVRO_SISTEMA_ID}:${tipo}`, chave);
const lerJson = (rel) => JSON.parse(readFileSync(path.join(ROOT, rel), 'utf8'));
const unir = (textos) => textos.filter(Boolean).join('\n\n---\n\n');

/** Tabela de recursos das Respirações (tabela "Regras do Sistema" do J), gerada do código do sistema. */
export function recursosMarkdown() {
    const resourceRows = [];
    const stateRows = [];
    for (const [key, def] of Object.entries(BREATHING_RESOURCE_DEFS)) {
        for (const r of def.resources ?? []) {
            const max = r.max == null ? 'sem teto fixo' : String(r.max);
            const round = r.perRoundMax != null ? `${r.perRoundMax}/rodada` : '—';
            const clears = r.clearsAt === 'nunca' ? 'nunca (permanente)' : (r.clearsAt ?? 'combate');
            resourceRows.push(`| ${key} | ${r.name} | ${r.min ?? 0}–${max} | ${round} | ${clears} |`);
        }
        for (const s of def.states ?? []) {
            stateRows.push(`| ${key} | ${s.name} | ${s.hint ?? '—'} |`);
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

/** Catálogo do Livro do Sistema do jogador: { id, capitulos: [{ id, titulo, paginas: [{ id, titulo, html }] }] }. */
export function buildLivroSistema({ root = ROOT } = {}) {
    const base = buildLivroBase({ root: path.join(root, 'plans/docs-sistema') }).map((entry) => ({
        id: entry._id,
        titulo: entry.name,
        paginas: entry.pages.map((p) => ({ id: p._id, titulo: p.name, html: p.text.content })),
    }));
    const combate = base.find((c) => c.titulo === COMBATE);
    const rito = JSON.parse(readFileSync(path.join(root, RITO), 'utf8'));
    // Rito da Patente e Manobras já são páginas do capítulo 02 (o arquivo do Rito); sobra só o catálogo de Armas de Treino.
    combate.paginas.push({
        id: idDo('rito', 'armas-treino'),
        titulo: 'Armas de Treino',
        html: markdownToHtml(rito.armasTreino.texto),
    });
    const metais = JSON.parse(readFileSync(path.join(root, METAIS_JOGADOR), 'utf8'));
    const respiracoes = {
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
    };
    const nichirin = {
        id: idDo('capitulo', 'metais-nichirin'),
        titulo: 'Metais e Cores da Nichirin',
        paginas: [
            {
                id: idDo('metais', 'seis-metais'),
                titulo: 'Seis Metais',
                html: markdownToHtml(unir(metais.metais.map((m) => m.texto))),
            },
            {
                id: idDo('metais', 'doze-cores'),
                titulo: '12 Cores',
                html: markdownToHtml(unir(metais.cores.map((c) => c.texto))),
            },
        ],
    };
    const capitulos = [];
    for (const cap of base) {
        capitulos.push(cap);
        if (cap.titulo === COMBATE) capitulos.push(respiracoes);
        if (cap.titulo === ARMAS) capitulos.push(nichirin);
    }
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
