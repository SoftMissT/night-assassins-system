import {
    ATTRIBUTE_IDS,
    MAX_SLAYER_LEVEL,
    ORIGINS,
    attributeSnapshots,
    classRank,
    currentAttributes,
    folegoMax,
    movementMeters,
    slayerMaxResources,
} from '../core/progression.mjs';
import { BONUS_CHANNELS, giftAttributeBonuses, resolveBonuses } from '../core/bonuses.mjs';
import { breathingLevel, classVisible, isStage, patente } from '../core/levels.mjs';
import { resolveBreathing } from '../core/breathing.mjs';
import {
    COMPATIBLE,
    INCOMPATIBLE,
    UNDEFINED_COMPAT,
    compatCost,
    newTurnState,
    pairCompatibility,
    secondaryBreathingLevel,
    variationSlots,
} from '../core/dual-breathing.mjs';
import { clampToMax } from '../core/combat.mjs';
import { exhaustionEffects } from '../core/status-ticks.mjs';
import { REMINDER_CHANNELS, REMINDER_MODES, REMINDER_SCOPES } from '../core/reminders.mjs';
import {
    MUNDO_TRANSPARENTE_GRADES,
    canAwakenMundoTransparente,
    canEvolveMundoTransparente,
    mundoTransparenteBonus,
    mundoTransparenteCritThreshold,
    mundoTransparenteMinLevel,
} from '../core/mundo-transparente.mjs';
/**
 * Slayer data. Persisted: what the player chooses or spends. Derived (prepareDerivedData): attribute totals with
 * sources, bonus channels, maxima, patente, Breathing level and class rank (rules in module/core).
 * `attributes` holds the creation values; the +1 of levels 3, 7, 15 and 19 live in `progression`.
 * `progression.gain13` is legacy (removed vanilla Origin): never written now, still read if a sheet stored it.
 * `originId` and `gift` are plain strings on purpose (no `choices`): ids removed from the catalog must not
 * invalidate stored Actors. An unknown Origin leaves PDV/PDR maxima null and an unknown Gift grants nothing,
 * until the GM re-chooses them in Correções do Mestre. `classId` (values of CLASS_IDS, module/core/classes.mjs) and
 * `secondaryBreathing` follow the same rule.
 */
