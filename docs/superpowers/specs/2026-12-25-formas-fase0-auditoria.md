# Auditoria das Formas, fase 0: fichas x catálogo

Gerado por `node tools/audit-formas.mjs`. Não edite à mão: rode o script de novo.

Fontes: as 43 fichas de `plans/docs-sistema/03 - Respirações/` e `module/catalogs/breathings.json`. Nada foi alterado em nenhuma das duas.

Decisão do operador aplicada aqui: nível que a ficha não oferece é intencional. Defeito de nível é só o que a ficha tem e o catálogo não.

## Resumo

| Medida | Total |
|---|---|
| Fichas lidas | 43 |
| Respirações com Formas no catálogo | 36 |
| Respirações sem Formas no catálogo | 7 |
| Formas no catálogo | 301 |
| Formas numeradas com seção própria nas fichas | 360 |
| Entradas do catálogo com par na ficha | 277 |
|   das quais o par é Forma numerada | 258 |
|   das quais o par é passiva ou técnica sem número | 19 |
| Formas só na ficha | 102 |
|   das quais em Respirações que já têm catálogo | 29 |
| Entradas só no catálogo | 24 |
| Pares com nome divergente | 7 |
| Formas do catálogo com lacuna de nível intencional (doc) | 68 |
| Nível de abertura diferente entre ficha e catálogo | 0 |

Níveis das entradas do catálogo (cada entrada tem 4):

| Situação | Níveis |
|---|---|
| na ficha e no catálogo | 873 |
| intencional (doc) | 95 |
| catálogo perdeu | 0 |
| catálogo a mais | 0 |
| ficha não separa níveis | 128 |
| incerto | 12 |
| sem ficha para comparar | 96 |

Nas Formas que só existem na ficha há mais 34 níveis indisponíveis, também intencionais.

### O que é defeito

1. 102 Formas das fichas não estão no catálogo: 73 nas 7 Respirações vazias e 29 em Respirações já cadastradas.
2. 24 entradas do catálogo não têm ficha com esse nome. As de Amor são do Corvo.
3. 7 pares têm nome diferente. Foram casados pela posição ou por tabela de equivalência, então a troca de nome precisa do seu aval.
4. Níveis que o catálogo perdeu: 0.

### Como ler

- Níveis: número = disponível; `x` = a ficha diz que não está disponível; `-` = a ficha não tem linha para o nível; `n` = a ficha não separa por nível; `?` = incerto.
- "Ficha não separa níveis" é passiva ou Forma de custo único, que cresce por outra medida. O catálogo repete o mesmo valor nos 4 níveis.
- "Recursos citados" conta quantas vezes o termo aparece no trecho da Forma. É contagem de texto, não regra.
- `L` é a linha do arquivo da ficha.

## 1. Formas por Respiração

Na ordem recomendada.

| # | Respiração | Ficha | Catálogo | Só ficha | Só catálogo | Nome divergente | Completude da ficha |
|---|---|---|---|---|---|---|---|
| 1 | Respiração do Vento (prioridade) | 9 | 10 | 0 | 0 | 2 | 100% |
| 2 | Respiração da Chamas (prioridade) | 9 | 9 | 0 | 0 | 0 | 94% |
| 3 | Respiração da Neve (prioridade) | 7 | 8 | 0 | 0 | 0 | 100% |
| 4 | Respiração da Nevasca (prioridade) | 15 | 0 | 15 | 0 | 0 | 100% |
| 5 | Respiração da Pedra (prioridade) | 5 | 5 | 0 | 0 | 0 | 100% |
| 6 | Respiração do Metal (prioridade) | 8 | 9 | 0 | 0 | 0 | 94% |
| 7 | Respiração do Sangue (prioridade) | 8 | 9 | 0 | 0 | 0 | 94% |
| 8 | Respiração da Névoa (prioridade) | 8 | 8 | 0 | 0 | 1 | 100% |
| 9 | Respiração da Água | 11 | 11 | 0 | 0 | 0 | 100% |
| 10 | Respiração da Aranha | 6 | 6 | 0 | 0 | 0 | 100% |
| 11 | Respiração do Corvo | 6 | 8 | 0 | 0 | 0 | 100% |
| 12 | Respiração do Eclipse | 5 | 5 | 0 | 0 | 0 | 100% |
| 13 | Respiração da Grama | 7 | 8 | 0 | 0 | 0 | 100% |
| 14 | Respiração dos Insetos | 4 | 5 | 0 | 0 | 0 | 100% |
| 15 | Respiração da Luz | 7 | 9 | 0 | 0 | 0 | 100% |
| 16 | Respiração do Magma | 8 | 8 | 0 | 0 | 0 | 100% |
| 17 | Respiração da Raposa | 9 | 10 | 0 | 0 | 0 | 100% |
| 18 | Respiração do Sonhos | 9 | 10 | 0 | 0 | 0 | 100% |
| 19 | Respiração do Tempo | 12 | 12 | 0 | 0 | 0 | 100% |
| 20 | Respiração do Vagalume | 8 | 9 | 0 | 0 | 0 | 100% |
| 21 | Respiração do Dragão | 9 | 8 | 1 | 0 | 0 | 100% |
| 22 | Respiração do Cristal | 8 | 7 | 2 | 0 | 0 | 100% |
| 23 | Respiração da Lua | 16 | 16 | 1 | 1 | 0 | 100% |
| 24 | Respiração da Serpente | 5 | 6 | 1 | 1 | 3 | 100% |
| 25 | Respiração do Veneno | 10 | 8 | 3 | 0 | 0 | 100% |
| 26 | Respiração da Tormenta | 8 | 0 | 8 | 0 | 0 | 100% |
| 27 | Respiração do Macaco | 9 | 0 | 9 | 0 | 0 | 100% |
| 28 | Respiração da Tartaruga | 9 | 0 | 9 | 0 | 0 | 100% |
| 29 | Respiração das Estrelas | 10 | 0 | 10 | 0 | 0 | 100% |
| 30 | Respiração da Tinta | 10 | 0 | 10 | 0 | 0 | 100% |
| 31 | Respiração da Ameixeira | 12 | 0 | 12 | 0 | 0 | 100% |
| 32 | Respiração do Amor | 8 | 8 | 8 | 8 | 0 | 100% |
| 33 | Respiração do Tigre | 10 | 8 | 10 | 8 | 0 | 100% |
| 34 | Respiração do Sol | 13 | 13 | 0 | 0 | 0 | 96% |
| 35 | Respiração do Som | 8 | 6 | 2 | 0 | 1 | 95% |
| 36 | Respiração da Cerejeira | 7 | 7 | 0 | 0 | 0 | 93% |
| 37 | Respiração das Sombras | 7 | 8 | 0 | 0 | 0 | 93% |
| 38 | Respiração do Trovão | 7 | 7 | 0 | 0 | 0 | 93% |
| 39 | Respiração da Besta | 10 | 10 | 0 | 0 | 0 | 90% |
| 40 | Respiração da Madeira | 6 | 7 | 0 | 0 | 0 | 83% |
| 41 | Respiração das Flores | 7 | 8 | 1 | 1 | 0 | 79% |
| 42 | Respiração da Areia | 9 | 9 | 0 | 0 | 0 | 78% |
| 43 | Respiração do Lobo | 8 | 6 | 0 | 5 | 0 | 13% |

O total do catálogo pode passar o da ficha porque ele guarda algumas passivas como Forma.

### Nomes divergentes

| Entrada | Catálogo | Ficha | Onde |
|---|---|---|---|
| `nevoa_04` | Corte de Advecção / Fecha Neblinada | 4ª Corte de Advecção / Flecha Neblinada | Respiração da Névoa.md L138 |
| `serpente_01` | Tecelagem da Cobra | 1ª Corte Sinuoso da Serpente | Respiração da Serpente.md L40 |
| `serpente_02` | Presas Venenosas das Pontas Finas | 2ª Presas Venenosas da Cabeça Estreita | Respiração da Serpente.md L60 |
| `serpente_03` | Balança Serpentina | 3ª Estrangulamento Espiral | Respiração da Serpente.md L82 |
| `som_04` | Sinos da Morte de Avīci | 4ª Cortes Ressonantes Incessantes | Respiração do Som.md L199 |
| `vento_04` | Árvore Balançando ao Vapor da Montanha | 3ª Árvore da Tempestade Serena | Respiração do Vento.md L206 |
| `vento_07` | Tempestade da Fumaça Escurecedora | 6ª Névoa da Montanha do Vento Negro | Respiração do Vento.md L376 |

### Formas só na ficha, em Respirações já cadastradas

| Respiração | Forma | Níveis | Onde |
|---|---|---|---|
| Respiração da Lua | 11ª Clarão do Cerco Lunar | x 2 3 4 | L352 |
| Respiração da Serpente | 4ª Réptil de Duas Cabeças | 1 2 3 4 | L102 |
| Respiração das Flores | 7ª Fluxo de Hibisco | 1 2 3 4 | L252 |
| Respiração do Amor | 1ª Arrepios do Primeiro Amor | 1 2 3 4 | L60 |
| Respiração do Amor | 2ª Angústia que Envolve o Amor | 1 2 3 4 | L84 |
| Respiração do Amor | 3ª Chuva de Gatinhos Amorosos | 1 2 3 4 | L106 |
| Respiração do Amor | 4ª Na Próxima Vida... | 1 2 3 4 | L130 |
| Respiração do Amor | 5ª Amor Oscilante, Garras Desordenadas | x 2 3 4 | L156 |
| Respiração do Amor | 6ª Pata de Gatinha do Amor | 1 2 3 4 | L188 |
| Respiração do Amor | 7ª Dança da Afeição | x 2 3 4 | L220 |
| Respiração do Amor | 8ª Corte do Elo Carmesim | x x 3 4 | L242 |
| Respiração do Cristal | 7ª Câmara de Pressão | x 2 3 4 | L306 |
| Respiração do Cristal | 8ª Cristalização Absoluta | x x 3 4 | L357 |
| Respiração do Dragão | 9ª A Dança Final dos Dragões | x x 3 4 | L380 |
| Respiração do Som | 7ª Sete Batidas Concêntricas | x 2 3 4 | L284 |
| Respiração do Som | 8ª Rajada Final do Drop Sonoro | - - - 4 | L307 |
| Respiração do Tigre | 1ª Investida do Tigre Branco | 1 2 3 4 | L92 |
| Respiração do Tigre | 2ª Presas Dente-de-Sabre | 1 2 3 4 | L115 |
| Respiração do Tigre | 3ª Domínio Territorial: O Círculo | 1 2 3 4 | L138 |
| Respiração do Tigre | 4ª Rugido do Rei: Onda de Choque | 1 2 3 4 | L159 |
| Respiração do Tigre | 5ª Ocultação na Grama Alta: Espreita | 1 2 3 4 | L182 |
| Respiração do Tigre | 6ª Garra do Tigre Celestial | 1 2 3 4 | L203 |
| Respiração do Tigre | 7ª Mordida na Jugular | 1 2 3 4 | L228 |
| Respiração do Tigre | 8ª Dança do Vento e Trovão | 1 2 3 4 | L260 |
| Respiração do Tigre | 9ª O Grande Cataclismo Zero | 1 2 3 4 | L279 |
| Respiração do Tigre | 10ª Encarnação do Tigre Branco: Deus da Montanha | x 2 3 4 | L312 |
| Respiração do Veneno | 8ª Cortina da Serpente | 1 2 3 4 | L292 |
| Respiração do Veneno | 9ª Ruptura Hemotóxica | 1 2 3 4 | L309 |
| Respiração do Veneno | 10ª Domínio da Morte Venenosa | x x 3 4 | L324 |

### Entradas só no catálogo

| Entrada | Nome | O nome aparece em |
|---|---|---|
| `lua_11` | Brilho Distante | nenhum título de ficha |
| `serpente_04` | Mordida Venenosa | nenhum título de ficha |
| `flores_07` | Beleza Escondida nas Rosas | nenhum título de ficha |
| `amor_01` | Passiva Kasugai de Batalha | Respiração do Corvo.md L28 |
| `amor_02` | Passiva Imitação | Respiração do Corvo.md L75 |
| `amor_04` | Bater das Asas | Respiração do Corvo.md L103 |
| `amor_05` | Localizar e Reportar | Respiração do Corvo.md L135 |
| `amor_06` | Impor Limites | Respiração do Corvo.md L173 |
| `amor_07` | Isso é Meu! | Respiração do Corvo.md L203 |
| `amor_08` | Centro das Atenções | Respiração do Corvo.md L240 |
| `amor_09` | Vitória Prometida de Yatagarasu | Respiração do Corvo.md L291 |
| `lobo_01` | Força da Matilha | Respiração do Lobo.md L202 em diante, só como nome |
| `lobo_02` | Rasgando com os Dentes | Respiração do Lobo.md L202 em diante, só como nome |
| `lobo_03` | Faro de Sangue | Respiração do Lobo.md L202 em diante, só como nome |
| `lobo_05` | Licantropia | Respiração do Lobo.md L202 em diante, só como nome |
| `lobo_06` | Mordida Dupla | Respiração do Lobo.md L202 em diante, só como nome |
| `tigre_01` | Bote Mortal | nenhum título de ficha |
| `tigre_02` | Instinto Predatório | nenhum título de ficha |
| `tigre_03` | Cravar os Dentes | nenhum título de ficha |
| `tigre_04` | O Rugido da Fera | nenhum título de ficha |
| `tigre_05` | Colecionador de Ossos | nenhum título de ficha |
| `tigre_06` | Salto Aterrador | nenhum título de ficha |
| `tigre_07` | Mestre do Terreno | nenhum título de ficha |
| `tigre_08` | Destruição Final | nenhum título de ficha |

## 2. Lacunas de nível

Todas as lacunas das Formas pareadas (68 Formas, 95 níveis) são da ficha, e o catálogo as respeita.

