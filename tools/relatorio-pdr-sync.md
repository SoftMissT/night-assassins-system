# Sincronização do custo de PDR: catálogo x fichas

Gerado por `node tools/sync-catalogo-pdr.mjs`. Não edite à mão: rode o script de novo.

Regra: o custo de PDR é o que está no markdown da ficha (decisão do operador). Só o campo `cost` de `levels` do catálogo muda; nome, dano, desbloqueio e demais campos ficam como estão.

## Resumo

- Gravados (antes -> depois): 0.
- Já iguais ao Item: 873.
- Mantidos por custo nulo no Item (sem número na ficha): 28.
- Mantidos por custo composto (número não muda): 6.
- Mantidos por custos concorrentes (variações ou modos com custo diferente): 2.
- Lacunas na ficha (catálogo mantido): 0.
- Formas do catálogo sem Item de Forma: 50.
- Níveis do catálogo sem nível correspondente no Item: 0.
- Itens com leitura de PDR marcada como incerta: 17.

## Gravados: antes -> depois

| Forma (id) | Nome da ficha | Nível | Antes | Depois | Ficha |
|---|---|---:|---:|---:|---|

## Mantidos: custo nulo no Item

- flores_01 N1 "Sementes Acopladas / Crescimento Desenfreado" (Respiração das Flores.md:62): catálogo 1, ficha sem custo numérico
- flores_01 N2 "Sementes Acopladas / Crescimento Desenfreado" (Respiração das Flores.md:62): catálogo 1, ficha sem custo numérico
- flores_01 N3 "Sementes Acopladas / Crescimento Desenfreado" (Respiração das Flores.md:62): catálogo 1, ficha sem custo numérico
- flores_01 N4 "Sementes Acopladas / Crescimento Desenfreado" (Respiração das Flores.md:62): catálogo 1, ficha sem custo numérico
- flores_04 N1 "Manto de Cártamo" (Respiração das Flores.md:180): catálogo 1, ficha sem custo numérico
- flores_04 N2 "Manto de Cártamo" (Respiração das Flores.md:180): catálogo 1, ficha sem custo numérico
- flores_04 N3 "Manto de Cártamo" (Respiração das Flores.md:180): catálogo 1, ficha sem custo numérico
- flores_04 N4 "Manto de Cártamo" (Respiração das Flores.md:180): catálogo 1, ficha sem custo numérico
- grama_05 N1 "Nostalgia" (Respiração da Grama.md:122): catálogo 2, ficha sem custo numérico
- grama_05 N2 "Nostalgia" (Respiração da Grama.md:122): catálogo 2, ficha sem custo numérico
- grama_05 N3 "Nostalgia" (Respiração da Grama.md:122): catálogo 2, ficha sem custo numérico
- grama_05 N4 "Nostalgia" (Respiração da Grama.md:122): catálogo 2, ficha sem custo numérico
- lua_12 N1 "Íris do Céu Noturno" (Respiração da Lua.md:378): catálogo 2, ficha sem custo numérico
- lua_12 N2 "Íris do Céu Noturno" (Respiração da Lua.md:378): catálogo 3, ficha sem custo numérico
- lua_12 N3 "Íris do Céu Noturno" (Respiração da Lua.md:378): catálogo 4, ficha sem custo numérico
- lua_12 N4 "Íris do Céu Noturno" (Respiração da Lua.md:378): catálogo 5, ficha sem custo numérico
- madeira_04 N1 "Na Mira das Estacas" (Respiração da Madeira.md:92): catálogo 1, ficha sem custo numérico
- madeira_04 N2 "Na Mira das Estacas" (Respiração da Madeira.md:92): catálogo 1, ficha sem custo numérico
- madeira_04 N3 "Na Mira das Estacas" (Respiração da Madeira.md:92): catálogo 1, ficha sem custo numérico
- madeira_04 N4 "Na Mira das Estacas" (Respiração da Madeira.md:92): catálogo 1, ficha sem custo numérico
- trovao_04 N1 "Raio Distante" (Respiração do Trovão.md:284): catálogo 2, ficha sem custo numérico
- trovao_04 N2 "Raio Distante" (Respiração do Trovão.md:284): catálogo 2, ficha sem custo numérico
- trovao_04 N3 "Raio Distante" (Respiração do Trovão.md:284): catálogo 2, ficha sem custo numérico
- trovao_04 N4 "Raio Distante" (Respiração do Trovão.md:284): catálogo 2, ficha sem custo numérico
- vento_02 N1 "Redemoinho de Poeira" (Respiração do Vento.md:122): catálogo 3, ficha sem custo numérico
- vento_02 N2 "Redemoinho de Poeira" (Respiração do Vento.md:122): catálogo 3, ficha sem custo numérico
- vento_02 N3 "Redemoinho de Poeira" (Respiração do Vento.md:122): catálogo 3, ficha sem custo numérico
- vento_02 N4 "Redemoinho de Poeira" (Respiração do Vento.md:122): catálogo 0, ficha sem custo numérico

