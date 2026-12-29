#!/usr/bin/env node

/**
 * Confere as ações (action.keys) e os dados por nível das Formas de Respiração contra as fontes
 * plans/docs-sistema/03 - Respirações/*.md. Sem flags, só lista. Uso:
 *
 *   node tools/check-form-actions.mjs                 contagem por Respiração (as 43)
 *   node tools/check-form-actions.mjs --patch         só as 7 do patch; sai com código 1 se houver pendência
 *   node tools/check-form-actions.mjs --patch --detalhe   lista as linhas fora de OK
 *   node tools/check-form-actions.mjs --write         preenche só as ações vazias que a fonte define (PREENCHER)
 *
 * --write nunca troca ação já preenchida (DIVERGE) nem dano: essas mudanças são decisão revisada à mão.
 * O arquivo é regravado só se reformatar o JSON reproduz exatamente o original (CRLF, 4 espaços).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import {
    ARQUIVO_CATALOGO,
    CHAVES_PATCH,
    carregarFontes,
    compararRespiracao,
    resumir,
    serializarCatalogo,
} from './lib/form-sources.mjs';
const args = new Set(process.argv.slice(2));
const soPatch = args.has('--patch');
const detalhe = args.has('--detalhe');
const gravar = args.has('--write');
const todas = args.has('--todas');
/** Formas que executam pelo Item (module/catalogs/rotas-item.json): a divergência do catálogo não é de execução. */
const ROTAS = new Set(JSON.parse(readFileSync(new URL('../module/catalogs/rotas-item.json', import.meta.url), 'utf8')).rotas);
/**
 * Divergências conhecidas do catálogo x markdown nas Respirações com lista no catálogo (37). Chave: `id` (ação) ou
 * `id#nível` (dano). Cada uma é pendência registrada com a Forma e o título da fonte. `--todas` reprova divergência fora
 * desta lista e também exceção que já não diverge (remover quando corrigida). Gerada em 2026-12-28 pela leitura do markdown.
 */
