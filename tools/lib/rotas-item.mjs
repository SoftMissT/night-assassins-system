/**
 * Roteamento Forma a Forma (A): uma Forma de catálogo que diverge do Item tipado (ação, PDR ou dano por nível) passa a
 * executar pelo Item (useFormItem), salvo quando o catálogo tem efeito que o Item ainda não executa. Lista derivada por
 * função (não à mão): gerada em module/catalogs/rotas-item.json por tools/build-rotas-item.mjs e conferida por teste.
 *
 * Fica no catálogo (com motivo): buffs (FORM_BUFFS / FORM_BUFF_TEXT_ONLY), Congelar (FREEZE_FORM), efeitos especiais
 * (Veneno 2-6, Eclipse 4, Sangue 2/9/10, Chamas: tier de Fogo Fátuo), cura automática (heal) e Ferida (wound).
 * Ficam de fora as Formas que já estão provadas ao vivo e as decisões do operador (EXCECOES_OPERADOR).
 */

/** Formas provadas ao vivo (QA do operador): não mudam de caminho a menos que a paridade falhe. */
export const PROVADAS_AO_VIVO = Object.freeze([
    'nevoa_06',
    'sangue_02',
    'sangue_09',
    'sangue_10',
]);

/** Decisões do operador sobre execução (não rotear). */
export const EXCECOES_OPERADOR = Object.freeze({
    flores_01: 'teste do operador: acerto mantido no catálogo',
    corvo_05: 'Tipo Ataque sem dano: regra de 2026-12-27',
});

const ESPECIAIS = /^(veneno_0[2-6]|eclipse_04|sangue_0(2|9)|sangue_10|chamas_\d+)$/;

const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const chaveAcao = (a) => (a?.keys ?? []).map(semAcento).slice().sort().join('+');
const danoDoItem = (l) => (l.damage ?? []).map((d) => d.dice ?? '').filter(Boolean).join('+');
const danoDoCatalogo = (s) =>
    String(s ?? '')
        .replace(/\s+/g, '')
        .replace(/\+@\w+/g, '')
        .replace(/\+\d+$/, '');

/**
 * Divergência por Forma: `formas` = catálogo (FORMS), `itens` = Items tipados (src-packs/formas), `buffs` = ids com buff.
 * Devolve { rotas: [catalogId...], excluidas: [{ id, motivos }], paridade: [{ id, falhas }] }.
 */
export function rotasParaItem({ formas, itens, buffs = new Set() }) {
    const porId = new Map();
    for (const it of itens) {
        const cid = String(it.system?.catalogId ?? '');
        if (!cid) continue;
        const form = formas.find((f) => f.id === cid);
        if (!form) continue;
        const falhas = porId.get(cid)?.falhas ?? { acao: 0, pdr: 0, dano: 0, lacuna: 0 };
        for (const l of it.system.levels ?? []) {
            const ent = form.levels?.find((x) => x.level === l.level);
            if (l.gap === 'intencional' || l.mechanic === null) {
                // Lacuna no Item onde o catálogo executa: o Item não pode ser a fonte desse nível.
                if (ent && (Number(ent.cost) > 0 || (ent.damage ?? '') !== '')) falhas.lacuna = (falhas.lacuna ?? 0) + 1;
                continue;
            }
            if (!ent) continue;
            const acaoItem = chaveAcao(l.maneuver ?? it.system.maneuver);
            const acaoCat = chaveAcao(form.action && (ent.action ?? form.action));
            if (acaoCat && acaoItem !== acaoCat) falhas.acao += 1;
            const pI = Number(l.cost?.pdr);
            const pC = Number(ent.cost);
            if (Number.isFinite(pI) && Number.isFinite(pC) && pI !== pC) falhas.pdr += 1;
            const dI = danoDoItem(l);
            const dC = danoDoCatalogo(ent.damage);
            if (dI && dC && dI !== dC && !dC.includes('|')) falhas.dano += 1;
        }
        porId.set(cid, { falhas });
    }
    const rotas = [];
    const excluidas = [];
    const paridade = [];
    for (const [id, { falhas }] of [...porId.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        const total = falhas.acao + falhas.pdr + falhas.dano + (falhas.lacuna ?? 0);
        if (falhas.lacuna) {
            excluidas.push({ id, motivos: ['lacuna no Item (catálogo executa o nível)'] });
            continue;
        }
        paridade.push({ id, falhas, total });
        if (total === 0) continue;
        const motivos = [];
        if (PROVADAS_AO_VIVO.includes(id)) motivos.push('provada ao vivo');
        if (EXCECOES_OPERADOR[id]) motivos.push('decisão do operador');
        if (buffs.has(id)) motivos.push('buff');
        if (ESPECIAIS.test(id)) motivos.push('efeito especial');
        const form = formas.find((f) => f.id === id);
        if (form?.levels?.some((l) => l.heal)) motivos.push('cura automática');
        if (form?.levels?.some((l) => /Ferida/.test(String(l.effect ?? '')))) motivos.push('ferida');
        if (motivos.length) excluidas.push({ id, motivos });
        else rotas.push(id);
    }
    return { rotas, excluidas, paridade };
}
