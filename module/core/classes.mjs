/**
 * Especializações (classes) of the Slayer, pure. Source: `01 - Regras Base/Classes.md`.
 * Data only: combat effects are applied elsewhere. Rank levels come from the `class:unlock-*`
 * milestones of slayer-progression.json; levels 16 and 20 are reserved and grant nothing.
 */
import { LEVELS } from './levels.mjs';
export const CLASS_IDS = Object.freeze({
    mestreBatalha: 'classe_mb',
    veneno: 'classe_usuario_de_veneno',
    kakushi: 'classe_kakushi',
    companheiroOni: 'classe_companheiro_oni',
    duasRespiracoes: 'classe_usuario_de_duas_resp',
});
/** Levels reserved by the progression for the classes, without any mechanical benefit. */
export const RESERVED_CLASS_LEVELS = Object.freeze([16, 20]);
/**
 * The only classes a table exception may set at character creation (level 1). The base rule chooses the class at
 * level 4 (Classes.md, Companheiro de Oni and Usuário de Duas Respirações are the exceptions).
 */
export const EARLY_CREATION_CLASS_IDS = Object.freeze([
    CLASS_IDS.companheiroOni,
    CLASS_IDS.duasRespiracoes,
]);
/** Options for the "Classe no nível 1" select: only the two exception classes, never the other three. */
export function earlyCreationClassOptions(selectedId = '') {
    return EARLY_CREATION_CLASS_IDS.map((id) => ({
        id,
        name: findClass(id).name,
        selected: id === selectedId,
    }));
}
/** The class id a creation may save at level 1, or null (base rule: class at level 4). */
export function resolveEarlyCreationClass(id, allowed) {
    return allowed && EARLY_CREATION_CLASS_IDS.includes(id) ? id : null;
}
const UNLOCK_PREFIX = 'class:unlock-';
/** [{ rank, level }] in ascending order, read from the progression catalog. */
export const RANK_MILESTONES = Object.freeze(
    Object.entries(LEVELS)
        .flatMap(([level, data]) =>
            (data.events ?? [])
                .filter((event) => event.id.startsWith(UNLOCK_PREFIX))
                .map((event) =>
                    Object.freeze({
                        rank: event.id.slice(UNLOCK_PREFIX.length),
                        level: Number(level),
                    })
                )
        )
        .sort((a, b) => a.level - b.level)
);
/** `replaces` lists benefits whose numbers this one substitutes (never add both). */
const benefit = (id, rank, name, summary, replaces = []) =>
    Object.freeze({
        id,
        rank,
        name,
        summary,
        replaces: Object.freeze(replaces),
    });
const define = (id, name, benefits) =>
    Object.freeze({
        id,
        name,
        benefits: Object.freeze(benefits),
    });