export const EXCECOES_TODAS = Object.freeze({
    agua_10: 'manobra: markdown sem reconhecimento (10º Estilo - O Dragão da Mudança)',
    'aranha_04#2': 'dano: fonte 2d6 x catálogo 1d4 (4º Estilo - Vingança); gatilho/Item pendente',
    'aranha_04#4': 'dano: fonte 2d8 x catálogo 1d4 (4º Estilo - Vingança); gatilho/Item pendente',
    aranha_06: 'manobra: markdown sem reconhecimento (6º Estilo - A Imparável Linha do Destino)',
    'areia_03#2': 'dano: fonte 2d8 x catálogo 2d4 (3º Estilo - Poeira de Hórus); próximo ataque',
    'areia_03#3': 'dano: fonte 4d6 x catálogo 2d4 (3º Estilo - Poeira de Hórus); próximo ataque',
    'areia_03#4': 'dano: fonte 4d8 x catálogo 2d4 (3º Estilo - Poeira de Hórus); próximo ataque',
    'besta_05#2': 'dano: fonte 3d10 x catálogo 2d10 (5ª Presa - Executor Maluco); falha no teste',
    'besta_05#3': 'dano: fonte 5d10 x catálogo 2d10 (5ª Presa - Executor Maluco); falha no teste',
    'besta_05#4': 'dano: fonte 6d10 x catálogo 2d10 (5ª Presa - Executor Maluco); falha no teste',
    besta_09: 'manobra: fonte Única ou Reação (or) x Item Única (9ª Presa - Flexibilidade da Fera)',
    'besta_10#2': 'dano: fonte 2d6 x catálogo 1d6 (10ª Presa - Presas Circulares); próximo ataque',
    'besta_10#3': 'dano: fonte 3d6 x catálogo 1d6 (10ª Presa - Presas Circulares); próximo ataque',
    'besta_10#4': 'dano: fonte 4d6 x catálogo 1d6 (10ª Presa - Presas Circulares); próximo ataque',
    'cerejeira_04#1': 'dano: fonte 2d6 x catálogo 1d6 (4º Estilo - A Maldição do Jardim); falha no teste',
    'cerejeira_04#2': 'dano: fonte 4d6 x catálogo 1d6 (4º Estilo - A Maldição do Jardim); falha no teste',
    'cerejeira_04#3': 'dano: fonte 4d6 x catálogo 1d6 (4º Estilo - A Maldição do Jardim); falha no teste',
    'cerejeira_04#4': 'dano: fonte 6d6 x catálogo 1d6 (4º Estilo - A Maldição do Jardim); falha no teste',
    'cerejeira_05#2': 'dano: fonte 2d4 x catálogo 1d4 (5º Estilo - Baile de Primavera); contra-ataque',
    'cerejeira_05#3': 'dano: fonte 3d4 x catálogo 1d4 (5º Estilo - Baile de Primavera); contra-ataque',
    'cerejeira_05#4': 'dano: fonte 4d4 x catálogo 1d4 (5º Estilo - Baile de Primavera); contra-ataque',
    'cerejeira_07#3': 'dano: fonte 2d6+1d6 x catálogo 2d4 (7º Estilo - Nada Mais Importa!); cura, kind na fila',
    'cerejeira_07#4': 'dano: fonte 2d8+1d8+2d8 x catálogo 2d4 (7º Estilo - Nada Mais Importa!); cura, kind na fila',
    'corvo_09#3': 'dano: fonte 3d8 x catálogo 2d8 (6º Estilo - Vitória Prometida de Yatagarasu); próximo ataque',
    'corvo_09#4': 'dano: fonte 4d8 x catálogo 2d8 (6º Estilo - Vitória Prometida de Yatagarasu); próximo ataque',
    'cristal_02#3': 'dano: fonte 1d6 x catálogo 1d4 (2ª Forma - Esmeraldas Cintilantes); Item sem dado',
    'cristal_02#4': 'dano: fonte 1d6 x catálogo 1d4 (2ª Forma - Esmeraldas Cintilantes); Item sem dado',
    'cristal_05#3': 'dano: fonte 1d6 x catálogo 1d4 (5ª Forma - Ametista Enigmática); próximo ataque',
    'cristal_05#4': 'dano: fonte 2d4 x catálogo 1d4 (5ª Forma - Ametista Enigmática); próximo ataque',
    dragao_01: 'manobra: fonte sem reconhecimento x catálogo Especial (1ª Forma - A Gula de Falcor)',
    'dragao_01#3': 'dano: fonte 1d6 x catálogo 1d4 (1ª Forma - A Gula de Falcor)',
    'dragao_01#4': 'dano: fonte 1d6 x catálogo 1d4 (1ª Forma - A Gula de Falcor)',
    'dragao_04#3': 'dano: fonte 1d6 x catálogo 1d4 (4ª Forma - A Ira de Tiamat); cura, kind na fila',
    'dragao_04#4': 'dano: fonte 1d6 x catálogo 1d4 (4ª Forma - A Ira de Tiamat); cura, kind na fila',
    'dragao_08#3': 'dano: fonte 5d8 x catálogo 1d20 + FOR (8ª Forma - O Brilho do Último Dia); primeiro golpe',
    'dragao_08#4': 'dano: fonte 7d8 x catálogo 1d20 + FOR (8ª Forma - O Brilho do Último Dia); primeiro golpe',
    grama_07: 'manobra: fonte Especial x catálogo Especial+Única (or) (7º Estilo - Terra Devastada)',
    'lobo_04#2': 'dano: fonte 1d6 x catálogo 1d4 (9. 4ª Forma - O Canto dos Lobos); Item sem dado',
    'lobo_04#3': 'dano: fonte 1d8 x catálogo 1d4 (9. 4ª Forma - O Canto dos Lobos); Item sem dado',
    'lobo_04#4': 'dano: fonte 1d10 x catálogo 1d4 (9. 4ª Forma - O Canto dos Lobos); Item sem dado',
    'lua_03#1': 'dano: fonte 3d10 x catálogo CAR|SAB (3ª Forma - Lua Repugnante); fonte não separa atributo',
    'lua_03#2': 'dano: fonte 4d10 x catálogo CAR|SAB (3ª Forma - Lua Repugnante); fonte não separa atributo',
    'lua_03#3': 'dano: fonte 5d10 x catálogo CAR|SAB (3ª Forma - Lua Repugnante); fonte não separa atributo',
    'lua_03#4': 'dano: fonte 6d10 x catálogo CAR|SAB (3ª Forma - Lua Repugnante); fonte não separa atributo',
    lua_15: 'manobra: fonte sem reconhecimento x Item (15ª Forma - Sacrifício do Duque da Lua)',
    'madeira_01#2': 'dano: fonte 1d6 x catálogo 1d4 (1ª Forma - Energia da Natureza); Item sem dado',
    'madeira_01#3': 'dano: fonte 2d4 x catálogo 1d4 (1ª Forma - Energia da Natureza); Item sem dado',
    'madeira_01#4': 'dano: fonte 2d6 x catálogo 1d4 (1ª Forma - Energia da Natureza); Item sem dado',
    raposa_05: 'manobra: fonte sem reconhecimento x catálogo Única (4ª Forma - Cauda Lunar)',
    sol_05: 'manobra: catálogo vazio; fonte e Item sem reconhecimento (5ª Forma - Carruagem de Fogo)',
    sol_13: 'manobra: catálogo vazio; fonte sem reconhecimento (13ª Forma - A Valsa Completa)',
    'sombras_05#3': 'dano: fonte 2d4+1d6 x catálogo 1d4 + DEX (5ª Forma - Troca Mortal); ataque múltiplo',
    'sombras_05#4': 'dano: fonte 2d6+1d6 x catálogo 1d4 + DEX (5ª Forma - Troca Mortal); ataque múltiplo',
    sonhos_03: 'manobra: fonte Ataque (or) sem reconhecimento x catálogo Ataque (2º Estilo - Ilusão de Ótica)',
    trovao_07: 'manobra: fonte sem reconhecimento x catálogo Completa+Especial+Única (7º Estilo - Deus do Trovão Flamejante)',
    'veneno_08#2': 'dano: fonte 6d10+3d8 x catálogo 3d10 (7ª Forma - Presas do Sofrimento); dois dados',
    'veneno_08#3': 'dano: fonte 8d10+6d6 x catálogo 3d10 (7ª Forma - Presas do Sofrimento); dois dados',
    'veneno_08#4': 'dano: fonte 12d12+8d8 x catálogo 3d10 (7ª Forma - Presas do Sofrimento); dois dados',
    vento_05: 'manobra: fonte Única ou Reação (or) x Item Única (4º Estilo - Tempestade Crescente de Poeira)',
    'vento_08#3': 'dano: fonte 3d6 x catálogo 2d6 (7º Estilo - Ventania: Rajadas Repentinas); rajadas',
    'vento_08#4': 'dano: fonte 3d6 x catálogo 2d6 (7º Estilo - Ventania: Rajadas Repentinas); rajadas',
    vento_10: 'manobra: fonte Completa x catálogo Especial+Completa (and) (9º Estilo - Tufão Idaten)',
});
const textoOriginal = readFileSync(ARQUIVO_CATALOGO, 'utf8');
const catalogo = JSON.parse(textoOriginal);
const reformatado = (obj) =>
    serializarCatalogo(obj) + (textoOriginal.endsWith('\r\n') ? '\r\n' : '');
