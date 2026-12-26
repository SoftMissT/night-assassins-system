# Catálogo x Itens: diferenças para a troca (fase 2)

Gerado por `node tools/diff-catalogo-itens.mjs`. Não edite à mão: rode o script de novo.

Catálogo: `module/catalogs/breathings.json` (a ficha ainda lê dele; não mudou nesta fase). Itens: fichas em `plans/docs-sistema/03 - Respirações/` via `tools/build-formas-sources.mjs`.

## Resumo

- Formas no catálogo: 301. Itens de Forma: 370.
- Pareadas com Item de Forma: 251. Pareadas com passiva ou técnica (sem número): 19. Pareadas com seção numerada de manobra Passiva (virou passiva no Item): 6.
- Só no catálogo (sem par na ficha): 24. Saem na fase 6, ou viram alias se o operador aprovar.
- Só na ficha (seção numerada de Forma sem par no catálogo): 102. Entram no lugar do catálogo.
- Seção numerada de manobra Passiva sem par no catálogo (virou passiva no Item): 0.
- Seção numerada que virou combo no Item (não é Forma): 1, com par no catálogo: 1.
- Nome diferente (vale o nome da ficha): 8.
- Desbloqueio diferente (Nível de Respiração): 2.
- PDR por nível diferente, ou sem PDR no Item: 22.
- Manobra diferente (pelas chaves): 32.
- Lacuna no Item com dano no catálogo: 0.

## Reconciliação com a auditoria

Auditoria (`docs/superpowers/specs/2026-12-25-formas-fase0-auditoria.md`): 301 Formas no catálogo; 277 pares; 102 Formas só na ficha; 24 entradas só no catálogo; 7 nomes divergentes.

- Catálogo: 301 = 258 pares com seção numerada + 19 pares com passiva ou técnica + 24 só no catálogo. Pares: 277 (auditoria: 277).
- Seções numeradas de Forma sem par: 102 (auditoria: 102). Seções numeradas com manobra Passiva sem par: 0, que o gerador emite como passiva.
- Nomes divergentes: 8 (auditoria: 7). O delta é Névoa 7 ("Neblina (Oboro)" na ficha x "Neblina" no catálogo): o gerador marca como nome divergente; a lista da auditoria não tem este par.
- Seções numeradas com manobra Passiva pareadas com o catálogo: 6. Elas entram nos 277 pares da auditoria e não são Formas no Item.

## Resumo por Respiração

| Respiração | Cat. | Itens | Pareadas (passiva) | Só cat. | Só ficha | Nome | Desbloq. | PDR | Manobra | Lacuna x texto |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Respiração da Água | 11 | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração da Ameixeira | 0 | 12 | 0 | 0 | 12 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Aranha | 6 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração da Areia | 9 | 9 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| Respiração da Besta | 10 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 |
| Respiração da Cerejeira | 7 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração da Chamas | 9 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Grama | 8 | 7 | 1 | 0 | 0 | 0 | 0 | 4 | 1 | 0 |
| Respiração da Lua | 16 | 16 | 0 | 1 | 1 | 0 | 0 | 4 | 2 | 0 |
| Respiração da Luz | 9 | 7 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Madeira | 7 | 6 | 1 | 0 | 0 | 0 | 0 | 4 | 1 | 0 |
| Respiração da Nevasca | 0 | 15 | 0 | 0 | 15 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Neve | 8 | 9 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Névoa | 8 | 8 | 0 | 0 | 0 | 2 | 0 | 0 | 1 | 0 |
| Respiração da Pedra | 5 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Raposa | 10 | 8 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Serpente | 6 | 5 | 1 | 1 | 1 | 3 | 0 | 0 | 2 | 0 |
| Respiração da Tartaruga | 0 | 9 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Tinta | 0 | 10 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| Respiração da Tormenta | 0 | 8 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 0 |
| Respiração das Estrelas | 0 | 10 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| Respiração das Flores | 8 | 7 | 1 | 1 | 1 | 0 | 0 | 8 | 3 | 0 |
| Respiração das Sombras | 8 | 7 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Amor | 8 | 8 | 0 | 8 | 8 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Corvo | 8 | 6 | 2 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração do Cristal | 7 | 8 | 1 | 0 | 2 | 0 | 0 | 0 | 1 | 0 |
| Respiração do Dragão | 8 | 8 | 0 | 0 | 1 | 0 | 0 | 0 | 3 | 0 |
| Respiração do Eclipse | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração do Lobo | 6 | 1 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Macaco | 0 | 9 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Magma | 8 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Metal | 9 | 8 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Sangue | 9 | 12 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Sol | 13 | 12 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 0 |
| Respiração do Som | 6 | 8 | 0 | 0 | 2 | 1 | 0 | 0 | 2 | 0 |
| Respiração do Sonhos | 10 | 9 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração do Tempo | 12 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Respiração do Tigre | 8 | 10 | 0 | 8 | 10 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Trovão | 7 | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 |
| Respiração do Vagalume | 9 | 8 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Respiração do Veneno | 8 | 10 | 1 | 0 | 3 | 0 | 0 | 0 | 1 | 0 |
| Respiração do Vento | 10 | 14 | 1 | 0 | 0 | 2 | 0 | 0 | 1 | 0 |
| Respiração dos Insetos | 5 | 4 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |

## Detalhe por Respiração

### Respiração da Água (`agua`)

**Manobra diferente**
- agua_10: catálogo "Completa" x Item "Completa na ativação / Ataque + Movimento na manutenção" (ficha: linha 222)

### Respiração da Ameixeira (`ameixeira`)

**Só na ficha**
- 1ª "Dança da Ameixeira de Somei" (ficha: linha 123): sem par no catálogo
- 2ª "Quebra do Caule" (ficha: linha 147): sem par no catálogo
- 3ª "Redemoinho de Raízes Duplas" (ficha: linha 171): sem par no catálogo
- 4ª "Salto da Raiz Profunda" (ficha: linha 195): sem par no catálogo
- 5ª "Emaranhado de Mil Raízes" (ficha: linha 219): sem par no catálogo
- 6ª "Esmagamento Gêmeo" (ficha: linha 243): sem par no catálogo
- 7ª "Tempestade de Pétalas Cortantes" (ficha: linha 265): sem par no catálogo
- 8ª "Perfurador de Solo" (ficha: linha 287): sem par no catálogo
- 9ª "Colheita de Raízes Vermelhas" (ficha: linha 309): sem par no catálogo
- 10ª "Chuva de Néctar Curativo" (ficha: linha 333): sem par no catálogo
- 11ª "Pomar Eterno" (ficha: linha 357): sem par no catálogo
- 12ª "Colheitora de Raízes Ancestrais" (ficha: linha 385): sem par no catálogo

### Respiração da Aranha (`aranha`)

**Manobra diferente**
- aranha_06: catálogo "Reação" x Item "Movimento + Especial ou Reação" (ficha: linha 176)

### Respiração da Areia (`areia`)

**Desbloqueio diferente**
- areia_05: catálogo 1 x Item 2 (ficha: linha 114)
- areia_08: catálogo 1 x Item 2 (ficha: linha 175)

### Respiração da Besta (`besta`)

**Manobra diferente**
- besta_04: catálogo "Ação de Ataque" x Item "Única" (ficha: linha 86)
- besta_09: catálogo "Reação" x Item "Única ou Reação" (ficha: linha 204)
- besta_10: catálogo "ação de ataque" x Item "Especial" (ficha: linha 230)

### Respiração da Cerejeira (`cerejeira`)

**Manobra diferente**
- cerejeira_04: catálogo "ação de movimento" x Item "Ataque" (ficha: linha 114)

### Respiração da Chamas (`chamas`)

Sem diferença com o catálogo.

### Respiração da Grama (`grama`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- grama_08: "Passiva Especial Planície da Tranquilidade" pareia com "Passiva Especial - Planície da Tranquilidade" (ficha: linha 220), que é passiva ou técnica no Item

**PDR por nível**
- grama_05 N1: catálogo 2 x Item sem PDR (incerto na ficha)
- grama_05 N2: catálogo 2 x Item sem PDR (incerto na ficha)
- grama_05 N3: catálogo 2 x Item sem PDR (incerto na ficha)
- grama_05 N4: catálogo 2 x Item sem PDR (incerto na ficha)

