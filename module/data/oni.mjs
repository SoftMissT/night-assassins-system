import { ATTRIBUTE_IDS } from '../core/progression.mjs';
import { clampToMax } from '../core/combat.mjs';
import {
    ONI_ATTRIBUTE_CAP,
    ONI_MAX_LEVEL,
    ONI_ORIGINS,
    ONI_SPECIALIZATIONS,
    oniKekkijutsuRank,
    oniLevelTitle,
    oniMaxResources,
    oniRollDerived,
    oniSpecializationRank,
} from '../core/oni.mjs';
/**
 * Oni actor data. PDV/PDK maxima come from the pure rules in `core/oni.mjs`;
 * the actor stores the origin, attributes, the rolled PDV gains (levels 2-12)
 * and the player's Kekkijutsu/Metamorphosis notes.
 */
export class OniData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        const f = foundry.data.fields;
        const int = (initial = 0, extra = {}) =>
            new f.NumberField({
                required: true,
                nullable: false,
                integer: true,
                initial,
                ...extra,
            });
        const resource = () =>
            new f.SchemaField({
                value: int(0, {
                    min: 0,
                }),
                bonus: int(0),
            });
        const attribute = () =>
            int(1, {
                min: 0,
                max: ONI_ATTRIBUTE_CAP,
            });
        const typeList = () =>
            new f.ArrayField(
                new f.StringField({
                    initial: '',
                    blank: true,
                })
            );
        const pdvRollKey = (level) =>
            new f.NumberField({
                required: true,
                nullable: false,
                integer: true,
                initial: 0,
                min: 0,
                max: 60,
            });
        return {
            level: int(1, {
                min: 1,
                max: ONI_MAX_LEVEL,
            }),
            originId: new f.StringField({
                initial: 'oni_comum',
                blank: false,
            }),
            specializationId: new f.StringField({
                initial: '',
                blank: true,
            }),
            identity: new f.SchemaField({
                mode: new f.StringField({
                    initial: 'traje',
                    choices: ['traje', 'civil'],
                }),
                suitImg: new f.StringField({
                    initial: '',
                    blank: true,
                }),
                suitTokenImg: new f.StringField({
                    initial: '',
                    blank: true,
                }),
                civilianImg: new f.StringField({
                    initial: '',
                    blank: true,
                }),
                civilianTokenImg: new f.StringField({
                    initial: '',
                    blank: true,
                }),
            }),
            attributes: new f.SchemaField(
                Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, attribute()]))
            ),
            // The player records the rolled PDV gain of levels 2-12; levels 13+ use flat gains.
            pdvRolls: new f.SchemaField(
                Object.fromEntries(
                    Array.from(
                        {
                            length: 11,
                        },
                        (_, i) => [String(i + 2), pdvRollKey(i + 2)]
                    )
                )
            ),
            // Exterminador Corrompido only.
            fallLevel: int(0, {
                min: 0,
            }),
            formerPdrMax: int(0, {
                min: 0,
            }),
            resources: new f.SchemaField({
                pdv: resource(),
                pdk: resource(),
            }),
            // Dano por tipo (Tipos de Dano): mesmas chaves da ficha do Caçador.
            resistances: typeList(),
            vulnerabilities: typeList(),
            death: new f.SchemaField({
                wounds: int(0, {
                    min: 0,
                }), // Dano de Ferida: reduz o PDV máximo permanentemente
                necrotic: int(0, {
                    min: 0,
                }), // Dano Necrótico pendente: cura comum não recupera em combate
                exhaustion: int(0, {
                    min: 0,
                    max: 8,
                }), // Onis não morrem no 8: −3 em Acerto/Defesa e nenhuma cura
                solarLock: int(0, {
                    min: 0,
                    max: 4,
                }), // Janela de Regeneração Suprimida por dano Solar: ≥ 2 suprime (status-ticks: solarLockTurn)
                // 1 = dano Solar, Glicínia ou Nichirin desde o último turno do Oni (Progressão 1–20, nível 2). Limpa sozinha no fim do turno do Oni (apps/combat-actions.mjs, oniTurnEnd); a aba Estados segue como correção manual.
                hitSinceTurn: int(0, {
                    min: 0,
                    max: 1,
                }),
            }),
            // Dano no início do turno (Sangramento, Envenenamento, Corroído, Em Chamas...).
            // Contador de turnos dos status com duração (status-rules STATUS_TURNS): id -> turnos restantes.
            statusTimers: new f.ObjectField({
                initial: {},
            }),
            ticks: new f.ArrayField(
                new f.SchemaField({
                    id: new f.StringField({
                        required: true,
                        blank: false,
                    }),
                    formula: new f.StringField({
                        initial: '1d4',
                        blank: true,
                    }),
                    // null = duração aberta (Corroído, Em Chamas; status-ticks.mjs isOpenTick).
                    turns: new f.NumberField({
                        required: true,
                        nullable: true,
                        integer: true,
                        initial: 1,
                        min: 0,
                    }),
                    source: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                })
            ),
            passives: new f.SchemaField({
                flameHeat: int(0, {
                    min: 0,
                    max: 60,
                }), // Brasas Ardentes recebidas (Respiração das Chamas)
            }),
            kekkijutsu: new f.ArrayField(
                new f.SchemaField({
                    name: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                    rank: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                    cost: int(0, {
                        min: 0,
                    }),
                    action: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                    damage: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                    effect: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                })
            ),
            metamorphosis: new f.SchemaField({
                active: new f.BooleanField({
                    initial: false,
                }),
                form: new f.StringField({
                    initial: '',
                    blank: true,
                }),
                // Fonte do Sangue (id de BLOOD_SOURCES em core/metamorphosis.mjs): define o Modificador da CD.
                bloodSource: new f.StringField({
                    initial: 'comum',
                    blank: true,
                }),
                // Testes do ritual feitos (0 a 3) e sucessos/falhas acumulados (teto 3, ver applyRitualTest).
                tests: int(0, {
                    min: 0,
                    max: 3,
                }),
                successes: int(0, {
                    min: 0,
                    max: 3,
                }),
                failures: int(0, {
                    min: 0,
                    max: 3,
                }),
                note: new f.StringField({
                    initial: '',
                    blank: true,
                }),
            }),
            // Habilidades de Oni já usadas no escopo (ids de ONI_ABILITIES). 'rodada' limpa com Nova rodada; 'combate' com Novo combate.
            abilityUses: new f.ArrayField(
                new f.StringField({
                    required: true,
                    blank: false,
                })
            ),
            // Ações Lendárias gastas na rodada atual (0 a 3; Nova rodada zera).
            legendarySpent: int(0, {
                min: 0,
                max: 3,
            }),
            notes: new f.StringField({
                initial: '',
                blank: true,
            }),
        };
    }
    prepareDerivedData() {
        const max = oniMaxResources({
            level: this.level,
            origin: this.originId,
            attributes: this.attributes,
            pdvRolls: this.pdvRolls,
            extra: {
                fallLevel: this.fallLevel,
                formerPdrMax: this.formerPdrMax,
            },
        });
        this.resources.pdv.max =
            max.pdv === null
                ? null
                : Math.max(0, max.pdv + this.resources.pdv.bonus - this.death.wounds);
        this.resources.pdk.max =
            max.pdk === null ? null : Math.max(0, max.pdk + this.resources.pdk.bonus);
        for (const r of Object.values(this.resources)) r.value = clampToMax(r.value, r.max);
        const spec = ONI_SPECIALIZATIONS.find((s) => s.id === this.specializationId);
        this.derived = {
            title: oniLevelTitle(this.level),
            originName: ONI_ORIGINS[this.originId]?.name ?? '',
            specializationName: spec?.name ?? '',
            specializationRank: oniSpecializationRank(this.level),
            kekkijutsuRank: oniKekkijutsuRank(this.level),
            pdvMissing: max.missingRolls,
            // attributes (with Exaustão) and bonuses.acerto: the shared rolls in combat-actions read these keys.
            ...oniRollDerived(this.attributes, this.death.exhaustion),
        };
    }
}
