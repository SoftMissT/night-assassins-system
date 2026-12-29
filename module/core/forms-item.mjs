/**
 * Formas como Itens: contrato tipado (fases 1 e 3). Um único spec descreve cada campo; daí saem o validador
 * (este arquivo), os campos do DataModel (module/data/forms.mjs), o gerador (tools/lib/formas.mjs) e os testes.
 * Sem `foundry` aqui: roda no Node.
 *
 * Regras de modelo (docs/superpowers/specs/2026-12-24-formas-como-itens-design.md):
 * - Cada Forma tem 4 níveis em `levels`. Nível que a ficha não oferece vira `gap: 'intencional'`, `mechanic: null`.
 * - `mechanic` é enum FECHADO de executores (MECHANICS). `texto` não é executor: é a saída explícita para o que a
 *   ficha não permite tipar, e exige `unresolved` não vazio com arquivo:linha. Nunca é omissão.
 * - Variação ("1ª Variação", "2º Uso") vira Item próprio com o mesmo `groupKey` (ex.: `vento.1`). `itemKey` é o
 *   identificador estável do Item (`vento.1.1`), usado pelos passos de combo.
 * - `cost.pdr: null` = o custo é variável (ver `cost.pdrVariable`) ou a ficha não diz; nunca um número chutado.
 * - `source` (nível) é a referência literal "arquivo:linha" da(s) linha(s) de onde saiu o nível.
 */
import { STATUSES } from './statuses.mjs';
export const FORM_TYPE = 'form';
export const PASSIVE_TYPE = 'breathing-passive';
export const COMBO_TYPE = 'form-combo';
export const ITEM_TYPES = Object.freeze([FORM_TYPE, PASSIVE_TYPE, COMBO_TYPE]);
/** Rótulo curto de cada tipo, para o cabeçalho do sheet somente leitura. */
export const FORM_ITEM_LABELS = Object.freeze({
    form: 'Forma',
    'breathing-passive': 'Passiva de Respiração',
    'form-combo': 'Combinação de Formas',
});
export const LEVEL_NUMBERS = Object.freeze([1, 2, 3, 4]);
export const GAP_INTENTIONAL = 'intencional';
/** Manobras do enum da spec. Chave = palavra da ficha sem acento, exceto as que a spec escreve com acento. */
export const MANEUVER_KEYS = Object.freeze([
    'única',
    'reação',
    'ataque',
    'especial',
    'sequência',
    'passiva',
    'completa',
    'movimento',
]);
/** Como as manobras de uma Forma se combinam: uma só, uma ou outra (ou/barra), ou todas (+, vírgula). */
export const MANEUVER_MODES = Object.freeze(['one', 'or', 'and']);
/**
 * Executores de `mechanic` (módulo puro module/core/forms-exec.mjs). Cada um exige um payload mínimo, conferido em
 * `checkLevel`: sem ele o nível não passa. `texto` não executa nada; só existe para o que a ficha não tipa.
 */