export class SlayerData extends foundry.abstract.TypeDataModel {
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
        const flag = () =>
            new f.BooleanField({
                initial: false,
            });
        const attrChoice = () =>
            new f.StringField({
                initial: '',
                blank: true,
                choices: ['', ...ATTRIBUTE_IDS],
            });
        // value = current amount; bonus = GM adjustment added on top of the rule maximum.
        const resource = () =>
            new f.SchemaField({
                value: int(0, {
                    min: 0,
                }),
                bonus: int(0),
            });
        return {
            // 0 = not created yet; the creation wizard sets 1, level-ups go up to 20.
            level: int(0, {
                min: 0,
                max: MAX_SLAYER_LEVEL,
            }),
            // Moedas de Honra: pagamento da Corporação por missão (Guia de Recompensas). Inteiro >= 0.
            honorCoins: int(0, {
                min: 0,
            }),
            proficientWeapon: new f.StringField({
                initial: '',
            }),
            creation: new f.SchemaField({
                catalogVersion: int(1, { min: 1 }),
                method: new f.StringField({
                    initial: '',
                    blank: true,
                    choices: ['', 'standard', 'roll', 'discord'],
                }),
                pool: new f.ArrayField(
                    new f.NumberField({
                        integer: true,
                        min: 1,
                    })
                ),
                originMethod: new f.StringField({
                    initial: '',
                }),
                originRoll: new f.NumberField({
                    nullable: true,
                    initial: null,
                    integer: true,
                }),
                originRolls: new f.ArrayField(
                    new f.NumberField({
                        integer: true,
                    })
                ),
                giftMethod: new f.StringField({
                    initial: '',
                }),
                giftRolls: new f.ArrayField(
                    new f.NumberField({
                        integer: true,
                    })
                ),
                ancientBlood: new f.BooleanField({
                    initial: false,
                }),
            }),
            rank: new f.StringField({
                initial: '',
            }), // legacy free text; patente is now derived from the level
            classId: new f.StringField({
                initial: '',
            }),
            originId: new f.StringField({
                initial: '',
            }),
            breathing: new f.StringField({
                initial: '',
            }),
            // Homebrew Breathing created from the sheet; plain object so the GM can keep forms/levels without a schema migration.
            customBreathing: new f.ObjectField({
                initial: { name: '', description: '', forms: [] },
            }),
            // Usuário de Duas Respirações: the Secundária has the same shape as the Primária above.
            secondaryBreathing: new f.StringField({
                initial: '',
            }),
            customSecondaryBreathing: new f.ObjectField({
                initial: { name: '', description: '', forms: [] },
            }),
            breathingPair: new f.SchemaField({
                compat: new f.StringField({
                    initial: UNDEFINED_COMPAT,
                    blank: true,
                    choices: [UNDEFINED_COMPAT, COMPATIBLE, INCOMPATIBLE],
                }), // Mestre override; '' = use the known pairs
                compatNote: new f.StringField({
                    initial: '',
                }),
                approved: flag(), // Mestre approved the pair
            }),
            // Registered Variações. `type`, 'primaria' and 'secundaria' are the words of core/dual-breathing.mjs.
            variations: new f.ArrayField(
                new f.SchemaField({
                    id: new f.StringField({ initial: '' }),
                    name: new f.StringField({ initial: '' }),
                    type: new f.StringField({
                        initial: 'menor',
                        choices: ['menor', 'derivada', 'composta'],
                    }),
                    baseBreathing: new f.StringField({
                        initial: 'primaria',
                        choices: ['primaria', 'secundaria'],
                    }),
                    baseFormId: new f.StringField({ initial: '' }),
                    influenceBreathing: new f.StringField({
                        initial: 'secundaria',
                        choices: ['primaria', 'secundaria'],
                    }),
                    traits: new f.ArrayField(
                        new f.StringField({
                            choices: [
                                'elemento',
                                'forma',
                                'movimento',
                                'condicao',
                                'defesa',
                                'ritmo',
                            ],
                        })
                    ),
                    action: new f.StringField({ initial: '' }),
                    extraCost: int(0, {
                        min: 0,
                    }), // PDR added by the Variação itself, besides compatibility
                    targetArea: new f.StringField({ initial: '' }),
                    effect: new f.StringField({ initial: '' }),
                    limitation: new f.StringField({ initial: '' }),
                    description: new f.StringField({ initial: '' }),
                    approved: flag(), // not usable until the Mestre approves
                    learnedAtRank: new f.StringField({ initial: '' }),
                })
            ),
            gift: new f.StringField({
                initial: '',
            }),
            giftAttr: attrChoice(), // Marca do Destino: chosen attribute
            metal: new f.StringField({
                initial: '',
            }), // Nichirin Metal & Color (level 2)
            attributes: new f.SchemaField(
                Object.fromEntries(
                    ATTRIBUTE_IDS.map((id) => [
                        id,
                        int(0, {
                            min: 0,
                        }),
                    ])
                )
            ),
            attributeBonus: new f.SchemaField(
                Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, int(0)]))
            ), // temporary
            bonuses: new f.SchemaField(Object.fromEntries(BONUS_CHANNELS.map((c) => [c, int(0)]))), // "Bônus fixos"
            // Resistance/Vulnerability by damage type (Tipos de Dano): keys of DAMAGE_TYPES, GM-edited on the Estados tab.
            resistances: new f.ArrayField(
                new f.StringField({
                    initial: '',
                    blank: true,
                })
            ),
            vulnerabilities: new f.ArrayField(
                new f.StringField({
                    initial: '',
                    blank: true,
                })
            ),
            progression: new f.SchemaField({
                gain3: attrChoice(),
                gain7: attrChoice(),
                gain13: attrChoice(),
                gain15: attrChoice(),
                gain19: attrChoice(),
                level14: new f.StringField({
                    initial: '',
                    blank: true,
                    choices: ['', 'pdv', 'pdr'],
                }),
                level20: new f.StringField({
                    initial: '',
                    blank: true,
                    choices: ['', 'pdv', 'pdr'],
                }),
                // Mestre de Batalha Rank S (§6.4): 2d6 rolled once, at level 11; flat bonus on the PDV maximum.
                mb2d6: new f.NumberField({
                    initial: 0,
                    integer: true,
                    min: 0,
                    max: 12,
                }),
            }),
            // Stage abilities (levels 15-20). Stored only when the player chooses/uses them.
            abilities: new f.SchemaField({
                intencaoUsed: flag(),
                iluminacaoUsed: flag(),
                illuminationForm: new f.StringField({ initial: '', blank: true }),
                illuminationMastery: new f.StringField({
                    initial: '',
                    blank: true,
                    choices: ['', 'precisao', 'economia', 'fluidez'],
                }),
                campoUsed: flag(),
                campoAspect: new f.StringField({
                    initial: '',
                    blank: true,
                    choices: ['', 'pressao', 'protecao', 'estabilidade'],
                }),
                unidadeUsed: flag(),
                formaAbsolutaUsed: flag(),
                formaAbsoluta: new f.StringField({
                    initial: '',
                    blank: true,
                    choices: ['', 'ruptura', 'bastiao', 'convergencia'],
                }),
            }),
            // Mundo Transparente v3.1 (graus 7/12/17, passivo após despertar, Ponto Vital 1x/turno, Corte Antecipado 1x/combate).
            mundoTransparente: new f.SchemaField({
                awakened: flag(),
                gmAcknowledged: flag(),
                grade: int(0, { min: 0, max: 3 }),
                pontoVitalUsed: flag(),
                corteAntecipadoUsed: flag(),
            }),
            resources: new f.SchemaField({
                pdv: resource(),
                pdr: resource(),
                folego: resource(),
            }),
            death: new f.SchemaField({
                marks: int(0, {
                    min: 0,
                    max: 3,
                }),
                falls: int(0, {
                    min: 0,
                }),
                wounds: int(0, {
                    min: 0,
                }), // Dano de Ferida: reduz o PDV máximo permanentemente
                necrotic: int(0, {
                    min: 0,
                }), // Dano Necrótico pendente: bloqueia cura em combate
                exhaustion: int(0, {
                    min: 0,
                    max: 8,
                }), // Trilha de Exaustão 1–8
                wakePenalty: flag(), // §8: acordar de 0 PDV dá Desequilibrado + sem Reação até o próximo turno
                determinationUsed: flag(), // Determinação Final: 1× por combate; reset em combatStart/deleteCombat
            }),
            rest: new f.SchemaField({
                done: flag(), // 1 benefício de descanso por cena; combatStart e botão do GM liberam
            }),
            // Per-turn damage effects (Sangramento, Envenenamento, Corroído, Em Chamas...).
            ticks: new f.ArrayField(
                new f.SchemaField({
                    id: new f.StringField({
                        required: true,
                        blank: false,
                    }),
                    formula: new f.StringField({
                        required: true,
                        blank: false,
                        initial: '1d4',
                    }),
                    turns: int(2, {
                        min: 1,
                    }),
                    source: new f.StringField({
                        initial: '',
                        blank: true,
                    }), // uuid de quem aplicou (Corta-Cura do Usuário de Veneno SS)
                })
            ),
            // Usuário de Veneno Rank S · Maestria Suprema: até 3 doses simultâneas de Veneno do Usuário.
            poisonDoses: new f.ArrayField(
                new f.SchemaField({
                    formula: new f.StringField({
                        required: true,
                        blank: false,
                        initial: '1',
                    }),
                    turns: int(2, {
                        min: 1,
                    }),
                    source: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                })
            ),
            actions: new f.SchemaField({
                movimento: flag(),
                ataque: flag(),
                especial: flag(),
                unica: flag(),
                completa: flag(),
                reacao: flag(),
            }),
            epic: new f.SchemaField({
                usedThisArc: flag(),
            }),
            // Breathing passives state (module/core/passives.mjs).
            passives: new f.SchemaField({
                freeze: int(0, {
                    min: 0,
                    max: 5,
                }), // Neve · Congelar stacks
                windCut: int(0, {
                    min: 0,
                }), // Vento · Cortante/Perfurante taken in the current/last battle
                windBleed: int(0, {
                    min: 0,
                }), // Vento · Sangramento/Infecção taken in the current/last battle
                scars: int(0, {
                    min: 0,
                    max: 4,
                }), // Vento · Cicatrizes: +1 CAR tests each
                windVit: int(0, {
                    min: 0,
                    max: 4,
                }), // Vento · Resistência Vital: +1 VIT tests each
                flameHeat: int(0, {
                    min: 0,
                    max: 60,
                }), // Chamas · Brasas Ardentes: pontos no INIMIGO (dono aplica)
                // Respiração do Veneno (1ª–5ª Formas) + passiva Ninja Assassino.
                toxicCloud: new f.SchemaField({
                    level: int(0, {
                        min: 0,
                        max: 4,
                    }), // Nuvem Tóxica: nível da Forma usado
                    turns: int(0, {
                        min: 0,
                        max: 2,
                    }), // Nuvem Tóxica: turnos restantes (0 = inativa)
                }),
                ninjaPdr: int(0, {
                    min: 0,
                    max: 1,
                }), // Ninja Assassino: +1 PDR temporário até o fim do turno
                rootCd: int(0, {
                    min: 0,
                }), // Espinhos Entrelaçados: CD do escape gravado no ALVO (0 = livre)
                infection: new f.SchemaField({
                    turns: int(0, {
                        min: 0,
                        max: 4,
                    }), // Infecção: turnos restantes (0 = livre)
                    base: int(0, {
                        min: 0,
                    }), // Infecção: max(SAB, FDV) do usuário congelado no uso
                }),
                cortaCura: flag(), // Usuário de Veneno SS: cura/regeneração -50% até o próximo turno
                noHeal: flag(), // Bomba de Gás 1d4=3: proibido curar PDV até o próximo turno
                toxicWound: int(0, {
                    min: 0,
                    max: 3,
                }), // -1 Esquiva/Bloqueio (Ferida Tóxica SS / críticos da Estocada; teto 3, proposta §5.7)
                dual: new f.SchemaField({
                    uses: int(newTurnState().uses, {
                        min: 0,
                    }), // Secundária techniques + Variações used this turn
                }),
                // Respiração do Magma · 6ª Forma: RD fixa contra os tipos listados até o próximo turno do dono.
                formRd: new f.SchemaField({
                    amount: int(0, {
                        min: 0,
                    }),
                    turns: int(0, {
                        min: 0,
                        max: 10,
                    }),
                    types: new f.ArrayField(new f.StringField({ blank: false })),
                    source: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                }),
            }),
            // Bonus reminders (module/core/reminders.mjs): manual ones and the ones passives write.
            reminders: new f.ArrayField(
                new f.SchemaField({
                    id: new f.StringField({
                        required: true,
                        blank: false,
                    }),
                    label: new f.StringField({
                        required: true,
                        blank: false,
                        initial: 'Lembrete',
                    }),
                    scope: new f.StringField({
                        initial: 'todos',
                        choices: Object.keys(REMINDER_SCOPES),
                    }),
                    mode: new f.StringField({
                        initial: '',
                        blank: true,
                        choices: Object.keys(REMINDER_MODES),
                    }),
                    bonus: new f.StringField({
                        initial: '',
                        blank: true,
                    }),
                    channel: new f.StringField({
                        initial: '',
                        blank: true,
                        choices: Object.keys(REMINDER_CHANNELS),
                    }), // Só Bloqueio (Ondulação da Chama): "defesa" também tem Esquiva
                    uses: int(1, {
                        min: 0,
                    }),
                    turns: int(0, {
                        min: 0,
                        max: 10,
                    }), // Duração em inícios do turno do dono (0 = sem tempo); buffs de Forma
                    source: new f.StringField({
                        initial: 'manual',
                    }),
                })
            ),
            // Saved damage-dialog setups (legacy damage presets): name + entries.
            damagePresets: new f.ArrayField(
                new f.SchemaField({
                    id: new f.StringField({
                        required: true,
                        blank: false,
                    }),
                    name: new f.StringField({
                        required: true,
                        blank: false,
                    }),
                    entries: new f.ArrayField(new f.ObjectField()),
                    pdr: int(0, {
                        min: 0,
                    }),
                })
            ),
        };
    }
    prepareDerivedData() {
        const level = this.level;
        // Permanent Gift bonuses count as attributes (also in the PDV/PDR snapshots); temporary ones do not.
        const gift = giftAttributeBonuses(this.gift, level, this.giftAttr);
        const permanent = Object.fromEntries(
            ATTRIBUTE_IDS.map((id) => [id, this.attributes[id] + gift[id]])
        );
        const snapshots = attributeSnapshots(
            permanent,
            this.progression.gain3,
            this.progression.gain7,
            this.progression.gain13,
            this.progression.gain15,
            this.progression.gain19
        );
        const atLevel = currentAttributes(Math.max(1, level), snapshots);
        const attributes = {};
        const attributeSources = {};
        for (const id of ATTRIBUTE_IDS) {
            const gains = atLevel[id] - permanent[id];
            const temp = this.attributeBonus[id];
            attributes[id] = atLevel[id] + temp;
            attributeSources[id] = [
                {
                    label: 'Criação',
                    value: this.attributes[id],
                },
                gains
                    ? {
                          label: 'Ganho de nível',
                          value: gains,
                      }
                    : null,
                gift[id]
                    ? {
                          label: 'Dom do Sangue',
                          value: gift[id],
                      }
                    : null,
                temp
                    ? {
                          label: 'Temporário',
                          value: temp,
                      }
                    : null,
            ].filter(Boolean);
        }
        const bLevel = breathingLevel(level);
        const mtPerceptible = !this.parent?.statuses?.has('inconsciente');
        const mtState = {
            awakened: Boolean(this.mundoTransparente?.awakened),
            grade: Math.trunc(Number(this.mundoTransparente?.grade) || 0),
            perceptible: mtPerceptible,
        };
        const bonuses = resolveBonuses({
            gift: this.gift,
            level,
            metal: this.metal,
            breathingLevel: bLevel,
            fixed: this.bonuses,
            mundoTransparente: mtState,
        });
        // Exaustão (Tipos de Status): nível 1 = -1 em ataque e dano; nível 2 = Destreza -2.
        const ex = exhaustionEffects(this.death.exhaustion);
        if (ex.dex) attributes.dex = Math.max(0, attributes.dex + ex.dex);
        for (const ch of ['acerto', 'danoFixo']) {
            if (ex[ch] && bonuses[ch]) bonuses[ch].total += ex[ch];
        }
        const max =
            level < 1
                ? {
                      pdv: null,
                      pdr: null,
                  }
                : slayerMaxResources({
                      level,
                      origin: this.originId,
                      snapshots,
                      gift: this.gift,
                      level14: this.progression.level14,
                      level20: this.progression.level20,
                      mb2d6: this.progression.mb2d6,
                  });
        this.resources.pdv.max =
            max.pdv === null
                ? null
                : Math.max(0, max.pdv + this.resources.pdv.bonus - this.death.wounds);
        this.resources.pdr.max =
            max.pdr === null ? null : max.pdr + bonuses.pdrMaximo.total + this.resources.pdr.bonus;
        this.resources.folego.max =
            level < 1 ? null : folegoMax(attributes.fdv) + this.resources.folego.bonus;
        // A current value never exceeds its maximum (the max can drop: Metal removed, lower adjustment, GM edit).
        for (const r of Object.values(this.resources)) r.value = clampToMax(r.value, r.max);
        const breathing = resolveBreathing(this.breathing, this.customBreathing);
        const secondaryBreathing = resolveBreathing(
            this.secondaryBreathing,
            this.customSecondaryBreathing
        );
        const secondaryRef = secondaryBreathing ?? this.secondaryBreathing;
        // Without a Secundária there is no pair to classify, even if the Mestre left an override stored.
        const pair = secondaryRef
            ? pairCompatibility(
                  breathing ?? this.breathing,
                  secondaryRef,
                  this.breathingPair.compat
              )
            : { compat: UNDEFINED_COMPAT, source: '', pending: false };
        const { pdr, pdv } = compatCost(pair.compat);
        this.derived = {
            attributes,
            attributeSources,
            snapshots,
            bonuses,
            classRank: classRank(level),
            classVisible: classVisible(level, this.classId),
            patente: patente(level),
            stage: isStage(level),
            movement: movementMeters(attributes.dex, level),
            breathingLevel: bLevel,
            breathing,
            secondaryBreathing,
            secondaryLevel: secondaryBreathingLevel(level, this.classId),
            variationSlots: variationSlots(level, this.classId),
            breathingPair: { ...pair, cost: { pdr, pdv } },
            origin: ORIGINS[this.originId] ?? null,
            mundoTransparente: {
                ...mtState,
                gmAcknowledged: Boolean(this.mundoTransparente?.gmAcknowledged),
                info: MUNDO_TRANSPARENTE_GRADES[mtState.grade] ?? null,
                bonus: mundoTransparenteBonus(mtState),
                critThreshold: mundoTransparenteCritThreshold(20, mtState),
                canAwaken: canAwakenMundoTransparente({
                    level,
                    attributes: atLevel,
                    gmAcknowledged: this.mundoTransparente?.gmAcknowledged,
                    awakened: mtState.awakened,
                }),
                canEvolve: canEvolveMundoTransparente({
                    awakened: mtState.awakened,
                    currentGrade: mtState.grade,
                    level,
                    gmAcknowledged: this.mundoTransparente?.gmAcknowledged,
                }),
                nextGrade:
                    mtState.awakened && mtState.grade >= 1 && mtState.grade < 3
                        ? mtState.grade + 1
                        : null,
                nextMinLevel:
                    mtState.awakened && mtState.grade >= 1 && mtState.grade < 3
                        ? mundoTransparenteMinLevel(mtState.grade + 1)
                        : null,
            },
        };
    }
    /** Refuse to store a current PDV/PDR/Fôlego above the current maximum (sheet input, macros, scripts). */
    async _preUpdate(changes, options, user) {
        const allowed = await super._preUpdate(changes, options, user);
        if (allowed === false) return false;
        for (const [key, r] of Object.entries(this.resources)) {
            const path = `system.resources.${key}.value`;
            const incoming = foundry.utils.getProperty(changes, path);
            if (incoming === undefined || r.max === null) continue;
            const changesMax =
                ['bonus'].some((k) =>
                    foundry.utils.hasProperty(changes, `system.resources.${key}.${k}`)
                ) ||
                [
                    'system.level',
                    'system.metal',
                    'system.bonuses',
                    'system.attributes',
                    'system.gift',
                    'system.progression',
                    'system.originId',
                ].some((p) => foundry.utils.hasProperty(changes, p));
            if (!changesMax) foundry.utils.setProperty(changes, path, clampToMax(incoming, r.max));
        }
    }
}
