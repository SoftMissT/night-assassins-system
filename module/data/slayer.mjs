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
import {
	BONUS_CHANNELS,
	giftAttributeBonuses,
	resolveBonuses
} from '../core/bonuses.mjs';
import {
	breathingLevel,
	classVisible,
	isStage,
	patente
} from '../core/levels.mjs';
import {
	resolveBreathing
} from '../core/breathing.mjs';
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
import {
	clampToMax
} from '../core/combat.mjs';
import {
	exhaustionEffects
} from '../core/status-ticks.mjs';
import {
	movementAfterStatuses
} from '../core/status-rules.mjs';
import {
	concentracaoBonus,
	concentracaoEstagios,
	treinoConcluido,
	treinoRecompensas,
} from '../core/respiracoes-suporte.mjs';
import {
	REMINDER_CHANNELS,
	REMINDER_MODES,
	REMINDER_SCOPES
} from '../core/reminders.mjs';
import {
	MUNDO_TRANSPARENTE_GRADES,
	canAwakenMundoTransparente,
	canEvolveMundoTransparente,
	mundoTransparenteBonus,
	mundoTransparenteCritThreshold,
	mundoTransparenteMinLevel,
} from '../core/mundo-transparente.mjs';
import {
	AETHERION_HIT_BONUS,
	BAPTISMS,
	BLADE_COLORS,
	INTEGRATION_STAGES,
	PACTO_STAGES,
	POSSESSION_PHASES,
	almaColorBonuses,
	almaFormPdrReduction,
	almaPdrMaxBonus,
	canAdvanceStage,
	liberationProgress,
} from '../core/pacto.mjs';
import {
	MARCA_RESISTANCES,
	canAwakenMarca,
	isNascidoMarcado,
	marcaAttributeBonuses,
	marcaAwakenCd,
	marcaCorteSpec,
	marcaCritThreshold,
	marcaEndPrice,
	marcaOniSenseMeters,
	marcaResonanceMeters,
	resolveScarAttr,
} from '../core/marca.mjs';
import {
	breathingResourceMax,
	mergedBreathingResourceDefs,
	metalTemperaturaBlockBonus,
} from '../core/breathing-resources.mjs';
import { bonusForjado, FORJADO_TURNOS, magnetismoAtivo } from '../core/metal-forge.mjs';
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
		const int = (initial = 0, extra = {}) => new f.NumberField({
			required: true,
			nullable: false,
			integer: true,
			initial,
			...extra,
		});
		const flag = () => new f.BooleanField({
			initial: false,
		});
		const attrChoice = () => new f.StringField({
			initial: '',
			blank: true,
			choices: ['', ...ATTRIBUTE_IDS],
		});
		// value = current amount; bonus = GM adjustment added on top of the rule maximum.
		const resource = () => new f.SchemaField({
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
			// Dinheiro da mesa, na moeda do mundo (setting currencyName/currencySymbol). Inteiro >= 0; padrão 0 para fichas antigas.
			money: int(0, {
				min: 0,
			}),
			proficientWeapon: new f.StringField({
				initial: '',
			}),
			creation: new f.SchemaField({
				catalogVersion: int(1, {
					min: 1,
				}),
				method: new f.StringField({
					initial: '',
					blank: true,
					choices: ['', 'standard', 'roll', 'discord'],
				}),
				pool: new f.ArrayField(new f.NumberField({
					integer: true,
					min: 1,
				})),
				originMethod: new f.StringField({
					initial: '',
				}),
				originRoll: new f.NumberField({
					nullable: true,
					initial: null,
					integer: true,
				}),
				originRolls: new f.ArrayField(new f.NumberField({
					integer: true,
				})),
				giftMethod: new f.StringField({
					initial: '',
				}),
				giftRolls: new f.ArrayField(new f.NumberField({
					integer: true,
				})),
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
				initial: {
					name: '',
					description: '',
					forms: [],
				},
			}),
			// Usuário de Duas Respirações: the Secundária has the same shape as the Primária above.
			secondaryBreathing: new f.StringField({
				initial: '',
			}),
			customSecondaryBreathing: new f.ObjectField({
				initial: {
					name: '',
					description: '',
					forms: [],
				},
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
			variations: new f.ArrayField(new f.SchemaField({
				id: new f.StringField({
					initial: '',
				}),
				name: new f.StringField({
					initial: '',
				}),
				type: new f.StringField({
					initial: 'menor',
					choices: ['menor', 'derivada', 'composta'],
				}),
				baseBreathing: new f.StringField({
					initial: 'primaria',
					choices: ['primaria', 'secundaria'],
				}),
				baseFormId: new f.StringField({
					initial: '',
				}),
				influenceBreathing: new f.StringField({
					initial: 'secundaria',
					choices: ['primaria', 'secundaria'],
				}),
				traits: new f.ArrayField(new f.StringField({
					choices: ['elemento', 'forma', 'movimento', 'condicao', 'defesa', 'ritmo', ],
				})),
				action: new f.StringField({
					initial: '',
				}),
				extraCost: int(0, {
					min: 0,
				}), // PDR added by the Variação itself, besides compatibility
				targetArea: new f.StringField({
					initial: '',
				}),
				effect: new f.StringField({
					initial: '',
				}),
				limitation: new f.StringField({
					initial: '',
				}),
				description: new f.StringField({
					initial: '',
				}),
				approved: flag(), // not usable until the Mestre approves
				learnedAtRank: new f.StringField({
					initial: '',
				}),
			})),
			gift: new f.StringField({
				initial: '',
			}),
			giftAttr: attrChoice(), // Marca do Destino: chosen attribute
			metal: new f.StringField({
				initial: '',
			}), // Nichirin Metal & Color (level 2)
			// Nichirin (A5: Metais e Cores da Nichirin): metal (6 metais) e cor (12 cores). Ator antigo migra vazio.
			nichirin: new f.SchemaField({
				metal: new f.StringField({
					initial: '',
					blank: true,
				}),
				cor: new f.StringField({
					initial: '',
					blank: true,
				}),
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
			attributes: new f.SchemaField(Object.fromEntries(ATTRIBUTE_IDS.map((id) => [
				id,
				int(0, {
					min: 0,
				}),
			]))),
			attributeBonus: new f.SchemaField(Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, int(0)]))), // temporary
			attributeFixedBonus: new f.SchemaField(Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, int(0)]))), // Bônus fixo (Mestre)
			bonuses: new f.SchemaField(Object.fromEntries(BONUS_CHANNELS.map((c) => [c, int(0)]))), // "Bônus fixos"
			// Resistance/Vulnerability by damage type (Tipos de Dano): keys of DAMAGE_TYPES, GM-edited on the Estados tab.
			resistances: new f.ArrayField(new f.StringField({
				initial: '',
				blank: true,
			})),
			vulnerabilities: new f.ArrayField(new f.StringField({
				initial: '',
				blank: true,
			})),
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
				illuminationForm: new f.StringField({
					initial: '',
					blank: true,
				}),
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
				grade: int(0, {
					min: 0,
					max: 3,
				}),
				pontoVitalUsed: flag(),
				corteAntecipadoUsed: flag(),
			}),
			// Marca do Caçador v8.1 (N12+, sem queima de anos, 1x/combate Ação Livre 0 PDR, Corpo Marcado/Perfeito).
			marca: new f.SchemaField({
				awakened: flag(),
				gmAcknowledged: flag(),
				active: flag(),
				scarAttr: attrChoice(),
				usedThisCombat: flag(),
				needsRestApproval: flag(),
				extraAttackUsed: flag(),
				corteUsed: flag(),
				refuseDeathUsed: flag(),
				stunResistUsed: flag(),
				reflexUsedThisRound: flag(),
			}),
			// Camada 1/2 — A Alma da Lâmina (Aetherion e as 12 Cores v3.1): separada do Demônio.
			alma: new f.SchemaField({
				aetherion: flag(),
				koe: new f.StringField({
					initial: '',
					blank: true,
				}),
				baptism: new f.StringField({
					initial: '',
					blank: true,
				}),
				color: new f.StringField({
					initial: '',
					blank: true,
				}),
				integration: int(0, {
					min: 0,
					max: 4,
				}),
				activeGiftUsed: flag(),
			}),
			// Camada 3 — Armas de Pacto (v3.0 Demônio Único): 3 estágios, familiar desde Estágio I, sem PDR.
			pacto: new f.SchemaField({
				active: flag(),
				stage: int(0, {
					min: 0,
					max: 3,
				}),
				weaponName: new f.StringField({
					initial: '',
					blank: true,
				}),
				demonName: new f.StringField({
					initial: '',
					blank: true,
				}),
				familiarForm: new f.StringField({
					initial: '',
					blank: true,
				}),
				familiarVisible: new f.StringField({
					initial: 'cacadores',
					choices: ['oculto', 'cacadores', 'todos'],
				}),
				posture: new f.StringField({
					initial: '',
					blank: true,
				}),
				intensity: int(0, {
					min: 0,
					max: 60,
				}),
				intensityLabel: new f.StringField({
					initial: '',
					blank: true,
				}),
				trigger: new f.StringField({
					initial: '',
					blank: true,
				}),
				declaration: new f.StringField({
					initial: '',
					blank: true,
				}),
				capacityNote: new f.StringField({
					initial: '',
					blank: true,
				}),
				relationMarks: new f.ArrayField(new f.StringField({
					initial: '',
					blank: true,
				})),
				demonWillMod: int(0),
				rupturaCd: int(15, {
					min: 1,
				}),
				possessionPhase: int(0, {
					min: 0,
					max: 3,
				}),
				firstLiberationName: new f.StringField({
					initial: '',
					blank: true,
				}),
				trueLiberationName: new f.StringField({
					initial: '',
					blank: true,
				}),
				// Requisitos da próxima Liberação (v3.0 §6), marcados pelo Mestre; voltam a false ao avançar de estágio.
				liberation: new f.SchemaField({
					capacidade: flag(),
					relacao: flag(),
					reconhecimento: flag(),
					prova: flag(),
				}),
				// Manifestação Familiar (v3.0 §3): presença de Roleplay, sem efeito mecânico.
				familiarManifested: flag(),
			}),
			// Recursos e estados de Respirações tipadas (Metal, Sangue, Chamas, Neve, Névoa, Pedra).
			breathingResources: new f.ObjectField({
				initial: {},
			}),
			breathingStates: new f.ArrayField(new f.StringField({
				initial: '',
				blank: true,
			})),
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
			// Contador de turnos dos status com duração (status-rules STATUS_TURNS): id -> turnos restantes.
			statusTimers: new f.ObjectField({
				initial: {},
			}),
			ticks: new f.ArrayField(new f.SchemaField({
				id: new f.StringField({
					required: true,
					blank: false,
				}),
				formula: new f.StringField({
					required: true,
					blank: false,
					initial: '1d4',
				}),
				// null = duração aberta (Corroído, Em Chamas: dura até o status sair; status-ticks.mjs isOpenTick).
				turns: new f.NumberField({
					required: true,
					nullable: true,
					integer: true,
					initial: 2,
					min: 1,
				}),
				source: new f.StringField({
					initial: '',
					blank: true,
				}), // uuid de quem aplicou (Corta-Cura do Usuário de Veneno SS)
			})),
			// Usuário de Veneno Rank S · Maestria Suprema: até 3 doses simultâneas de Veneno do Usuário.
			poisonDoses: new f.ArrayField(new f.SchemaField({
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
			})),
			actions: new f.SchemaField({
				movimento: flag(),
				ataque: flag(),
				especial: flag(),
				unica: flag(),
				completa: flag(),
				reacao: flag(),
			}),
			// Respirações de Suporte (02 - Combate/Respirações de Suporte). `treino` é só do Mestre (macro com guarda de GM);
			// o resto é estado por combate, zerado em combatStart/deleteCombat.
			suporte: new f.SchemaField({
				treino: new f.SchemaField({
					cabacaPequena: flag(), // L160-L179
					cabacaMedia: flag(), // L183-L202
					cabacaGigante: flag(), // L206-L230
					cha: flag(), // L234-L260 (Olhos de Falcão)
				}),
				recuperacao: new f.SchemaField({
					tentouCombate: flag(), // L71: tentou (inclusive com falha) neste combate
					sucessoCombate: flag(), // L19: o único sucesso do combate
					venenoIgnorado: flag(), // L61: próxima ocorrência do veneno no início do próximo turno
					fadigaSuspensa: new f.StringField({
						initial: '',
						blank: true
					}), // L63: penalidades ignoradas até o próximo turno
				}),
				concentracao: new f.SchemaField({
					ativa: flag(), // L101-L104
					inicioRodada: int(0, {
						min: 0
					}), // rodada da ativação
					fdv: int(0, {
						min: 0
					}), // FDV na ativação: duração em rodadas
					descontoRodada: int(0, {
						min: 0
					}), // rodada do último −1 da primeira Forma
				}),
				ofeganteProximoTurno: flag(), // L130: Ofegante que sai no início do próximo turno
			}),
			// Forma Proibida da Lua (Respiração da Lua.md L80): falha no VIT CD 12 = -2 DEX até o final do combate.
			// Gravado por aplicarPenalidadesLua e zerado em combatStart/deleteCombat; falhas repetidas não somam.
			luaPenalidadeDex: int(0, {
				min: -2,
				max: 0
			}),
			epic: new f.SchemaField({
				usedThisArc: flag(),
			}),
			// Breathing passives state (module/core/passives.mjs).
			passives: new f.SchemaField({
				forjaMetal: new f.SchemaField({
					combate: new f.StringField({ initial: '', blank: true }),
					ativacao: new f.StringField({ initial: '', blank: true }),
					turnos: int(0, { min: 0, max: FORJADO_TURNOS }),
					confirmados: new f.ArrayField(new f.StringField({ blank: false })),
				}),
				forjaFinalMetal: new f.StringField({ initial: '', blank: true }),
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
				// Recuperação de PDR/PDV pendente até o início do próximo turno (Nostalgia, Tinta 7ª N1); dano antes cancela.
				recuperacaoPendente: new f.SchemaField({
					pdr: int(0, { min: 0 }),
					pdv: int(0, { min: 0 }),
					interrompida: flag(),
					nome: new f.StringField({ initial: '', blank: true }),
				}),
				// Manutenções ativas (cost.upkeep), JSON de [{ id, nome, pdr }]: cobradas no início de cada turno do dono.
				manutencoes: new f.StringField({ initial: '', blank: true }),
				// Hachiren (E): Energia da rodada: "combate:rodada" e golpes que já somaram.
				trovaoEnergia: new f.SchemaField({
					rodada: new f.StringField({ initial: '', blank: true }),
					usados: int(0, { min: 0 }),
				}),
				// Sangue · 2º Pacto Hemodiálise: "combate:rodada" da última utilização (uma por rodada, qualquer ação).
				hemodialise: new f.StringField({
					initial: '',
					blank: true,
				}),
				// Sangue · 8º Pacto (Modo I ou II): "combate" da utilização; uma vez por combate, qualquer modo.
				ultimoSacrificio: new f.StringField({
					initial: '',
					blank: true,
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
					types: new f.ArrayField(new f.StringField({
						blank: false,
					})),
					source: new f.StringField({
						initial: '',
						blank: true,
					}),
				}),
			}),
			// Bonus reminders (module/core/reminders.mjs): manual ones and the ones passives write.
			reminders: new f.ArrayField(new f.SchemaField({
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
			})),
			// Saved damage-dialog setups (legacy damage presets): name + entries.
			damagePresets: new f.ArrayField(new f.SchemaField({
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
			})),
		};
	}
	prepareDerivedData() {
		const level = this.level;
		// Permanent Gift bonuses count as attributes (also in the PDV/PDR snapshots); temporary ones do not.
		const gift = giftAttributeBonuses(this.gift, level, this.giftAttr);
		const permanent = Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, this.attributes[id] + gift[id]]));
		const snapshots = attributeSnapshots(permanent, this.progression.gain3, this.progression.gain7, this.progression.gain13, this.progression.gain15, this.progression.gain19);
		const atLevel = currentAttributes(Math.max(1, level), snapshots);
		const attributes = {};
		const attributeSources = {};
		for (const id of ATTRIBUTE_IDS) {
			const gains = atLevel[id] - permanent[id];
			const fixed = this.attributeFixedBonus?.[id] ?? 0;
			const temp = this.attributeBonus[id];
			attributes[id] = atLevel[id] + fixed + temp;
			attributeSources[id] = [{
					label: 'Criação',
					value: this.attributes[id],
				},
				gains ? {
					label: 'Ganho de nível',
					value: gains,
				} : null,
				gift[id] ? {
					label: 'Dom do Sangue',
					value: gift[id],
				} : null,
				fixed ? {
					label: 'Bônus fixo',
					value: fixed,
				} : null,
				temp ? {
					label: 'Temporário',
					value: temp,
				} : null,
			].filter(Boolean);
		}
		const breathing = resolveBreathing(this.breathing, this.customBreathing);
		const secondaryBreathing = resolveBreathing(this.secondaryBreathing, this.customSecondaryBreathing);
		const hasMetal = breathing?.key === 'metal' || secondaryBreathing?.key === 'metal';
		if (hasMetal) {
			const forjado = bonusForjado(this.passives?.forjaMetal, this.breathingResources);
			for (const [id, value] of Object.entries(forjado)) {
				if (!value) continue;
				attributes[id] += value;
				attributeSources[id].push({ label: 'Forjado na Batalha', value });
			}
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
		if (ex.dex) {
			attributes.dex = Math.max(0, attributes.dex + ex.dex);
			attributeSources.dex.push({
				label: `Exaustão nível ${ex.level}`,
				value: ex.dex,
			});
		}
		// Forma Proibida da Lua: -2 DEX até o final do combate (falha no VIT CD 12).
		const luaDex = Math.min(0, Math.trunc(Number(this.luaPenalidadeDex) || 0));
		if (luaDex) {
			attributes.dex = Math.max(0, attributes.dex + luaDex);
			attributeSources.dex.push({
				label: 'Forma Proibida da Lua (até o fim do combate)',
				value: luaDex,
			});
		}
		for (const ch of ['acerto', 'danoFixo']) {
			if (ex[ch] && bonuses[ch]) {
				bonuses[ch].total += ex[ch];
				bonuses[ch].sources.push({
					label: `Exaustão nível ${ex.level}`,
					value: ex[ch],
				});
			}
		}
		const max = level < 1 ? {
			pdv: null,
			pdr: null,
		} : slayerMaxResources({
			level,
			origin: this.originId,
			snapshots,
			gift: this.gift,
			level14: this.progression.level14,
			level20: this.progression.level20,
			mb2d6: this.progression.mb2d6,
		});
		const almaPdr = almaPdrMaxBonus({
			integration: this.alma?.integration,
			baptism: this.alma?.baptism,
			color: this.alma?.color,
			breathingLevel: bLevel,
			includeRosa: this.metal !== 'metal_rosa',
		});
		if (this.alma?.aetherion && bonuses.acerto) {
			bonuses.acerto.total += AETHERION_HIT_BONUS;
			bonuses.acerto.sources.push({
				label: 'Aetherion',
				value: AETHERION_HIT_BONUS,
			});
		}
		for (const cb of almaColorBonuses(this.alma?.color)) {
			if (bonuses[cb.channel]) {
				bonuses[cb.channel].total += cb.value;
				bonuses[cb.channel].sources.push({
					label: cb.label,
					value: cb.value,
				});
			}
		}
		// Respirações de Suporte (02 - Combate/Respirações de Suporte): Estágios da Concentração Total, Cabaças e Chá.
		// PDV +2 (Cabaça Pequena, L179) entra no máximo; Iniciativa +2 (Chá, L260) entra no canal de Iniciativa.
		const supTreino = this.suporte?.treino ?? {};
		const supEstagios = concentracaoEstagios({
			nivelRespiracao: bLevel,
			treinoConcluido: treinoConcluido(supTreino),
		});
		const supRecompensas = treinoRecompensas(supTreino);
		this.resources.pdv.max = max.pdv === null ? null : Math.max(0, max.pdv + this.resources.pdv.bonus - this.death.wounds + supRecompensas.pdvMaximo);
		if (supRecompensas.iniciativa && bonuses.iniciativa) {
			bonuses.iniciativa.total += supRecompensas.iniciativa;
			bonuses.iniciativa.sources.push({
				label: 'Copo de Chá (Olhos de Falcão)',
				value: supRecompensas.iniciativa,
			});
		}
		this.resources.pdr.max = max.pdr === null ? null : max.pdr + bonuses.pdrMaximo.total + almaPdr + this.resources.pdr.bonus;
		this.resources.folego.max = level < 1 ? null : folegoMax(attributes.fdv) + this.resources.folego.bonus;
		// Marca do Caçador v8.1: bônus temporários de atributo (NÃO aumentam PDV/PDR máx. nem NR; podem passar de 7).
		const marcaNascido = isNascidoMarcado({
			originId: this.originId,
			gift: this.gift,
		});
		const marcaScar = resolveScarAttr({
			scarAttr: this.marca?.scarAttr,
			gift: this.gift,
			giftAttr: this.giftAttr,
		});
		const marcaActive = Boolean(this.marca?.awakened && this.marca?.active);
		const marcaBonus = marcaAttributeBonuses({
			active: marcaActive,
			nascidoMarcado: marcaNascido,
			scarAttr: marcaScar,
		});
		if (marcaActive) {
			for (const id of ATTRIBUTE_IDS) {
				if (!marcaBonus[id]) continue;
				attributes[id] += marcaBonus[id];
				attributeSources[id].push({
					label: marcaNascido ? 'Marca (Corpo Perfeito)' : 'Marca (Corpo Marcado)',
					value: marcaBonus[id],
				});
			}
		}
		// Concentração Total: VIT do Estágio 2 (+2, L108) e do Estágio 3 (+1, L288). Entra depois do máximo de PDV, como a
		// Marca: não aumenta PDV/PDR máximos (decisão registrada no relatório). Só vale com Estágio 2 disponível (NR 3).
		const supAtiva = Boolean(this.suporte?.concentracao?.ativa) && supEstagios.estagio2;
		const supBonusEst2 = supAtiva ? concentracaoBonus({
			ativa: true
		}) : {
			vit: 0,
			movimento: 0
		};
		const supBonusEst3 = supEstagios.estagio3 ? concentracaoBonus({
			estagio3: true
		}) : {
			vit: 0,
			movimento: 0
		};
		for (const [bonus, label] of [
				[supBonusEst2, 'Concentração Total (Estágio 2)'],
				[supBonusEst3, 'Concentração Total (Estágio 3)'],
			]) {
			if (!bonus.vit) continue;
			attributes.vit += bonus.vit;
			attributeSources.vit.push({
				label,
				value: bonus.vit
			});
		}
		// A current value never exceeds its maximum (the max can drop: Metal removed, lower adjustment, GM edit).
		for (const r of Object.values(this.resources)) r.value = clampToMax(r.value, r.max);
		const metalTempBonus = hasMetal ? metalTemperaturaBlockBonus(this.breathingResources?.temperatura) : 0;
		if (metalTempBonus && bonuses.bloqueio) {
			bonuses.bloqueio.total += metalTempBonus;
			bonuses.bloqueio.sources.push({
				label: 'Forja Viva (Temperatura)',
				value: metalTempBonus,
			});
		}
		const secondaryRef = secondaryBreathing ?? this.secondaryBreathing;
		// Without a Secundária there is no pair to classify, even if the Mestre left an override stored.
		const pair = secondaryRef ? pairCompatibility(breathing ?? this.breathing, secondaryRef, this.breathingPair.compat) : {
			compat: UNDEFINED_COMPAT,
			source: '',
			pending: false,
		};
		const {
			pdr,
			pdv
		} = compatCost(pair.compat);
		this.derived = {
			attributes,
			attributeSources,
			snapshots,
			bonuses,
			classRank: classRank(level),
			classVisible: classVisible(level, this.classId),
			patente: patente(level),
			stage: isStage(level),
			// Deslocamento da ficha já com Fratura (metade), Hipotermia (−3 m, mínimo 1,5 m), Restrição e Exaustão 3+ (sem Movimento).
			movement: movementAfterStatuses(movementMeters(attributes.dex, level) + supBonusEst2.movimento + supBonusEst3.movimento, this.parent?.statuses ?? [], {
				exhaustion: this.death?.exhaustion ?? 0,
			}),
			// Respirações de Suporte: o que a ficha mostra (Estágios, treino e recompensas); o estado de combate fica em `suporte`.
			suporte: {
				estagio2: supEstagios.estagio2,
				estagio3: supEstagios.estagio3,
				concentracaoAtiva: supAtiva,
				treinoConcluido: treinoConcluido(supTreino),
				recompensas: supRecompensas,
				bonusVit: supBonusEst2.vit + supBonusEst3.vit,
				bonusMovimento: supBonusEst2.movimento + supBonusEst3.movimento,
			},
			breathingLevel: bLevel,
			breathing,
			secondaryBreathing,
			secondaryLevel: secondaryBreathingLevel(level, this.classId),
			variationSlots: variationSlots(level, this.classId),
			breathingPair: {
				...pair,
				cost: {
					pdr,
					pdv,
				},
			},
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
				nextGrade: mtState.awakened && mtState.grade >= 1 && mtState.grade < 3 ? mtState.grade + 1 : null,
				nextMinLevel: mtState.awakened && mtState.grade >= 1 && mtState.grade < 3 ? mundoTransparenteMinLevel(mtState.grade + 1) : null,
			},
			alma: {
				aetherion: Boolean(this.alma?.aetherion),
				koe: this.alma?.koe ?? '',
				baptism: BAPTISMS[this.alma?.baptism] ?? null,
				color: BLADE_COLORS[this.alma?.color] ?? null,
				integration: INTEGRATION_STAGES[this.alma?.integration] ?? null,
				pdrBonus: almaPdr,
				formPdrReduction: almaFormPdrReduction({
					color: this.alma?.color,
					integration: this.alma?.integration,
				}),
				hiddenGiftUnlocked: Boolean(INTEGRATION_STAGES[this.alma?.integration]?.hiddenGiftUnlocked),
			},
			pacto: {
				active: Boolean(this.pacto?.active),
				stage: PACTO_STAGES[this.pacto?.stage ?? 0] ?? PACTO_STAGES[0],
				possession: POSSESSION_PHASES[this.pacto?.possessionPhase ?? 0] ?? POSSESSION_PHASES[0],
				hasPact: (this.pacto?.stage ?? 0) >= 1,
				liberation: liberationProgress(this.pacto?.liberation),
				advance: canAdvanceStage({
					stage: this.pacto?.stage ?? 0,
					liberation: this.pacto?.liberation,
				}),
			},
			marca: {
				awakened: Boolean(this.marca?.awakened),
				gmAcknowledged: Boolean(this.marca?.gmAcknowledged),
				active: marcaActive,
				nascidoMarcado: marcaNascido,
				scarAttr: marcaScar,
				awakenCd: marcaAwakenCd({
					originId: this.originId,
					gift: this.gift,
					level,
				}),
				canAwaken: canAwakenMarca({
					level,
					gmAcknowledged: this.marca?.gmAcknowledged,
					awakened: this.marca?.awakened,
				}),
				critThresholdOni: marcaCritThreshold(20, {
					active: marcaActive,
					nascidoMarcado: marcaNascido,
					vsOni: true,
				}),
				corte: marcaCorteSpec({
					active: marcaActive,
					nascidoMarcado: marcaNascido,
					used: this.marca?.corteUsed,
					pdr: this.resources.pdr.value,
				}),
				endPrice: marcaEndPrice({
					nascidoMarcado: marcaNascido,
				}),
				resonanceMeters: marcaResonanceMeters({
					originId: this.originId,
					gift: this.gift,
				}),
				oniSenseMeters: marcaOniSenseMeters({
					originId: this.originId,
					gift: this.gift,
					level,
					active: marcaActive,
				}),
				resistances: marcaActive ? MARCA_RESISTANCES : [],
			},
			breathingTrackers: (() => {
				const defs = mergedBreathingResourceDefs([breathing?.key, secondaryBreathing?.key]);
				const resMap = this.breathingResources ?? {};
				const stateSet = new Set(this.breathingStates ?? []);
				return {
					resources: defs.resources.map((r) => ({
						...r,
						max: breathingResourceMax(r, {
							car: attributes.car,
							breathingLevel: r.breathing === breathing?.key ? bLevel : secondaryBreathingLevel(level, this.classId),
						}),
						value: r.sync === 'freeze' ? Number(this.passives?.freeze) || 0 : Number(resMap[r.key]) || 0,
					})),
					states: defs.states.map((s) => ({
						...s,
						active: s.key === 'magnetismo' ? magnetismoAtivo(attributes) : stateSet.has(s.key),
					})),
				};
			})(),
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
			const changesMax = ['bonus'].some((k) => foundry.utils.hasProperty(changes, `system.resources.${key}.${k}`)) || ['system.level', 'system.metal', 'system.bonuses', 'system.attributes', 'system.gift', 'system.progression', 'system.originId', ].some((p) => foundry.utils.hasProperty(changes, p));
			if (!changesMax) foundry.utils.setProperty(changes, path, clampToMax(incoming, r.max));
		}
	}
}