## Mantidos: custo composto

- cerejeira_03 N1 "Paralelos e Inevitáveis" (Respiração da Cerejeira.md:78): catálogo 2; ficha: "Nível 1 - O fio possui alcance máximo de 5m e causa 1d6 de Dano Perfurante. 2 PDR para ativar + 1 PDR por turno."
- cerejeira_03 N2 "Paralelos e Inevitáveis" (Respiração da Cerejeira.md:78): catálogo 2; ficha: "Nível 2 - O alcance aumenta para 6m, causando 1d6 Perfurante + 1d4 Cortante. 2 PDR para ativar + 1 PDR por turno."
- cerejeira_03 N3 "Paralelos e Inevitáveis" (Respiração da Cerejeira.md:78): catálogo 3; ficha: "Nível 3 - O alcance aumenta para 8m, causando 2d6 Perfurante + 1d4 Cortante. 3 PDR para ativar + 1 PDR por turno."
- cerejeira_03 N4 "Paralelos e Inevitáveis" (Respiração da Cerejeira.md:78): catálogo 3; ficha: "Nível 4 - O alcance aumenta para 10m, causando 2d6 Perfurante + 2d4 Cortante. 3 PDR para ativar + 1 PDR por turno."
- pedra_05 N3 "Coração da Montanha" (Respiração da Pedra.md:192): catálogo 5; ficha: "Nível 3 - Contra-Impacto Sísmico Mantém os benefícios anteriores. Uma vez por rodada, após um Bloqueio bem-sucedido, poderá gastar 1 PDR para transmitir uma ond"
- pedra_05 N4 "Coração da Montanha" (Respiração da Pedra.md:192): catálogo 5; ficha: "Nível 4 - Terremoto de Retaliação Mantém os benefícios anteriores. O Contra-Impacto passa a causar 2d6 de Concussão. Caso o inimigo falhe no teste de FOR, o pra"

## Mantidos: custos concorrentes (variações ou modos)

- sol_05 N3 "Carruagem de Fogo" (Respiração do Sol.md:146): catálogo 3; Item principal 4; custos concorrentes na ficha (4 / 7)
- sol_05 N4 "Carruagem de Fogo" (Respiração do Sol.md:146): catálogo 3; Item principal 5; custos concorrentes na ficha (5 / 9)

## Lacunas (catálogo mantido)

Nenhum.

## Formas do catálogo sem Item de Forma (fora da regra)

- amor_01: "Passiva Kasugai de Batalha" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_02: "Passiva Imitação" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_04: "Bater das Asas" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_05: "Localizar e Reportar" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_06: "Impor Limites" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_07: "Isso é Meu!" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_08: "Centro das Atenções" sem Item de Forma (passiva, combo ou só no catálogo)
- amor_09: "Vitória Prometida de Yatagarasu" sem Item de Forma (passiva, combo ou só no catálogo)
- cerejeira_06: "Renovação Total!" sem Item de Forma (passiva, combo ou só no catálogo)
- chamas_01: "Esquentar" sem Item de Forma (passiva, combo ou só no catálogo)
- corvo_01: "Passiva Kasugai de Batalha" sem Item de Forma (passiva, combo ou só no catálogo)
- corvo_02: "Passiva Imitação" sem Item de Forma (passiva, combo ou só no catálogo)
- cristal_07: "Passiva Especial Lótus Prismática" sem Item de Forma (passiva, combo ou só no catálogo)
- dragao_01: "A Gula de Falcor" sem Item de Forma (passiva, combo ou só no catálogo)
- flores_07: "Beleza Escondida nas Rosas" sem Item de Forma (passiva, combo ou só no catálogo)
- flores_08: "Estilo Final Olhos de Lírios Escarlates Equinociais" sem Item de Forma (passiva, combo ou só no catálogo)
- grama_08: "Passiva Especial Planície da Tranquilidade" sem Item de Forma (passiva, combo ou só no catálogo)
- insetos_01: "Passiva Especial Ferrão Venenoso" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_01: "Força da Matilha" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_02: "Rasgando com os Dentes" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_03: "Faro de Sangue" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_05: "Licantropia" sem Item de Forma (passiva, combo ou só no catálogo)
- lobo_06: "Mordida Dupla" sem Item de Forma (passiva, combo ou só no catálogo)
- lua_11: "Brilho Distante" sem Item de Forma (passiva, combo ou só no catálogo)
- luz_01: "Passiva Reflexo Inalcançável" sem Item de Forma (passiva, combo ou só no catálogo)
- luz_09: "Passiva Especial Vertigem" sem Item de Forma (passiva, combo ou só no catálogo)
- madeira_07: "Passiva Especial Sexto Sentido Natural" sem Item de Forma (passiva, combo ou só no catálogo)
- metal_05: "Passiva Especial do Metal: Martelo do Julgamento" sem Item de Forma (passiva, combo ou só no catálogo)
- neve_08: "Passiva Especial da Neve: Congelar" sem Item de Forma (passiva, combo ou só no catálogo)
- raposa_01: "Passiva Olhos Escarlate" sem Item de Forma (passiva, combo ou só no catálogo)
- raposa_05: "Cauda Lunar" sem Item de Forma (passiva, combo ou só no catálogo)
- sangue_05: "Passiva Especial Aura de Sangue" sem Item de Forma (passiva, combo ou só no catálogo)
- serpente_04: "Mordida Venenosa" sem Item de Forma (passiva, combo ou só no catálogo)
- serpente_06: "Passiva Exclusiva Cobra Familiar" sem Item de Forma (passiva, combo ou só no catálogo)
- sol_13: "A Valsa Completa" sem Item de Forma (passiva, combo ou só no catálogo)
- sombras_08: "Passiva Ceifador das Trevas" sem Item de Forma (passiva, combo ou só no catálogo)
- sonhos_01: "Passiva Especial Troca Equivalente" sem Item de Forma (passiva, combo ou só no catálogo)
- tempo_01: "Tik Tak" sem Item de Forma (passiva, combo ou só no catálogo)
- tempo_08: "Vício do Relógio" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_01: "Bote Mortal" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_02: "Instinto Predatório" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_03: "Cravar os Dentes" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_04: "O Rugido da Fera" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_05: "Colecionador de Ossos" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_06: "Salto Aterrador" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_07: "Mestre do Terreno" sem Item de Forma (passiva, combo ou só no catálogo)
- tigre_08: "Destruição Final" sem Item de Forma (passiva, combo ou só no catálogo)
- vagalume_01: "Passiva Acúmulo de Centelha" sem Item de Forma (passiva, combo ou só no catálogo)
- veneno_01: "Passiva Especial Artista do Venefício" sem Item de Forma (passiva, combo ou só no catálogo)
- vento_01: "Passiva Sangue Especial" sem Item de Forma (passiva, combo ou só no catálogo)