| Entrada | Forma | Níveis ausentes | Evidência | Classe |
|---|---|---|---|---|
| `agua_05` | Chuva Misericordiosa de um Dia Seco | 1 | Respiração da Água.md L118 | intencional (doc) |
| `agua_10` | O Dragão da Mudança | 1 | Respiração da Água.md L232 | intencional (doc) |
| `agua_11` | Calmaria | 1 | Respiração da Água.md L277 | intencional (doc) |
| `areia_07` | Portal de Anúbis | 1 | Respiração da Areia.md L166 | intencional (doc) |
| `areia_09` | A Calamidade do Faraó | 1, 2 | Respiração da Areia.md L209, L210 | intencional (doc) |
| `besta_06` | Presas Brutais | 1, 2 | Respiração da Besta.md L144, L146 | intencional (doc) |
| `besta_08` | Investida Suína | 1 | Respiração da Besta.md L192 | intencional (doc) |
| `cerejeira_07` | Nada Mais Importa! | 1 | Respiração da Cerejeira.md L216 | intencional (doc) |
| `chamas_06` | Tormenta de Chamas | 1, 2 | Respiração da Chamas.md L218, L219 | intencional (doc) |
| `chamas_08` | Ignição | 1, 2 | Respiração da Chamas.md L264, L265 | intencional (doc) |
| `chamas_09` | Rengoku | 1 | Respiração da Chamas.md L298 | intencional (doc) |
| `grama_07` | Terra Devastada | 1 | Respiração da Grama.md L188 | intencional (doc) |
| `lua_04` | Brilho Distante | 1 | Respiração da Lua.md L180 | intencional (doc) |
| `lua_06` | Noite Perpétua, Lua Solitária Incessante | 1 | Respiração da Lua.md L236 | intencional (doc) |
| `lua_08` | Cauda do Dragão da Lua | 1 | Respiração da Lua.md L286 | intencional (doc) |
| `lua_09` | Lua Minguante | 1 | Respiração da Lua.md L310 | intencional (doc) |
| `lua_10` | Cortes de Perfuração, Lua Através das Folhas de Bambu | 1, 2 | Respiração da Lua.md L338, L340 | intencional (doc) |
| `lua_13` | Colar da Princesa da Lua | 1, 2, 3 | Respiração da Lua.md L428, L430, L432 | intencional (doc) |
| `lua_14` | Catástrofe, Lua Crescente de Tenman | 1, 2 | Respiração da Lua.md L464, L466 | intencional (doc) |
| `lua_15` | Sacrifício do Duque da Lua | 1, 2, 3 | Respiração da Lua.md L494, L496, L498 | intencional (doc) |
| `lua_16` | Arco da Lua, Meia-Lua | 1, 2 | Respiração da Lua.md L526, L528 | intencional (doc) |
| `luz_06` | Ponto de Vista | 1 | Respiração da Luz.md L164 | intencional (doc) |
| `luz_07` | Tudo É uma Questão de Perspectiva | 1, 2 | Respiração da Luz.md L190, L192 | intencional (doc) |
| `madeira_06` | Fonte de Equilíbrio | 1 | Respiração da Madeira.md L177 | intencional (doc) |
| `nevoa_07` | Neblina (Oboro) | 1 | Respiração da Névoa.md L212 | intencional (doc) |
| `nevoa_08` | Ofuscamento | 1 | Respiração da Névoa.md L237 | intencional (doc) |
| `pedra_04` | Riólito, Subjugação Rápida / Ravina | 1, 2 | Respiração da Pedra.md L176, L178 | intencional (doc) |
| `raposa_04` | Cauda do Outono | 1 | Respiração da Raposa.md L227 | intencional (doc) |
| `raposa_07` | Cauda da Sacerdotisa | 1 | Respiração da Raposa.md L343 | intencional (doc) |
| `raposa_08` | Cauda do Profeta | 1 | Respiração da Raposa.md L379 | intencional (doc) |
| `raposa_10` | O Canto Final da Raposa | 1, 2, 3 | Respiração da Raposa.md L520, L521, L522 | intencional (doc) |
| `flores_05` | Peônias da Futilidade | 1, 2 | Respiração das Flores.md L214, L216 | intencional (doc) |
| `sombras_06` | Demônio Interior | 1 | Respiração das Sombras.md L166 | intencional (doc) |
| `sombras_07` | Buraco Negro | 1 | Respiração das Sombras.md L198 | intencional (doc) |
| `corvo_08` | Centro das Atenções | 1 | Respiração do Corvo.md L250 | intencional (doc) |
| `corvo_09` | Vitória Prometida de Yatagarasu | 1 | Respiração do Corvo.md L303 | intencional (doc) |
| `dragao_07` | A Vaidade de Drogon | 1 | Respiração do Dragão.md L292 | intencional (doc) |
| `dragao_08` | O Brilho do Último Dia | 1, 2 | Respiração do Dragão.md L335, L337 | intencional (doc) |
| `magma_04` | Cataclisma | 1 | Respiração do Magma.md L130 | intencional (doc) |
| `magma_06` | Armadura do Rei / da Rainha | 1 | Respiração do Magma.md L181 | intencional (doc) |
| `magma_08` | Núcleo da Perdição | 1 | Respiração do Magma.md L217 | intencional (doc) |
| `metal_04` | Duro como Aço | 1 | Respiração do Metal.md L165 | intencional (doc) |
| `metal_09` | A Forja que Criou a Si Mesma | 1, 2 | Respiração do Metal.md L315, L317 | intencional (doc) |
| `sangue_08` | SUPRESSÃO | 1 | Respiração do Sangue.md L326 | intencional (doc) |
| `sangue_09` | O ÚLTIMO SACRIFÍCIO | 1 | Respiração do Sangue.md L364 | intencional (doc) |
| `sol_04` | Arco-Íris Parhelion | 1 | Respiração do Sol.md L133 | intencional (doc) |
| `sol_05` | Carruagem de Fogo | 1 | Respiração do Sol.md L158 | intencional (doc) |
| `sol_10` | Raio Brilhante de Graça | 1, 2 | Respiração do Sol.md L282, L282 | intencional (doc) |
| `sol_11` | Dança Solar da Auréola do Dragão | 1, 2 | Respiração do Sol.md L301, L301 | intencional (doc) |
| `sonhos_07` | Domínio dos Pesadelos | 1 | Respiração do Sonhos.md L218 | intencional (doc) |
| `sonhos_08` | Teoria do Caos | 1 | Respiração do Sonhos.md L247 | intencional (doc) |
| `sonhos_10` | Fantasia Final | 1 | Respiração do Sonhos.md L310 | intencional (doc) |
| `tempo_11` | Translocação de Kairós | 1 | Respiração do Tempo.md L279 | intencional (doc) |
| `tempo_12` | Sentença de Cronos | 1 | Respiração do Tempo.md L300 | intencional (doc) |
| `trovao_03` | Enxame de Relâmpagos | 1 | Respiração do Trovão.md L272 | intencional (doc) |
| `trovao_07` | Deus do Trovão Flamejante | 1, 2 | Respiração do Trovão.md L482, L484 | intencional (doc) |
| `vagalume_06` | Universo Brilhante | 1, 2 | Respiração do Vagalume.md L159, L160 | intencional (doc) |
| `vagalume_07` | Serenidade dos Vagalumes Brilhantes | 1 | Respiração do Vagalume.md L175 | intencional (doc) |
| `vagalume_08` | Cem Vagalumes | 1, 2 | Respiração do Vagalume.md L197, L198 | intencional (doc) |
| `veneno_06` | Estocada Venenosa | 1 | Respiração do Veneno.md L248 | intencional (doc) |
| `veneno_07` | Arte Corrosiva | 1 | Respiração do Veneno.md L263 | intencional (doc) |
| `veneno_08` | Presas do Sofrimento | 1 | Respiração do Veneno.md L280 | intencional (doc) |
| `vento_03` | Garras do Vento Puro | 1 | Respiração do Vento.md L188 | intencional (doc) |
| `vento_07` | Névoa da Montanha do Vento Negro | 1 | Respiração do Vento.md L388 | intencional (doc) |
| `vento_09` | Corte da Primeira Ventania | 1, 2 | Respiração do Vento.md L466, L467 | intencional (doc) |
| `vento_10` | Tufão Idaten | 1, 2, 3 | Respiração do Vento.md L509, L510, L511 | intencional (doc) |
| `insetos_04` | Dança da Libélula: Olho Hexagonal | 1 | Respiração dos Insetos.md L85 | intencional (doc) |
| `insetos_05` | Dança da Centopeia: Zigue-Zague de Cem Pernas | 1, 2 | Respiração dos Insetos.md L113, L114 | intencional (doc) |

### Fichas que não separam níveis

| Entrada | Ficha | Motivo | Onde |
|---|---|---|---|
| `areia_04` | 4ª Tempestade de Areia | custo único | Respiração da Areia.md L98 |
| `areia_05` | 5ª Ira do Deserto | custo único | Respiração da Areia.md L122 |
| `areia_06` | 6ª Clima Rarefeito | custo único | Respiração da Areia.md L146 |
| `areia_08` | 8ª Ampulheta do Caos | custo único | Respiração da Areia.md L183 |
| `besta_07` | 7ª Percepção Espacial | custo único | Respiração da Besta.md L166 |
| `cerejeira_06` | 6ª Renovação Total! | passiva | Respiração da Cerejeira.md L164 |
| `chamas_01` | 3ª Esquentar | passiva | Respiração da Chamas.md L80 |
| `grama_08` | Passiva Especial - Planície da Tranquilidade | passiva | Respiração da Grama.md L220 |
| `luz_01` | Reflexo Inalcançável | passiva | Respiração da Luz.md L24 |
| `luz_09` | Passiva Especial - Vertigem | passiva | Respiração da Luz.md L244 |
| `madeira_04` | 4ª Na Mira das Estacas | custo único | Respiração da Madeira.md L104 |
| `madeira_05` | 5ª Árvore de Glicínia | custo único | Respiração da Madeira.md L140 |
| `madeira_07` | Passiva Especial - Sexto Sentido Natural | passiva | Respiração da Madeira.md L191 |
| `neve_08` | Passiva Especial da Neve: Congelar | passiva | Respiração da Neve.md L46 |
| `raposa_01` | Passiva - Olhos Escarlates | passiva | Respiração da Raposa.md L28 |
| `serpente_06` | Passiva Exclusiva - Cobra Familiar | passiva | Respiração da Serpente.md L146 |
| `flores_06` | 6ª Pêssego de Roda | custo único | Respiração das Flores.md L240 |
| `flores_08` | Estilo Final - Olhos de Lírios Escarlates Equinociais | passiva | Respiração das Flores.md L276 |
| `sombras_04` | 4ª Medo do Escuro | custo único | Respiração das Sombras.md L122 |
| `sombras_08` | Passiva Especial - Ceifador das Trevas | passiva | Respiração das Sombras.md L228 |
| `corvo_01` | Passiva Especial - Kasugai de Batalha | passiva | Respiração do Corvo.md L28 |
| `corvo_02` | Passiva Especial - Imitação | passiva | Respiração do Corvo.md L75 |
| `metal_05` | Passiva Especial do Metal: Martelo do Julgamento | passiva | Respiração do Metal.md L179 |
| `metal_06` | 5ª Forjado na Batalha | custo único | Respiração do Metal.md L223 |
| `sangue_05` | PASSIVA ESPECIAL: AURA DE SANGUE | passiva | Respiração do Sangue.md L59 |
| `sangue_04` | 4ª DRENAGEM | custo único | Respiração do Sangue.md L222 |
| `sol_13` | 13ª A Valsa Completa | custo único | Respiração do Sol.md L343 |
| `sonhos_01` | Passiva Especial: Troca Equivalente | passiva | Respiração do Sonhos.md L33 |
| `trovao_04` | 4ª Raio Distante | custo único | Respiração do Trovão.md L306 |
| `vagalume_01` | Passiva Acúmulo de Centelha | passiva | Respiração do Vagalume.md L33 |
| `vento_01` | Passiva Especial - Sangue Especial | passiva | Respiração do Vento.md L28 |
| `insetos_01` | Passiva Especial Ferrão Venenoso | passiva | Respiração dos Insetos.md L21 |

### Incertos

- Respiração da Besta, 9ª Flexibilidade da Fera: incerto, Respiração da Besta.md:204
- Respiração das Flores, 1ª Sementes Acopladas / Crescimento Desenfreado: incerto, Respiração das Flores.md:62
- Respiração das Flores, 4ª Manto de Cártamo: incerto, Respiração das Flores.md:180
- `sangue_05` casa com o título do arquivo (Respiração do Sangue.md:59), não com uma seção própria.

## 3. As 7 Respirações sem Formas no catálogo

### Respiração da Nevasca: 15 Formas, 60 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Corte de Vendaval Gelado | 1 2 3 4 | Ataque | L135 |
| 2ª Roda de Turbilhão Glacial | 1 2 3 4 | Ataque | L159 |
| 3ª Barreira da Lua Cheia | 1 2 3 4 | Reação | L185 |
| 4ª Saque da Nevasca | 1 2 3 4 | Completa | L211 |
| 5ª Dança da Lua e Gelo | 1 2 3 4 | Especial | L265 |
| 6ª Labirinto de Gelo | 1 2 3 4 | Movimento + Especial | L321 |
| 7ª Vórtice Absoluto | 1 2 3 4 | Ataque | L353 |
| 8ª Ceifador da Geada | 1 2 3 4 | Completa | L381 |
| 9ª Ilusão de Granizo | 1 2 3 4 | Reação | L409 |
| 10ª Enterro de Avalanche | 1 2 3 4 | Completa | L435 |
| 11ª Coração de Gelo | 1 2 3 4 | Especial | L463 |
| 12ª Dente do Dragão | 1 2 3 4 | Ataque | L491 |
| 13ª Névoa Espectral | 1 2 3 4 | Especial | L521 |
| 14ª Domínio do Zero Absoluto | 1 2 3 4 | Completa | L551 |
| 15ª O Dragão Levanta a Cabeça | 1 2 3 4 | Completa | L591 |