const reformatoFiel = reformatado(catalogo) === textoOriginal; // antes de qualquer alteração em memória
const chaves = Object.keys(catalogo.forms);
const alvo = soPatch ? chaves.filter((c) => CHAVES_PATCH.includes(c)) : chaves;
const fontes = carregarFontes(alvo);
const totais = {
    PREENCHER: 0,
    DIVERGE: 0,
    SEM_FONTE: 0,
    FONTE_DESCONHECIDA: 0,
    OK: 0,
    danoDivergente: 0,
    danoAmbiguo: 0,
};
const preenchidos = [];
/** Divergências do `--todas`: `id` (ação) ou `id#nível` (dano). Comparadas com EXCECOES_TODAS no fim. */
const divergencias = new Set();
let semFonteDeArquivo = [];
for (const chave of alvo) {
    const secoes = fontes.get(chave);
    if (!secoes) {
        semFonteDeArquivo.push(chave);
        continue;
    }
    const linhas = compararRespiracao(chave, catalogo.forms[chave], secoes);
    if (todas)
        for (const l of linhas) {
            if (ROTAS.has(l.id)) continue;
            if (['DIVERGE', 'FONTE_DESCONHECIDA', 'PREENCHER'].includes(l.estado)) divergencias.add(l.id);
            for (const n of l.dano.niveis) if (n.estado === 'DIVERGE') divergencias.add(`${l.id}#${n.nivel}`);
        }
    const r = resumir(linhas);
    for (const k of Object.keys(totais)) totais[k] += r[k] ?? 0;
    const pendentes = linhas.filter((l) => l.estado !== 'OK' || l.dano.estado !== 'OK');
    console.log(
        `${chave.padEnd(9)} formas ${String(r.total).padStart(2)} | OK ${String(r.OK).padStart(2)} | PREENCHER ${String(r.PREENCHER).padStart(2)} | DIVERGE ${r.DIVERGE} | sem fonte ${r.SEM_FONTE} | dano: ${r.danoDivergente} divergente, ${r.danoAmbiguo} a revisar`
    );
    if (detalhe) {
        for (const l of pendentes) {
            const cat = l.catalogo.keys.length
                ? `${l.catalogo.label} [${l.catalogo.keys.join(',')}]`
                : 'vazio';
            const src = l.fonte
                ? `${l.fonte.manobra?.label ?? '?'} [${(l.fonte.manobra?.keys ?? []).join(',')}] <- "${l.fonte.titulo}"`
                : '-';
            console.log(
                `    ${l.id.padEnd(12)} ${l.estado.padEnd(18)} catálogo: ${cat} | fonte: ${src}`
            );
            if (l.dano.estado !== 'OK') {
                for (const n of l.dano.niveis.filter(
                    (x) => x.estado !== 'OK' && x.estado !== 'SEM_FONTE'
                ))
                    console.log(
                        `        dano nível ${n.nivel} ${n.estado}: catálogo "${n.catalogo}" | fonte ${JSON.stringify(n.fonte)}`
                    );
            }
        }
    }
    if (gravar) {
        for (const l of linhas.filter((x) => x.estado === 'PREENCHER')) {
            const forma = catalogo.forms[chave].find((f) => f.id === l.id);
            forma.action = {
                label: l.fonte.manobra.label,
                mode: l.fonte.manobra.mode,
                keys: l.fonte.manobra.keys,
            };
            preenchidos.push(
                `${l.id} → ${l.fonte.manobra.label} [${l.fonte.manobra.keys.join(',')}]`
            );
        }
    }
}
if (semFonteDeArquivo.length)
    console.log(
        `Sem arquivo de fonte (fora do escopo desta conferência): ${semFonteDeArquivo.join(', ')}`
    );