**Manobra diferente**
- grama_07: catálogo "Ação Especial" x Item "Especial, Única ou combinação de ambas" (ficha: linha 178)

### Respiração da Lua (`lua`)

**Só no catálogo**
- lua_11: "Brilho Distante"

**Só na ficha**
- 11ª "Clarão do Cerco Lunar" (ficha: linha 352): sem par no catálogo

**PDR por nível**
- lua_12 N1: catálogo 2 x Item sem PDR (incerto na ficha)
- lua_12 N2: catálogo 3 x Item sem PDR (incerto na ficha)
- lua_12 N3: catálogo 4 x Item sem PDR (incerto na ficha)
- lua_12 N4: catálogo 5 x Item sem PDR (incerto na ficha)

**Manobra diferente**
- lua_02: catálogo "reação" x Item "Especial" (ficha: linha 120)
- lua_04: catálogo "Ação de Ataque" x Item "Única" (ficha: linha 170)

### Respiração da Luz (`luz`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- luz_01: "Passiva Reflexo Inalcançável" pareia com "Reflexo Inalcançável" (ficha: linha 24), que é passiva ou técnica no Item
- luz_09: "Passiva Especial Vertigem" pareia com "Passiva Especial - Vertigem" (ficha: linha 244), que é passiva ou técnica no Item

### Respiração da Madeira (`madeira`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- madeira_07: "Passiva Especial Sexto Sentido Natural" pareia com "Passiva Especial - Sexto Sentido Natural" (ficha: linha 191), que é passiva ou técnica no Item

**PDR por nível**
- madeira_04 N1: catálogo 1 x Item sem PDR (incerto na ficha)
- madeira_04 N2: catálogo 1 x Item sem PDR (incerto na ficha)
- madeira_04 N3: catálogo 1 x Item sem PDR (incerto na ficha)
- madeira_04 N4: catálogo 1 x Item sem PDR (incerto na ficha)

**Manobra diferente**
- madeira_06: catálogo "Ação Especial" x Item "Ataque" (ficha: linha 167)

### Respiração da Nevasca (`nevasca`)

**Só na ficha**
- 1ª "Corte de Vendaval Gelado" (ficha: linha 135): sem par no catálogo
- 2ª "Roda de Turbilhão Glacial" (ficha: linha 159): sem par no catálogo
- 3ª "Barreira da Lua Cheia" (ficha: linha 185): sem par no catálogo
- 4ª "Saque da Nevasca" (ficha: linha 211): sem par no catálogo
- 5ª "Dança da Lua e Gelo" (ficha: linha 265): sem par no catálogo
- 6ª "Labirinto de Gelo" (ficha: linha 321): sem par no catálogo
- 7ª "Vórtice Absoluto" (ficha: linha 353): sem par no catálogo
- 8ª "Ceifador da Geada" (ficha: linha 381): sem par no catálogo
- 9ª "Ilusão de Granizo" (ficha: linha 409): sem par no catálogo
- 10ª "Enterro de Avalanche" (ficha: linha 435): sem par no catálogo
- 11ª "Coração de Gelo" (ficha: linha 463): sem par no catálogo
- 12ª "Dente do Dragão" (ficha: linha 491): sem par no catálogo
- 13ª "Névoa Espectral" (ficha: linha 521): sem par no catálogo
- 14ª "Domínio do Zero Absoluto" (ficha: linha 551): sem par no catálogo
- 15ª "O Dragão Levanta a Cabeça" (ficha: linha 591): sem par no catálogo

### Respiração da Neve (`neve`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- neve_08: "Passiva Especial da Neve: Congelar" pareia com "Passiva Especial da Neve: Congelar" (ficha: linha 46), que é passiva ou técnica no Item

### Respiração da Névoa (`nevoa`)

**Nome diferente**
- nevoa_04: "Corte de Advecção / Fecha Neblinada" -> "Corte de Advecção / Flecha Neblinada" (ficha: linha 138)
- nevoa_07: "Neblina" -> "Neblina (Oboro)" (ficha: linha 205)

**Manobra diferente**
- nevoa_05: catálogo "Reação" x Item "Ataque" (ficha: linha 159)

