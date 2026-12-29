/**
 * Fonte das regras: plans/docs-sistema/ (fora do Git). Os testes que leem a fonte usam sourceOpts(): com a fonte
 * completa rodam com as mesmas asserções; com ela ausente ou incompleta pulam, com o motivo listando o que falta.
 *
 * As sentinelas são o que a suíte lê da fonte. As constantes vêm dos próprios geradores (tools/lib/*.mjs e
 * tools/build-*.mjs), para não haver uma segunda lista que envelhece. Quando um teste passar a ler um arquivo novo
 * da fonte, esse arquivo entra aqui.
 */
import { after } from 'node:test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORIGIN_IDS } from '../../tools/build-oni-catalog.mjs';
import { NEFILIM_SOURCE } from '../../tools/build-ascensao-nefilim.mjs';
import { BATCH_ALL } from '../../tools/lib/formas.mjs';
import {
    LIVRO_BASE_CHAPTERS,
    LIVRO_MESTRE_FILES,
    RESPIRACOES_FOLDER,
} from '../../tools/lib/livros.mjs';
export const DOCS_ROOT = fileURLToPath(new URL('../../plans/docs-sistema/', import.meta.url));
export const RESPIRACOES_ESPERADAS = 43;
const ONI = '11 - Onis e Kekkijutsu';
/** Arquivos e pastas que a suíte lê. Caminhos relativos a DOCS_ROOT. */
const SENTINELAS = Object.freeze({
    livroBase: LIVRO_BASE_CHAPTERS,
    livroMestre: LIVRO_MESTRE_FILES.map((e) => e.path),
    origensOni: [
        ...Object.keys(ORIGIN_IDS).map((nome) => `${ONI}/Origens/${nome}.md`),
        // build-oni-catalog.mjs lê estes três direto da pasta de Onis:
        `${ONI}/Progressão dos Onis 1-20 calculo real.md`,
        `${ONI}/Especializações de Onis Progressão 1-20.md`,
        `${ONI}/Metamorfose_Julgamento_do_Sangue_Night_Assassins.md`,
    ],
    kekkijutsus: [`${ONI}/Kekkijtusus.md`],
    origensRegraBase: ['01 - Regras Base/Origens'],
    habilidadesEspeciais: ['01 - Regras Base/Habilidades Especiais.md'],
    nefilim: [NEFILIM_SOURCE],
});
const nomeCurto = (rel) => rel.split('/').pop();
/** Problemas da fonte: um item por grupo incompleto, com o que falta. Lista vazia = fonte completa. */
export function sourceProblems(root = DOCS_ROOT) {
    const problemas = [];
    const falta = (rel) => !existsSync(join(root, rel));
    const grupo = (nome, itens) => {
        const faltam = itens.filter(falta);
        if (faltam.length)
            problemas.push({
                nome,
                presentes: itens.length - faltam.length,
                esperados: itens.length,
                falta: faltam,
            });
    };
    grupo('Livro Base', SENTINELAS.livroBase);
    grupo('Livro do Mestre', SENTINELAS.livroMestre);
    grupo('Onis (Origens, Progressão, Metamorfose)', SENTINELAS.origensOni);
    grupo('Kekkijutsus', SENTINELAS.kekkijutsus);
    grupo('Origens da Regra Base (pasta 01 - Regras Base/Origens)', SENTINELAS.origensRegraBase);
    grupo('Habilidades Especiais', SENTINELAS.habilidadesEspeciais);
    grupo('Ascensão Nefilim', SENTINELAS.nefilim);
    // As 43 fichas: os nomes do gerador e a contagem da pasta (uma ficha por Respiração).
    const fichasDir = join(root, RESPIRACOES_FOLDER);
    const presentes = existsSync(fichasDir)
        ? readdirSync(fichasDir).filter((f) => f.endsWith('.md'))
        : [];
    const faltamFichas = BATCH_ALL.map((b) => b.file).filter((f) => !presentes.includes(f));
    if (faltamFichas.length || presentes.length !== RESPIRACOES_ESPERADAS) {
        problemas.push({
            nome: 'Fichas de Respiração',
            presentes: presentes.length,
            esperados: RESPIRACOES_ESPERADAS,
            falta: faltamFichas,
        });
    }
    return problemas;
}
const PROBLEMAS = sourceProblems();
export const SOURCE_OK = PROBLEMAS.length === 0;
/** Motivo do skip: o que falta, por grupo, com contagem. Os nomes dos arquivos vão no aviso do fim do arquivo. */
export const SOURCE_SKIP = SOURCE_OK
    ? false
    : `fonte incompleta em plans/docs-sistema: ${PROBLEMAS.map((p) => `${p.nome} ${p.presentes}/${p.esperados}`).join('; ')}`;
let pulados = 0;
/**
 * Opções para test() ou describe() que leem a fonte. Com a fonte completa devolve `extra` intacto; sem ela
 * devolve `{ skip: motivo }` e conta o registro pulado para o aviso final.
 */
export function sourceOpts(extra = {}) {
    if (SOURCE_OK) return extra;
    pulados += 1;
    return {
        ...extra,
        skip: extra.skip || SOURCE_SKIP,
    };
}
// Um aviso por arquivo de teste (cada arquivo roda no próprio processo), com a contagem e os nomes que faltam.
after(() => {
    if (!pulados) return;
    const detalhe = PROBLEMAS.map(
        (p) => `  - ${p.nome}: faltam ${p.falta.map(nomeCurto).join(', ') || '(ver contagem)'}`
    ).join('\n');
    process.stderr.write(
        `[fonte] ${pulados} teste(s)/bloco(s) de fonte pulados. ${SOURCE_SKIP}\n${detalhe}\n`
    );
});
