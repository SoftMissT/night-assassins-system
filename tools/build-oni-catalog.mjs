#!/usr/bin/env node

/**
 * Gera module/catalogs/oni-progression.json a partir de plans/docs-sistema/11 - Onis e Kekkijutsu.
 *
 * Ferramenta de manutenção, não roda no Foundry. O texto vai do markdown para o JSON sem reescrita:
 * crases saem, marcadores de lista viram "• ", blocos de navegação (linhas "> 📂") saem e os campos
 * "**Custo:**", "**Ação:**" e "**Duração:**" viram campos separados. Nenhum número é criado aqui: o que é
 * número (PDK de custo, dado de dano desarmado, graus) vem do próprio texto da fonte.
 *
 * Uso: node tools/build-oni-catalog.mjs
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const DOCS_DIR = fileURLToPath(
    new URL('../plans/docs-sistema/11 - Onis e Kekkijutsu/', import.meta.url)
);
export const OUTPUT_FILE = fileURLToPath(
    new URL('../module/catalogs/oni-progression.json', import.meta.url)
);
/** Nome do arquivo em `Origens/` (sem .md) → id de ONI_ORIGINS. */
export const ORIGIN_IDS = Object.freeze({
    'Passado Triste': 'passado_triste',
    'Personalidade Maligna': 'personalidade_maligna',
    'Rastreador de Sangue': 'rastreador_de_sangue',
    'Gênio do Mal': 'genio_do_mal',
    'Adepto das Trevas': 'adepto_das_trevas',
    'Exterminador Corrompido': 'exterminador_corrompido',
    Comum: 'oni_comum',
    'Corte Pálida': 'corte_palida',
    'Maré Negra': 'mare_negra',
    'Raiz Podre': 'raiz_podre',
    'Realidade Distorcida': 'realidade_distorcida',
    'Tela do Submundo': 'tela_do_submundo',
    'Oni de Outras Terras': 'outras_terras',
    Transfigurado: 'transfigurado',
    'Eco Eterno': 'eco_eterno',
    'Espírito Ceifador': 'espirito_ceifador',
    'Chama Negra': 'chama_negra',
    'Vampiro de Linhagem': 'vampiro_de_linhagem',
    'Monarca Demoníaco': 'monarca_demoniaco',
    'Demônio de Linhagem Infernal': 'linhagem_infernal',
});
/** Nome da Especialização na fonte "Progressão 1-20" → id de ONI_SPECIALIZATIONS. */
export const SPECIALIZATION_IDS = Object.freeze({
    Titan: 'tita',
    Tóxico: 'toxico',
    'Mestre da Recuperação': 'mestre_da_recuperacao',
    'Artista Marcial': 'artista_marcial',
    'Espadachim Profano': 'espadachim_profano',
    'Nobre de Sangue': 'nobre_de_sangue',
    'Tecelão de Sangue': 'tecelao_de_sangue',
    'Caçador Noturno': 'cacador_noturno',
    Marionetista: 'marionetista',
    'Soberano Demoníaco': 'soberano_demoniaco',
});
/** Texto de fonte para o catálogo: sem crases, marcadores "• ", sem linhas de navegação do Obsidian. */
export function cleanText(text) {
    const out = [];
    for (const raw of String(text ?? '')
        .replace(/\r\n?/g, '\n')
        .split('\n')) {
        if (/^>\s*📂/.test(raw)) continue;
        if (/^\s*```/.test(raw)) continue; // cercas de bloco de código: o conteúdo entre elas fica
        out.push(
            raw
                .replace(/`/g, '')
                .replace(/^(\s*)#{1,6}\s+/, '$1### ') // títulos internos viram o único nível que effectHtml trata
                .replace(/^(\s*)[-*]\s+/, '$1• ')
                .replace(/\s+$/, '')
        );
    }
    // Régua final de seção (`---` antes do próximo título) não é conteúdo.
    while (out.length && (/^\s*$/.test(out.at(-1)) || /^-{3,}$/.test(out.at(-1).trim()))) out.pop();
    return out
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
/** Seções `## Título` de um markdown (ignora `###` e níveis acima). */
function splitH2(lines) {
    const sections = [];
    let current = null;
    for (const line of lines) {
        const m = line.match(/^##\s+(.+?)\s*$/);
        if (m) {
            current = {
                heading: m[1],
                lines: [],
            };
            sections.push(current);
        } else if (current) {
            current.lines.push(line);
        }
    }
    return sections;
}
/** Campos `**Rótulo:** valor` no começo de uma seção; o que sobra é texto. */
function splitFields(lines) {
    const fields = {};
    let i = 0;
    while (i < lines.length) {
        const line = lines[i].trim();
        if (!line) {
            i++;
            continue;
        }
        const m = line.match(/^\*\*([^*:]+):\*\*\s*(.*)$/);
        if (!m) break;
        fields[m[1].trim()] = m[2].trim();
        i++;
    }
    return {
        fields,
        rest: lines.slice(i),
    };
}
/** Uma Origem de Oni: Passiva e Habilidade 1 (custo, ação, duração e texto). */
export function parseOriginFile(md) {
    const sections = splitH2(md.split('\n'));
    const passive = sections.find((s) => /^Passiva\s+/.test(s.heading));
    const ability = sections.find((s) => /^Habilidade 1\s+/.test(s.heading));
    if (!passive || !ability) throw new Error('Origem sem Passiva ou Habilidade 1');
    const { fields, rest } = splitFields(ability.lines);
    const cost = fields['Custo'] ?? null;
    const costMatch = cost ? cost.match(/^(\d+)\s*PDK$/) : null;
    return {
        passive: {
            name: passive.heading.replace(/^Passiva\s+/, '').trim(),
            text: cleanText(passive.lines.join('\n')),
        },
        ability: {
            name: ability.heading.replace(/^Habilidade 1\s+/, '').trim(),
            cost: cost ? cleanText(cost) : null,
            costPdk: costMatch ? Number(costMatch[1]) : null,
            action: fields['Ação'] ? cleanText(fields['Ação']) : null,
            duration: fields['Duração'] ? cleanText(fields['Duração']) : null,
            fields: Object.fromEntries(
                Object.entries(fields)
                    .filter(([k]) => !['Custo', 'Ação', 'Duração'].includes(k))
                    .map(([k, v]) => [k, cleanText(v)])
            ),
            text: cleanText(rest.join('\n')),
        },
    };
}
/**
 * Progressão 1–20: `# Nível N Título`, `## Ganhos` (lista) e uma seção por mecânica do nível.
 * Devolve também `raw` nas mecânicas, para a extração de dados (dano desarmado).
 */
export function parseProgression(md) {
    const levels = [];
    let level = null;
    let section = null;
    for (const line of md.split('\n')) {
        const lv = line.match(/^#\s+Nível\s+(\d+)\s+(.+?)\s*$/);
        if (lv) {
            level = {
                level: Number(lv[1]),
                title: lv[2],
                gainLines: [],
                features: [],
            };
            levels.push(level);
            section = null;
            continue;
        }
        if (/^#\s/.test(line)) {
            level = null;
            section = null;
            continue;
        }
        if (!level) continue;
        const h = line.match(/^##\s+(.+?)\s*$/);
        if (h) {
            section = {
                name: h[1],
                lines: [],
            };
            if (h[1] === 'Ganhos') level.gainLines = section.lines;
            else level.features.push(section);
            continue;
        }
        if (section) section.lines.push(line);
    }
    return levels.map((lv) => ({
        level: lv.level,
        title: lv.title,
        gains: lv.gainLines
            .filter((l) => /^\s*[-*]\s+/.test(l))
            .map((l) => cleanText(l.replace(/^\s*[-*]\s+/, ''))),
        features: lv.features.map((f) => ({
            name: f.name,
            text: cleanText(f.lines.join('\n')),
            raw: f.lines.join('\n'),
        })),
    }));
}
/** Dano desarmado por nível: "Ataques Desarmados" e "Dano Desarmado …" (luta com FOR, garras com DEX). */
export function parseUnarmed(progression) {
    const rows = [];
    for (const lv of progression) {
        for (const f of lv.features) {
            if (!/Desarmad/.test(f.name)) continue;
            const luta = f.raw.match(/Ataques marciais de luta:\s*`([^`]+)`/);
            const garras = f.raw.match(/Arranhões[^:]*:\s*`([^`]+)`/);
            if (!luta || !garras) continue;
            rows.push({
                level: lv.level,
                feature: f.name,
                luta: luta[1].trim(),
                garras: garras[1].trim(),
            });
        }
    }
    return rows;
}
/** Tabelas `| Nível | Rank | Ganho |` por Especialização, com a função e os atributos principais. */
export function parseSpecializations(md) {
    const specs = [];
    let spec = null;
    let subsection = null;
    for (const line of md.split('\n')) {
        const h1 = line.match(/^#\s+(\d+)\.\s+(.+?)\s*$/);
        if (h1) {
            spec = {
                order: Number(h1[1]),
                name: h1[2],
                id: SPECIALIZATION_IDS[h1[2]] ?? null,
                functionLines: [],
                attributesLines: [],
                grades: [],
            };
            specs.push(spec);
            subsection = null;
            continue;
        }
        if (!spec) continue;
        const h2 = line.match(/^##\s+(.+?)\s*$/);
        if (h2) {
            subsection = h2[1];
            continue;
        }
        if (line.startsWith('|')) {
            const cells = line
                .replace(/^\||\|\s*$/g, '')
                .split('|')
                .map((c) => c.trim());
            if (!/^\d+$/.test(cells[0] ?? '')) continue;
            const ganho = cells[2] ?? '';
            const m = ganho.match(/^\*\*([^*]+?):\*\*\s*(.*)$/);
            spec.grades.push({
                level: Number(cells[0]),
                rank: cells[1],
                name: m ? m[1].trim() : '',
                text: cleanText(m ? m[2] : ganho),
            });
            continue;
        }
        if (!line.trim() || /^-{3,}\s*$/.test(line.trim())) continue;
        if (subsection === 'Função') spec.functionLines.push(line);
        if (subsection === 'Atributos principais') spec.attributesLines.push(line);
    }
    for (const spec of specs) {
        spec.function = cleanText(spec.functionLines.join('\n'));
        spec.attributes = cleanText(spec.attributesLines.join('\n'));
        delete spec.functionLines;
        delete spec.attributesLines;
    }
    return specs;
}
/**
 * Metamorfose (Julgamento do Sangue): seções numeradas `# N.` ou `## N.` (1 a 12) com o texto inteiro, para a
 * referência da ficha. Subseções `N.M` ficam dentro do texto da seção.
 */
export function parseMetamorphosis(md) {
    const sections = [];
    let current = null;
    for (const line of md.split('\n')) {
        const m = line.match(/^#{1,2}\s+(\d+)\.\s+(.+?)\s*$/);
        if (m) {
            current = {
                number: Number(m[1]),
                title: m[2],
                lines: [],
            };
            sections.push(current);
            continue;
        }
        if (current) current.lines.push(line);
    }
    return sections
        .filter((s) => s.number >= 1 && s.number <= 12)
        .map((s) => ({
            number: s.number,
            title: s.title,
            text: cleanText(s.lines.join('\n')),
        }));
}
/** Monta o catálogo inteiro a partir da pasta de fontes. Não escreve nada. */
export function buildOniCatalog(docsDir = DOCS_DIR) {
    const origins = {};
    for (const [file, id] of Object.entries(ORIGIN_IDS)) {
        const md = readFileSync(join(docsDir, 'Origens', `${file}.md`), 'utf8');
        const title = md.match(/^#\s+\d+\.\s*(.+?)\s*$/m);
        if (!title) throw new Error(`Origem sem título numerado: ${file}`);
        origins[id] = {
            name: title[1],
            ...parseOriginFile(md),
        };
    }
    const progression = parseProgression(
        readFileSync(join(docsDir, 'Progressão dos Onis 1-20 calculo real.md'), 'utf8')
    );
    const specializations = parseSpecializations(
        readFileSync(join(docsDir, 'Especializações de Onis Progressão 1-20.md'), 'utf8')
    );
    const metamorphosis = parseMetamorphosis(
        readFileSync(join(docsDir, 'Metamorfose_Julgamento_do_Sangue_Night_Assassins.md'), 'utf8')
    );
    return {
        source: 'plans/docs-sistema/11 - Onis e Kekkijutsu',
        metamorphosis,
        origins,
        milestones: progression.map((lv) => ({
            level: lv.level,
            title: lv.title,
            gains: lv.gains,
            features: lv.features.map(({ name, text }) => ({
                name,
                text,
            })),
        })),
        unarmed: parseUnarmed(progression),
        specializations,
    };
}

function main() {
    if (!existsSync(DOCS_DIR)) {
        console.error(`Fonte ausente: ${DOCS_DIR}`);
        process.exit(1);
    }
    const catalog = buildOniCatalog(DOCS_DIR);
    writeFileSync(OUTPUT_FILE, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
    const grades = catalog.specializations.reduce((n, s) => n + s.grades.length, 0);
    console.log(
        `oni-progression.json: ${Object.keys(catalog.origins).length} origens, ` +
            `${catalog.milestones.length} níveis, ${catalog.unarmed.length} linhas de desarmado, ` +
            `${grades} graus.`
    );
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