### Respiração da Pedra (`pedra`)

Sem diferença com o catálogo.

### Respiração da Raposa (`raposa`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- raposa_01: "Passiva Olhos Escarlate" pareia com "Passiva - Olhos Escarlates" (ficha: linha 28), que é passiva ou técnica no Item

### Respiração da Serpente (`serpente`)

**Só no catálogo**
- serpente_04: "Mordida Venenosa"

**Só na ficha**
- 4ª "Réptil de Duas Cabeças" (ficha: linha 102): sem par no catálogo

**Pareada com passiva ou técnica (não é Forma no Item)**
- serpente_06: "Passiva Exclusiva Cobra Familiar" pareia com "Passiva Exclusiva - Cobra Familiar" (ficha: linha 146), que é passiva ou técnica no Item

**Nome diferente**
- serpente_01: "Tecelagem da Cobra" -> "Corte Sinuoso da Serpente" (ficha: linha 40)
- serpente_02: "Presas Venenosas das Pontas Finas" -> "Presas Venenosas da Cabeça Estreita" (ficha: linha 60)
- serpente_03: "Balança Serpentina" -> "Estrangulamento Espiral" (ficha: linha 82)

**Manobra diferente**
- serpente_01: catálogo "ação de ataque" x Item "Especial" (ficha: linha 40)
- serpente_05: catálogo "Ação Especial" x Item "Ataque" (ficha: linha 122)

### Respiração da Tartaruga (`tartaruga`)

**Só na ficha**
- 1ª "Casco que Absorve o Mar" (ficha: linha 62): sem par no catálogo
- 2ª "Barreira das Correntes Profundas" (ficha: linha 84): sem par no catálogo
- 3ª "Braço que Sustenta o Céu" (ficha: linha 106): sem par no catálogo
- 4ª "Corrente da Pedra que Ancora" (ficha: linha 132): sem par no catálogo
- 5ª "Escudo que Devolve a Tempestade" (ficha: linha 166): sem par no catálogo
- 6ª "Corrente Ancestral da Carapaça" (ficha: linha 192): sem par no catálogo
- 7ª "A Pedra que Não Deixa Passar" (ficha: linha 218): sem par no catálogo
- 8ª "Palma do Trovão Silencioso" (ficha: linha 240): sem par no catálogo
- 9ª "A Tartaruga que Carrega o Mundo dos Caçadores" (ficha: linha 272): sem par no catálogo

### Respiração da Tinta (`tinta`)

**Só na ficha**
- 1ª "Névoa de Tinta Oculta" (ficha: linha 97): sem par no catálogo
- 2ª "Cascata Purificadora" (ficha: linha 121): sem par no catálogo
- 3ª "Procissão das Bestas de Tinta" (ficha: linha 145): sem par no catálogo
- 4ª "Pintura da Fortaleza de Ferro" (ficha: linha 167): sem par no catálogo
- 5ª "Traço Célere: Voo das Andorinhas" (ficha: linha 189): sem par no catálogo
- 6ª "O Vazio da Tela em Branco" (ficha: linha 211): sem par no catálogo
- 7ª "Quietude do Tinteiro Zen" (ficha: linha 237): sem par no catálogo
- 8ª "Prisão do Pergaminho Selado" (ficha: linha 259): sem par no catálogo
- 9ª "Corte de Tinta: O Final da História" (ficha: linha 285): sem par no catálogo
- 10ª "Tsunami da Criação Primordial" (ficha: linha 307): sem par no catálogo

### Respiração da Tormenta (`tormenta`)

**Só na ficha**
- 1ª "Pressão de Entrada" (ficha: linha 80): sem par no catálogo
- 2ª "Corte de Vórtice" (ficha: linha 104): sem par no catálogo
- 3ª "Descarga Atmosférica" (ficha: linha 126): sem par no catálogo
- 4ª "Investida do Demônio" (ficha: linha 156): sem par no catálogo
- 5ª "Grito da Tormenta" (ficha: linha 180): sem par no catálogo
- 6ª "Barreira da Tormenta" (ficha: linha 208): sem par no catálogo
- 7ª "Pressão Extrema" (ficha: linha 234): sem par no catálogo
- 8ª "O Que Sōken Fez no Final" (ficha: linha 260): sem par no catálogo