export const CLASSES = Object.freeze([
    define(CLASS_IDS.mestreBatalha, 'Mestre de Batalha', [
        benefit(
            'ataque-dilacerador',
            'C',
            'Ataque Dilacerador',
            '+2 de dano em cada acerto de ataque básico com arma proficiente.'
        ),
        benefit(
            'ataque-dilacerador-aprimorado',
            'B',
            'Ataque Dilacerador Aprimorado',
            'O +2 vira +4 (substitui). Pressão de Combate: 1x/turno, +1 de acerto no próximo ataque básico contra o mesmo alvo.',
            ['ataque-dilacerador']
        ),
        benefit(
            'critico-brutal',
            'A',
            'Crítico Brutal',
            'Crítico com ataque básico proficiente aplica Sangramento e um Ferimento Tático.'
        ),
        benefit(
            'corpo-de-guerra',
            'S',
            'Corpo de Guerra',
            'Uma única vez, +2d6 no PDV máximo. Aparar Instintivo: 1x/rodada, reduz dano físico corpo a corpo.'
        ),
        benefit(
            'contraataque',
            'SS',
            'Contraataque',
            'Reação, 1x/rodada: quando um inimigo erra um ataque corpo a corpo contra você, ataque básico que acerta com 17+ no dado natural.'
        ),
    ]),
    define(CLASS_IDS.veneno, 'Usuário de Veneno', [
        benefit(
            'envenenar',
            'C',
            'Envenenar',
            'Ao acertar, aplica veneno: CAR de dano no início do turno do alvo por 2 rodadas; não acumula.'
        ),
        benefit(
            'veneno-agravado',
            'B',
            'Veneno Agravado',
            'O dano sobe para CAR + 2 e a duração para 3 rodadas. Persistência Tóxica ao reacertar.',
            ['envenenar']
        ),
        benefit(
            'ataque-adicional',
            'A',
            'Ataque Adicional',
            '1x/turno, ao declarar Ação de Ataque, um ataque adicional com a arma.'
        ),
        benefit(
            'maestria-suprema',
            'S',
            'Maestria Suprema',
            'O veneno deixa de ser Efeito de Contato e acumula até 3 instâncias.'
        ),
        benefit(
            'corta-cura',
            'SS',
            'Corta-Cura',
            'Inimigos que começam o turno envenenados por você têm a cura recebida reduzida em 50%.'
        ),
    ]),
    define(CLASS_IDS.kakushi, 'Kakushi', [
        benefit(
            'amparar',
            'C',
            'Amparar',
            '1x/rodada, Ação de Ataque: você ou aliado a 1,5 m recupera INT ou SAB em PDV.'
        ),
        benefit(
            'amparar-aprimorado',
            'B',
            'Amparar Aprimorado',
            'A cura sobe para 3 + INT ou SAB (substitui) e o aliado ganha +1 em Esquiva ou Bloqueio.',
            ['amparar']
        ),
        benefit(
            'retirada-estrategica',
            'A',
            'Retirada Estratégica',
            'Desengajar como Ação Especial, Retirada Assistida e Prioridade Médica.'
        ),
        benefit(
            'injecao-de-adrenalina',
            'S',
            'Injeção de Adrenalina',
            '1x/combate, Ação de Ataque: o alvo recupera PDR e recebe um Pulso de Sobrevivência.'
        ),
        benefit(
            'tatakae',
            'SS',
            'Tatakaaaaeee!',
            '1x/rodada, ao curar um aliado, 1d20 + CAR: com 15+, a cura aumenta e o aliado ganha Vantagem no próximo teste.'
        ),
    ]),
    define(CLASS_IDS.companheiroOni, 'Companheiro de Oni', [
        benefit(
            'cercar-e-proteger',
            'C',
            'Cercar & Proteger',
            'Reação do Oni, 1x/rodada, 2 PDK: nova defesa com -2 quando você falha em Esquiva ou Bloqueio.'
        ),
        benefit(
            'guarda-vinculada',
            'B',
            'Guarda Vinculada',
            'Remove o -2 de Cercar & Proteger. Reposicionamento Protetor e Presença de Guarda.'
        ),
        benefit(
            'resistencia-elemental',
            'A',
            'Resistência Elemental',
            'O Oni ganha Resistência a um tipo de dano coerente com ele. Escudo Instintivo.'
        ),
        benefit(
            'presenca-intimidadora',
            'S',
            'Presença Intimidadora',
            'Com o Oni presente, +2 em testes sociais de Carisma fora de combate, a critério do Mestre.'
        ),
        benefit(
            'sinergia-de-kekkijutsu',
            'SS',
            'Sinergia de Kekkijutsu',
            '1x/rodada, um efeito de sinergia quando você e o Oni acertam o mesmo alvo.'
        ),
    ]),
    define(CLASS_IDS.duasRespiracoes, 'Usuário de Duas Respirações', [
        benefit(
            'segunda-respiracao',
            'C',
            'Segunda Respiração',
            'Libera a Respiração Secundária e 1 Variação Menor. Limite: 1 técnica da Secundária ou 1 Variação por turno.'
        ),
        benefit(
            'forja-de-variacoes',
            'B',
            'Forja de Variações',
            'Mais 1 Variação Menor (total: 2) e revisão de uma Variação ao subir de Rank.'
        ),
        benefit(
            'tecnica-derivada',
            'A',
            'Técnica Derivada',
            '1 Técnica Derivada com até 2 traços combinados, por 1 PDR adicional.'
        ),
        benefit(
            'forma-intermediaria',
            'S',
            'Forma Intermediária',
            'Postura híbrida que permite 2 Variações por turno enquanto ativa.'
        ),
        benefit(
            'forma-composta',
            'SS',
            'Forma Composta',
            '1x/combate, Ação Especial: uma técnica híbrida registrada, com preço obrigatório.'
        ),
    ]),
]);
/** Class definition by id, or null. */
export function findClass(classId) {
    return CLASSES.find((entry) => entry.id === classId) ?? null;
}
/** Ranks already reached at `level`, ascending (empty below level 4). */
export function unlockedRanks(level) {
    return RANK_MILESTONES.filter((milestone) => level >= milestone.level).map(
        (milestone) => milestone.rank
    );
}
/** All benefits of the class with the level that grants each one and whether it is unlocked. */
export function classMilestones(classId, level) {
    const ranks = unlockedRanks(level);
    return (findClass(classId)?.benefits ?? []).map((entry) => ({
        ...entry,
        level: RANK_MILESTONES.find((milestone) => milestone.rank === entry.rank).level,
        unlocked: ranks.includes(entry.rank),
    }));
}
/** Benefits unlocked at `level`, including those already replaced by a higher rank. */
export function unlockedBenefits(classId, level) {
    return classMilestones(classId, level).filter((entry) => entry.unlocked);
}
/** Unlocked benefits without the replaced ones: the list that is safe to apply together. */
export function activeBenefits(classId, level) {
    const unlocked = unlockedBenefits(classId, level);
    const replaced = new Set(unlocked.flatMap((entry) => entry.replaces));
    return unlocked.filter((entry) => !replaced.has(entry.id));
}
/** Whether the class has the benefit `benefitId` unlocked at `level`. */
export function hasBenefit(classId, level, benefitId) {
    return unlockedBenefits(classId, level).some((entry) => entry.id === benefitId);
}