export const MECHANICS = Object.freeze([
    'ataque',
    'ataque-multiplicador',
    'ataque-multiplo',
    'ataque-area',
    'ataque-teste-alvo',
    'ataque-preparado',
    'dano-proximo-ataque',
    'ataque-extra',
    'reacao-bloqueio',
    'reacao-bloqueio-contra-ataque',
    'reacao-contra-ataque',
    'reacao-protecao',
    'status-no-alvo',
    'recurso',
    'utilidade',
    'texto',
]);
export const ATTRS = Object.freeze(['FOR', 'DEX', 'VIT', 'FDV', 'CAR', 'SAB', 'INT']);
/** Testes podem ser de atributo ou de defesa (Esquiva, Bloqueio). */
export const TEST_ATTRS = Object.freeze([...ATTRS, 'ESQUIVA', 'BLOQUEIO']);
/** `indefinido` = a ficha não diz o tipo (fica explícito, não é chutado). */
export const DAMAGE_TYPES = Object.freeze([
    'Cortante',
    'Perfurante',
    'Concussão',
    'Fogo',
    'Congelante',
    'Trovejante',
    'Sonoro',
    'da-arma',
    'indefinido',
    'Ferida',
    'Sangramento',
    'Envenenamento',
    'Necrótico',
    'Ácido',
    'Colapso',
    'Elétrico',
    'Impacto',
    'Mental',
    'Solar',
    'Venenoso',
]);
export const DAMAGE_SCOPES = Object.freeze([
    'alvo',
    'area',
    'proximo-ataque',
    'contra-ataque',
    'aliado',
    'self',
]);
export const DAMAGE_WHEN = Object.freeze([
    'sempre',
    'acerto',
    'falha-no-teste',
    'sucesso-no-teste',
    'bloqueio-sucesso',
    'acerto-critico',
    'inicio-do-turno',
    'entrada-no-patamar',
    'fim-do-estado',
    'movimento',
    // Golpe de técnica com vários ataques: o primeiro (dano da arma) e os seguintes (dados próprios).
    'primeiro-golpe',
    'demais-golpes',
]);
// Energia do Trovão em degraus: cada N pontos vale 1 unidade (floor). Sem Energia no contexto vira problema.
export const PER_UNITS = Object.freeze([
    'pdr-investido',
    'cicatriz',
    'ponto-corrente',
    'brasa-no-alvo',
    'fogo-fatuo',
    'attr',
    'participante',
    'cristal',
    'acerto-forjado',
    'energia-3',
    'energia-5',
    'energia-7',
    'energia-10',
    'anel',
    'dose',
    'acumulo-de-centelha',
    'constelacao',
    'marca',
    'ferocidade',
]);
export const ATTACK_ROLLS = Object.freeze(['acerto', 'nenhum', 'teste-alvo', 'automatico']);
export const ATTACK_VS = Object.freeze(['defesa', 'esquiva', 'nenhum']);
export const COST_KINDS = Object.freeze(['exaustao', 'pdv', 'pdk', 'recurso', 'cicatriz']);
export const COST_WHEN = Object.freeze(['uso', 'apos-execucao', 'por-turno']);
export const APPLY_STACKING = Object.freeze([
    'renova',
    'soma',
    'substitui',
    'nenhum',
    'soma-por-forma',
]);
export const APPLY_CONDITIONS = Object.freeze([
    'sempre',
    'acerto',
    'acerto-critico',
    'falha-no-teste',
    'dano-ao-pdv',
    'bloqueio-sucesso',
    'dois-acertos-no-alvo',
    'alvo-bloqueia-e-e-atingido',
    'falha-vit',
    'fim-da-execucao',
    'ao-atingir-patamar',
    'dano-maior-que-30',
    'sucesso-no-teste',
]);
export const BUFF_TARGETS = Object.freeze(['self', 'alvo', 'aliado']);
export const BUFF_STATS = Object.freeze([
    'acerto',
    'bloqueio',
    'esquiva',
    'defesa',
    'vit',
    'dano-arma',
    'dano-final',
    'vantagem-acerto',
    'furtividade',
    'rd',
    'anulacao',
    'reducao-pct',
    'deslocamento',
    'vantagem-defesa',
    'anulacao-ataque',
    'anulacao-condicao',
    'iniciativa',
    'desvantagem',
    'FOR',
    'FDV',
]);
export const BUFF_DURATIONS = Object.freeze([
    'turno',
    'rodada',
    'ataque',
    'reacao',
    'proximo-ataque',
    'combate',
    'execucao',
    'enquanto-acumulo',
    'enquanto-area',
]);
export const BUFF_STACKING = Object.freeze(['soma', 'substitui', 'nao-acumula']);
export const RESOURCE_WHEN = Object.freeze([
    'uso',
    'acerto',
    'bloqueio',
    'contra-ataque',
    'acerto-critico',
    'dano-sofrido',
    'descanso-longo',
    'turno',
    'aliado-compativel',
    'falha-no-teste',
    'sucesso-no-teste',
    'esquiva',
    'movimento',
    'condicao-resistida',
]);
export const RESOURCE_TARGETS = Object.freeze(['self', 'aliado', 'inimigo', 'aliados-compativeis']);
export const AREA_SHAPES = Object.freeze(['nenhuma', 'circulo', 'linha', 'cone']);
export const REQUIRES_KINDS = Object.freeze([
    'posicao-acima',
    'distancia-minima',
    'adjacencia',
    'ataque-recebido',
    'dex-minima',
    'nivel-respiracao',
    'aliado-compativel',
    'forma-anterior',
    'fogo-fatuo-minimo',
    'acao-especial',
    'aliado-proximo',
    'bloqueio-sucedido',
    'estado-ativo',
    'recurso-minimo',
]);
/** Tipo de passiva: o que a seção da ficha é, além de "passiva". */
export const PASSIVE_KINDS = Object.freeze([
    'passiva',
    'estado',
    'recurso',
    'tecnica',
    'regra',
    'introducao',
    'exemplo',
    'resumo',
    'notas',
    'referencia',
    'indice',
]);
const STATUS_KEYS = Object.freeze(STATUSES.map((s) => s.id ?? s.key));
export const DICE = /^\d+d\d+$/;
/* ------------------------------------------------------------------ spec tipado */
const S = (o = {}) => ({
    t: 'str',
    ...o,
});
const I = (o = {}) => ({
    t: 'int',
    ...o,
});
const N = (o = {}) => ({
    t: 'num',
    ...o,
});
const B = () => ({
    t: 'bool',
});
const L = (of) => ({
    t: 'list',
    of,
});
const O = (keys, o = {}) => ({
    t: 'obj',
    keys,
    ...o,
});
const LIMITS = O({
    perTurn: I({
        min: 0,
        nullable: true,
    }),
    perCombat: I({
        min: 0,
        nullable: true,
    }),
    perRound: I({
        min: 0,
        nullable: true,
    }),
    cooldown: I({
        min: 0,
        nullable: true,
    }),
});
const COST = O({
    pdr: I({
        min: 0,
        nullable: true,
    }),
    pdrVariable: O(
        {
            min: I({
                min: 0,
            }),
            maxAttr: S({
                enum: ['', 'DEX'],
            }),
            maxMult: I({
                min: 0,
            }),
            // Teto fixo do investimento (ex.: Íris do Céu Noturno, 2 a 5 PDR). Com `max`, `maxAttr` fica '' e `maxMult` 0.
            max: I({
                min: 0,
                nullable: true,
            }),
        },
        {
            nullable: true,
        }
    ),
    pdrCondition: S({
        enum: ['sempre', 'sucesso-preparacao', 'sucesso-teste', 'opcional'],
    }),
    // Custo quando o teste da própria Forma (`test`) é bem-sucedido; `pdr` vale na falha. Só com `pdrCondition` 'sucesso-teste'.
    pdrSucesso: I({
        min: 0,
        nullable: true,
    }),
    extras: L(
        O({
            kind: S({
                enum: COST_KINDS,
            }),
            amount: I({
                min: 0,
            }),
            resource: S({
                blank: true,
            }),
            when: S({
                enum: COST_WHEN,
            }),
            all: B(),
            max: I({
                min: 0,
                nullable: true,
            }),
        })
    ),
    upkeep: O(
        {
            amount: I({
                min: 0,
            }),
            resource: S(),
            per: S({
                enum: ['turno'],
            }),
        },
        {
            nullable: true,
        }
    ),
    pdv: I({
        min: 0,
        nullable: true,
    }),
});
const ATTACK = O({
    roll: S({
        enum: ATTACK_ROLLS,
    }),
    bonus: I(),
    advantage: B(),
    attrs: L(
        S({
            enum: ATTRS,
        })
    ),
    critMin: I({
        min: 1,
        max: 20,
        nullable: true,
    }),
    count: I({
        min: 1,
    }),
    perAttackRoll: B(),
    vs: S({
        enum: ATTACK_VS,
    }),
    critical: S({
        enum: ['nenhum', 'automatico'],
    }),
    extraAttacks: I({
        min: 0,
    }),
    conditionalBonus: L(
        O({
            resource: S(),
            min: I({
                min: 0,
            }),
            bonus: I(),
        })
    ),
});
const DAMAGE = L(
    O({
        dice: S({
            blank: true,
            pattern: DICE,
        }),
        flat: I(),
        attrs: L(
            S({
                enum: ATTRS,
            })
        ),
        weapon: O(
            {
                mode: S({
                    enum: ['soma', 'multiplica'],
                }),
                multiplier: I({
                    min: 1,
                }),
                attrsBefore: L(
                    S({
                        enum: ATTRS,
                    })
                ),
            },
            {
                nullable: true,
            }
        ),
        perUnit: O(
            {
                unit: S({
                    enum: PER_UNITS,
                }),
                attr: S({
                    enum: ['', ...ATTRS],
                }),
                min: I({
                    min: 0,
                }),
                max: I({
                    min: 0,
                    nullable: true,
                }),
            },
            {
                nullable: true,
            }
        ),
        flatPerUnit: I(),
        type: S({
            enum: DAMAGE_TYPES,
        }),
        scope: S({
            enum: DAMAGE_SCOPES,
        }),
        when: S({
            enum: DAMAGE_WHEN,
        }),
        perTarget: B(),
        ignoresResistance: B(),
        afterMultiplier: B(),
        // Gatilho do alvo: só causa se o alvo tiver o recurso (mínimo) ou o status. Ausente no contexto = problema.
        // Gatilho: quem='alvo' (recurso ou estado do inimigo) ou quem='self' (recurso ou estado do próprio usuário); faixa min..max.
        trigger: O(
            {
                quem: S({
                    enum: ['alvo', 'self'],
                }),
                resource: S({
                    blank: true,
                }),
                status: S({
                    blank: true,
                }),
                min: I({
                    min: 0,
                    nullable: true,
                }),
                max: I({
                    min: 0,
                    nullable: true,
                }),
            },
            {
                nullable: true,
            }
        ),
        // Só causa no Nível de Respiração indicado (ex.: reaquecimento 2d8 no 3º, 3d8 no 4º). null = sempre.
        breathingLevel: I({
            min: 1,
            max: 4,
            nullable: true,
        }),
        // Acerto Crítico usa o valor máximo dos dados, em vez de rolar (Crítico Congelante da Nevasca).
        maxOnCrit: B(),
    })
);
const TEST = O(
    {
        attr: S({
            enum: ['', ...TEST_ATTRS],
        }),
        cd: O({
            base: I({
                min: 0,
                nullable: true,
            }),
            attrs: L(
                S({
                    enum: ATTRS,
                })
            ),
            levelHalf: B(),
            fromRoll: S({
                enum: ['', 'acerto'],
            }),
            perDamage: I({
                min: 1,
                nullable: true,
            }),
        }),
        onSuccess: S({
            enum: ['nada', 'metade', 'evita'],
        }),
        onFail: S({
            enum: ['nada', 'dano', 'status', 'dano-e-status'],
        }),
        once: S({
            enum: ['nenhum', 'por-ativacao', 'por-execucao'],
        }),
        who: S({
            enum: ['alvo', 'self'],
        }),
    },
    {
        nullable: true,
    }
);
const APPLY = L(
    O({
        status: S({
            enum: STATUS_KEYS,
            blank: true,
        }),
        dice: S({
            blank: true,
            pattern: DICE,
        }),
        // Valor fixo por turno (Sangramento de 4 pontos). 0 = sem valor fixo.
        flat: I({
            min: 0,
        }),
        amountAttrs: L(
            S({
                enum: ATTRS,
            })
        ),
        perTurn: B(),
        duration: O({
            turns: I({
                min: 0,
                nullable: true,
            }),
            until: S({
                enum: ['', 'proximo-turno', 'fim-combate', 'execucao'],
            }),
        }),
        stacking: S({
            enum: APPLY_STACKING,
        }),
        condition: S({
            enum: APPLY_CONDITIONS,
        }),
        once: B(),
        test: TEST,
        recover: S({
            blank: true,
        }),
    })
);
const BUFF = L(
    O({
        target: S({
            enum: BUFF_TARGETS,
        }),
        stat: S({
            enum: BUFF_STATS,
        }),
        // Número com casas (deslocamento de 1,5 m). Atributo de `attr` soma por cima.
        value: N(),
        // Redução ou bônus com dados (ex.: Barreira Sísmica 1d6 + FOR): o dado sai no plano, somado ao atributo de `attr`.
        dice: S({
            blank: true,
            pattern: DICE,
        }),
        // Valor somado ao atributo do ator (ex.: +FDV na Abaixo de Zero). '' = só o número de `value`.
        attr: S({
            enum: ['', ...ATTRS],
        }),
        // Subtrai o atributo (Pedra 3: -(1 + FOR)). attrOpt = atributos à escolha do praticante (ctx.escolha).
        attrNeg: B(),
        attrOpt: L(
            S({
                enum: ATTRS,
            })
        ),
        // Metade do atributo de `attr`, arredondada para cima (Metalizado: metade da VIT).
        attrHalf: B(),
        duration: S({
            enum: BUFF_DURATIONS,
        }),
        // Duração em turnos fixos (`turns`) ou igual a um atributo (`turnsAttr`, ex.: turnos = CAR). Os dois vazios = sem contagem.
        turns: I({
            min: 0,
            nullable: true,
        }),
        turnsAttr: S({
            enum: ['', ...ATTRS],
        }),
        stacking: S({
            enum: BUFF_STACKING,
        }),
        condition: S({
            blank: true,
        }),
        minBreathingLevel: I({
            min: 1,
            max: 4,
            nullable: true,
        }),
        // Quando o bônus vale: '' = sempre; falha/sucesso no teste que a própria Forma faz (ex.: Inverno Sombrio).
        when: S({
            enum: ['', 'falha-no-teste', 'sucesso-no-teste'],
        }),
    })
);
const RESOURCE = L(
    O({
        name: S(),
        target: S({
            enum: RESOURCE_TARGETS,
        }),
        gain: I({
            min: 0,
        }),
        spend: I({
            min: 0,
        }),
        cap: I({
            min: 0,
            nullable: true,
        }),
        when: S({
            enum: RESOURCE_WHEN,
        }),
        per: I({
            min: 0,
            nullable: true,
        }),
        condition: S({
            blank: true,
        }),
        mode: S({
            enum: ['', 'soma', 'maior-com-folego', 'metade-do-menor-entre-reserva-e-dano-direto'],
        }),
        // Gasta todo o recurso disponível (até o teto de `cap` do próprio recurso, se houver).
        spendAll: B(),
        // Gatilho do próprio usuário ou do alvo (faixa min..max), como no dano; Maré Crescente e faixas de Cristais.
        trigger: O(
            {
                quem: S({
                    enum: ['alvo', 'self'],
                }),
                resource: S({
                    blank: true,
                }),
                status: S({
                    blank: true,
                }),
                min: I({
                    min: 0,
                    nullable: true,
                }),
                max: I({
                    min: 0,
                    nullable: true,
                }),
            },
            {
                nullable: true,
            }
        ),
        breathingLevel: I({
            min: 1,
            max: 4,
            nullable: true,
        }),
        // Recuperação com dados e atributos (ex.: 1d6 + FDV de PDV). Dado vazio = só o `gain`.
        dice: S({
            blank: true,
            pattern: DICE,
        }),
        attrs: L(
            S({
                enum: ATTRS,
            })
        ),
    })
);
const LEVEL = O({
    level: I({
        min: 1,
        max: 4,
    }),
    gap: S({
        enum: ['', GAP_INTENTIONAL],
    }),
    mechanic: S({
        enum: MECHANICS,
        nullable: true,
    }),
    source: S({
        blank: true,
    }),
    cost: COST,
    attack: ATTACK,
    damage: DAMAGE,
    test: TEST,
    apply: APPLY,
    buff: BUFF,
    resource: RESOURCE,
    limits: LIMITS,
    area: O(
        {
            shape: S({
                enum: AREA_SHAPES,
            }),
            radius: N({
                min: 0,
                nullable: true,
            }),
            length: N({
                min: 0,
                nullable: true,
            }),
            maxTargets: I({
                min: 0,
                nullable: true,
            }),
            includesAllies: B(),
            // Área que persiste (ex.: Labirinto de Gelo por 3 turnos). null = instantânea.
            turns: I({
                min: 0,
                nullable: true,
            }),
        },
        {
            nullable: true,
        }
    ),
    move: O(
        {
            distance: N({
                min: 0,
                nullable: true,
            }),
            noOA: B(),
        },
        {
            nullable: true,
        }
    ),
    range: O(
        {
            m: N({
                min: 0,
                nullable: true,
            }),
            target: S({
                enum: ['', 'inimigo', 'aliado', 'area'],
            }),
        },
        {
            nullable: true,
        }
    ),
    requires: L(
        O({
            kind: S({
                enum: REQUIRES_KINDS,
            }),
            value: S({
                blank: true,
            }),
        })
    ),
    choice: L(
        S({
            blank: true,
        })
    ),
    // Estados removidos pelo nível (ex.: Cura de Hemodiálise), imunidades e deslocamento forçado (+ empurra, - puxa).
    remove: L(
        S({
            enum: STATUS_KEYS,
        })
    ),
    immunity: L(
        S({
            enum: STATUS_KEYS,
        })
    ),
    push: N({
        nullable: true,
    }),
    unresolved: L(
        S({
            blank: true,
        })
    ),
    note: S({
        blank: true,
    }),
    // Manobra própria deste nível, quando ela difere da do Item (Hemodiálise: Reação a partir do nível 3).
    maneuver: O(
        {
            label: S(),
            mode: S({
                enum: MANEUVER_MODES,
            }),
            keys: L(
                S({
                    enum: MANEUVER_KEYS,
                })
            ),
        },
        {
            nullable: true,
            optional: true,
        }
    ),
});
const MANEUVER = O({
    label: S(),
    mode: S({
        enum: MANEUVER_MODES,
    }),
    keys: L(
        S({
            enum: MANEUVER_KEYS,
        })
    ),
});
const EFFECT = O({
    name: S(),
    note: S({
        blank: true,
    }),
});
const STEP = O({
    form: S(),
    role: S({
        blank: true,
    }),
    note: S({
        blank: true,
    }),
});
const LIST_STR = L(
    S({
        blank: true,
    })
);
/** Spec de cada tipo. `KEYS` sai daqui; `formsSchemas` (DataModel) também. */
export const SPEC = Object.freeze({
    level: LEVEL,
    maneuver: MANEUVER,
    effect: EFFECT,
    step: STEP,
    form: O({
        breathing: S(),
        catalogId: S({
            blank: true,
        }),
        itemKey: S(),
        groupKey: S({
            blank: true,
        }),
        variantLabel: S({
            blank: true,
        }),
        order: I({
            min: 1,
            max: 99,
        }),
        name: S(),
        nameJp: S({
            blank: true,
        }),
        sheet: S({
            blank: true,
        }),
        maneuver: MANEUVER,
        requiredBreathingLevel: I({
            min: 1,
            max: 4,
        }),
        levelsShared: B(),
        // Os níveis são quantidade (ex.: Sementes Acopladas, 1 a 4 sementes), não Nível de Respiração: a trava de Nível não vale.
        niveisSaoQuantidade: B(),
        note: S({
            blank: true,
        }),
        levels: L(LEVEL),
        variants: L(
            O({
                label: S(),
                maneuver: MANEUVER,
                levels: L(LEVEL),
                note: S({
                    blank: true,
                }),
            })
        ),
        effects: L(EFFECT),
        uncertain: LIST_STR,
        unresolved: LIST_STR,
        source: S({
            blank: true,
        }),
    }),
    'breathing-passive': O({
        breathing: S(),
        order: I({
            min: 0,
            max: 999,
        }),
        name: S(),
        nameJp: S({
            blank: true,
        }),
        sheet: S({
            blank: true,
        }),
        kind: S({
            enum: PASSIVE_KINDS,
        }),
        note: S({
            blank: true,
        }),
        effects: L(EFFECT),
        uncertain: LIST_STR,
        unresolved: LIST_STR,
        source: S({
            blank: true,
        }),
        resources: L(
            O({
                name: S(),
                unit: S(),
                cap: I({
                    min: 0,
                    nullable: true,
                }),
                gains: L(
                    O({
                        when: S({
                            enum: RESOURCE_WHEN,
                        }),
                        amount: I({
                            min: 0,
                        }),
                        faixa: O(
                            {
                                min: I({
                                    min: 0,
                                }),
                                max: I({
                                    min: 0,
                                    nullable: true,
                                }),
                            },
                            {
                                nullable: true,
                            }
                        ),
                        per: I({
                            min: 0,
                            nullable: true,
                        }),
                        damageTypes: L(
                            S({
                                enum: DAMAGE_TYPES,
                            })
                        ),
                        condition: S({
                            blank: true,
                        }),
                        bonusIfSwitch: I({
                            min: 0,
                        }),
                    })
                ),
                // `amount` = quantas unidades se perdem (2 Cristais); null = não dito ou tudo (ver `condition`).
                losses: L(
                    O({
                        when: S({
                            blank: true,
                        }),
                        amount: I({
                            min: 0,
                            nullable: true,
                        }),
                        condition: S({
                            blank: true,
                        }),
                    })
                ),
                spends: L(
                    O({
                        stat: S({
                            enum: BUFF_STATS,
                        }),
                        value: I(),
                        dice: S({
                            blank: true,
                            pattern: DICE,
                        }),
                        rate: I({
                            min: 1,
                        }),
                        condition: S({
                            blank: true,
                        }),
                    })
                ),
                tiers: L(
                    O({
                        at: I({
                            min: 0,
                        }),
                        buff: BUFF,
                        damage: DAMAGE,
                        apply: APPLY,
                        note: S({
                            blank: true,
                        }),
                    })
                ),
                recover: O(
                    {
                        fraction: N({
                            min: 0,
                        }),
                        of: S({
                            enum: ['', 'menor-entre-reserva-e-dano-direto'],
                        }),
                        perRound: I({
                            min: 0,
                        }),
                        rounding: S({
                            enum: ['', 'baixo'],
                        }),
                    },
                    {
                        nullable: true,
                    }
                ),
                clearsAt: S({
                    enum: ['', 'combate', 'descanso'],
                }),
            })
        ),
        states: L(
            O({
                name: S(),
                effects: BUFF,
            })
        ),
        limits: LIMITS,
    }),
    'form-combo': O({
        breathing: S(),
        order: I({
            min: 0,
            max: 999,
        }),
        name: S(),
        sheet: S({
            blank: true,
        }),
        steps: L(STEP),
        levels: L(LEVEL),
        fixedCost: I({
            min: 0,
            nullable: true,
        }),
        costUnit: S({
            blank: true,
        }),
        limit: S({
            blank: true,
        }),
        limits: LIMITS,
        requires: S({
            blank: true,
        }),
        finisher: S({
            blank: true,
        }),
        note: S({
            blank: true,
        }),
        uncertain: LIST_STR,
        unresolved: LIST_STR,
        source: S({
            blank: true,
        }),
    }),
});
/** Chaves aceitas em cada tipo (derivadas do spec). O validador recusa chave fora daqui. */
export const KEYS = Object.freeze({
    form: Object.freeze(Object.keys(SPEC.form.keys)),
    'breathing-passive': Object.freeze(Object.keys(SPEC['breathing-passive'].keys)),
    'form-combo': Object.freeze(Object.keys(SPEC['form-combo'].keys)),
    level: Object.freeze(Object.keys(LEVEL.keys)),
    variant: Object.freeze(['label', 'maneuver', 'levels', 'note']),
    maneuver: Object.freeze(Object.keys(MANEUVER.keys)),
    effect: Object.freeze(Object.keys(EFFECT.keys)),
    step: Object.freeze(Object.keys(STEP.keys)),
});
/* ------------------------------------------------------------------ validador */
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Confere `value` contra um nó do spec. Registra cada problema com `where` (caminho do campo). */
export function validateSpec(value, spec, where, problems) {
    if (value === null && spec.nullable) return;
    switch (spec.t) {
        case 'str': {
            if (typeof value !== 'string') return problems.push(`${where}: precisa ser texto`);
            if (!spec.blank && value === '' && !(spec.enum ?? []).includes(''))
                problems.push(`${where}: texto vazio`);
            if (spec.enum && !spec.enum.includes(value))
                problems.push(`${where}: valor fora do enum: ${value}`);
            if (spec.pattern && value !== '' && !spec.pattern.test(value))
                problems.push(`${where}: formato inválido: ${value}`);
            return;
        }
        case 'int':
        case 'num': {
            const ok =
                spec.t === 'int'
                    ? Number.isInteger(value)
                    : typeof value === 'number' && Number.isFinite(value);
            if (!ok)
                return problems.push(
                    `${where}: precisa ser ${spec.t === 'int' ? 'inteiro' : 'número'}`
                );
            if (spec.min !== undefined && value < spec.min)
                problems.push(`${where}: abaixo do mínimo ${spec.min}: ${value}`);
            if (spec.max !== undefined && value > spec.max)
                problems.push(`${where}: acima do máximo ${spec.max}: ${value}`);
            return;
        }
        case 'bool':
            if (typeof value !== 'boolean') problems.push(`${where}: precisa ser booleano`);
            return;
        case 'list':
            if (!Array.isArray(value)) return problems.push(`${where}: precisa ser lista`);
            value.forEach((v, i) => validateSpec(v, spec.of, `${where}[${i}]`, problems));
            return;
        case 'obj': {
            if (!isObj(value)) return problems.push(`${where}: precisa ser objeto`);
            for (const k of Object.keys(value))
                if (!(k in spec.keys)) problems.push(`${where}: chave fora do schema: ${k}`);
            for (const [k, sub] of Object.entries(spec.keys)) {
                // `optional`: chave que só alguns Itens carregam (ex.: Reação de um nível específico). Ausente é válida.
                if (!(k in value)) {
                    if (!sub.optional) problems.push(`${where}: falta a chave ${k}`);
                } else validateSpec(value[k], sub, `${where}.${k}`, problems);
            }
            return;
        }
        default:
            throw new Error(`spec desconhecido: ${spec.t}`);
    }
}
/**
 * Regras por mecânica: payload mínimo que o executor precisa. Sem ele, o nível não passa; `texto` exige
 * `unresolved` com a cláusula que ficou de fora.
 */