### Respiração da Tormenta: 8 Formas, 29 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Pressão de Entrada | 1 2 3 4 | Única | L80 |
| 2ª Corte de Vórtice | 1 2 3 4 | Ataque | L104 |
| 3ª Descarga Atmosférica | 1 2 3 4 | Ataque | L126 |
| 4ª Investida do Demônio | 1 2 3 4 | Completa | L156 |
| 5ª Grito da Tormenta | 1 2 3 4 | Especial | L180 |
| 6ª Barreira da Tormenta | 1 2 3 4 | Reação | L208 |
| 7ª Pressão Extrema | x 2 3 4 | Completa | L234 |
| 8ª O Que Sōken Fez no Final | x x 3 4 | Completa | L260 |

### Respiração do Macaco: 9 Formas, 28 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Salto da Nuvem Voadora | 1 2 3 4 | Ataque | L50 |
| 2ª Mãos Ágeis do Trapaceiro | 1 2 3 4 | Especial | L66 |
| 3ª Rasteira que Veio do Céu | 1 2 3 4 | Ataque | L84 |
| 4ª Dança das Quatro Patas no Trovão | 1 2 3 4 | Completa | L102 |
| 5ª Fúria do Rei Macaco | x 2 3 4 | Ataque | L121 |
| 6ª Enganação dos 72 Espíritos | 1 2 3 4 | Reação | L142 |
| 7ª Bastão Dourado da Montanha | x x 3 4 | Especial | L163 |
| 8ª Grito do Grande Sábio Igual ao Céu | x x 3 4 | Ataque | L184 |
| 9ª Dança do Espírito Primordial | x x x 4 | Completa | L207 |

### Respiração da Tartaruga: 9 Formas, 33 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Casco que Absorve o Mar | 1 2 3 4 | Reação | L62 |
| 2ª Barreira das Correntes Profundas | 1 2 3 4 | Reação | L84 |
| 3ª Braço que Sustenta o Céu | 1 2 3 4 | Reação | L106 |
| 4ª Corrente da Pedra que Ancora | 1 2 3 4 | Ataque | L132 |
| 5ª Escudo que Devolve a Tempestade | 1 2 3 4 | Reação | L166 |
| 6ª Corrente Ancestral da Carapaça | 1 2 3 4 | Especial | L192 |
| 7ª A Pedra que Não Deixa Passar | 1 2 3 4 | Reação | L218 |
| 8ª Palma do Trovão Silencioso | x 2 3 4 | Completa | L240 |
| 9ª A Tartaruga que Carrega o Mundo dos Caçadores | x x 3 4 | Completa | L272 |

### Respiração das Estrelas: 10 Formas, 40 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Brilho Anterior | 1 2 3 4 | Ataque | L87 |
| 2ª Ponto Falso | 1 2 3 4 | Especial | L113 |
| 3ª Mapa Ilegível | 1 2 3 4 | Ataque | L135 |
| 4ª Luz Curvada | 1 2 3 4 | Ataque | L165 |
| 5ª Recuo Estelar | 1 2 3 4 | Reação | L195 |
| 6ª Estrela Cadente | 1 2 3 4 | Completa e Ataque no turno seguinte | L225 |
| 7ª Constelação Nova | 1 2 3 4 | Ataque | L255 |
| 8ª Olho do Céu | 1 2 3 4 | Especial | L285 |
| 9ª Luz Póstuma | 1 2 3 4 | Completa | L313 |
| 10ª Impacto Galáctico | 1 2 3 4 | Completa | L345 |

### Respiração da Tinta: 10 Formas, 40 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Névoa de Tinta Oculta | 1 2 3 4 | Especial | L97 |
| 2ª Cascata Purificadora | 1 2 3 4 | Especial | L121 |
| 3ª Procissão das Bestas de Tinta | 1 2 3 4 | Especial | L145 |
| 4ª Pintura da Fortaleza de Ferro | 1 2 3 4 | Especial | L167 |
| 5ª Traço Célere: Voo das Andorinhas | 1 2 3 4 | Especial | L189 |
| 6ª O Vazio da Tela em Branco | 1 2 3 4 | Ataque | L211 |
| 7ª Quietude do Tinteiro Zen | 1 2 3 4 | Completa | L237 |
| 8ª Prisão do Pergaminho Selado | 1 2 3 4 | Ataque | L259 |
| 9ª Corte de Tinta: O Final da História | 1 2 3 4 | Ataque | L285 |
| 10ª Tsunami da Criação Primordial | 1 2 3 4 | Completa | L307 |

### Respiração da Ameixeira: 12 Formas, 45 níveis disponíveis

| Forma | Níveis | Tipo de Manobra | Linha |
|---|---|---|---|
| 1ª Dança da Ameixeira de Somei | 1 2 3 4 | Reação | L123 |
| 2ª Quebra do Caule | 1 2 3 4 | Ataque | L147 |
| 3ª Redemoinho de Raízes Duplas | 1 2 3 4 | Ataque | L171 |
| 4ª Salto da Raiz Profunda | 1 2 3 4 | Movimento | L195 |
| 5ª Emaranhado de Mil Raízes | 1 2 3 4 | Especial | L219 |
| 6ª Esmagamento Gêmeo | 1 2 3 4 | Ataque | L243 |
| 7ª Tempestade de Pétalas Cortantes | 1 2 3 4 | Reação | L265 |
| 8ª Perfurador de Solo | 1 2 3 4 | Ataque | L287 |
| 9ª Colheita de Raízes Vermelhas | 1 2 3 4 | Completa | L309 |
| 10ª Chuva de Néctar Curativo | 1 2 3 4 | Especial | L333 |
| 11ª Pomar Eterno | 1 2 3 4 | Completa | L357 |
| 12ª Colheitora de Raízes Ancestrais | x x x 4 | Completa | L385 |

## 4. Detalhe das 8 prioritárias

### Respiração do Vento (`vento`)

Ficha: `Respiração do Vento.md`. Formas: 9 na ficha, 10 no catálogo.

- Sangue Especial (L28) está no catálogo como `vento_01`; Corrente do Vendaval (L48) não está.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | Passiva Especial - Sangue Especial | `vento_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | Cicatrizes (4) |
| L122 | 1ª Redemoinho de Poeira | `vento_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L176 | 2ª Garras do Vento Puro | `vento_03` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Única | Corrente (1) |
| L206 | 3ª Árvore da Tempestade Serena | `vento_04` Árvore Balançando ao Vapor da Montanha | 1 2 3 4 | 1 2 3 4 | ok | Ataque ou Reação / Ataque / Reação / Reação | - |
| L284 | 4ª Tempestade Crescente de Poeira | `vento_05` | 1 2 3 4 | 1 2 3 4 | ok | Única ou Reação / Única / Reação | Corrente (1) |
| L334 | 5ª Vendaval de Inverno | `vento_06` | 1 2 3 4 | 1 2 3 4 | ok | Única + Ataque | - |
| L376 | 6ª Névoa da Montanha do Vento Negro | `vento_07` Tempestade da Fumaça Escurecedora | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | - |
| L410 | 7ª Ventania: Rajadas Repentinas | `vento_08` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L450 | 8ª Corte da Primeira Ventania | `vento_09` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | Corrente (1), Cicatrizes (5) |
| L493 | 9ª Tufão Idaten | `vento_10` | x x x 4 | x x x 4 | N1, N2, N3: intencional (doc) | Completa, com preparação por Ação Especial | Fôlego da Tempestade (1), Cicatrizes (2) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| Passiva Especial - Sangue Especial | não separa (L28) | não separa (L28) | não separa (L28) | não separa (L28) |
| 1ª Redemoinho de Poeira | sim (L142) | sim (L143) | sim (L144) | sim (L145) |
| 2ª Garras do Vento Puro | indisponível (L188) | sim (L190) | sim (L192) | sim (L194) |
| 3ª Árvore da Tempestade Serena | sim (L222) | sim (L222) | sim (L222) | sim (L222) |
| 4ª Tempestade Crescente de Poeira | sim (L302) | sim (L304) | sim (L306) | sim (L308) |
| 5ª Vendaval de Inverno | sim (L348) | sim (L350) | sim (L352) | sim (L354) |
| 6ª Névoa da Montanha do Vento Negro | indisponível (L388) | sim (L390) | sim (L392) | sim (L394) |
| 7ª Ventania: Rajadas Repentinas | sim (L422) | sim (L424) | sim (L426) | sim (L428) |
| 8ª Corte da Primeira Ventania | indisponível (L466) | indisponível (L467) | sim (L468) | sim (L469) |
| 9ª Tufão Idaten | indisponível (L509) | indisponível (L510) | indisponível (L511) | sim (L512) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- Passiva Especial - Sangue Especial: Cicatrizes (L36); Resistência Vital (L40)
- 1ª Redemoinho de Poeira: 1ª Variação - Redemoinho Escalável (L132); 2ª Variação - Ciclone Penetrante (L151); Efeito Especial - Ferimentos do Redemoinho (L161)
- 2ª Garras do Vento Puro: Efeito Especial - Movimento sem Atrito (L198)
- 3ª Árvore da Tempestade Serena: 1º Uso - Ataque Circular (L216); 2º Uso - Contra-ataque Selvagem (L224); 3º Uso - Contra-ataque Controlado (L240); Efeito Especial - Cortes de Resposta (L260); Sinergia - Recuperação por Crítico (L274)
- 4ª Tempestade Crescente de Poeira: 1º Uso - Ofensiva Crescente (L294); 2º Uso - Tempestade Protetora (L314)
- 5ª Vendaval de Inverno: Efeito Especial - Dilaceração Descendente (L360)
- 6ª Névoa da Montanha do Vento Negro: Efeito Especial - Ruptura da Guarda (L396); Efeito Especial - Interrupção de Regeneração (L402)
- 7ª Ventania: Rajadas Repentinas: Efeito Especial - Queda Violenta (L432); Efeito Especial - Impulso Aéreo (L440)
- 8ª Corte da Primeira Ventania: 1ª Variação - Corte da Primeira Ventania (L460); 2ª Variação - Cortes Circulares (L473)
- 9ª Tufão Idaten: Efeito Especial - Sangramento Profundo (L518); Efeito Especial - Recuperação por Dano Alto (L526); Consequência Física (L534)

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Corrente do Vendaval (L48), Passiva: Acúmulo de Corrente (L58); Furacão Controlado (L68); Furacão Descontrolado (L78); Alternância entre Estados (L88); Recuperação - Fôlego da Tempestade (L96)

Sinergias citadas na ficha:

- L274 (3ª Árvore da Tempestade Serena): ### Sinergia - Recuperação por Crítico

### Respiração da Chamas (`chamas`)

Ficha: `Respiração da Chamas.md`. Formas: 9 na ficha, 9 no catálogo.

- A numeração do catálogo não segue a da ficha: `chamas_01`, `_02`, `_03` são os Estilos 3º, 1º e 2º.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L26 | 1ª Fogo Desconhecido / Tempestade Ígnea | `chamas_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Fogo Fátuo (1) |
| L51 | 2ª Céu em Chamas Ascendentes | `chamas_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Brasas Ardentes (1), Fogo Fátuo (3) |
| L80 | 3ª Esquentar | `chamas_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | Brasas Ardentes (17), Fogo Fátuo (18), Resfriamento (1) |
| L158 | 4ª Ondulação da Chama Fluorescente | `chamas_04` | 1 2 3 4 | 1 2 3 4 | ok | Reação | Fogo Fátuo (2) |
| L179 | 5ª Tigre Ardente | `chamas_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Brasas Ardentes (1), Fogo Fátuo (3) |
| L206 | 6ª Tormenta de Chamas | `chamas_06` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Ataque | Brasas Ardentes (4), Fogo Fátuo (1) |
| L229 | 7ª Universo Flamejante | `chamas_07` | 1 2 3 4 | 1 2 3 4 | ok | Única | Brasas Ardentes (1), Fogo Fátuo (1) |
| L254 | 8ª Ignição | `chamas_08` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Especial | Fogo Fátuo (2) |
| L274 | 9ª Rengoku | `chamas_09` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | Brasas Ardentes (5), Fogo Fátuo (8) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| 1ª Fogo Desconhecido / Tempestade Ígnea | sim (L36) | sim (L37) | sim (L38) | sim (L39) |
| 2ª Céu em Chamas Ascendentes | sim (L65) | sim (L66) | sim (L67) | sim (L68) |
| 3ª Esquentar | não separa (L80) | não separa (L80) | não separa (L80) | não separa (L80) |
| 4ª Ondulação da Chama Fluorescente | sim (L168) | sim (L169) | sim (L170) | sim (L171) |
| 5ª Tigre Ardente | sim (L195) | sim (L196) | sim (L197) | sim (L198) |
| 6ª Tormenta de Chamas | indisponível (L218) | indisponível (L219) | sim (L220) | sim (L221) |
| 7ª Universo Flamejante | sim (L239) | sim (L240) | sim (L241) | sim (L242) |
| 8ª Ignição | indisponível (L264) | indisponível (L265) | sim (L266) | sim (L267) |
| 9ª Rengoku | indisponível (L298) | sim (L300) | sim (L302) | sim (L304) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- 2ª Céu em Chamas Ascendentes: Efeito Especial - Chamas Ascendentes (L70)
- 3ª Esquentar: Brasas Ardentes (L88); Fogo Fátuo (L118); Resfriamento pela Respiração da Recuperação (L144)
- 4ª Ondulação da Chama Fluorescente: Proteção de Aliados (L173)
- 7ª Universo Flamejante: Impacto Descendente (L244)
- 9ª Rengoku: Como Acertar (L288); Dano por Nível (L296); Efeitos Especiais (L310); Sinergia (L318); Combinação com Fogo Desconhecido (L324)

Combos citados na ficha:

- L45 (1ª Fogo Desconhecido / Tempestade Ígnea): Combinação com Rengoku: A 1ª Forma poderá ser utilizada no mesmo turno de Rengoku. O golpe de Rengoku recebe os dados adicionais da 1ª Forma, e o Ataque Padrão adicional poderá ser realizado mesmo...
- L324 (9ª Rengoku): ### Combinação com Fogo Desconhecido

