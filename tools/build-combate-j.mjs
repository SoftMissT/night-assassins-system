import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export const RITO_SOURCE = 'plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md';
export const WEAPONS_SOURCE = 'module/catalogs/weapons.json';
export const RITO_OUT = 'module/catalogs/rito-patente.json';

function stripFrontmatter(md) {
    const norm = md.replace(/\r\n/g, '\n');
    if (!norm.startsWith('---\n')) return norm;
    const end = norm.indexOf('\n---\n', 4);
    return end === -1 ? norm : norm.slice(end + 5).replace(/^\n+/, '');
}

function splitSections(body) {
    const lines = body.split('\n');
    const sections = [];
    let current = { heading: '', lines: [] };
    for (const line of lines) {
        if (/^##\s+/.test(line)) {
            sections.push({
                heading: current.heading,
                text: current.lines.join('\n').trim(),
            });
            current = { heading: line.replace(/^##\s+/, '').trim(), lines: [line] };
        } else {
            current.lines.push(line);
        }
    }
    sections.push({
        heading: current.heading,
        text: current.lines.join('\n').trim(),
    });
    return sections;
}

function hitLabel(hitAttrs = []) {
    if (!Array.isArray(hitAttrs) || !hitAttrs.length) return 'FOR ou DEX';
    return hitAttrs.map((a) => String(a).toUpperCase()).join(' ou ');
}

export function buildRitoPatente(rootDir = ROOT) {
    const rawMd = readFileSync(path.join(rootDir, RITO_SOURCE), 'utf8');
    const body = stripFrontmatter(rawMd);
    const sections = splitSections(body);

    const byPrefix = (prefix) => sections.find((s) => s.heading.startsWith(prefix))?.text ?? '';
    const intro = sections[0]?.text ?? '';

    const regras = [
        intro,
        byPrefix('1. Preparação'),
        byPrefix('2. Ordem e ações'),
        byPrefix('3. Como ganhar Marcas Técnicas'),
        byPrefix('6. Vitória, empate e segurança'),
        byPrefix('7. Exemplo rápido'),
        byPrefix('Cartão rápido do Mestre'),
    ]
        .filter(Boolean)
        .join('\n\n');

    const manobrasRespiracoes = [
        byPrefix('4. Manobras técnicas, sem Fôlego'),
        byPrefix('5. Respirações no duelo'),
    ]
        .filter(Boolean)
        .join('\n\n');

    const weaponsJson = JSON.parse(readFileSync(path.join(rootDir, WEAPONS_SOURCE), 'utf8'));
    const weapons = Array.isArray(weaponsJson.weapons) ? weaponsJson.weapons : [];
    const armasTreino = weapons.map((w) => ({
        id: `${w.id}-treino`,
        originalId: w.id,
        nome: `${w.name} (Treino)`,
        categoria: w.category ?? '',
        acerto: hitLabel(w.hitAttrs),
        alcance: w.range ?? '',
        requisito: w.requirement ?? '',
    }));

    const prep = byPrefix('1. Preparação');
    const tableRows = armasTreino
        .map(
            (a) =>
                `| ${a.nome} | ${a.categoria || '—'} | ${a.acerto} | ${a.alcance || '—'} | ${a.requisito || '—'} |`
        )
        .join('\n');

    const armasTexto = [
        '## Armas de Treino (Madeira / Acolchoadas)',
        '',
        'No sistema, cada uma das **49 armas** do compêndio possui uma versão `(Treino)` (`training: true`). Ao atacar com uma arma de treino:',
        '',
        '- Rola apenas o **acerto** (`1d20 + atributo`, mantendo proficiência, alcance e crítico);',
        '- O **dano normal da arma não é rolado** — o card exibe **"Arma de treino: sem dano"**;',
        '- O card traz os botões **"Marca Técnica"** (placar `0/3`, máximo 3) e **"Zerar Rito (Mestre)"**;',
        '- Marcas Técnicas **nunca** alteram PDV, PDR ou atributos da ficha.',
        '',
        prep,
        '',
        `### Catálogo de Armas de Treino (${armasTreino.length} armas)`,
        '',
        '| Arma | Categoria | Acerto | Alcance | Requisito |',
        '| --- | --- | --- | --- | --- |',
        tableRows,
    ]
        .filter((v) => v !== undefined)
        .join('\n');

    return {
        id: 'rito-patente',
        titulo: 'Rito da Patente e Armas de Treino',
        fonte: RITO_SOURCE,
        regras: {
            id: 'rito-regras',
            titulo: 'Rito da Patente',
            texto: regras,
        },
        manobrasRespiracoes: {
            id: 'manobras-respiracoes',
            titulo: 'Manobras e Respirações',
            texto: manobrasRespiracoes,
        },
        armasTreino: {
            id: 'armas-treino',
            titulo: 'Armas de Treino',
            total: armasTreino.length,
            armas: armasTreino,
            texto: armasTexto,
        },
    };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const data = buildRitoPatente(ROOT);
    const outPath = path.join(ROOT, RITO_OUT);
    writeFileSync(outPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    console.log(
        `Rito da Patente gravado em ${RITO_OUT}: ${data.armasTreino.total} armas de treino.`
    );
}