export function mechanicProblems(level) {
    const m = level.mechanic;
    const out = [];
    const hasDamage = level.damage.length > 0;
    const hasBuff = (stat) => level.buff.some((b) => b.stat === stat && b.value > 0);
    switch (m) {
        case 'ataque':
            if (!hasDamage && !level.apply.length) out.push('ataque sem dano nem status');
            break;
        case 'ataque-multiplicador':
            if (!level.damage.some((d) => d.weapon?.mode === 'multiplica'))
                out.push('multiplicador sem dano da arma multiplicado');
            break;
        case 'ataque-multiplo':
            if (level.attack.count < 2 && level.attack.extraAttacks < 1)
                out.push('ataque múltiplo sem count >= 2 nem extraAttacks');
            break;
        case 'ataque-area':
            if (!level.area || level.area.shape === 'nenhuma') out.push('ataque em área sem area');
            if (!hasDamage) out.push('ataque em área sem dano');
            break;
        case 'ataque-teste-alvo':
        case 'ataque-preparado':
            if (!level.test) out.push(`${m} sem test`);
            break;
        case 'dano-proximo-ataque':
            if (!level.damage.some((d) => d.scope === 'proximo-ataque'))
                out.push('dano-proximo-ataque sem dano de escopo proximo-ataque');
            break;
        case 'ataque-extra':
            if (level.attack.extraAttacks < 1) out.push('ataque-extra sem extraAttacks');
            break;
        case 'reacao-bloqueio':
            if (!hasBuff('bloqueio')) out.push('reação de bloqueio sem buff de bloqueio');
            break;
        case 'reacao-bloqueio-contra-ataque':
            if (!hasBuff('bloqueio')) out.push('contra-ataque condicionado sem buff de bloqueio');
            if (!level.damage.some((d) => d.when === 'bloqueio-sucesso'))
                out.push('contra-ataque condicionado sem dano por bloqueio-sucesso');
            break;
        case 'reacao-contra-ataque':
            if (!hasDamage) out.push('contra-ataque sem dano');
            break;
        case 'reacao-protecao':
            if (!hasBuff('bloqueio')) out.push('proteção sem buff de bloqueio');
            if (!level.range) out.push('proteção sem range');
            break;
        case 'status-no-alvo':
            if (!level.apply.length) out.push('status-no-alvo sem apply');
            break;
        case 'recurso':
            if (!level.resource.length) out.push('recurso sem resource');
            break;
        case 'utilidade':
            if (
                !level.buff.length &&
                !level.resource.length &&
                !level.limits.perTurn &&
                !level.requires.length
            )
                out.push('utilidade sem buff, resource, limite ou requisito');
            break;
        case 'texto':
            if (!level.unresolved.length) out.push('texto sem unresolved');
            break;
        default:
            break;
    }
    return out;
}
/**
 * Um nível: mecânica do enum, lacuna só com `gap` (mecânica nula), payload mínimo por mecânica, status do
 * `apply` existente em statuses.mjs e `source` preenchida quando o nível não é lacuna.
 */
