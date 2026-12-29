# Sincronização do custo de PDR: catálogo x fichas

Gerado por `node tools/sync-catalogo-pdr.mjs`. Não edite à mão: rode o script de novo.

Regra: o custo de PDR é o que está no markdown da ficha (decisão do operador). Só o campo `cost` de `levels` do catálogo muda; nome, dano, desbloqueio e demais campos ficam como estão.

## Resumo

- Gravados (antes -> depois): 5.
- Já iguais ao Item: 972.
- Mantidos por custo nulo no Item (sem número na ficha): 20.
- Mantidos por custo composto (número não muda): 6.
- Mantidos por custos concorrentes (variações ou modos com custo diferente): 2.
- Lacunas na ficha (catálogo mantido): 2.
- Formas do catálogo sem Item de Forma: 47.
- Níveis do catálogo sem nível correspondente no Item: 0.
- Itens com leitura de PDR marcada como incerta: 2.

## Gravados: antes -> depois

| Forma (id) | Nome da ficha | Nível | Antes | Depois | Ficha |
|---|---|---:|---:|---:|---|
| flores_01 | 1º Estilo - Sementes Acopladas / Crescimento Desenfreado - Cipó Florido | 2 | 1 | 2 | Respiração das Flores.md:L62-L86 |
| flores_01 | 1º Estilo - Sementes Acopladas / Crescimento Desenfreado - Cipó Florido | 3 | 1 | 3 | Respiração das Flores.md:L62-L86 |
| flores_01 | 1º Estilo - Sementes Acopladas / Crescimento Desenfreado - Cipó Florido | 4 | 1 | 4 | Respiração das Flores.md:L62-L86 |
| tempo_08 | 8ª Hora - Vício do Relógio | 3 | 0 | 2 | Respiração do Tempo.md:L192-L220 |
| tempo_08 | 8ª Hora - Vício do Relógio | 4 | 0 | 2 | Respiração do Tempo.md:L192-L220 |

## Mantidos: custo nulo no Item

- grama_05 N1 "5º Estilo - Nostalgia" (Respiração da Grama.md:L124-L142): catálogo 2, ficha sem custo numérico
- grama_05 N2 "5º Estilo - Nostalgia" (Respiração da Grama.md:L124-L142): catálogo 2, ficha sem custo numérico
- grama_05 N3 "5º Estilo - Nostalgia" (Respiração da Grama.md:L124-L142): catálogo 2, ficha sem custo numérico
- grama_05 N4 "5º Estilo - Nostalgia" (Respiração da Grama.md:L124-L142): catálogo 2, ficha sem custo numérico
- lua_12 N1 "12ª Forma - Íris do Céu Noturno" (Respiração da Lua.md:L378-L408): catálogo 2, ficha sem custo numérico
- lua_12 N2 "12ª Forma - Íris do Céu Noturno" (Respiração da Lua.md:L378-L408): catálogo 3, ficha sem custo numérico
- lua_12 N3 "12ª Forma - Íris do Céu Noturno" (Respiração da Lua.md:L378-L408): catálogo 4, ficha sem custo numérico
- lua_12 N4 "12ª Forma - Íris do Céu Noturno" (Respiração da Lua.md:L378-L408): catálogo 5, ficha sem custo numérico
- madeira_04 N1 "4ª Forma - Na Mira das Estacas" (Respiração da Madeira.md:L92-L130): catálogo 1, ficha sem custo numérico
- madeira_04 N2 "4ª Forma - Na Mira das Estacas" (Respiração da Madeira.md:L92-L130): catálogo 1, ficha sem custo numérico
- madeira_04 N3 "4ª Forma - Na Mira das Estacas" (Respiração da Madeira.md:L92-L130): catálogo 1, ficha sem custo numérico
- madeira_04 N4 "4ª Forma - Na Mira das Estacas" (Respiração da Madeira.md:L92-L130): catálogo 1, ficha sem custo numérico
- tempo_08 N1 "8ª Hora - Vício do Relógio" (Respiração do Tempo.md:L192-L220): catálogo 0, ficha sem custo numérico
- tempo_08 N2 "8ª Hora - Vício do Relógio" (Respiração do Tempo.md:L192-L220): catálogo 0, ficha sem custo numérico
- tinta_08 N1 "7ª Forma - Quietude do Tinteiro Zen" (Respiração da Tinta.md:L237-L255): catálogo 0, ficha sem custo numérico
- tinta_08 N2 "7ª Forma - Quietude do Tinteiro Zen" (Respiração da Tinta.md:L237-L255): catálogo 0, ficha sem custo numérico
- vento_02 N1 "1º Estilo - Redemoinho de Poeira - 1ª Variação - Redemoinho Escalável" (Respiração do Vento.md:L122-L149;L161-L172;L542-L554): catálogo 3, ficha sem custo numérico
- vento_02 N2 "1º Estilo - Redemoinho de Poeira - 1ª Variação - Redemoinho Escalável" (Respiração do Vento.md:L122-L149;L161-L172;L542-L554): catálogo 3, ficha sem custo numérico
- vento_02 N3 "1º Estilo - Redemoinho de Poeira - 1ª Variação - Redemoinho Escalável" (Respiração do Vento.md:L122-L149;L161-L172;L542-L554): catálogo 3, ficha sem custo numérico
- vento_02 N4 "1º Estilo - Redemoinho de Poeira - 1ª Variação - Redemoinho Escalável" (Respiração do Vento.md:L122-L149;L161-L172;L542-L554): catálogo 0, ficha sem custo numérico