Sinergias citadas na ficha:

- L318 (9ª Rengoku): ### Sinergia

### Respiração da Neve (`neve`)

Ficha: `Respiração da Neve.md`. Formas: 7 na ficha, 8 no catálogo.

- A Passiva Congelar (L46) está no catálogo como `neve_08`; por isso 7 x 8.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | 1ª Fluxo de Neve | `neve_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Congelar (1) |
| L46 | Passiva Especial da Neve: Congelar | `neve_08` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Congelar (5) |
| L64 | 2ª Inverno Sombrio | `neve_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Congelar (2) |
| L90 | 3ª Nevasca | `neve_03` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L116 | 4ª Coração de Gelo | `neve_04` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Congelar (3), Frio Extremo (7), Ressonância Glacial (1) |
| L176 | 5ª Avalanche Negativa | `neve_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Congelar (2), Frio Extremo (1), Ressonância Glacial (1) |
| L204 | 6ª Abaixo de Zero | `neve_06` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Congelar (4), Frio Extremo (1), Ressonância Glacial (1) |
| L236 | 7ª A Canção de um Dia Frio | `neve_07` | 1 2 3 4 | 1 2 3 4 | ok | Reação | Congelar (1), Frio Extremo (1), Ressonância Glacial (1) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| 1ª Fluxo de Neve | sim (L38) | sim (L40) | sim (L42) | sim (L44) |
| Passiva Especial da Neve: Congelar | não separa (L46) | não separa (L46) | não separa (L46) | não separa (L46) |
| 2ª Inverno Sombrio | sim (L76) | sim (L78) | sim (L80) | sim (L82) |
| 3ª Nevasca | sim (L102) | sim (L104) | sim (L106) | sim (L108) |
| 4ª Coração de Gelo | sim (L126) | sim (L128) | sim (L130) | sim (L132) |
| 5ª Avalanche Negativa | sim (L188) | sim (L190) | sim (L192) | sim (L194) |
| 6ª Abaixo de Zero | sim (L218) | sim (L220) | sim (L222) | sim (L224) |
| 7ª A Canção de um Dia Frio | sim (L246) | sim (L248) | sim (L250) | sim (L252) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- 4ª Coração de Gelo: Estado de Frio Extremo (L134); Intensificação de Coração de Gelo (L154); Ressonância Glacial (L164)
- 6ª Abaixo de Zero: Intensificação de Abaixo de Zero (L226)

Sinergias citadas na ficha:

- L110 (3ª Nevasca): Sinergia: Quando a Furtividade dessa técnica for concedida a um aliado usuário da Respiração da Água, Vento ou Cristal, esse aliado também recupera 2 PDR. Cada aliado pode receber essa recuperação...
- L196 (5ª Avalanche Negativa): Sinergia com Nevasca: Caso um aliado beneficiado pela Furtividade da 3ª Forma acerte um inimigo previamente atingido por Avalanche Negativa, esse aliado causa 1d4 de dano adicional.
- L254 (7ª A Canção de um Dia Frio): Sinergia: A partir do Nível 3 de Respiração, caso o aliado protegido utilize a Respiração da Água, Vento ou Cristal, ele poderá realizar imediatamente um Ataque Padrão contra o responsável pelo Kek...

### Respiração da Nevasca (`nevasca`)

Ficha: `Respiração da Nevasca.md`. Formas: 15 na ficha, 0 no catálogo.

- Nenhuma Forma no catálogo: a ficha inteira precisa ser cadastrada.
- Fora da numeração: Rajada da Nevasca (L109), Fluxo Dezembro (L239), Fluxo Corrida do Luar (L293) e as regras dos Fluxos (L663).

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L135 | 1ª Corte de Vendaval Gelado | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L159 | 2ª Roda de Turbilhão Glacial | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L185 | 3ª Barreira da Lua Cheia | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Cristal (2) |
| L211 | 4ª Saque da Nevasca | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |
| L265 | 5ª Dança da Lua e Gelo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Cristais (1) |
| L321 | 6ª Labirinto de Gelo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Movimento + Especial | Cristais (5) |
| L353 | 7ª Vórtice Absoluto | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L381 | 8ª Ceifador da Geada | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Cristais (4), Cristal (1) |
| L409 | 9ª Ilusão de Granizo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Cristais (1) |
| L435 | 10ª Enterro de Avalanche | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |
| L463 | 11ª Coração de Gelo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Cristais (5) |
| L491 | 12ª Dente do Dragão | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L521 | 13ª Névoa Espectral | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L551 | 14ª Domínio do Zero Absoluto | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Cristais (4), Cristal (1) |
| L591 | 15ª O Dragão Levanta a Cabeça | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Cristais (7), Cristal (2), Corrida do Luar (1) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| 1ª Corte de Vendaval Gelado | sim (L143) | sim (L145) | sim (L147) | sim (L149) |
| 2ª Roda de Turbilhão Glacial | sim (L167) | sim (L169) | sim (L171) | sim (L173) |
| 3ª Barreira da Lua Cheia | sim (L193) | sim (L195) | sim (L197) | sim (L199) |
| 4ª Saque da Nevasca | sim (L219) | sim (L221) | sim (L223) | sim (L225) |
| 5ª Dança da Lua e Gelo | sim (L275) | sim (L277) | sim (L279) | sim (L281) |
| 6ª Labirinto de Gelo | sim (L331) | sim (L333) | sim (L335) | sim (L337) |
| 7ª Vórtice Absoluto | sim (L363) | sim (L365) | sim (L367) | sim (L369) |
| 8ª Ceifador da Geada | sim (L391) | sim (L393) | sim (L395) | sim (L397) |
| 9ª Ilusão de Granizo | sim (L417) | sim (L419) | sim (L421) | sim (L423) |
| 10ª Enterro de Avalanche | sim (L443) | sim (L445) | sim (L447) | sim (L449) |
| 11ª Coração de Gelo | sim (L473) | sim (L475) | sim (L477) | sim (L479) |
| 12ª Dente do Dragão | sim (L501) | sim (L503) | sim (L505) | sim (L507) |
| 13ª Névoa Espectral | sim (L535) | sim (L537) | sim (L539) | sim (L541) |
| 14ª Domínio do Zero Absoluto | sim (L567) | sim (L569) | sim (L571) | sim (L573) |
| 15ª O Dragão Levanta a Cabeça | sim (L625) | sim (L627) | sim (L629) | sim (L631) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- 15ª O Dragão Levanta a Cabeça: Primeira Fase - Escolha Defensiva (L601); Segunda Fase - O Ataque (L613); Dano Base (L623); Consumo de Cristais (L633); Efeito Supremo - Dragão Acordado (L647)

Passivas, estados e recursos fora das Formas:

- Regras Especiais da Nevasca (L20): CD da Nevasca (L22); Progressão (L28)
- Passiva - Dança das Lâminas de Geada (L38), Passiva
- Sistema de Cristais de Gelo (L67): Estados da Geada (L85)
- Técnica Suprema - Rajada da Nevasca (L109), Única
- Fluxo - Dezembro (L239)
- Fluxo - Corrida do Luar (L293)

Combos citados na ficha:

- L239 (Fluxo - Dezembro): ## Fluxo - Dezembro
- L293 (Fluxo - Corrida do Luar): ## Fluxo - Corrida do Luar
- L663 (Regras Gerais dos Fluxos): ## Regras Gerais dos Fluxos

### Respiração da Pedra (`pedra`)

Ficha: `Respiração da Pedra.md`. Formas: 5 na ficha, 5 no catálogo.

- O Status de Quebra (L26) é passiva da Respiração e não está no catálogo como Forma.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L45 | 1ª Serpentino Duplo | `pedra_01` | 1 2 3 4 | 1 2 3 4 | ok | Única | Quebra (1) |
| L71 | 2ª Quebra Superior / Esmagamento da Superfície / Pedregulho Gigante | `pedra_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Quebra (3) |
| L100 | 3ª Pele de Pedra / Flechas de Pedra | `pedra_03` | 1 2 3 4 | 1 2 3 4 | ok | Reação | Coração da Montanha (1) |
| L166 | 4ª Riólito, Subjugação Rápida / Ravina | `pedra_04` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Ataque + Especial | Quebra (2) |
| L192 | 5ª Coração da Montanha | `pedra_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Quebra (1), Coração da Montanha (3) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| 1ª Serpentino Duplo | sim (L58) | sim (L59) | sim (L60) | sim (L61) |
| 2ª Quebra Superior / Esmagamento da Superfície / Pedregulho Gigante | sim (L89) | sim (L90) | sim (L91) | sim (L92) |
| 3ª Pele de Pedra / Flechas de Pedra | sim (L116) | sim (L118) | sim (L120) | sim (L122) |
| 4ª Riólito, Subjugação Rápida / Ravina | indisponível (L176) | indisponível (L178) | sim (L180) | sim (L182) |
| 5ª Coração da Montanha | sim (L208) | sim (L214) | sim (L220) | sim (L234) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- 3ª Pele de Pedra / Flechas de Pedra: Modalidade 1 - Defesa Circular (L110); Modalidade 2 - Barreira Sísmica (L130); Regras de Proteção (L148); Sinergia - Recuperação de PDR (L156)
- 5ª Coração da Montanha: Regras do Coração da Montanha (L250); Sinergia - Marca do Exterminador (L262)

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Status de Quebra (L26), Passiva

Sinergias citadas na ficha:

- L156 (3ª Pele de Pedra / Flechas de Pedra): ### Sinergia - Recuperação de PDR
- L162 (3ª Pele de Pedra / Flechas de Pedra): Respirações de Sinergia: Metal, Cristal e Madeira.
- L262 (5ª Coração da Montanha): ### Sinergia - Marca do Exterminador

### Respiração do Metal (`metal`)

Ficha: `Respiração do Metal.md`. Formas: 8 na ficha, 9 no catálogo.

- O Dobro ou Nada (L147), Martelo do Julgamento (L179) e Magnetismo (L231) são passivas da Respiração; Metal Branco (L52) é Estado Supremo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L79 | 1ª Metalizado | `metal_01` | 1 2 3 4 | 1 2 3 4 | ok | Única | Forja Viva (1) |
| L97 | 2ª Inabalável | `metal_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L127 | 3ª Reação em Cadeia | `metal_03` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L157 | 4ª Duro como Aço | `metal_04` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |
| L179 | Passiva Especial do Metal: Martelo do Julgamento | `metal_05` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | - |
| L203 | 5ª Forjado na Batalha | `metal_06` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial | - |
| L245 | 6ª Batida de Martelo Sobre Batida de Martelo | `metal_07` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L269 | 7ª A Têmpera que Ninguém Viu | `metal_08` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L301 | 8ª A Forja que Criou a Si Mesma | `metal_09` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | Metal Branco (3) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| 1ª Metalizado | sim (L87) | sim (L88) | sim (L89) | sim (L90) |
| 2ª Inabalável | sim (L107) | sim (L107) | sim (L107) | sim (L107) |
| 3ª Reação em Cadeia | sim (L137) | sim (L139) | sim (L141) | sim (L143) |
| 4ª Duro como Aço | indisponível (L165) | sim (L167) | sim (L169) | sim (L171) |
| Passiva Especial do Metal: Martelo do Julgamento | não separa (L179) | não separa (L179) | não separa (L179) | não separa (L179) |
| 5ª Forjado na Batalha | não separa (L223) | não separa (L223) | não separa (L223) | não separa (L223) |
| 6ª Batida de Martelo Sobre Batida de Martelo | sim (L255) | sim (L257) | sim (L259) | sim (L261) |
| 7ª A Têmpera que Ninguém Viu | sim (L279) | sim (L281) | sim (L283) | sim (L285) |
| 8ª A Forja que Criou a Si Mesma | indisponível (L315) | indisponível (L317) | sim (L319) | sim (L321) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- 2ª Inabalável: Erro Crítico do Inimigo (L111)
- Passiva Especial do Metal: Martelo do Julgamento: Sinergia: Martelo do Julgamento (L189)
- 8ª A Forja que Criou a Si Mesma: Metal Branco: Golpe de Forja (L323); Consumo dos Acúmulos (L329)

Passivas, estados e recursos fora das Formas:

- Passiva da Respiração do Metal: Forja Viva (L24): Benefícios de Temperatura (L40)
- Estado Supremo: Metal Branco (L52), Única
- Passiva Especial: O Dobro ou Nada (L147)
- Passiva Especial: Magnetismo (L231)

Sinergias citadas na ficha:

- L189 (Passiva Especial do Metal: Martelo do Julgamento): ### Sinergia: Martelo do Julgamento
- L195 (Passiva Especial do Metal: Martelo do Julgamento): Respirações com Sinergia:

### Respiração do Sangue (`sangue`)

Ficha: `Respiração do Sangue.md`. Formas: 8 na ficha, 9 no catálogo.

