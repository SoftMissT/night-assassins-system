#!/usr/bin/env node

/**
 * Gera as macros do Mestre no pack "macros-sistema" (src-packs/macros-sistema/*.json), que o build:macro-pack compila.
 *
 * - IDs estáveis: `compendioId('macro', slug)` (16 hex). `_key` = `!macros!<_id>`, como o CLI exige.
 * - Só o GM executa: cada comando começa com `GM_GUARD`, e o ownership padrão é NONE (jogador não vê nem roda).
 * - Os comandos só importam funções que já existem em module/ e chamam essas funções; não reimplementam regra.
 * - O Registro de Erros (registro-de-erros.json) é mantido à mão e não é regravado aqui.
 *
 * Uso: node tools/build-macro-sources.mjs   (buildMacroFiles() é reaproveitado pelos testes sem gravar nada).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compendioId } from './lib/compendio.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT_DIR = join(ROOT, 'src-packs', 'macros-sistema');
/** Primeira linha de toda macro do Mestre: sem GM, o aviso é o único efeito. */
export const GM_GUARD = "if (!game.user.isGM) return ui.notifications.warn('Somente o Mestre.');";
const MODULE = '/systems/night-assassins/module';
const MACRO_ICON_DIR = 'systems/night-assassins/assets/icons/macros';
const macroIcon = (file) => `${MACRO_ICON_DIR}/${file}`;
const pick = `const { pickActor } = await import('${MODULE}/apps/gm-macros.mjs');`;
const pickBoth = `const { pickActor, pickChoice } = await import('${MODULE}/apps/gm-macros.mjs');`;
/** Macros do Mestre. `slug` vira o _id; `lines` é o corpo do comando depois da guarda. */
const MACROS = [
    {
        slug: 'criar-respiracao',
        name: 'Criar Respiração (Mestre)',
        img: macroIcon('na-corrigir-respiracoes_icon.webp'),
        lines: [
            pickBoth,
            `const { BreathingCreator } = await import('${MODULE}/apps/breathing-creator.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Criar Respiração' });",
            'if (!actor) return;',
            "const slot = await pickChoice({ title: 'Criar Respiração', prompt: 'Qual Respiração de ' + actor.name + '?', choices: { primary: 'Primária', secondary: 'Secundária (Usuário de Duas Respirações)' } });",
            'if (!slot) return;',
            "const secondary = slot === 'secondary';",
            "const app = foundry.applications.instances.get('nas-breathing-' + (secondary ? 'secondary-' : '') + actor.id) ?? new BreathingCreator(actor, { secondary });",
            'await app.render({ force: true });',
        ],
    },
    {
        slug: 'cerimonia-do-pacto',
        name: 'Cerimônia do Pacto (Mestre)',
        img: macroIcon('na-oni-blood-gift_icon.webp'),
        lines: [
            pick,
            `const { PactoCeremonyApp } = await import('${MODULE}/apps/pacto-ceremony.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Cerimônia do Pacto' });",
            'if (!actor) return;',
            "const app = foundry.applications.instances.get('nas-pacto-ceremony-' + actor.id) ?? new PactoCeremonyApp(actor);",
            'await app.render({ force: true });',
        ],
    },
    {
        slug: 'pacto-avancar-liberacao',
        name: 'Pacto: Avançar Liberação / Requisitos (Mestre)',
        img: macroIcon('na-usar-kekki_icon.webp'),
        lines: [
            pick,
            `const { advancePactoStage } = await import('${MODULE}/sheets/slayer-sheet.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Pacto: Avançar Liberação' });",
            'if (!actor) return;',
            'await advancePactoStage(actor);',
        ],
    },
    {
        slug: 'descer-de-nivel',
        name: 'Descer de Nível (Mestre)',
        img: macroIcon('na-attribute-level-snapshot_icon.webp'),
        lines: [
            pick,
            `const { levelDown, oniLevelDown } = await import('${MODULE}/apps/level-down.mjs');`,
            "const actor = await pickActor({ types: ['slayer', 'oni'], title: 'Descer de Nível' });",
            'if (!actor) return;',
            "await (actor.type === 'oni' ? oniLevelDown(actor) : levelDown(actor));",
        ],
    },
    {
        slug: 'resetar-ficha',
        name: 'Resetar Ficha (Mestre)',
        img: macroIcon('na-gerenciar-estados-avancados_icon.webp'),
        lines: [
            pick,
            `const { resetCharacter } = await import('${MODULE}/apps/character-reset.mjs');`,
            "const actor = await pickActor({ types: ['slayer', 'oni'], title: 'Resetar Ficha' });",
            'if (!actor) return;',
            "await resetCharacter(actor, actor.type === 'oni' ? 'oni' : 'slayer');",
        ],
    },
    {
        slug: 'enviar-item-dinheiro',
        name: 'Enviar Item/Dinheiro (Mestre)',
        img: macroIcon('na-telefone_icon.webp'),
        lines: [
            pickBoth,
            `const { startItemTrade, startMoneyTrade } = await import('${MODULE}/apps/trade.mjs');`,
            `const { TRADE_ITEM_TYPES } = await import('${MODULE}/core/trade.mjs');`,
            "const kind = await pickChoice({ title: 'Enviar Item/Dinheiro', prompt: 'O que enviar? O destino é escolhido no diálogo do envio.', choices: { item: 'Item (arma ou equipamento)', money: 'Dinheiro' } });",
            'if (!kind) return;',
            "const source = await pickActor({ types: ['slayer'], title: 'Enviar Item/Dinheiro' });",
            'if (!source) return;',
            "if (kind === 'money') return startMoneyTrade({ source });",
            'const items = source.items.contents.filter((i) => TRADE_ITEM_TYPES.includes(i.type));',
            "if (!items.length) return ui.notifications.warn(source.name + ' não tem Item para enviar.');",
            "const itemId = await pickChoice({ title: 'Enviar Item', prompt: 'Qual Item de ' + source.name + '?', choices: Object.fromEntries(items.map((i) => [i.id, i.name])) });",
            'if (!itemId) return;',
            'return startItemTrade({ source, item: source.items.get(itemId) });',
        ],
    },
    {
        slug: 'liberar-trocas',
        name: 'Liberar Trocas a Jogadores (Mestre)',
        img: macroIcon('na-corrigir-armas_icon.webp'),
        lines: [
            pick,
            `const { setTradeOpen } = await import('${MODULE}/apps/trade.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Liberar Trocas a Jogadores' });",
            'if (!actor) return;',
            "const open = actor.getFlag('night-assassins', 'tradeOpen') !== true;",
            'await setTradeOpen(actor, open);',
            "ui.notifications.info(actor.name + ': trocas ' + (open ? 'liberadas' : 'fechadas') + ' para jogadores.');",
        ],
    },
    {
        slug: 'descanso',
        name: 'Descanso (Mestre)',
        img: macroIcon('na-gerenciar-descanso_icon.webp'),
        lines: [
            pickBoth,
            `const { takeRest } = await import('${MODULE}/apps/combat-actions.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Descanso' });",
            'if (!actor) return;',
            "const type = await pickChoice({ title: 'Descanso', prompt: 'Qual descanso aplicar a ' + actor.name + '?', choices: { campo: 'Campo (2h)', completo: 'Completo (8h)', profunda: 'Profunda (24h+)' } });",
            'if (!type) return;',
            'await takeRest(actor, type);',
        ],
    },
    {
        slug: 'liberar-descanso-da-cena',
        name: 'Liberar Descanso da Cena (Mestre)',
        img: macroIcon('na-gerenciar-acoes_icon.webp'),
        lines: [
            pick,
            `const { releaseRest } = await import('${MODULE}/apps/combat-actions.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Liberar Descanso da Cena' });",
            'if (!actor) return;',
            'await releaseRest(actor);',
        ],
    },
    {
        slug: 'treino-mansao-borboleta',
        name: 'Treino da Mansão Borboleta (Mestre)',
        img: macroIcon('na-gerenciar-interludio_icon.webp'),
        lines: [
            pickBoth,
            `const { marcarTreinoMansao } = await import('${MODULE}/apps/combat-actions.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Treino da Mansão Borboleta' });",
            'if (!actor) return;',
            "const etapa = await pickChoice({ title: 'Treino da Mansão Borboleta', prompt: 'Marcar como concluído para ' + actor.name + ' (as Cabaças seguem a ordem)', choices: { cabacaPequena: 'Cabaça Pequena (+2 PDV máximo)', cabacaMedia: 'Cabaça Média (+2 PDR em sono)', cabacaGigante: 'Cabaça Gigante (libera Estágio 3)', cha: 'Copo de Chá Medicinal (+2 Iniciativa)', completo: 'Treino completo (as três Cabaças; libera Estágio 3)' } });",
            'if (!etapa) return;',
            "if (etapa === 'completo') { await marcarTreinoMansao(actor, etapa); return; }",
            "const acao = await pickChoice({ title: 'Treino da Mansão Borboleta', prompt: 'Marcar ou desmarcar ' + actor.name + '? (desmarcar é correção; desmarcar uma Cabaça desmarca as seguintes)', choices: { marcar: 'Marcar como concluído', desmarcar: 'Desmarcar (correção do Mestre)' } });",
            'if (!acao) return;',
            "await marcarTreinoMansao(actor, etapa, { desmarcar: acao === 'desmarcar' });",
        ],
    },
    {
        slug: 'pergaminhos-conceder-fragmento',
        name: 'Pergaminhos: conceder Fragmento (Mestre)',
        img: macroIcon('na-resp-usar-forma_icon.webp'),
        lines: [
            `const { pickActor, pickChoice, pickPergaminhoCds } = await import('${MODULE}/apps/gm-macros.mjs');`,
            `const { BREATHINGS, FORMS } = await import('${MODULE}/core/breathing.mjs');`,
            `const { FRAGMENTOS_POR_FORMA, PERGAMINHO_BREATHINGS, PERGAMINHO_FLAG_KEY, PERGAMINHO_FLAG_SCOPE, concederFragmento, definirCds, estadoForma, idPergaminhoDoItem } = await import('${MODULE}/core/pergaminhos.mjs');`,
            "const actor = await pickActor({ types: ['slayer'], title: 'Pergaminhos: conceder Fragmento' });",
            'if (!actor) return;',
            'const breathingChoices = Object.fromEntries(PERGAMINHO_BREATHINGS.map((key) => [key, BREATHINGS.find((b) => b.key === key)?.name ?? key]));',
            "const breathing = await pickChoice({ title: 'Pergaminhos: conceder Fragmento', prompt: 'Qual Respiração para ' + actor.name + '?', choices: breathingChoices });",
            'if (!breathing) return;',
            "const avulsas = [...(actor.items ?? [])].filter((i) => i.type === 'form' && i.system?.breathing === breathing).map((i) => ({ id: idPergaminhoDoItem(i), name: i.name })).filter((f) => f.id.startsWith('item:'));",
            'const forms = [...(FORMS[breathing] ?? []), ...avulsas];',
            "if (!forms.length) return ui.notifications.warn('Nenhuma Forma encontrada para esta Respiração.');",
            'const atuais = actor.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY) ?? {};',
            "const formChoices = Object.fromEntries(forms.map((f) => { const st = estadoForma(atuais, f.id); return [f.id, f.name + ' (' + st.fragmentos + '/' + FRAGMENTOS_POR_FORMA + ')']; }));",
            "const catalogId = await pickChoice({ title: 'Pergaminhos: conceder Fragmento', prompt: 'Qual Forma receberá +1 Fragmento para ' + actor.name + '?', choices: formChoices });",
            'if (!catalogId) return;',
            'const form = forms.find((f) => f.id === catalogId);',
            "const cds = await pickPergaminhoCds({ title: 'Pergaminhos: CDs de ' + (form?.name ?? catalogId), prompt: 'O jogador rola contra estas CDs e não pode alterá-las. Em branco mantém a gravada.', atual: estadoForma(atuais, catalogId) });",
            'if (!cds) return;',
            'const next = definirCds(concederFragmento(atuais, catalogId, 1), catalogId, cds);',
            'await actor.setFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY, next);',
            'const st = estadoForma(next, catalogId);',
            "ui.notifications.info(actor.name + ': ' + (form?.name ?? catalogId) + ' (' + st.fragmentos + '/' + FRAGMENTOS_POR_FORMA + ' Fragmentos; CD do estudo ' + (st.cdEstudo ?? 'não definida') + ', CD do domínio ' + (st.cdDominio ?? 'não definida') + ').');",
        ],
    },
    {
        slug: 'abrir-diario-j',
        name: 'Abrir Diário J (Mestre)',
        img: macroIcon('na-gm-control_icon.webp'),
        lines: [
            `const { pickChoice } = await import('${MODULE}/apps/gm-macros.mjs');`,
            `const { abrirDiarioJ } = await import('${MODULE}/apps/journal-hud.mjs');`,
            `const { TABS } = await import('${MODULE}/core/journal-data.mjs');`,
            "const aba = await pickChoice({ title: 'Abrir Diário J', prompt: 'Qual aba abrir?', choices: Object.fromEntries(TABS.map((t) => [t.id, t.label])) });",
            'if (!aba) return;',
            'let personagemId = null;',
            "if (aba === 'personagem') {",
            "    const actors = (game.actors?.contents ?? []).filter((a) => a.type === 'slayer' || a.type === 'oni');",
            '    if (actors.length) {',
            '        const users = game.users?.contents ?? [];',
            '        const ownerOf = (actor) => users.find((u) => !u.isGM && u.character?.id === actor.id)?.name;',
            "        const choices = Object.fromEntries([['__default__', '(Padrão do Diário)'], ...actors.map((a) => { const u = ownerOf(a); return [a.id, u ? a.name + ' — ' + u : a.name]; })]);",
            "        const picked = await pickChoice({ title: 'Abrir Diário J — Personagem', prompt: 'Qual personagem/usuário exibir?', choices });",
            '        if (!picked) return;',
            "        if (picked !== '__default__') personagemId = picked;",
            '    }',
            '}',
            'const opened = abrirDiarioJ(aba, { personagemId });',
            "if (!opened) return ui.notifications.warn('Feche a janela aberta antes de continuar.');",
        ],
    },
    {
        slug: 'conceder-marco',
        name: 'Conceder Marco (Mestre)',
        img: macroIcon('na-marca-cacador_icon.webp'),
        lines: [
            `const { pickActor, pickMarcoInput } = await import('${MODULE}/apps/gm-macros.mjs');`,
            `const { MARCOS_FLAG_KEY, MARCOS_FLAG_SCOPE, aplicarMarco, formatarCardMarco, listarMarcosDoNivel } = await import('${MODULE}/core/marcos.mjs');`,
            `const { chatNotice } = await import('${MODULE}/apps/rolls.mjs');`,
            "const actor = await pickActor({ types: ['slayer', 'oni'], title: 'Conceder Marco' });",
            'if (!actor) return;',
            'const sugestoes = listarMarcosDoNivel(actor.type, actor.system?.level);',
            "const entrada = await pickMarcoInput({ actor, sugestoes, title: 'Conceder Marco: ' + actor.name });",
            'if (!entrada) return;',
            'const atuais = actor.getFlag(MARCOS_FLAG_SCOPE, MARCOS_FLAG_KEY) ?? [];',
            'const res = aplicarMarco(atuais, entrada);',
            'if (!res.ok) return ui.notifications.warn(res.reason);',
            'await actor.setFlag(MARCOS_FLAG_SCOPE, MARCOS_FLAG_KEY, res.marcos);',
            'await chatNotice(actor, formatarCardMarco(actor.name, res.registro));',
            "ui.notifications.info(actor.name + ': marco \"' + res.registro.titulo + '\" registrado.');",
        ],
    },
    {
        slug: 'pdv-pdk-em-lote',
        name: 'PDV/PDK em lote (Mestre)',
        img: macroIcon('na-gerenciar-vida-morte_icon.webp'),
        lines: [
            `const { NO_TOKENS_HINT, pickBatchResourceDelta } = await import('${MODULE}/apps/gm-macros.mjs');`,
            `const { aplicarDeltaEmLote, formatarCardLote } = await import('${MODULE}/core/batch-resources.mjs');`,
            `const { chatNotice } = await import('${MODULE}/apps/rolls.mjs');`,
            'const actors = (canvas?.tokens?.controlled ?? []).map((t) => t.actor).filter(Boolean);',
            'if (!actors.length) return ui.notifications.warn(NO_TOKENS_HINT);',
            "const choice = await pickBatchResourceDelta({ title: 'PDV/PDK em lote', count: actors.length });",
            'if (!choice) return;',
            "if (!choice.delta) return ui.notifications.warn('Informe um delta diferente de zero.');",
            'const resultado = aplicarDeltaEmLote(actors, choice.resource, choice.delta);',
            'for (const entry of resultado.applied) {',
            '    await entry.actor.update({ [entry.path]: entry.after });',
            '}',
            'if (!resultado.applied.length) {',
            "    return ui.notifications.warn(resultado.skipped[0]?.reason ?? 'Nenhuma ficha elegível.');",
            '}',
            'await chatNotice(resultado.applied[0].actor, formatarCardLote(resultado));',
            "ui.notifications.info(resultado.label + ' atualizado em ' + resultado.applied.length + ' ficha(s).');",
        ],
    },
];
/** Documento de macro (formato do CLI de pack) para uma entrada de MACROS. */
function macroDoc(macro, index) {
    const _id = compendioId('macro', macro.slug);
    return {
        _id,
        _key: `!macros!${_id}`,
        name: macro.name,
        type: 'script',
        scope: 'global',
        img: macro.img,
        command: [GM_GUARD, ...macro.lines].join('\n') + '\n',
        folder: null,
        sort: (index + 1) * 100,
        ownership: {
            default: 0,
        },
        flags: {},
    };
}
/** Lista { file, doc } das macros geradas. Não grava nada. */
export function buildMacroFiles() {
    return MACROS.map((macro, index) => ({
        file: `${macro.slug}.json`,
        doc: macroDoc(macro, index),
    }));
}
/** Grava um JSON por macro em `dir`. Não toca no Registro de Erros nem em outros arquivos. */
export function writeMacroSources(dir = OUT_DIR) {
    mkdirSync(dir, {
        recursive: true,
    });
    const files = buildMacroFiles();
    for (const { file, doc } of files)
        writeFileSync(join(dir, file), JSON.stringify(doc, null, 2) + '\n');
    return files.length;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    console.log(
        `macros-sistema: ${writeMacroSources()} macro(s) gerada(s) em src-packs/macros-sistema`
    );
}
