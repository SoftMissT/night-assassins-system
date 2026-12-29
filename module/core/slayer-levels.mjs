/**
 * Níveis do Caçador, regra pura (sem Foundry). `slayerMaxAt` é a parte do PDV/PDR/Fôlego que depende do nível (a mesma
 * conta do Subir de nível); `slayerLevelDownPlan` desfaz o último nível (Descer de nível) pelas escolhas gravadas em
 * `progression`.
 *
 * Não há snapshot de PDV/PDR por nível na ficha: os snapshots de atributos (attributeSnapshots) saem dos ganhos gravados
 * em `progression`. Por isso o Descer recalcula pela regra. Os máximos reais (bônus de ajuste, Ferida, Alma) não se
 * recalculam aqui: o corte parte do máximo que a ficha já mostra, somado à variação que o nível causa.
 */
import {
    ATTRIBUTE_IDS,
    MAX_SLAYER_LEVEL,
    ORIGINS,
    attributeSnapshots,
    currentAttributes,
    folegoMax,
    slayerMaxResources,
} from './progression.mjs';
import { giftAttributeBonuses, resolveBonuses } from './bonuses.mjs';
import { breathingLevel } from './levels.mjs';
import { almaPdrMaxBonus } from './pacto.mjs';
import { findClass } from './classes.mjs';
const ATTR_LABELS = {
    vit: 'VIT',
    dex: 'DEX',
    for: 'FOR',
    car: 'CAR',
    fdv: 'FDV',
    int: 'INT',
    sab: 'SAB',
};
/** Nível que grava cada escolha de `progression`: o nível que o Descer desfaz é o que grava o campo. */
const GAIN_FIELDS = Object.freeze({
    3: 'gain3',
    7: 'gain7',
    15: 'gain15',
    19: 'gain19',
});
const CAPSTONE_FIELDS = Object.freeze({
    14: 'level14',
    20: 'level20',
});
const MB_CLASS_ID = 'classe_mb';
/**
 * Parte do PDV, PDR e Fôlego que depende do nível `level`, com as escolhas em `progression`. `sys` é o system do Caçador
 * (attributes, gift, giftAttr, originId, metal, attributeBonus, bonuses, mundoTransparente, alma). A PDR soma o que
 * o modelo soma e varia com a Respiração: bônus de Metal e Mundo Transparente, e a Alma (bônus rosa pela Respiração).
 */
export function slayerMaxAt(sys, level, progression) {
    const gift = giftAttributeBonuses(sys.gift, level, sys.giftAttr);
    const permanent = Object.fromEntries(
        ATTRIBUTE_IDS.map((id) => [id, sys.attributes[id] + gift[id]])
    );
    const snaps = attributeSnapshots(
        permanent,
        progression.gain3,
        progression.gain7,
        progression.gain13,
        progression.gain15,
        progression.gain19
    );
    const res = slayerMaxResources({
        level,
        origin: sys.originId,
        snapshots: snaps,
        gift: sys.gift,
        level14: progression.level14,
        level20: progression.level20,
        mb2d6: progression.mb2d6,
    });
    const bLevel = breathingLevel(level);
    const mt = sys.mundoTransparente ?? {};
    const bonuses = resolveBonuses({
        gift: sys.gift,
        level,
        metal: sys.metal,
        breathingLevel: bLevel,
        fixed: sys.bonuses ?? {},
        mundoTransparente: {
            awakened: Boolean(mt.awakened),
            grade: Math.trunc(Number(mt.grade) || 0),
            perceptible: true,
        },
    });
    const alma = almaPdrMaxBonus({
        integration: sys.alma?.integration,
        baptism: sys.alma?.baptism,
        color: sys.alma?.color,
        breathingLevel: bLevel,
        includeRosa: sys.metal !== 'metal_rosa',
    });
    return {
        pdv: res.pdv,
        pdr: res.pdr + bonuses.pdrMaximo.total + alma,
        folego: folegoMax(currentAttributes(level, snaps).fdv + sys.attributeBonus.fdv),
        snaps,
        permanent,
    };
}
const num = (value) => Number(value) || 0;
/**
 * Plano do Descer de nível (Slayer), pura. Desfaz o nível atual `sys.level` pelas escolhas que ele gravou:
 * ganho de atributo (3, 7, 15, 19), capstone (14, 20), Mestre de Batalha 2d6 (11, classe MB) e classe (4).
 *
 * Valores atuais: o dano recebido não muda. PDV, PDR e Fôlego atuais andam com a variação do máximo que o nível causa
 * (a mesma variação que a subida somou) e ficam no intervalo [0, máximo novo]. Máximo novo = máximo mostrado na ficha
 * (`sys.resources.X.max`, com bônus, Ferida e Alma) + variação. Com PDV acima de 0, o Descer não zera o PDV: fica em
 * pelo menos 1, com aviso (zerar sem dano levaria o Caçador a À Beira da Morte).
 *
 * Devolve `{ ok: false, reason }` quando não pode descer; senão `{ ok: true, from, to, update, undone, warnings,
 * max, shown }`: `update` vai para `actor.update`; `shown` traz máximo e valor atual antes/depois de cada recurso.
 */