- `sangue_05` casa com o título do arquivo, que leva à passiva Aura de Sangue (L59 em diante); não é uma Forma numerada.
- Banho de Sangue (L116) está fora da numeração.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L59 | PASSIVA ESPECIAL: AURA DE SANGUE | `sangue_05` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | - |
| L137 | 1ª COAGULAÇÃO SANGUÍNEA | `sangue_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L168 | 2ª HEMODIÁLISE | `sangue_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque **ou** Única, à escolha no momento de usar. A partir do nível 3, também pode ser usada como Reação. | - |
| L193 | 3ª DOSE DE HEMORRAGIA | `sangue_03` | 1 2 3 4 | 1 2 3 4 | ok | Única | Gotas de Vida (1) |
| L218 | 4ª DRENAGEM | `sangue_04` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial | Gotas de Vida (1), Maré Crescente (1) |
| L244 | 5ª GOTAS DE SANGUE | `sangue_06` | 1 2 3 4 | 1 2 3 4 | ok | Completa | Gotas de Vida (1), Maré Crescente (1) |
| L273 | 6ª GENÉTICA APRIMORADA | `sangue_07` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L315 | 7ª SUPRESSÃO | `sangue_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | Gotas de Vida (1) |
| L348 | 8ª O ÚLTIMO SACRIFÍCIO | `sangue_09` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | Maré Crescente (2), Banho de Sangue (1) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| PASSIVA ESPECIAL: AURA DE SANGUE | não separa (L59) | não separa (L59) | não separa (L59) | não separa (L59) |
| 1ª COAGULAÇÃO SANGUÍNEA | sim (L150) | sim (L151) | sim (L152) | sim (L153) |
| 2ª HEMODIÁLISE | sim (L177) | sim (L179) | sim (L181) | sim (L183) |
| 3ª DOSE DE HEMORRAGIA | sim (L204) | sim (L206) | sim (L208) | sim (L210) |
| 4ª DRENAGEM | não separa (L222) | não separa (L222) | não separa (L222) | não separa (L222) |
| 5ª GOTAS DE SANGUE | sim (L253) | sim (L255) | sim (L257) | sim (L259) |
| 6ª GENÉTICA APRIMORADA | sim (L287) | sim (L289) | sim (L291) | sim (L293) |
| 7ª SUPRESSÃO | indisponível (L326) | sim (L328) | sim (L330) | sim (L332) |
| 8ª O ÚLTIMO SACRIFÍCIO | indisponível (L364) | sim (L366) | sim (L368) | sim (L370) |

Partes próprias dentro de cada Forma (subtítulos da ficha):

- 6ª GENÉTICA APRIMORADA: Modo Fortalecimento (L283); Modo Regeneração (L297)
- 7ª SUPRESSÃO: Variação: Colapso Circulatório (L334)
- 8ª O ÚLTIMO SACRIFÍCIO: Modo I Última Transfusão (L360); Modo II Sacrifício Escarlate (L378)

Passivas, estados e recursos fora das Formas:

- Coração do Campo de Batalha Maré Crescente (L61), Especial: Como ganhar Gotas de Vida (L71); Maré Crescente: cura que não consome Gotas (L91); Manifestação visível (L107); Estado supremo: Banho de Sangue (L116)

Sinergias citadas na ficha:

- L263 (5ª GOTAS DE SANGUE): Sinergia de Recuperação: aliados que utilizem Respiração da Água, Amor, Veneno ou Luz e recuperem pelo menos 1 PDV com esta conjuração também recuperam 1 PDR, uma vez por uso do Pacto. Esse benefíc...

### Respiração da Névoa (`nevoa`)

Ficha: `Respiração da Névoa.md`. Formas: 8 na ficha, 8 no catálogo.

- `nevoa_04` está como "Fecha" no catálogo e "Flecha" na ficha: erro de digitação do catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L73 | 1ª Céu Suspenso | `nevoa_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Véu Nebuloso (1) |
| L94 | 2ª Névoa de Oito Camadas | `nevoa_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Véu Nebuloso (1), Instinto Nebuloso (1) |
| L115 | 3ª Expansão de Névoa | `nevoa_03` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L138 | 4ª Corte de Advecção / Flecha Neblinada | `nevoa_04` Corte de Advecção / Fecha Neblinada | 1 2 3 4 | 1 2 3 4 | ok | Especial | Véu Nebuloso (1) |
| L159 | 5ª Mar de Nuvens Neblinadas | `nevoa_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Instinto Nebuloso (1) |
| L182 | 6ª Névoa sob o Luar | `nevoa_06` | 1 2 3 4 | 1 2 3 4 | ok | Completa | Instinto Nebuloso (1) |
| L205 | 7ª Neblina (Oboro) | `nevoa_07` Neblina | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial | - |
| L230 | 8ª Ofuscamento | `nevoa_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Única | Véu Nebuloso (2), Instinto Nebuloso (1) |

Nível a nível, com a linha da ficha:

| Forma | Nível 1 | Nível 2 | Nível 3 | Nível 4 |
|---|---|---|---|---|
| 1ª Céu Suspenso | sim (L80) | sim (L82) | sim (L84) | sim (L86) |
| 2ª Névoa de Oito Camadas | sim (L101) | sim (L103) | sim (L105) | sim (L107) |
| 3ª Expansão de Névoa | sim (L122) | sim (L124) | sim (L126) | sim (L128) |
| 4ª Corte de Advecção / Flecha Neblinada | sim (L145) | sim (L147) | sim (L149) | sim (L151) |
| 5ª Mar de Nuvens Neblinadas | sim (L166) | sim (L168) | sim (L170) | sim (L172) |
| 6ª Névoa sob o Luar | sim (L189) | sim (L191) | sim (L193) | sim (L195) |
| 7ª Neblina (Oboro) | indisponível (L212) | sim (L214) | sim (L216) | sim (L218) |
| 8ª Ofuscamento | indisponível (L237) | sim (L239) | sim (L241) | sim (L243) |

Passivas, estados e recursos fora das Formas:

- Passiva Elemental - Véu Nebuloso (L39), Passiva
- Passiva - Instinto Nebuloso (L55), Passiva

Combos citados na ficha:

- L259 (Regras Gerais da Respiração): Combinações: 1ª + 2ª, 4ª + 2ª, 7ª + 2ª e 7ª + 5ª são possíveis quando as respectivas ações e PDR estão disponíveis. Uma Ação Completa consome Movimento e Ataque.

## 5. Detalhe das demais

### Respiração da Água (`agua`)

Ficha: `Respiração da Água.md`. Formas: 11 na ficha, 11 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | 1ª Barra de Superfície da Água | `agua_01` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L46 | 2ª Roda D'Água | `agua_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque ou Especial | - |
| L68 | 3ª Dança da Corrente Rápida | `agua_03` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L92 | 4ª Maré Impressionante | `agua_04` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L108 | 5ª Chuva Misericordiosa de um Dia Seco | `agua_05` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial | - |
| L130 | 6ª Torção de Hidromassagem | `agua_06` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L152 | 7ª Gota de Chuva Penetrante | `agua_07` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L174 | 8ª Força da Cascata | `agua_08` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L196 | 9ª Respingos de Água | `agua_09` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L222 | 10ª O Dragão da Mudança | `agua_10` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa na ativação / Ataque + Movimento na manutenção | - |
| L267 | 11ª Calmaria | `agua_11` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Reação | - |

Combos citados na ficha:

