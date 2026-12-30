import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { entradaDoJogador } from './lib/visibilidade.mjs';
/** Id do catálogo no contrato do Diário J. */
export const METAIS_ID = 'metais-nichirin';
/** Fontes canônicas, relativas à raiz de plans/docs-sistema/. */
export const METAIS_SOURCES = Object.freeze({
    metais: '00 - Sistema/Metal & Cor da Nichirin.md',
    aetherion: '00 - Sistema/A Alma da Lâmina - Aetherion e as 12 Cores v3.1.md',
    integracao: '00 - Sistema/A Alma da Lâmina Cor & Integraçã.md',
});
const DOCS = fileURLToPath(new URL('../plans/docs-sistema/', import.meta.url));
export const METAIS_OUT = fileURLToPath(
    new URL('../module/catalogs/metais-nichirin.json', import.meta.url)
);
/**
 * O texto integral (Batismo, Integração, Aetherion e Dom Oculto) não vira JSON servido pelo sistema: vai para a página
 * "Metais e Cores da Nichirin — versão completa" do pack livro-mestre (tools/lib/livros.mjs), que só o Mestre lê.
 */
/** Normaliza quebras de linha para LF e remove frontmatter YAML inicial. */
function stripFrontmatter(raw) {
    const text = String(raw).replace(/\r\n?/g, '\n');
    const match = /^---\n[\s\S]*?\n---\n*/.exec(text);
    return (match ? text.slice(match[0].length) : text).trim();
}
/** Gera slug ASCII em minúsculas a partir de um nome em português. */
function slugify(value) {
    return String(value)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
/** Lê um arquivo Markdown obrigatório em UTF-8. */
function readCanonical(docsRoot, relPath) {
    const full = join(docsRoot, relPath);
    if (!existsSync(full)) {
        throw new Error(`Fonte canônica ausente: ${full}`);
    }
    return stripFrontmatter(readFileSync(full, 'utf8'));
}
/** Extrai o bloco completo de uma seção cujo cabeçalho casa com `startRe` até o próximo cabeçalho em `endRe`. */
function extractSection(md, startRe, endRe) {
    const lines = md.split('\n');
    const startIdx = lines.findIndex((line) => startRe.test(line));
    if (startIdx === -1) {
        throw new Error(`Seção não encontrada para o padrão: ${startRe}`);
    }
    let endIdx = lines.length;
    if (endRe) {
        for (let i = startIdx + 1; i < lines.length; i += 1) {
            if (endRe.test(lines[i])) {
                endIdx = i;
                break;
            }
        }
    }
    return lines.slice(startIdx, endIdx).join('\n').trim();
}
/** Extrai os 6 metais da tabela `## 2 · Os seis metais` de `Metal & Cor da Nichirin.md`. */
function parseMetais(metaisMd) {
    const secao = extractSection(metaisMd, /^## 2 · Os seis metais\b/, /^## 3 · /);
    const linhasTabela = secao.split('\n').filter((line) => /^\|\s*\d+\s*\|/.test(line));
    if (linhasTabela.length !== 6) {
        throw new Error(`Esperados 6 metais na tabela, encontrados ${linhasTabela.length}`);
    }
    return linhasTabela.map((row) => {
        const cols = row
            .split('|')
            .slice(1, -1)
            .map((cell) => cell.trim());
        const [d6Raw, metalCol, origem, vantagem, custo] = cols;
        const d6 = Number.parseInt(d6Raw, 10);
        const nomeMatch = /\*\*([^*]+)\*\*/.exec(metalCol);
        const nome = (nomeMatch ? nomeMatch[1] : metalCol).trim();
        const efeito = `Vantagem: ${vantagem} | Custo: ${custo}`;
        const texto = [
            `### ${d6}. ${metalCol}`,
            '',
            `**Origem na ficção:** ${origem}`,
            '',
            `**Vantagem:** ${vantagem}`,
            '',
            `**Custo:** ${custo}`,
        ].join('\n');
        return {
            id: slugify(nome),
            d6,
            nome,
            efeito,
            texto,
        };
    });
}
/** Extrai as 12 Cores integrais da seção `## 3. As 12 Cores efeitos completos` de Aetherion v3.1. */
function parseCores(aetherionMd) {
    const secaoCores = extractSection(aetherionMd, /^## 3\. As 12 Cores\b/, /^## 4\. Batismo\b/);
    const lines = secaoCores.split('\n');
    const indices = [];
    for (let i = 0; i < lines.length; i += 1) {
        if (/^### \d+\.\s+/.test(lines[i])) {
            indices.push(i);
        }
    }
    if (indices.length !== 12) {
        throw new Error(`Esperadas 12 Cores na seção 3, encontradas ${indices.length}`);
    }
    return indices.map((startIdx, idx) => {
        const endIdx = idx + 1 < indices.length ? indices[idx + 1] : lines.length;
        const texto = lines.slice(startIdx, endIdx).join('\n').trim();
        const header = lines[startIdx];
        const headerMatch = /^### (\d+)\.\s+([^:]+):\s*(.+)$/.exec(header);
        if (!headerMatch) {
            throw new Error(`Cabeçalho de Cor inesperado: ${header}`);
        }
        const d12 = Number.parseInt(headerMatch[1], 10);
        const nome = headerMatch[2].trim();
        const passivoMatch = /^\*\*Bônus Passivo Base:\*\*\s*(.+)$/m.exec(texto);
        if (!passivoMatch) {
            throw new Error(`Bônus Passivo Base ausente para a Cor ${nome}`);
        }
        return {
            id: slugify(nome),
            d12,
            nome,
            efeito: passivoMatch[1].trim(),
            texto,
        };
    });
}
/** Extrai os 4 estágios de integração de `PARTE III` de `A Alma da Lâmina Cor & Integraçã.md`. */
function parseEstagios(integracaoMd) {
    const parte3 = extractSection(
        integracaoMd,
        /^# PARTE III OS QUATRO ESTÁGIOS DE INTEGRAÇÃO\b/,
        /^# PARTE IV AS CORES E SEUS DONS\b/
    );
    const lines = parte3.split('\n');
    const indices = [];
    for (let i = 0; i < lines.length; i += 1) {
        if (/^## Estágio [IV]+\s+/.test(lines[i])) {
            indices.push(i);
        }
    }
    if (indices.length !== 4) {
        throw new Error(`Esperados 4 estágios de Integração, encontrados ${indices.length}`);
    }
    return indices.map((startIdx, idx) => {
        const nextIdx =
            idx + 1 < indices.length
                ? indices[idx + 1]
                : lines.findIndex(
                      (line, i) => i > startIdx && /^### Tabela Resumo dos Estágios\b/.test(line)
                  );
        const endIdx = nextIdx === -1 ? lines.length : nextIdx;
        const bloco = lines
            .slice(startIdx, endIdx)
            .join('\n')
            .replace(/\n+---\s*$/, '')
            .trim();
        const header = lines[startIdx].replace(/^##\s+/, '').trim();
        const nomeMatch = /^Estágio [IV]+\s+([^\s「]+)/.exec(header);
        if (!nomeMatch) {
            throw new Error(`Cabeçalho de estágio inesperado: ${header}`);
        }
        const nome = nomeMatch[1].trim();
        return {
            id: slugify(nome),
            numero: idx + 1,
            nome,
            titulo: header,
            texto: bloco,
        };
    });
}
/**
 * Monta o catálogo completo de Metais, Cores, Batismo, Integração e Aetherion para o Diário J
 * a partir das 3 fontes canônicas em `plans/docs-sistema/00 - Sistema/`.
 */
export function buildMetaisNichirin({ docs = DOCS } = {}) {
    const metaisMd = readCanonical(docs, METAIS_SOURCES.metais);
    const aetherionMd = readCanonical(docs, METAIS_SOURCES.aetherion);
    const hasIntegracao = existsSync(join(docs, METAIS_SOURCES.integracao));
    const integracaoMd = hasIntegracao ? readCanonical(docs, METAIS_SOURCES.integracao) : '';
    const metais = parseMetais(metaisMd);
    const cores = parseCores(aetherionMd);
    // Batismo: consolidação v3.1 (§4) + ritual completo de forja e Koe (quando Cor & Integração existir).
    const batismoV31 = extractSection(aetherionMd, /^## 4\. Batismo\b/, /^## 5\. Evolução\b/);
    const batismoParteI = hasIntegracao
        ? extractSection(
              integracaoMd,
              /^# PARTE I O BATISMO: A FORJA COMO RITUAL\b/,
              /^#### PARTE II O IMPRINTING\b/
          )
              .replace(/\n+---\s*$/, '')
              .trim()
        : '';
    const batismo = {
        id: 'batismo',
        titulo: 'Batismo de Forja e Memória',
        texto: batismoParteI ? `${batismoV31}\n\n---\n\n${batismoParteI}` : batismoV31,
    };
    const evolucaoV31 = extractSection(
        aetherionMd,
        /^## 5\. Evolução da Alma\b/,
        /^## 6\. Regras gerais\b/
    );
    const estagios = hasIntegracao
        ? parseEstagios(integracaoMd)
        : [
              { id: 'dualidade', numero: 1, nome: 'Dualidade', titulo: 'Estágio I Dualidade', texto: evolucaoV31 },
              { id: 'simbiose', numero: 2, nome: 'Simbiose', titulo: 'Estágio II Simbiose', texto: evolucaoV31 },
              { id: 'unificacao', numero: 3, nome: 'Unificação', titulo: 'Estágio III Unificação', texto: evolucaoV31 },
              { id: 'identidade', numero: 4, nome: 'Identidade', titulo: 'Estágio IV Identidade', texto: evolucaoV31 },
          ];
    const parteII = hasIntegracao
        ? extractSection(
              integracaoMd,
              /^#### PARTE II O IMPRINTING\b/,
              /^# PARTE III OS QUATRO ESTÁGIOS DE INTEGRAÇÃO\b/
          )
              .replace(/\n+---\s*$/, '')
              .trim()
        : '';
    const parteIII = hasIntegracao
        ? extractSection(
              integracaoMd,
              /^# PARTE III OS QUATRO ESTÁGIOS DE INTEGRAÇÃO\b/,
              /^# PARTE IV AS CORES E SEUS DONS\b/
          )
              .replace(/\n+---\s*$/, '')
              .trim()
        : '';
    const parteV = hasIntegracao
        ? extractSection(
              integracaoMd,
              /^# PARTE V A NÉVOA ESPIRITUAL E A RECALIBRAÇÃO\b/,
              /^### PARTE VI NOTAS PARA O MESTRE\b/
          )
              .replace(/\n+---\s*$/, '')
              .trim()
        : '';
    const parteVI = hasIntegracao
        ? extractSection(
              integracaoMd,
              /^### PARTE VI NOTAS PARA O MESTRE\b/,
              /^# TABELA DE REFERÊNCIA RÁPIDA CORES\b/
          )
              .replace(/\n+---\s*$/, '')
              .trim()
        : '';
    const secoesIntegracao = [
        {
            id: 'forja-escolha-e-nucleo',
            titulo: 'Forja, Escolha do Metal e Núcleo de Liga',
            texto: metaisMd,
        },
        ...(parteII ? [{ id: 'imprinting-e-jinzen', titulo: 'O Imprinting e o Jinzen', texto: parteII }] : []),
        {
            id: 'evolucao-da-alma',
            titulo: 'Evolução da Alma (níveis 1 a 20)',
            texto: parteIII ? `${evolucaoV31}\n\n---\n\n${parteIII}` : evolucaoV31,
        },
        ...(parteV ? [{ id: 'nevoa-espiritual', titulo: 'A Névoa Espiritual e a Recalibração', texto: parteV }] : []),
        ...(parteVI ? [{ id: 'notas-para-o-mestre', titulo: 'Notas para o Mestre', texto: parteVI }] : []),
    ];
    const integracao = {
        id: 'integracao',
        titulo: 'Integração, Forja, Jinzen e Névoa Espiritual',
        estagios,
        secoes: secoesIntegracao,
        texto: secoesIntegracao.map((secao) => secao.texto).join('\n\n---\n\n'),
    };
    // Aetherion: introdução + §1 Liga + §2 A Cor + §6 Regras gerais + §7 Aplicação rápida + §8 Validação.
    const aetherionIntro = extractSection(
        aetherionMd,
        /^# A Alma da Lâmina Aetherion e as 12 Cores\b/,
        /^## 1\. Aetherion\b/
    );
    const aetherionLiga = extractSection(
        aetherionMd,
        /^## 1\. Aetherion\b/,
        /^## 3\. As 12 Cores\b/
    );
    const aetherionRegras = extractSection(aetherionMd, /^## 6\. Regras gerais\b/, null);
    const aetherion = {
        id: 'aetherion',
        titulo: 'Aetherion — Liga Universal de Convergência',
        texto: [aetherionIntro, aetherionLiga, aetherionRegras].join('\n\n'),
    };
    return {
        id: METAIS_ID,
        fontes: [
            `plans/docs-sistema/${METAIS_SOURCES.metais}`,
            `plans/docs-sistema/${METAIS_SOURCES.aetherion}`,
            `plans/docs-sistema/${METAIS_SOURCES.integracao}`,
        ],
        metais,
        cores,
        batismo,
        integracao,
        aetherion,
    };
}
/**
 * Catálogo do jogador: metais e cores já sem os trechos do Mestre. Batismo, Integração e Aetherion ficam só no do
 * Mestre: as páginas inteiras são material dele e o J nunca as mostra ao jogador.
 */
export function buildMetaisDoJogador(options) {
    const { id, metais, cores } = buildMetaisNichirin(options);
    return { id, metais: metais.map(entradaDoJogador), cores: cores.map(entradaDoJogador) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const catalog = buildMetaisNichirin();
    writeFileSync(METAIS_OUT, JSON.stringify(buildMetaisDoJogador(), null, 2) + '\n', 'utf8');
    console.log(
        `Catálogo ${METAIS_ID}: ${catalog.metais.length} metais, ${catalog.cores.length} cores gerados em ${METAIS_OUT} (jogador).`
    );
}