## Mantidos: custo composto

- cerejeira_03 N1 "3º Estilo - Paralelos e Inevitáveis" (Respiração da Cerejeira.md:L78-L110): catálogo 2; ficha: "Nível 1 - O fio possui alcance máximo de 5m e causa 1d6 de Dano Perfurante. 2 PDR para ativar + 1 PDR por turno."
- cerejeira_03 N2 "3º Estilo - Paralelos e Inevitáveis" (Respiração da Cerejeira.md:L78-L110): catálogo 2; ficha: "Nível 2 - O alcance aumenta para 6m, causando 1d6 Perfurante + 1d4 Cortante. 2 PDR para ativar + 1 PDR por turno."
- cerejeira_03 N3 "3º Estilo - Paralelos e Inevitáveis" (Respiração da Cerejeira.md:L78-L110): catálogo 3; ficha: "Nível 3 - O alcance aumenta para 8m, causando 2d6 Perfurante + 1d4 Cortante. 3 PDR para ativar + 1 PDR por turno."
- cerejeira_03 N4 "3º Estilo - Paralelos e Inevitáveis" (Respiração da Cerejeira.md:L78-L110): catálogo 3; ficha: "Nível 4 - O alcance aumenta para 10m, causando 2d6 Perfurante + 2d4 Cortante. 3 PDR para ativar + 1 PDR por turno."
- pedra_05 N3 "5º Estilo - Coração da Montanha" (Respiração da Pedra.md:L192-L270): catálogo 5; ficha: "O Contra-Impacto não exige uma nova Reação. 5 PDR na ativação + 1 PDR por Contra-Impacto."
- pedra_05 N4 "5º Estilo - Coração da Montanha" (Respiração da Pedra.md:L192-L270): catálogo 5; ficha: "5 PDR na ativação + 1 PDR por Contra-Impacto."

## Mantidos: custos concorrentes (variações ou modos)

- sol_05 N3 "5ª Forma - Carruagem de Fogo - 1ª Variação - Após Parhelion" (Respiração do Sol.md:L146-L163): catálogo 3; Item principal 4; custos concorrentes na ficha (4 / 7)
- sol_05 N4 "5ª Forma - Carruagem de Fogo - 1ª Variação - Após Parhelion" (Respiração do Sol.md:L146-L163): catálogo 3; Item principal 5; custos concorrentes na ficha (5 / 9)

## Lacunas (catálogo mantido)

- areia_05 N1 "5º Estilo - Ira do Deserto": catálogo 5, ficha: lacuna
- areia_08 N1 "8º Estilo - Ampulheta do Caos": catálogo 6, ficha: lacuna

## Formas do catálogo sem Item de Forma (fora da regra)