### Respiração das Estrelas (`estrelas`)

**Só na ficha**
- 1ª "Brilho Anterior" (ficha: linha 87): sem par no catálogo
- 2ª "Ponto Falso" (ficha: linha 113): sem par no catálogo
- 3ª "Mapa Ilegível" (ficha: linha 135): sem par no catálogo
- 4ª "Luz Curvada" (ficha: linha 165): sem par no catálogo
- 5ª "Recuo Estelar" (ficha: linha 195): sem par no catálogo
- 6ª "Estrela Cadente" (ficha: linha 225): sem par no catálogo
- 7ª "Constelação Nova" (ficha: linha 255): sem par no catálogo
- 8ª "Olho do Céu" (ficha: linha 285): sem par no catálogo
- 9ª "Luz Póstuma" (ficha: linha 313): sem par no catálogo
- 10ª "Impacto Galáctico" (ficha: linha 345): sem par no catálogo

### Respiração das Flores (`flores`)

**Só no catálogo**
- flores_07: "Beleza Escondida nas Rosas"

**Só na ficha**
- 7ª "Fluxo de Hibisco" (ficha: linha 252): sem par no catálogo

**Pareada com passiva ou técnica (não é Forma no Item)**
- flores_08: "Estilo Final Olhos de Lírios Escarlates Equinociais" pareia com "Estilo Final - Olhos de Lírios Escarlates Equinociais" (ficha: linha 276), que é passiva ou técnica no Item

**PDR por nível**
- flores_01 N1: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_01 N2: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_01 N3: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_01 N4: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_04 N1: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_04 N2: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_04 N3: catálogo 1 x Item sem PDR (incerto na ficha)
- flores_04 N4: catálogo 1 x Item sem PDR (incerto na ficha)

**Manobra diferente**
- flores_01: catálogo "Ação de Ataque" x Item "Especial" (ficha: linha 62)
- flores_03: catálogo "Ação de Ataque" x Item "Especial" (ficha: linha 152)
- flores_04: catálogo "Ação de Ataque" x Item "Única" (ficha: linha 180)

### Respiração das Sombras (`sombras`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- sombras_08: "Passiva Ceifador das Trevas" pareia com "Passiva Especial - Ceifador das Trevas" (ficha: linha 228), que é passiva ou técnica no Item

### Respiração do Amor (`amor`)

**Só no catálogo**
- amor_01: "Passiva Kasugai de Batalha"
- amor_02: "Passiva Imitação"
- amor_04: "Bater das Asas"
- amor_05: "Localizar e Reportar"
- amor_06: "Impor Limites"
- amor_07: "Isso é Meu!"
- amor_08: "Centro das Atenções"
- amor_09: "Vitória Prometida de Yatagarasu"

**Só na ficha**
- 1ª "Arrepios do Primeiro Amor" (ficha: linha 60): sem par no catálogo
- 2ª "Angústia que Envolve o Amor" (ficha: linha 84): sem par no catálogo
- 3ª "Chuva de Gatinhos Amorosos" (ficha: linha 106): sem par no catálogo
- 4ª "Na Próxima Vida..." (ficha: linha 130): sem par no catálogo
- 5ª "Amor Oscilante, Garras Desordenadas" (ficha: linha 156): sem par no catálogo
- 6ª "Pata de Gatinha do Amor" (ficha: linha 188): sem par no catálogo
- 7ª "Dança da Afeição" (ficha: linha 220): sem par no catálogo
- 8ª "Corte do Elo Carmesim" (ficha: linha 242): sem par no catálogo

### Respiração do Corvo (`corvo`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- corvo_01: "Passiva Kasugai de Batalha" pareia com "Passiva Especial - Kasugai de Batalha" (ficha: linha 28), que é passiva ou técnica no Item
- corvo_02: "Passiva Imitação" pareia com "Passiva Especial - Imitação" (ficha: linha 75), que é passiva ou técnica no Item

**Manobra diferente**
- corvo_08: catálogo "Reação" x Item "Única + Reação" (ficha: linha 240)

### Respiração do Cristal (`cristal`)