console.log(
    `Total${soPatch ? ' (patch)' : ''}: OK ${totais.OK} | PREENCHER ${totais.PREENCHER} | DIVERGE ${totais.DIVERGE} | sem fonte ${totais.SEM_FONTE} | fonte desconhecida ${totais.FONTE_DESCONHECIDA} | dano divergente ${totais.danoDivergente} | dano a revisar ${totais.danoAmbiguo}`
);
if (gravar) {
    if (!reformatoFiel) {
        console.error(
            'Reformatar o catálogo não reproduz o arquivo original: a escrita foi recusada para não gerar diff grande.'
        );
        process.exitCode = 2;
    } else if (preenchidos.length) {
        writeFileSync(ARQUIVO_CATALOGO, reformatado(catalogo));
        console.log(`Gravado: ${preenchidos.length} ação(ões) preenchidas:`);
        for (const p of preenchidos) console.log(`  ${p}`);
    } else console.log('Nada a preencher.');
}
// Gate --todas: toda divergência das 37 listas tem exceção escrita à mão, e nenhuma exceção sobra (corrigida = apagar).
if (todas) {
    const naoListadas = [...divergencias].filter((k) => !(k in EXCECOES_TODAS));
    const dispensadas = Object.keys(EXCECOES_TODAS).filter((k) => ROTAS.has(k.split('#')[0]));
    console.log(`Rotas (execução pelo Item): ${dispensadas.length} exceções dispensadas`);
    const obsoletas = Object.keys(EXCECOES_TODAS).filter((k) => !divergencias.has(k) && !ROTAS.has(k.split('#')[0]));
    console.log(
        `Gate --todas: ${divergencias.size} divergências | sem exceção ${naoListadas.length} | exceção obsoleta ${obsoletas.length}`
    );
    for (const k of naoListadas) console.log(`  sem exceção: ${k}`);
    for (const k of obsoletas) console.log(`  exceção obsoleta (já não diverge): ${k}`);
    if (naoListadas.length || obsoletas.length) process.exitCode = 1;
}
// Gate: ação vazia que a fonte define, ação divergente, fonte desconhecida ou dano divergente. Dano a revisar não reprova.
if (
    soPatch &&
    (totais.PREENCHER || totais.DIVERGE || totais.FONTE_DESCONHECIDA || totais.danoDivergente)
)
    process.exitCode = 1;