export function checkLevel(level, where, problems) {
    validateSpec(level, LEVEL, where, problems);
    if (!isObj(level)) return;
    const gap = level.gap ?? '';
    if (gap === GAP_INTENTIONAL) {
        if (level.mechanic !== null)
            problems.push(`${where}: lacuna intencional com mecânica (deve ser null)`);
        return;
    }
    if (!MECHANICS.includes(level.mechanic)) {
        problems.push(`${where}: mecânica fora do enum: ${level.mechanic}`);
        return;
    }
    if (!level.source) problems.push(`${where}: nível sem source (arquivo:linha)`);
    for (const p of mechanicProblems(level)) problems.push(`${where} (${level.mechanic}): ${p}`);
    if (level.cost.pdr !== null && level.cost.pdrVariable)
        problems.push(`${where}: pdr fixo e pdrVariable ao mesmo tempo`);
    const pv = level.cost.pdrVariable;
    if (pv) {
        if (pv.max === null && !pv.maxAttr)
            problems.push(`${where}: pdrVariable sem teto (max ou maxAttr)`);
        if (pv.max !== null && pv.min > pv.max)
            problems.push(`${where}: pdrVariable com mínimo acima do teto`);
    }
    const sucessoTeste = level.cost.pdrCondition === 'sucesso-teste';
    if (sucessoTeste !== (level.cost.pdrSucesso !== null))
        problems.push(`${where}: pdrCondition 'sucesso-teste' e pdrSucesso andam juntos`);
    if (sucessoTeste) {
        if (level.cost.pdr === null) problems.push(`${where}: custo de falha (pdr) ausente`);
        if (!level.test) problems.push(`${where}: custo condicional sem teste`);
        if (level.cost.pdr !== null && level.cost.pdrSucesso > level.cost.pdr)
            problems.push(`${where}: custo de sucesso acima do custo de falha`);
    }
}
/** Problemas de um documento (system) de um tipo. Lista vazia = válido. Não confere IDs de steps (ver checkComboSteps). */
export function validateSystem(type, system) {
    const problems = [];
    if (!ITEM_TYPES.includes(type)) return [`tipo fora da lista: ${type}`];
    if (!isObj(system)) return ['system precisa ser objeto'];
    validateSpec(system, SPEC[type], type, problems);
    if (!isObj(system)) return problems;
    if (type === FORM_TYPE) {
        if (system.levels?.length !== 4) problems.push('form: levels precisa ter 4 níveis');
        else
            system.levels.forEach((l, i) => {
                if (l?.level !== i + 1)
                    problems.push(`form.levels[${i}]: ordem de nível errada (${l?.level})`);
                checkLevel(l, `form.levels[${i}]`, problems);
            });
        for (const [i, v] of (system.variants ?? []).entries()) {
            if (v.levels?.length !== 4) problems.push(`form.variants[${i}]: precisa de 4 níveis`);
            else
                v.levels.forEach((l, j) =>
                    checkLevel(l, `form.variants[${i}].levels[${j}]`, problems)
                );
        }
    }
    if (type === COMBO_TYPE && system.levels) {
        // Fluxo com dano por nível: 0 níveis (combo puro) ou 4 níveis, cada um conferido como nível de Forma.
        if (system.levels.length !== 0 && system.levels.length !== 4)
            problems.push('combo: levels precisa ter 0 ou 4 níveis');
        else system.levels.forEach((l, i) => checkLevel(l, `combo.levels[${i}]`, problems));
    }
    if (type === PASSIVE_TYPE) {
        for (const [i, r] of (system.resources ?? []).entries()) {
            for (const [j, t] of (r.tiers ?? []).entries()) {
                for (const a of t.apply ?? [])
                    if (a.status && !STATUS_KEYS.includes(a.status))
                        problems.push(
                            `passiva.resources[${i}].tiers[${j}]: status fora de statuses.mjs: ${a.status}`
                        );
            }
        }
    }
    return problems;
}
/**
 * Confere os steps de um combo contra as chaves de Item emitidas (`itemKey`). Cada passo precisa resolver para uma
 * chave que existe: referência quebrada é erro, não palpite.
 */
export function checkComboSteps(system, knownKeys) {
    return (system.steps ?? [])
        .filter((s) => !knownKeys.has(s.form))
        .map((s) => `form-combo "${system.name}": step sem Item emitido: ${s.form}`);
}