**Só na ficha**
- 7ª "Câmara de Pressão" (ficha: linha 306): sem par no catálogo
- 8ª "Cristalização Absoluta" (ficha: linha 357): sem par no catálogo

**Pareada com passiva ou técnica (não é Forma no Item)**
- cristal_07: "Passiva Especial Lótus Prismática" pareia com "Passiva Especial - Lótus Prismática" (ficha: linha 28), que é passiva ou técnica no Item

**Manobra diferente**
- cristal_05: catálogo "Ação de Ataque" x Item "Especial" (ficha: linha 226)

### Respiração do Dragão (`dragao`)

**Só na ficha**
- 9ª "A Dança Final dos Dragões" (ficha: linha 380): sem par no catálogo

**Manobra diferente**
- dragao_02: catálogo "Ação Especial" x Item "Única" (ficha: linha 85)
- dragao_04: catálogo "Ação Especial" x Item "Ataque" (ficha: linha 165)
- dragao_08: catálogo "reação" x Item "Completa" (ficha: linha 321)

### Respiração do Eclipse (`eclipse`)

**Manobra diferente**
- eclipse_01: catálogo "Ação de Ataque" x Item "Reação" (ficha: linha 42)

### Respiração do Lobo (`lobo`)

**Só no catálogo**
- lobo_01: "Força da Matilha"
- lobo_02: "Rasgando com os Dentes"
- lobo_03: "Faro de Sangue"
- lobo_05: "Licantropia"
- lobo_06: "Mordida Dupla"

### Respiração do Macaco (`macaco`)

**Só na ficha**
- 1ª "Salto da Nuvem Voadora" (ficha: linha 50): sem par no catálogo
- 2ª "Mãos Ágeis do Trapaceiro" (ficha: linha 66): sem par no catálogo
- 3ª "Rasteira que Veio do Céu" (ficha: linha 84): sem par no catálogo
- 4ª "Dança das Quatro Patas no Trovão" (ficha: linha 102): sem par no catálogo
- 5ª "Fúria do Rei Macaco" (ficha: linha 121): sem par no catálogo
- 6ª "Enganação dos 72 Espíritos" (ficha: linha 142): sem par no catálogo
- 7ª "Bastão Dourado da Montanha" (ficha: linha 163): sem par no catálogo
- 8ª "Grito do Grande Sábio Igual ao Céu" (ficha: linha 184): sem par no catálogo
- 9ª "Dança do Espírito Primordial" (ficha: linha 207): sem par no catálogo

### Respiração do Magma (`magma`)

Sem diferença com o catálogo.

### Respiração do Metal (`metal`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- metal_05: "Passiva Especial do Metal: Martelo do Julgamento" pareia com "Passiva Especial do Metal: Martelo do Julgamento" (ficha: linha 179), que é passiva ou técnica no Item

### Respiração do Sangue (`sangue`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- sangue_05: "Passiva Especial Aura de Sangue" pareia com "PASSIVA ESPECIAL: AURA DE SANGUE" (ficha: linha 59), que é passiva ou técnica no Item

### Respiração do Sol (`sol`)

**Combo no Item (seção numerada que não é Forma)**
- 13ª "A Valsa Completa" (ficha: linha 337), pareada com sol_13: é combo no Item (não é Forma)

**PDR por nível**
- sol_05 N3: catálogo 3 x Item 4
- sol_05 N4: catálogo 3 x Item 5

**Manobra diferente**
- sol_07: catálogo "Reação" x Item "Ataque ou Reação" (ficha: linha 207)

### Respiração do Som (`som`)

**Só na ficha**
- 7ª "Sete Batidas Concêntricas" (ficha: linha 284): sem par no catálogo
- 8ª "Rajada Final do Drop Sonoro" (ficha: linha 307): sem par no catálogo

**Nome diferente**
- som_04: "Sinos da Morte de Avīci" -> "Cortes Ressonantes Incessantes" (ficha: linha 199)

**Manobra diferente**
- som_05: catálogo "Ação de Ataque" x Item "Especial" (ficha: linha 226)
- som_06: catálogo "Reação" x Item "Completa" (ficha: linha 249)