- cerejeira_06: "Renovação Total!" sem Item de Forma (passiva, combo ou só no catálogo)
- chamas_01: "Esquentar" sem Item de Forma (passiva, combo ou só no catálogo)
- corvo_01: "Passiva Kasugai de Batalha" sem Item de Forma (passiva, combo ou só no catálogo)
- corvo_02: "Passiva Imitação" sem Item de Forma (passiva, combo ou só no catálogo)
- cristal_07: "Passiva Especial Lótus Prismática" sem Item de Forma (passiva, combo ou só no catálogo)
- eclipse_06: "Eclipse Verdadeiro — Eclipse Lunar" sem Item de Forma (passiva, combo ou só no catálogo)
- eclipse_07: "Eclipse Verdadeiro — Eclipse Solar" sem Item de Forma (passiva, combo ou só no catálogo)
- flores_08: "Estilo Final Olhos de Lírios Escarlates Equinociais" sem Item de Forma (passiva, combo ou só no catálogo)
- grama_08: "Passiva Especial Planície da Tranquilidade" sem Item de Forma (passiva, combo ou só no catálogo)
- grama_09: "Passiva Especial - Terreno Natural" sem Item de Forma (passiva, combo ou só no catálogo)
- insetos_01: "Passiva Especial Ferrão Venenoso" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_01: "Força da Matilha" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_02: "Rasgando com os Dentes" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_03: "Faro de Sangue" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_05: "Licantropia" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_06: "Mordida Dupla" sem Item de Forma (passiva, combo ou só no catálogo)
- luz_01: "Passiva Reflexo Inalcançável" sem Item de Forma (passiva, combo ou só no catálogo)
- luz_09: "Passiva Especial Vertigem" sem Item de Forma (passiva, combo ou só no catálogo)
- madeira_07: "Passiva Especial Sexto Sentido Natural" sem Item de Forma (passiva, combo ou só no catálogo)
- metal_05: "Passiva Especial do Metal: Martelo do Julgamento" sem Item de Forma (passiva, combo ou só no catálogo)
- neve_08: "Passiva Especial da Neve: Congelar" sem Item de Forma (passiva, combo ou só no catálogo)
- raposa_01: "Passiva Olhos Escarlate" sem Item de Forma (passiva, combo ou só no catálogo)
- sangue_05: "Passiva Especial Aura de Sangue" sem Item de Forma (passiva, combo ou só no catálogo)
- serpente_04: "Mordida Venenosa" sem Item de Forma (passiva, combo ou só no catálogo)
- serpente_06: "Passiva Exclusiva Cobra Familiar" sem Item de Forma (passiva, combo ou só no catálogo)
- sol_13: "A Valsa Completa" sem Item de Forma (passiva, combo ou só no catálogo)
- som_09: "Técnica Final da Partitura - Tomorrowland" sem Item de Forma (passiva, combo ou só no catálogo)
- sombras_08: "Passiva Ceifador das Trevas" sem Item de Forma (passiva, combo ou só no catálogo)
- sonhos_01: "Passiva Especial Troca Equivalente" sem Item de Forma (passiva, combo ou só no catálogo)
- sonhos_11: "Sonho Profundo" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_01: "Bote Mortal" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_02: "Instinto Predatório" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_03: "Cravar os Dentes" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_04: "O Rugido da Fera" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_05: "Colecionador de Ossos" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_06: "Salto Aterrador" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_07: "Mestre do Terreno" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_08: "Destruição Final" sem Item de Forma (passiva, combo ou só no catálogo)
- tinta_01: "Passiva Especial - Arte dos Cinco Elementos" sem Item de Forma (passiva, combo ou só no catálogo)
- trovao_08: "Estrondo do Trovão — Rokuren (Seis Dobras)" sem Item de Forma (passiva, combo ou só no catálogo)
- trovao_09: "Estrondo do Trovão — Hachiren (Oito Dobras)" sem Item de Forma (passiva, combo ou só no catálogo)
- trovao_10: "Raio Distante — Preparação Veloz" sem Item de Forma (passiva, combo ou só no catálogo)
- trovao_11: "Raio Distante — Quatro Raios" sem Item de Forma (passiva, combo ou só no catálogo)
- trovao_12: "Impacto Luminoso — Turbilhão Instantâneo" sem Item de Forma (passiva, combo ou só no catálogo)
- vagalume_01: "Passiva Acúmulo de Centelha" sem Item de Forma (passiva, combo ou só no catálogo)
- veneno_01: "Passiva Especial Artista do Venefício" sem Item de Forma (passiva, combo ou só no catálogo)
- vento_01: "Passiva Sangue Especial" sem Item de Forma (passiva, combo ou só no catálogo)

## Níveis do catálogo sem nível correspondente no Item

Nenhum.

## Leituras de PDR marcadas como incertas no Item (aplicadas, para revisão)

- metal_06 "5ª Forma - Forjado na Batalha" (Respiração do Metal.md:L203-L229): A ficha não tem níveis para a 5ª Forma: o custo fixo (4 PDR, L223) vale para os quatro níveis do contrato, com o mesmo efeito.
- sangue_04 "4º Pacto - Drenagem" (Respiração do Sangue.md:L218-L240): A ficha não escreve níveis para o 4º Pacto: o custo fixo (3 PDR, L222) e o efeito valem para os quatro níveis do contrato; a entrega a aliado começa no nível 2 (L236), não tipada.