- L64 (2ª Roda D'Água): Combinação com o 1º Estilo: Poderá executar Roda D'Água como Ação Especial ao combiná-la com Barra de Superfície da Água ou mediante o pagamento de 1 PDR adicional ao custo normal da técnica.
- L88 (3ª Dança da Corrente Rápida): Combinação com o 9º Estilo: Enquanto estiver utilizando Respingos de Água, poderá executar esta técnica como Ação de Ataque, em vez de Ação Completa.
- L170 (7ª Gota de Chuva Penetrante): Combinação com o 6º Estilo: O contra-ataque somente poderá ser realizado caso o praticante ainda possua sua Ação de Ataque disponível.
- L214 (9ª Respingos de Água): Combinação de Sinergia: Enquanto o efeito estiver ativo, poderá gastar 1 PDR e utilizar uma Ação Única para permitir que um aliado execute imediatamente uma técnica do tipo Especial.
- L263 (10ª O Dragão da Mudança): Combinação com o 9º Estilo: Enquanto os efeitos de Respingos de Água estiverem ativos, cada execução do Dragão recebe +1d8 de dano adicional. Essa combinação poderá ser realizada um número de vezes...

Sinergias citadas na ficha:

- L218 (9ª Respingos de Água): Respirações de Sinergia: Flores, Grama e Madeira.

### Respiração da Aranha (`aranha`)

Ficha: `Respiração da Aranha.md`. Formas: 6 na ficha, 6 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L24 | 1ª Corrente de Teias Traçantes | `aranha_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L80 | 2ª Disparada | `aranha_02` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L100 | 3ª Pular e Matar | `aranha_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L130 | 4ª Vingança | `aranha_04` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L154 | 5ª O Brilho dos Olhos Mortos | `aranha_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L176 | 6ª A Imparável Linha do Destino | `aranha_06` | 1 2 3 4 | 1 2 3 4 | ok | Movimento + Especial ou Reação / Movimento + Especial / Reação | - |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Sensação de Queda (L70)

Combos citados na ficha:

- L96 (2ª Disparada): Combinação com o 3º Estilo: Caso utilize Pular e Matar após Disparada, também receberá o benefício de redução do limiar de Acerto Crítico descrito naquela técnica.
- L122 (3ª Pular e Matar): Combinação com o 2º Estilo: Caso utilize Pular e Matar após Disparada, o limiar necessário para obter um Acerto Crítico será reduzido em 1 para cada Nível de Respiração.

### Respiração do Corvo (`corvo`)

Ficha: `Respiração do Corvo.md`. Formas: 6 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | Passiva Especial - Kasugai de Batalha | `corvo_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Kasugai (4) |
| L75 | Passiva Especial - Imitação | `corvo_02` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Imitação (2) |
| L103 | 1ª Bater das Asas | `corvo_04` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Kasugai (1) |
| L135 | 2ª Localizar e Reportar | `corvo_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Kasugai (1) |
| L173 | 3ª Impor Limites | `corvo_06` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L203 | 4ª Isso É Meu! | `corvo_07` | 1 2 3 4 | 1 2 3 4 | ok | Reação | Kasugai (1) |
| L240 | 5ª Centro das Atenções | `corvo_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Única + Reação | Kasugai (1) |
| L291 | 6ª Vitória Prometida de Yatagarasu | `corvo_09` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | Kasugai (3) |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Dom Natural (L93)

### Respiração do Eclipse (`eclipse`)

Ficha: `Respiração do Eclipse.md`. Formas: 5 na ficha, 5 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L42 | 1ª União Solar-Lunar | `eclipse_01` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L101 | 2ª Luz e Sombra | `eclipse_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L180 | 3ª Pseudo-Anoitecer | `eclipse_03` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L235 | 4ª Eclipse Escaldante | `eclipse_04` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L292 | 5ª Eclipse Verdadeiro | `eclipse_05` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Conceptáculo Penumbral (L133)

Combos citados na ficha:

- L356 (5ª Eclipse Verdadeiro): O praticante poderá coordenar um Ultra-Combo Lunar com um aliado beneficiado.

### Respiração da Grama (`grama`)

Ficha: `Respiração da Grama.md`. Formas: 7 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L26 | 1ª O Som das Folhas Secas | `grama_01` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L54 | 2ª Choque Natural | `grama_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L78 | 3ª Parede de Proteção | `grama_03` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L100 | 4ª Vórtice | `grama_04` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L122 | 5ª Nostalgia | `grama_05` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L146 | 6ª Rajada de Espinhos | `grama_06` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L178 | 7ª Terra Devastada | `grama_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial, Única ou combinação de ambas | - |
| L220 | Passiva Especial - Planície da Tranquilidade | `grama_08` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | Planície da Tranquilidade (1) |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Terreno Natural (L204), Passiva

Combos citados na ficha:

- L196 (7ª Terra Devastada): Combinação de Ações: Caso utilize uma Ação Especial e uma Ação Única na mesma ativação, o praticante também receberá +2 no Acerto e +2 em Esquiva ou Bloqueio durante os próximos 3 turnos.

Sinergias citadas na ficha:

- L170 (6ª Rajada de Espinhos): ### Sinergia com Aliados
- L174 (6ª Rajada de Espinhos): Respirações de Sinergia: Flores, Insetos, Madeira e Luz.
- L230 (Passiva Especial - Planície da Tranquilidade): Auxílio da Natureza: Poderá realizar um teste de FDV contra CD 12 para conceder +1 no teste de morte de um aliado com Respiração de sinergia.

### Respiração dos Insetos (`insetos`)

Ficha: `Respiração dos Insetos.md`. Formas: 4 na ficha, 5 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L21 | Passiva Especial Ferrão Venenoso | `insetos_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Ferrão (1) |
| L34 | 1ª Dança das Borboletas: Gracejar | `insetos_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L52 | 2ª Dança da Ferroada: Mera Vibração | `insetos_03` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L74 | 3ª Dança da Libélula: Olho Hexagonal | `insetos_04` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | - |
| L101 | 4ª Dança da Centopeia: Zigue-Zague de Cem Pernas | `insetos_05` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Única + Movimento | - |

### Respiração da Luz (`luz`)

Ficha: `Respiração da Luz.md`. Formas: 7 na ficha, 9 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L24 | Reflexo Inalcançável | `luz_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | Reflexo Inalcançável (1) |
| L44 | 1ª Corta-Luz | `luz_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L70 | 2ª Luminescência dos Justos | `luz_03` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L92 | 3ª Resplandecer | `luz_04` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L118 | 4ª Clarificação | `luz_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L150 | 5ª Ponto de Vista | `luz_06` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Movimento + Única | - |
| L180 | 6ª Tudo É uma Questão de Perspectiva | `luz_07` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa + Especial + Única | - |
| L216 | 7ª Lampejo | `luz_08` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L244 | Passiva Especial - Vertigem | `luz_09` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | Vertigem (1) |

### Respiração do Magma (`magma`)

Ficha: `Respiração do Magma.md`. Formas: 8 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L71 | 1ª Erupção de Ódio | `magma_01` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L88 | 2ª Explosão Vulcânica | `magma_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L105 | 3ª Rio de Lava | `magma_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L122 | 4ª Cataclisma | `magma_04` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |
| L139 | 5ª Proteção de Magma | `magma_05` | 1 2 3 4 | 1 2 3 4 | ok | Reação ou Completa | - |
| L171 | 6ª Armadura do Rei / da Rainha | `magma_06` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial | - |
| L190 | 7ª Pressão Sufocante | `magma_07` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L207 | 8ª Núcleo da Perdição | `magma_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Magma Aderido (L35), Passiva
- Passiva Especial - Domínio Magmático (L52), Passiva

### Respiração da Raposa (`raposa`)

Ficha: `Respiração da Raposa.md`. Formas: 9 na ficha, 10 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | Passiva - Olhos Escarlates | `raposa_01` Passiva Olhos Escarlate | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Olhos Escarlates (1) |
| L155 | 1ª Cauda da Primavera | `raposa_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Véu (1) |
| L181 | 2ª Cauda Solar | `raposa_03` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Véu (1) |
| L211 | 3ª Cauda do Outono | `raposa_04` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Reação | Véu (1) |
| L261 | 4ª Cauda Lunar | `raposa_05` | 1 2 3 4 | 1 2 3 4 | ok | Passiva & Única | Véu (1) |
| L297 | 5ª Cauda do Inverno | `raposa_06` | 1 2 3 4 | 1 2 3 4 | ok | Completa | Véus (1) |
| L331 | 6ª Cauda da Sacerdotisa | `raposa_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Movimento | Véu (1) |
| L365 | 7ª Cauda do Profeta | `raposa_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque / Completa | Véus (3) |
| L431 | 8ª Cauda dos Espíritos | `raposa_09` | 1 2 3 4 | 1 2 3 4 | ok | Ataque / Ataque | Véus (2) |
| L491 | 9ª O Canto Final da Raposa | `raposa_10` | x x x 4 | x x x 4 | N1, N2, N3: intencional (doc) | Completa | Véus (1) |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Véus da Raposa (L49), Passiva Especial / Ataque

### Respiração do Sonhos (`sonhos`)

Ficha: `Respiração do Sonhos.md`. Formas: 9 na ficha, 10 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L33 | Passiva Especial: Troca Equivalente | `sonhos_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | - |
| L78 | 1ª Hora de Dormir | `sonhos_02` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L99 | 2ª Ilusão de Ótica | `sonhos_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque Surpresa ou Furtivo | - |
| L124 | 3ª Estrela Cadente | `sonhos_04` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L162 | 4ª Mar de Memórias | `sonhos_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L183 | 5ª Radar Noturno | `sonhos_06` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L206 | 6ª Domínio dos Pesadelos | `sonhos_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | - |
| L237 | 7ª Teoria do Caos | `sonhos_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial | - |
| L264 | 8ª Raio de Luz da Morte | `sonhos_09` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Cadeia Onírica (1) |
| L298 | 9ª Fantasia Final | `sonhos_10` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |

Passivas, estados e recursos fora das Formas:

- Mecânica Especial: Cadeia Onírica (L24)
- Estado Especial: Sonho Profundo (L52), Especial

Sinergias citadas na ficha:

- L147 (3ª Estrela Cadente): ### Sinergia: Escolha dos Aliados
- L160 (3ª Estrela Cadente): Limite: Uma ativação dessa sinergia por combate. Não pode elevar o PDR acima do máximo do aliado.

### Respiração do Tempo (`tempo`)

Ficha: `Respiração do Tempo.md`. Formas: 12 na ficha, 12 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L22 | 1ª Tik Tak | `tempo_01` | 1 2 3 4 | 1 2 3 4 | ok | Passiva | - |
| L42 | 2ª Estação do Limbo | `tempo_02` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L67 | 3ª Fora de Frequência | `tempo_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L89 | 4ª Aquilo que nos Difere! | `tempo_04` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L115 | 5ª Efeito Borboleta | `tempo_05` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L143 | 6ª Fim de Temporada | `tempo_06` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L167 | 7ª Atrasado | `tempo_07` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L192 | 8ª Vício do Relógio | `tempo_08` | 1 2 3 4 | 1 2 3 4 | ok | Passiva | - |
| L222 | 9ª Ponteiro Quebrado | `tempo_09` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L252 | 10ª Giro Contrário | `tempo_10` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L272 | 11ª Translocação de Kairós | `tempo_11` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Movimento | - |
| L290 | 12ª Sentença de Cronos | `tempo_12` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | 11 Horas (1) |

Passivas, estados e recursos fora das Formas:

- Contagem das 11 Horas para Sentença de Cronos (L329)

Sinergias citadas na ficha:

- L141 (5ª Efeito Borboleta): Sinergia com Cronos: Devolver um Kekkijutsu reduz em 2 PDR o custo da próxima Sentença de Cronos neste combate. Essa redução não acumula.
- L319 (12ª Sentença de Cronos): ### Sinergia: Respiração da Luz

### Respiração do Vagalume (`vagalume`)

Ficha: `Respiração do Vagalume.md`. Formas: 8 na ficha, 9 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L33 | Passiva Acúmulo de Centelha | `vagalume_01` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Centelha (4), Centelhas (1) |
| L59 | 1ª Brilho Incógnito | `vagalume_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Centelha (1), Centelhas (1) |
| L75 | 2ª Vagalumes do Céu Noturno | `vagalume_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque + Especial | Centelhas (1) |
| L91 | 3ª Brilho da Meia-Noite | `vagalume_04` | 1 2 3 4 | 1 2 3 4 | ok | Completa / Completa + Única | Centelhas (2) |
| L131 | 4ª Dança do Vagalume | `vagalume_05` | 1 2 3 4 | 1 2 3 4 | ok | Reação | Centelha (1), Centelhas (1) |
| L147 | 5ª Universo Brilhante | `vagalume_06` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | Centelha (3), Centelhas (1) |
| L166 | 6ª Serenidade dos Vagalumes Brilhantes | `vagalume_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | Centelha (1) |
| L182 | 7ª Cem Vagalumes | `vagalume_08` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa + Única | Centelha (4) |
| L204 | 8ª Campo de Vagalumes | `vagalume_09` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |

### Respiração do Dragão (`dragao`)

Ficha: `Respiração do Dragão.md`. Formas: 9 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L30 | 1ª A Gula de Falcor | `dragao_01` | 1 2 3 4 | 1 2 3 4 | ok | Passiva e Especial | - |
| L85 | 2ª A Avareza de Smaug | `dragao_02` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L132 | 3ª A Luxúria de Draco | `dragao_03` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L165 | 4ª A Ira de Tiamat | `dragao_04` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L208 | 5ª A Preguiça de Mushu | `dragao_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L249 | 6ª A Inveja de Rhaegal | `dragao_06` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L284 | 7ª A Vaidade de Drogon | `dragao_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Única | - |
| L321 | 8ª O Brilho do Último Dia | `dragao_08` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | - |
| L380 | 9ª A Dança Final dos Dragões | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Completa | - |

Sinergias citadas na ficha:

- L476 (Regras Gerais): Respirações com Sinergia: Besta, Sonhos e Lua, conforme a versão do livro.

### Respiração do Cristal (`cristal`)

Ficha: `Respiração do Cristal.md`. Formas: 8 na ficha, 7 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | Passiva Especial - Lótus Prismática | `cristal_07` | 1 2 3 4 | 1 2 3 4 | ok | não declarado | Lótus Prismática (2) |
| L71 | 1ª Espelhos Reversos | `cristal_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L113 | 2ª Esmeraldas Cintilantes | `cristal_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L150 | 3ª Topázio das Profundezas | `cristal_03` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L185 | 4ª Rubi da Princesa | `cristal_04` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L226 | 5ª Ametista Enigmática | `cristal_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L269 | 6ª Diamante Aquarela | `cristal_06` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L306 | 7ª Câmara de Pressão | ausente | x 2 3 4 | fora | N1: intencional (doc) | Completa | - |
| L357 | 8ª Cristalização Absoluta | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Completa | - |

### Respiração da Lua (`lua`)

Ficha: `Respiração da Lua.md`. Formas: 16 na ficha, 16 no catálogo.

- `lua_04` e `lua_11` têm o mesmo nome no catálogo ("Brilho Distante"); a 11ª da ficha é outra Forma (L352).

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L90 | 1ª Lua Negra, Palácio Vespertino | `lua_01` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L120 | 2ª Flor de Pérola Lunar | `lua_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L142 | 3ª Lua Repugnante de Correntes | `lua_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L170 | 4ª Brilho Distante | `lua_04` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Única | - |
| L198 | 5ª Espírito da Lua, A Curva da Calamidade | `lua_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L224 | 6ª Noite Perpétua, Lua Solitária Incessante | `lua_06` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |
| L250 | 7ª Espelho do Infortúnio, ao Luar | `lua_07` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L276 | 8ª Cauda do Dragão da Lua | `lua_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial | - |
| L300 | 9ª Lua Minguante | `lua_09` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Única | - |
| L326 | 10ª Cortes de Perfuração, Lua Através das Folhas de Bambu | `lua_10` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | - |
| L352 | 11ª Clarão do Cerco Lunar | ausente | x 2 3 4 | fora | N1: intencional (doc) | Única | - |
| L378 | 12ª Íris do Céu Noturno | `lua_12` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L412 | 13ª Colar da Princesa da Lua | `lua_13` | x x x 4 | x x x 4 | N1, N2, N3: intencional (doc) | Completa | - |
| L452 | 14ª Catástrofe, Lua Crescente de Tenman | `lua_14` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Ataque | - |
| L476 | 15ª Sacrifício do Duque da Lua | `lua_15` | x x x 4 | x x x 4 | N1, N2, N3: intencional (doc) | Todas as ações do turno, exceto Reação | - |
| L512 | 16ª Arco da Lua, Meia-Lua | `lua_16` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Especial + Ataque | - |

Só no catálogo:

- `lua_11` Brilho Distante (níveis 2, 3, 4)

Passivas, estados e recursos fora das Formas:

- Sistema Especial - Pergaminhos da Lua (L26)
- Classificação do Conhecimento Lunar (L64)

### Respiração da Serpente (`serpente`)

Ficha: `Respiração da Serpente.md`. Formas: 5 na ficha, 6 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L40 | 1ª Corte Sinuoso da Serpente | `serpente_01` Tecelagem da Cobra | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L60 | 2ª Presas Venenosas da Cabeça Estreita | `serpente_02` Presas Venenosas das Pontas Finas | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Anéis (1) |
| L82 | 3ª Estrangulamento Espiral | `serpente_03` Balança Serpentina | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Anéis (2) |
| L102 | 4ª Réptil de Duas Cabeças | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Anéis (1) |
| L122 | 5ª Serpente Deslizante | `serpente_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L146 | Passiva Exclusiva - Cobra Familiar | `serpente_06` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Cobra Familiar (2) |

Só no catálogo:

- `serpente_04` Mordida Venenosa (níveis 1, 2, 3, 4)

Passivas, estados e recursos fora das Formas:

- Passiva - Anéis de Cerco (L24)

### Respiração do Veneno (`veneno`)

Ficha: `Respiração do Veneno.md`. Formas: 10 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L109 | Passiva Especial - Artista do Venefício | `veneno_01` | 1 2 3 4 | 1 2 3 4 | ok | Passiva | Reservatório (2) |
| L165 | 1ª Nuvem Tóxica | `veneno_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L180 | 2ª Espinhos Entrelaçados | `veneno_03` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L199 | 3ª Bomba de Gás | `veneno_04` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L225 | 4ª Infecção | `veneno_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L240 | 5ª Estocada Venenosa | `veneno_06` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |
| L255 | 6ª Arte Corrosiva | `veneno_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | - |
| L270 | 7ª Presas do Sofrimento | `veneno_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |
| L292 | 8ª Cortina da Serpente | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L309 | 9ª Ruptura Hemotóxica | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Única | - |
| L324 | 10ª Domínio da Morte Venenosa | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Completa | Reservatório (1) |

Passivas, estados e recursos fora das Formas:

- Equipamento Especial - Reservatório Venefício (L37)
- Arsenal de Venenos - Fórmulas do Reservatório (L53), Passiva
- Passiva - Ninja Assassino (L195)

### Respiração da Tormenta (`tormenta`)

Ficha: `Respiração da Tormenta.md`. Formas: 8 na ficha, 0 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L80 | 1ª Pressão de Entrada | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Única | - |
| L104 | 2ª Corte de Vórtice | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L126 | 3ª Descarga Atmosférica | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L156 | 4ª Investida do Demônio | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |
| L180 | 5ª Grito da Tormenta | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L208 | 6ª Barreira da Tormenta | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Pétala (1) |
| L234 | 7ª Pressão Extrema | ausente | x 2 3 4 | fora | N1: intencional (doc) | Completa | Pétalas (4) |
| L260 | 8ª O Que Sōken Fez no Final | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Completa | - |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Pétalas da Tormenta (L15)
- Estado Supremo - Olho da Tormenta (L47), Única

Combos citados na ficha:

- L33 (Passiva Especial - Pétalas da Tormenta): 3 Pétalas - Lâmina Escarlate: Uma Forma encadeada causa +1d8 de Dano de Impacto contra um dos inimigos atingidos, uma vez por rodada.
- L330 (Regras Gerais): Encadeamento: Ocorre ao utilizar Formas diferentes em turnos consecutivos. Não concede ações adicionais.

### Respiração do Macaco (`macaco`)

Ficha: `Respiração do Macaco.md`. Formas: 9 na ficha, 0 no catálogo.

- "Forma do Conselho" (L240) não tem número e fica fora da contagem.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L50 | 1ª Salto da Nuvem Voadora | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L66 | 2ª Mãos Ágeis do Trapaceiro | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Impulsos (1), Impulso (1) |
| L84 | 3ª Rasteira que Veio do Céu | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L102 | 4ª Dança das Quatro Patas no Trovão | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Impulsos (1) |
| L121 | 5ª Fúria do Rei Macaco | ausente | x 2 3 4 | fora | N1: intencional (doc) | Ataque | Impulso (1) |
| L142 | 6ª Enganação dos 72 Espíritos | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Impulso (1), Rei dos Macacos (1) |
| L163 | 7ª Bastão Dourado da Montanha | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Especial | Impulsos (1) |
| L184 | 8ª Grito do Grande Sábio Igual ao Céu | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Ataque | Impulso (1) |
| L207 | 9ª Dança do Espírito Primordial | ausente | x x x 4 | fora | N1, N2, N3: intencional (doc) | Completa | Impulsos (3) |

Passivas, estados e recursos fora das Formas:

- Passiva Especial: Impulsos (L7)
- Estado Supremo: Rei dos Macacos (L27), Especial
- Forma do Conselho: O Macaco que Roubou o Raio de Deus (L240), Ataque

Combos citados na ficha:

- L40 (Estado Supremo: Rei dos Macacos): Encadeamento Instintivo: Ao utilizar uma Forma diferente da anterior, escolha um benefício: +1 em Acerto, +1d4 no primeiro dano direto causado pela Forma ou 1,5m de reposicionamento sem Ataques de...

Sinergias citadas na ficha:

- L119 (4ª Dança das Quatro Patas no Trovão): Sinergia: Com 3 ou mais Impulsos, acrescenta +1d4 Cortante se acertar.

### Respiração da Tartaruga (`tartaruga`)

Ficha: `Respiração da Tartaruga.md`. Formas: 9 na ficha, 0 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L62 | 1ª Casco que Absorve o Mar | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Anel (1) |
| L84 | 2ª Barreira das Correntes Profundas | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Anel (1) |
| L106 | 3ª Braço que Sustenta o Céu | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Anéis (1), Anel (1) |
| L132 | 4ª Corrente da Pedra que Ancora | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Anéis (1), Anel (5) |
| L166 | 5ª Escudo que Devolve a Tempestade | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Anéis (4), Anel (1) |
| L192 | 6ª Corrente Ancestral da Carapaça | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Anéis (1) |
| L218 | 7ª A Pedra que Não Deixa Passar | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Anel (1) |
| L240 | 8ª Palma do Trovão Silencioso | ausente | x 2 3 4 | fora | N1: intencional (doc) | Completa | Anéis (6), Anel (3) |
| L272 | 9ª A Tartaruga que Carrega o Mundo dos Caçadores | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Completa | Anéis (2) |

Passivas, estados e recursos fora das Formas:

- Passiva - Anéis da Carapaça (L15), Especial

### Respiração das Estrelas (`estrelas`)

Ficha: `Respiração das Estrelas.md`. Formas: 10 na ficha, 0 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L87 | 1ª Brilho Anterior | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L113 | 2ª Ponto Falso | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L135 | 3ª Mapa Ilegível | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L165 | 4ª Luz Curvada | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L195 | 5ª Recuo Estelar | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | - |
| L225 | 6ª Estrela Cadente | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa e Ataque no turno seguinte | - |
| L255 | 7ª Constelação Nova | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L285 | 8ª Olho do Céu | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L313 | 9ª Luz Póstuma | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Supernova (2) |
| L345 | 10ª Impacto Galáctico | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Lucidez Estelar (L15)
- Estado Supremo - Supernova (L53), Especial

### Respiração da Tinta (`tinta`)

Ficha: `Respiração da Tinta.md`. Formas: 10 na ficha, 0 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L97 | 1ª Névoa de Tinta Oculta | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Kanji (1) |
| L121 | 2ª Cascata Purificadora | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Kanji (1) |
| L145 | 3ª Procissão das Bestas de Tinta | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Roleta (1), Kanji (1) |
| L167 | 4ª Pintura da Fortaleza de Ferro | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Kanji (1) |
| L189 | 5ª Traço Célere: Voo das Andorinhas | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Kanji (1) |
| L211 | 6ª O Vazio da Tela em Branco | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Kanji (1) |
| L237 | 7ª Quietude do Tinteiro Zen | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Kanji (1) |
| L259 | 8ª Prisão do Pergaminho Selado | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Kanji (1) |
| L285 | 9ª Corte de Tinta: O Final da História | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Kanji (1) |
| L307 | 10ª Tsunami da Criação Primordial | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Arte dos Cinco Elementos (L15), Especial
- Roleta do Caos (L63)
- Maestrias de Pintura (L85)

Sinergias citadas na ficha:

- L117 (1ª Névoa de Tinta Oculta): Sinergia: Aliados com Kanji Branco recebem +2 de RD física dentro da névoa.
- L141 (2ª Cascata Purificadora): Sinergia: Se o aliado possuir Kanji Verde, os dados de cura desta Forma serão maximizados. Uma vez por aliado por combate.
- L163 (3ª Procissão das Bestas de Tinta): Sinergia: Com Kanji Roxo ativo, a primeira besta a atingir ou ser destruída por um inimigo poderá ativar a Roleta do Caos contra ele.
- L185 (4ª Pintura da Fortaleza de Ferro): Sinergia: O dano dos espinhos aumenta para 4d8 se o aliado possuir Kanji Vermelho.
- L207 (5ª Traço Célere: Voo das Andorinhas): Sinergia: Com Kanji Azul, o aliado recebe Vantagem no primeiro ataque realizado após o deslocamento concedido.
- L233 (6ª O Vazio da Tela em Branco): Sinergia: Com Kanji Roxo ativo, os inimigos recebem −2 no teste de DEX contra esta Forma.
- L255 (7ª Quietude do Tinteiro Zen): Sinergia: Aliados com Kanji Verde recebem +1d6 de cura adicional uma vez durante o Círculo Zen.
- L281 (8ª Prisão do Pergaminho Selado): Sinergia: Com Kanji Amarelo ativo, um inimigo preso sofre 2d6 de Dano de Concussão no início de seu turno, uma vez por rodada.
- L303 (9ª Corte de Tinta: O Final da História): Sinergia: Com Kanji Vermelho, recebe Vantagem no Acerto e acrescenta 2d8 de Concussão. Após o ataque, o praticante sofre 2d6 de Concussão que não pode ser reduzido.

### Respiração da Ameixeira (`ameixeira`)

Ficha: `Respiração da Ameixeira.md`. Formas: 12 na ficha, 0 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L123 | 1ª Dança da Ameixeira de Somei | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | Raiz (1) |
| L147 | 2ª Quebra do Caule | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Raiz (1) |
| L171 | 3ª Redemoinho de Raízes Duplas | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Raízes (1), Raiz (1) |
| L195 | 4ª Salto da Raiz Profunda | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Movimento | Raízes (1), Raiz (1), Solo Sagrado (1) |
| L219 | 5ª Emaranhado de Mil Raízes | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Raízes (2), Raiz (1) |
| L243 | 6ª Esmagamento Gêmeo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L265 | 7ª Tempestade de Pétalas Cortantes | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | - |
| L287 | 8ª Perfurador de Solo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Raízes (2) |
| L309 | 9ª Colheita de Raízes Vermelhas | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Raízes (2) |
| L333 | 10ª Chuva de Néctar Curativo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | Raiz (1) |
| L357 | 11ª Pomar Eterno | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | Raízes (3), Raiz (2) |
| L385 | 12ª Colheitora de Raízes Ancestrais | ausente | x x x 4 | fora | N1, N2, N3: intencional (doc) | Completa | Raízes (6) |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Raízes da Resiliência (L13), Passiva
- Passiva Especial - Solo Sagrado (L49), Passiva
- Passiva Especial - Interposição (L67), Passiva
- Estágios das Raízes da Resiliência (L79), Especial / Especial
- Sinergia Especial - Vínculo das Irmãs (L417)

Sinergias citadas na ficha:

- L417 (Sinergia Especial - Vínculo das Irmãs): ## Sinergia Especial - Vínculo das Irmãs

### Respiração do Amor (`amor`)

Ficha: `Respiração do Amor.md`. Formas: 8 na ficha, 8 no catálogo.

- Defeito grave: as 8 Formas do catálogo têm nome de Formas do Corvo; as 8 da ficha de Amor não estão no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L60 | 1ª Arrepios do Primeiro Amor | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L84 | 2ª Angústia que Envolve o Amor | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L106 | 3ª Chuva de Gatinhos Amorosos | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L130 | 4ª Na Próxima Vida... | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Única | - |
| L156 | 5ª Amor Oscilante, Garras Desordenadas | ausente | x 2 3 4 | fora | N1: intencional (doc) | Especial | - |
| L188 | 6ª Pata de Gatinha do Amor | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | - |
| L220 | 7ª Dança da Afeição | ausente | x 2 3 4 | fora | N1: intencional (doc) | Completa | - |
| L242 | 8ª Corte do Elo Carmesim | ausente | x x 3 4 | fora | N1, N2: intencional (doc) | Completa | - |

Só no catálogo:

- `amor_01` Passiva Kasugai de Batalha (níveis 1, 2, 3, 4): é título de `Respiração do Corvo.md` L28
- `amor_02` Passiva Imitação (níveis 1, 2, 3, 4): é título de `Respiração do Corvo.md` L75
- `amor_04` Bater das Asas (níveis 1, 2, 3, 4): é título de `Respiração do Corvo.md` L103
- `amor_05` Localizar e Reportar (níveis 1, 2, 3, 4): é título de `Respiração do Corvo.md` L135
- `amor_06` Impor Limites (níveis 1, 2, 3, 4): é título de `Respiração do Corvo.md` L173
- `amor_07` Isso é Meu! (níveis 1, 2, 3, 4): é título de `Respiração do Corvo.md` L203
- `amor_08` Centro das Atenções (níveis 2, 3, 4): é título de `Respiração do Corvo.md` L240
- `amor_09` Vitória Prometida de Yatagarasu (níveis 2, 3, 4): é título de `Respiração do Corvo.md` L291

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Devoção Absoluta (L26)

### Respiração do Tigre (`tigre`)

Ficha: `Respiração do Tigre.md`. Formas: 10 na ficha, 8 no catálogo.

- A ficha tem 10 Formas; o catálogo tem 8, com nomes que não batem com nenhuma delas. `tigre_04` (O Rugido da Fera) lembra a passiva Rugido da Fera (L51).

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L92 | 1ª Investida do Tigre Branco | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |
| L115 | 2ª Presas Dente-de-Sabre | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L138 | 3ª Domínio Territorial: O Círculo | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Reação | - |
| L159 | 4ª Rugido do Rei: Onda de Choque | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L182 | 5ª Ocultação na Grama Alta: Espreita | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Especial | - |
| L203 | 6ª Garra do Tigre Celestial | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Completa | - |
| L228 | 7ª Mordida na Jugular | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | - |
| L260 | 8ª Dança do Vento e Trovão | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Movimento | - |
| L279 | 9ª O Grande Cataclismo Zero | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Troféus (1) |
| L312 | 10ª Encarnação do Tigre Branco: Deus da Montanha | ausente | x 2 3 4 | fora | N1: intencional (doc) | Especial | - |

Só no catálogo:

- `tigre_01` Bote Mortal (níveis 1, 2, 3, 4)
- `tigre_02` Instinto Predatório (níveis 1, 2, 3, 4)
- `tigre_03` Cravar os Dentes (níveis 1, 2, 3, 4)
- `tigre_04` O Rugido da Fera (níveis 1, 2, 3, 4)
- `tigre_05` Colecionador de Ossos (níveis 2, 3, 4)
- `tigre_06` Salto Aterrador (níveis 2, 3, 4)
- `tigre_07` Mestre do Terreno (níveis 3, 4)
- `tigre_08` Destruição Final (níveis 3, 4)

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Troféus de Caça (L28)
- Passiva Especial - Rugido da Fera (L51)

### Respiração do Sol (`sol`)

Ficha: `Respiração do Sol.md`. Formas: 13 na ficha, 13 no catálogo.

- A 13ª (L337) exige Nível 4 na ficha; o catálogo lista os níveis 1 a 4.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L47 | 1ª Valsa | `sol_01` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L85 | 2ª Céu Azul | `sol_02` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L104 | 3ª Espelho Carmesim Ardente | `sol_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L125 | 4ª Arco-Íris Parhelion | `sol_04` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Reação | - |
| L146 | 5ª Carruagem de Fogo | `sol_05` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Reação integrada à 4ª Forma / Ataque + Especial | - |
| L186 | 6ª Sol Queimador de Ossos | `sol_06` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L207 | 7ª Lança do Girassol | `sol_07` | 1 2 3 4 | 1 2 3 4 | ok | Ataque ou Reação | - |
| L232 | 8ª Névoa de Chama Ardente | `sol_08` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L255 | 9ª Transformação do Sol Potente | `sol_09` | 1 2 3 4 | 1 2 3 4 | ok | Especial + Movimento | - |
| L274 | 10ª Raio Brilhante de Graça | `sol_10` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | - |
| L293 | 11ª Dança Solar da Auréola do Dragão | `sol_11` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Completa | - |
| L314 | 12ª Chama da Valsa | `sol_12` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L337 | 13ª A Valsa Completa | `sol_13` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Sequência de três Ações Completas | Raios de Luz (2) |

Passivas, estados e recursos fora das Formas:

- Mecânica Especial: Raios de Luz (L20)

Combos citados na ficha:

- L144 (4ª Arco-Íris Parhelion): Limite do encadeamento: Uma vez por combate. Não concede outra Reação.
- L354 (13ª A Valsa Completa): |Etapa|Formas encadeadas|Teste FDV|Dano|
- L384 (13ª A Valsa Completa): - Não é necessário pagar novamente o PDR das Formas encadeadas.
- L413 (Regras Gerais): Economia de Ações: Uma Ação Única por rodada. Ações Completas consomem Ataque e Movimento. Efeitos de encadeamento não concedem ações extras além das descritas.

### Respiração do Som (`som`)

Ficha: `Respiração do Som.md`. Formas: 8 na ficha, 6 no catálogo.

- Tomorrowland (L331) é técnica final sem número.
- A 8ª (L307) pede Nível 4 e 100 BPM: níveis 1 a 3 ausentes por requisito.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L123 | 1ª Rugido | `som_01` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L146 | 2ª Silêncio | `som_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L169 | 3ª Resquício Sonoro | `som_03` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L199 | 4ª Cortes Ressonantes Incessantes | `som_04` Sinos da Morte de Avīci | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L226 | 5ª Sinfonia das Cordas Estridentes | `som_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L249 | 6ª Sinfonia Imortal | `som_06` | 1 2 3 4 | 1 2 3 4 | ok | Completa | - |
| L284 | 7ª Sete Batidas Concêntricas | ausente | x 2 3 4 | fora | N1: intencional (doc) | Ataque | Partitura (1), BPM (1) |
| L307 | 8ª Rajada Final do Drop Sonoro | ausente | - - - 4 | fora | N1, N2, N3: intencional (doc) | Completa | BPM (2) |

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Partitura Musical (L24), Reação / Reação / Especial / Ataque
- Passiva Especial - O Canto dos Pássaros (L272), Reação
- Técnica Final da Partitura - Tomorrowland (L331), Completa

### Respiração da Cerejeira (`cerejeira`)

Ficha: `Respiração da Cerejeira.md`. Formas: 7 na ficha, 7 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L32 | 1ª Círculo de Rosas / Prisão de Rosas | `cerejeira_01` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L56 | 2ª Natureza Efêmera | `cerejeira_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L78 | 3ª Paralelos e Inevitáveis | `cerejeira_03` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L114 | 4ª A Maldição do Jardim | `cerejeira_04` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L142 | 5ª Baile de Primavera | `cerejeira_05` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L164 | 6ª Renovação Total! | `cerejeira_06` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | - |
| L206 | 7ª Nada Mais Importa! | `cerejeira_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | - |

Sinergias citadas na ficha:

- L98 (3ª Paralelos e Inevitáveis): ### Sinergia com o Aliado Vinculado

### Respiração das Sombras (`sombras`)

Ficha: `Respiração das Sombras.md`. Formas: 7 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L28 | 1ª Escuridão Eterna | `sombras_01` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L52 | 2ª Assassinato nas Sombras | `sombras_02` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L78 | 3ª Dança das Lâminas | `sombras_03` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L106 | 4ª Medo do Escuro | `sombras_04` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial | - |
| L130 | 5ª Troca Mortal | `sombras_05` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L158 | 6ª Demônio Interior | `sombras_06` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Especial | - |
| L186 | 7ª Buraco Negro | `sombras_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Completa | Ceifador das Trevas (1) |
| L228 | Passiva Especial - Ceifador das Trevas | `sombras_08` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | não declarado | Ceifador das Trevas (1) |

### Respiração do Trovão (`trovao`)

Ficha: `Respiração do Trovão.md`. Formas: 7 na ficha, 7 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L26 | 1ª Estrondo do Trovão | `trovao_01` | 1 2 3 4 | 1 2 3 4 | ok | Completa | Energia (1) |
| L124 | 2ª Esfera de Raios | `trovao_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | Energia (5) |
| L254 | 3ª Enxame de Relâmpagos | `trovao_03` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | Energia (4), Eletrocutado (3) |
| L284 | 4ª Raio Distante | `trovao_04` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial ou Ataque, conforme a modalidade. / Especial / Ataque | Energia (3), Eletrocutado (1) |
| L330 | 5ª Relâmpago Caloroso | `trovao_05` | 1 2 3 4 | 1 2 3 4 | ok | Única | Energia (3), Eletrocutado (1) |
| L364 | 6ª Impacto Luminoso | `trovao_06` | 1 2 3 4 | 1 2 3 4 | ok | Especial ou Ataque, conforme a modalidade. / Especial / Ataque | Energia (4) |
| L454 | 7ª Deus do Trovão Flamejante | `trovao_07` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Todas as Ações do Turno, exceto Reação. | Energia (9) |

Passivas, estados e recursos fora das Formas:

- Passiva - God Speed (Shinsoku) (L38), Completa / Completa
- Passiva - Acúmulo de Energia (L154), Ativação no início do turno.
- Passiva - Reação em Cadeia (L228)
- Passiva Especial - Cor dos Raios (L436)
- Condição Especial - Eletrocutado (L508)

Sinergias citadas na ficha:

- L350 (5ª Relâmpago Caloroso): ### Sinergia entre Respirações

### Respiração da Besta (`besta`)

Ficha: `Respiração da Besta.md`. Formas: 10 na ficha, 10 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L24 | 1ª Perfurar e Extrair | `besta_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L44 | 2ª Rasgar | `besta_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L66 | 3ª Rasgue e Devore | `besta_03` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L86 | 4ª Triture em Pedaços | `besta_04` | 1 2 3 4 | 1 2 3 4 | ok | Única | - |
| L108 | 5ª Executor Maluco | `besta_05` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L136 | 6ª Presas Brutais | `besta_06` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Única | - |
| L160 | 7ª Percepção Espacial | `besta_07` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Ataque | - |
| L180 | 8ª Investida Suína | `besta_08` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | - |
| L204 | 9ª Flexibilidade da Fera | `besta_09` | ? ? ? ? | 1 2 3 4 | N1, N2, N3, N4: incerto | Única ou Reação | - |
| L230 | 10ª Presas Circulares | `besta_10` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |

Combos citados na ficha:

- L104 (4ª Triture em Pedaços): Combinação com a 5ª Presa: Quando utilizada com Executor Maluco, os ataques adicionais poderão reproduzir o ciclone ofensivo daquela técnica, aplicando seu dano e sua área de efeito.
- L130 (5ª Executor Maluco): Combinação com a 4ª Presa: Os ataques adicionais de Triture em Pedaços poderão ser executados como novos ciclones, reproduzindo o dano e a área de Executor Maluco.

Sinergias citadas na ficha:

- L154 (6ª Presas Brutais): Cura por Sinergia: Ao finalizar um inimigo com esta técnica, os aliados pertencentes às Respirações de sinergia recuperam PDV igual à FDV + CAR do praticante da Besta.
- L156 (6ª Presas Brutais): Respirações de Sinergia: Serpente, Lobo, Dragão e Raposa.

### Respiração da Madeira (`madeira`)

Ficha: `Respiração da Madeira.md`. Formas: 6 na ficha, 7 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L24 | 1ª Energia da Natureza | `madeira_01` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L44 | 2ª Cedro da Alvorada | `madeira_02` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L68 | 3ª Escudo de Carvalho | `madeira_03` | 1 2 3 4 | 1 2 3 4 | ok | Reação | - |
| L92 | 4ª Na Mira das Estacas | `madeira_04` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial + Ataque | - |
| L134 | 5ª Árvore de Glicínia | `madeira_05` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Completa | - |
| L167 | 6ª Fonte de Equilíbrio | `madeira_06` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Ataque | - |
| L191 | Passiva Especial - Sexto Sentido Natural | `madeira_07` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Passiva | - |

Sinergias citadas na ficha:

- L201 (Passiva Especial - Sexto Sentido Natural): Vitalidade por Sinergia: Enquanto houver aliados próximos com Respirações de sinergia, recebe um bônus em seu PDV Máximo calculado pela seguinte fórmula:
- L203 (Passiva Especial - Sexto Sentido Natural): PDV Máximo Adicional = Nível de Respiração × Número de Aliados com Sinergia Próximos.
- L205 (Passiva Especial - Sexto Sentido Natural): Respirações de Sinergia: Água, Flores, Grama e Luz.

### Respiração das Flores (`flores`)

Ficha: `Respiração das Flores.md`. Formas: 7 na ficha, 8 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L62 | 1ª Sementes Acopladas / Crescimento Desenfreado | `flores_01` | ? ? ? ? | 1 2 3 4 | N1, N2, N3, N4: incerto | Especial | - |
| L128 | 2ª Espírito Divino de Umê | `flores_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L152 | 3ª Farpas Mortais | `flores_03` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L180 | 4ª Manto de Cártamo | `flores_04` | ? ? ? ? | 1 2 3 4 | N1, N2, N3, N4: incerto | Única | - |
| L206 | 5ª Peônias da Futilidade | `flores_05` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Ataque | Pétala (1) |
| L232 | 6ª Pêssego de Roda | `flores_06` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Reação | - |
| L252 | 7ª Fluxo de Hibisco | ausente | 1 2 3 4 | fora | sem lacuna na ficha | Ataque | Pétalas (2) |
| L276 | Estilo Final - Olhos de Lírios Escarlates Equinociais | `flores_08` | n n n n | 1 2 3 4 | ficha não separa níveis (passiva) | Única | - |

Só no catálogo:

- `flores_07` Beleza Escondida nas Rosas (níveis 1, 2, 3, 4)

Passivas, estados e recursos fora das Formas:

- Passiva Especial - Dança das Mil Pétalas (L26), Reação

Combos citados na ficha:

- L56 (Passiva Especial - Dança das Mil Pétalas): Essa Reação não pode ser combinada com o 6º Estilo na mesma ocasião.
- L172 (3ª Farpas Mortais): ### Combo Antecedente Tsuguko

### Respiração da Areia (`areia`)

Ficha: `Respiração da Areia.md`. Formas: 9 na ficha, 9 no catálogo.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L26 | 1ª Areia Movediça | `areia_01` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L50 | 2ª Caixão de Areia | `areia_02` | 1 2 3 4 | 1 2 3 4 | ok | Especial | - |
| L67 | 3ª Poeira de Hórus | `areia_03` | 1 2 3 4 | 1 2 3 4 | ok | Ataque | - |
| L92 | 4ª Tempestade de Areia | `areia_04` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Ataque | - |
| L114 | 5ª Ira do Deserto | `areia_05` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial | - |
| L140 | 6ª Clima Rarefeito | `areia_06` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Especial | - |
| L158 | 7ª Portal de Anúbis | `areia_07` | x 2 3 4 | x 2 3 4 | N1: intencional (doc) | Reação | - |
| L175 | 8ª Ampulheta do Caos | `areia_08` | n n n n | 1 2 3 4 | ficha não separa níveis (custo único) | Única | - |
| L199 | 9ª A Calamidade do Faraó | `areia_09` | x x 3 4 | x x 3 4 | N1, N2: intencional (doc) | Especial | - |

Sinergias citadas na ficha:

- L130 (5ª Ira do Deserto): Sinergia: Durante a miragem, o praticante poderá conceder 5 PDR temporários a cada aliado de uma Respiração compatível, até um número de aliados igual ao seu Nível de Respiração.
- L134 (5ª Ira do Deserto): Respirações de Sinergia: Névoa, Vento e Sol.

### Respiração do Lobo (`lobo`)

Ficha: `Respiração do Lobo.md`. Formas: 8 na ficha, 6 no catálogo.

- O arquivo é a ficha do familiar (L11). A seção 7 (L202) dá o nome das 8 Formas e a interação do familiar com elas; só a 4ª tem ficha completa (L260).
- As outras Formas estão no catálogo sem ficha para conferir texto, custo ou nível: precisam da fonte do operador.
- Presas Giratórias (L143) é técnica combinada do familiar, não uma Forma.

| Linha | Ficha | Catálogo | Níveis ficha | Níveis catálogo | Lacuna | Tipo de Manobra | Recursos citados |
|---|---|---|---|---|---|---|---|
| L260 | 4ª O Canto dos Lobos | `lobo_04` | 1 2 3 4 | 1 2 3 4 | ok | Especial | Lobo Cinzento (2) |

Só no catálogo:

- `lobo_01` Força da Matilha (níveis 1, 2, 3, 4)
- `lobo_02` Rasgando com os Dentes (níveis 1, 2, 3, 4)
- `lobo_03` Faro de Sangue (níveis 1, 2, 3, 4)
- `lobo_05` Licantropia (níveis 1, 2, 3, 4)
- `lobo_06` Mordida Dupla (níveis 1, 2, 3, 4)

Passivas, estados e recursos fora das Formas:

- 1. Progressão do Lobo Cinzento (L29)
- 2. Instinto de Caça (L54)
- 3. Marcação da Presa (L70)
- 4. Ações do Lobo Cinzento (L92)
- 5. Técnica Combinada - Presas Giratórias (L143), Ataque do familiar.
- 6. Vínculo Inquebrável - Força da Matilha (L186)
- 7. Interação com as Formas da Respiração do Lobo (L202)
- 8. Regras de Combate e Sobrevivência (L238)

Combos citados na ficha:

- L143 (5. Técnica Combinada - Presas Giratórias): ## 5. Técnica Combinada - Presas Giratórias

## 6. Ordem recomendada

As 8 primeiras são decisão do operador. As demais vão por completude da ficha; no empate, primeiro quem tem menos Formas sem par (só na ficha ou só no catálogo), depois ordem alfabética.

Completude é a média, por Forma, de duas partes de mesmo peso: fração dos 4 níveis escritos na ficha (nível declarado indisponível conta; Forma que não separa níveis não conta) e Tipo de Manobra declarado. No Lobo a divisão é pelas 8 Formas que a ficha nomeia. Ela mede se a ficha está escrita, não se a regra é simples de automatizar.

1. Respiração do Vento, 100%
2. Respiração da Chamas, 94%
3. Respiração da Neve, 100%
4. Respiração da Nevasca, 100%
5. Respiração da Pedra, 100%
6. Respiração do Metal, 94%
7. Respiração do Sangue, 94%
8. Respiração da Névoa, 100%
9. Respiração da Água, 100%
10. Respiração da Aranha, 100%
11. Respiração do Corvo, 100%
12. Respiração do Eclipse, 100%
13. Respiração da Grama, 100%
14. Respiração dos Insetos, 100%
15. Respiração da Luz, 100%
16. Respiração do Magma, 100%
17. Respiração da Raposa, 100%
18. Respiração do Sonhos, 100%
19. Respiração do Tempo, 100%
20. Respiração do Vagalume, 100%
21. Respiração do Dragão, 100%
22. Respiração do Cristal, 100%
23. Respiração da Lua, 100%
24. Respiração da Serpente, 100%
25. Respiração do Veneno, 100%
26. Respiração da Tormenta, 100%
27. Respiração do Macaco, 100%
28. Respiração da Tartaruga, 100%
29. Respiração das Estrelas, 100%
30. Respiração da Tinta, 100%
31. Respiração da Ameixeira, 100%
32. Respiração do Amor, 100%
33. Respiração do Tigre, 100%
34. Respiração do Sol, 96%
35. Respiração do Som, 95%
36. Respiração da Cerejeira, 93%
37. Respiração das Sombras, 93%
38. Respiração do Trovão, 93%
39. Respiração da Besta, 90%
40. Respiração da Madeira, 83%
41. Respiração das Flores, 79%
42. Respiração da Areia, 78%
43. Respiração do Lobo, 13%

## Fora do escopo das 43

`02 - Combate/Respirações de Suporte/` tem Mundo Transparente, Respiração da Recuperação e Respiração de Concentração Total. São regras gerais, sem entrada no catálogo de Respirações, e não foram contadas.