### Respiração do Sonhos (`sonhos`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- sonhos_01: "Passiva Especial Troca Equivalente" pareia com "Passiva Especial: Troca Equivalente" (ficha: linha 33), que é passiva ou técnica no Item

**Manobra diferente**
- sonhos_04: catálogo "Ação Especial" x Item "Única" (ficha: linha 124)

### Respiração do Tempo (`tempo`)

**Manobra diferente**
- tempo_12: catálogo "Ação Especial" x Item "Completa" (ficha: linha 290)

### Respiração do Tigre (`tigre`)

**Só no catálogo**
- tigre_01: "Bote Mortal"
- tigre_02: "Instinto Predatório"
- tigre_03: "Cravar os Dentes"
- tigre_04: "O Rugido da Fera"
- tigre_05: "Colecionador de Ossos"
- tigre_06: "Salto Aterrador"
- tigre_07: "Mestre do Terreno"
- tigre_08: "Destruição Final"

**Só na ficha**
- 1ª "Investida do Tigre Branco" (ficha: linha 92): sem par no catálogo
- 2ª "Presas Dente-de-Sabre" (ficha: linha 115): sem par no catálogo
- 3ª "Domínio Territorial: O Círculo" (ficha: linha 138): sem par no catálogo
- 4ª "Rugido do Rei: Onda de Choque" (ficha: linha 159): sem par no catálogo
- 5ª "Ocultação na Grama Alta: Espreita" (ficha: linha 182): sem par no catálogo
- 6ª "Garra do Tigre Celestial" (ficha: linha 203): sem par no catálogo
- 7ª "Mordida na Jugular" (ficha: linha 228): sem par no catálogo
- 8ª "Dança do Vento e Trovão" (ficha: linha 260): sem par no catálogo
- 9ª "O Grande Cataclismo Zero" (ficha: linha 279): sem par no catálogo
- 10ª "Encarnação do Tigre Branco: Deus da Montanha" (ficha: linha 312): sem par no catálogo

### Respiração do Trovão (`trovao`)

**Manobra diferente**
- trovao_02: catálogo "Reação" x Item "Ataque" (ficha: linha 124)
- trovao_04: catálogo "Ação de Ataque" x Item "Especial" (ficha: linha 284)

### Respiração do Vagalume (`vagalume`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- vagalume_01: "Passiva Acúmulo de Centelha" pareia com "Passiva Acúmulo de Centelha" (ficha: linha 33), que é passiva ou técnica no Item

### Respiração do Veneno (`veneno`)

**Só na ficha**
- 8ª "Cortina da Serpente" (ficha: linha 292): sem par no catálogo
- 9ª "Ruptura Hemotóxica" (ficha: linha 309): sem par no catálogo
- 10ª "Domínio da Morte Venenosa" (ficha: linha 324): sem par no catálogo

**Pareada com passiva ou técnica (não é Forma no Item)**
- veneno_01: "Passiva Especial Artista do Venefício" pareia com "Passiva Especial - Artista do Venefício" (ficha: linha 109), que é passiva ou técnica no Item

**Manobra diferente**
- veneno_08: catálogo "Reação" x Item "Completa" (ficha: linha 270)

### Respiração do Vento (`vento`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- vento_01: "Passiva Sangue Especial" pareia com "Passiva Especial - Sangue Especial" (ficha: linha 28), que é passiva ou técnica no Item

**Nome diferente**
- vento_04: "Árvore Balançando ao Vapor da Montanha" -> "Árvore da Tempestade Serena" (ficha: linha 206)
- vento_07: "Tempestade da Fumaça Escurecedora" -> "Névoa da Montanha do Vento Negro" (ficha: linha 376)

**Manobra diferente**
- vento_04: catálogo "Ataque / Reação" x Item "Ataque" (ficha: linha 206)

### Respiração dos Insetos (`insetos`)

**Pareada com passiva ou técnica (não é Forma no Item)**
- insetos_01: "Passiva Especial Ferrão Venenoso" pareia com "Passiva Especial Ferrão Venenoso" (ficha: linha 21), que é passiva ou técnica no Item

**Manobra diferente**
- insetos_03: catálogo "Reação" x Item "Completa" (ficha: linha 52)