export function slayerLevelDownPlan(sys) {
    const from = Math.trunc(num(sys.level)) || 0;
    if (from <= 1)
        return {
            ok: false,
            reason: 'Nível 1 é o mínimo depois da criação.',
        };
    if (from > MAX_SLAYER_LEVEL)
        return {
            ok: false,
            reason: `Nível máximo do Caçador: ${MAX_SLAYER_LEVEL}.`,
        };
    if (!sys.originId || !Object.hasOwn(ORIGINS, sys.originId)) {
        return {
            ok: false,
            reason: 'A Origem desta ficha saiu do catálogo ou não existe. O Mestre precisa reescolher a Origem antes de descer de nível.',
        };
    }
    const to = from - 1;
    const progression = {
        ...(sys.progression ?? {}),
    };
    const undone = [];
    const warnings = [];
    const gainField = GAIN_FIELDS[from];
    if (gainField) {
        const attr = progression[gainField];
        if (attr) {
            undone.push(`+1 ${ATTR_LABELS[attr] ?? attr} (ganho do nível ${from})`);
            progression[gainField] = '';
        } else {
            warnings.push(
                `O ganho de atributo do nível ${from} não estava gravado; o máximo foi recalculado sem ele.`
            );
        }
    }
    const capstoneField = CAPSTONE_FIELDS[from];
    if (capstoneField) {
        const choice = progression[capstoneField];
        if (choice) {
            const label = choice === 'pdv' ? '+VIT×3 PDV' : '+FDV×2 PDR';
            undone.push(`Escolha do nível ${from}: ${label}`);
            progression[capstoneField] = '';
        } else {
            warnings.push(
                `A escolha do nível ${from} não estava gravada; o máximo foi recalculado sem ela.`
            );
        }
    }
    if (from === 11) {
        if (progression.mb2d6 > 0) {
            undone.push(`Mestre de Batalha Rank S: 2d6 (${progression.mb2d6} PDV máximo)`);
            progression.mb2d6 = 0;
        } else if (sys.classId === MB_CLASS_ID) {
            warnings.push(
                'O 2d6 do Mestre de Batalha não estava gravado; o máximo foi recalculado sem ele.'
            );
        }
    }
    const update = {
        'system.level': to,
    };
    if (from === 4 && sys.classId) {
        // Não dá para saber se a classe veio da escolha do nível 4 ou da criação (exceção de mesa): o diálogo mostra.
        undone.push(`Classe escolhida no nível 4: ${findClass(sys.classId)?.name ?? sys.classId}`);
        update['system.classId'] = '';
    }
    const before = slayerMaxAt(sys, from, sys.progression ?? {});
    const after = slayerMaxAt(sys, to, progression);
    const dPdv = after.pdv - before.pdv;
    const dPdr = after.pdr - before.pdr;
    const dFolego = after.folego - before.folego;
    // Máximo mostrado na ficha agora (com bônus, Ferida e Alma); sem ele, a variação sozinha.
    const shownMax = (key, delta, fallback) => {
        const now = Number(sys.resources?.[key]?.max);
        return Number.isFinite(now) ? Math.max(0, now + delta) : fallback;
    };
    const pdvMaxNew = shownMax('pdv', dPdv, after.pdv);
    const pdrMaxNew = shownMax('pdr', dPdr, after.pdr);
    const folegoMaxNew = shownMax('folego', dFolego, after.folego);
    const pdvNow = num(sys.resources?.pdv?.value);
    const pdrNow = num(sys.resources?.pdr?.value);
    const folegoNow = num(sys.resources?.folego?.value);
    // PDV acima de 0 não cai a 0 pelo Descer: fica em pelo menos 1 (quando o máximo novo permite).
    const pdvRaw = pdvNow + dPdv;
    const pdvFloor = pdvNow > 0 && pdvMaxNew >= 1 ? 1 : 0;
    const pdvValue = Math.min(pdvMaxNew, Math.max(pdvFloor, pdvRaw));
    if (pdvFloor && pdvRaw < 1) {
        warnings.push(
            'O PDV atual ficou em 1: o máximo caiu abaixo do dano recebido. O Descer não zera o PDV nem põe o Caçador À Beira da Morte.'
        );
    }
    const pdrValue = Math.min(pdrMaxNew, Math.max(0, pdrNow + dPdr));
    const folegoValue = Math.min(folegoMaxNew, Math.max(0, folegoNow));
    update['system.progression'] = progression;
    update['system.resources.pdv.value'] = pdvValue;
    update['system.resources.pdr.value'] = pdrValue;
    update['system.resources.folego.value'] = folegoValue;
    return {
        ok: true,
        from,
        to,
        update,
        undone,
        warnings,
        max: {
            before,
            after,
        },
        shown: {
            pdv: {
                max: [shownMax('pdv', 0, before.pdv), pdvMaxNew],
                value: [pdvNow, pdvValue],
            },
            pdr: {
                max: [shownMax('pdr', 0, before.pdr), pdrMaxNew],
                value: [pdrNow, pdrValue],
            },
            folego: {
                max: [shownMax('folego', 0, before.folego), folegoMaxNew],
                value: [folegoNow, folegoValue],
            },
        },
    };
}