## Níveis do catálogo sem nível correspondente no Item

Nenhum.

## Leituras de PDR marcadas como incertas no Item (aplicadas, para revisão)

- agua_04 "Maré Impressionante" (Respiração da Água.md:92): "poderá executar imediatamente um Ataque Padrão... 1 PDR" (L100–102): lido como custo da Forma; a ficha não separa ativação de execução extra.
- corvo_09 "Vitória Prometida de Yatagarasu" (Respiração do Corvo.md:291): dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- eclipse_05 "Eclipse Verdadeiro" (Respiração do Eclipse.md:292): Variações I e II (L324–420): fases sem custo por nível na ficha; PDR nulo e texto literal.
- flores_01 "Sementes Acopladas / Crescimento Desenfreado" (Respiração das Flores.md:62): custo por semente: 1 PDR para plantar e 1 PDR por semente ativada (L66–74); sem custo por nível; PDR nulo.
- flores_04 "Manto de Cártamo" (Respiração das Flores.md:180): custo por variação: 1 PDR ou 2 PDR (Corpo a Corpo e À Distância, L186–204); sem custo por nível; PDR nulo.
- grama_05 "Nostalgia" (Respiração da Grama.md:122): custo de PDR da Forma "Não especificado no material original" (L142): PDR nulo, sem valor inventado.
- insetos_02 "Estilo Dança das Borboletas: Gracejar" (Respiração dos Insetos.md:34): Nível 3 com duas variações e custos próprios (V1: 3 PDR, L43; V2: 2 PDR, L44): o PDR do nível é o da V1; a V2 fica no texto. | dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- insetos_04 "Estilo Dança da Libélula: Olho Hexagonal" (Respiração dos Insetos.md:74): dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- lua_12 "Íris do Céu Noturno" (Respiração da Lua.md:378): custo variável: "poderá investir até N PDR" por nível (L394–400); PDR nulo.
- madeira_04 "Na Mira das Estacas" (Respiração da Madeira.md:92): custo por estaca que atinge o inimigo ("1 PDR para cada estaca", L104); as linhas "N Estacas" (L108–112) são faixas de dano, não níveis; PDR nulo.
- sangue_01 "PACTO COAGULAÇÃO SANGUÍNEA" (Respiração do Sangue.md:137): dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- sangue_08 "PACTO SUPRESSÃO" (Respiração do Sangue.md:315): Variação Colapso Circulatório: sem PDR próprio (herda o custo do Pacto); PDR nulo de propósito nos níveis da variação.
- som_04 "Cortes Ressonantes Incessantes" (Respiração do Som.md:199): dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- sombras_07 "Buraco Negro" (Respiração das Sombras.md:186): dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- tempo_02 "Estação do Limbo" (Respiração do Tempo.md:42): dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto
- trovao_04 "Raio Distante" (Respiração do Trovão.md:284): custo por Uso: 1º Uso 2 PDR (L306), 2º Uso 4 PDR (L326); o corpo da Forma não traz custo próprio.
- vento_02 "Redemoinho de Poeira" (Respiração do Vento.md:122): custo variável (PDR investido, mínimo 1, máximo 2× DEX): PDR nulo de propósito.
