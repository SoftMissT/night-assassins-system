# NIGHT ASSASSINS | PUBLICAÇÃO DE TESTE

ATENÇÃO: ESTE PACOTE É UMA FUNDAÇÃO DE DESENVOLVIMENTO, NÃO UM SISTEMA COMPLETO.

## O que há no pacote

- system.json na raiz
- Actor slayer DataModel
- ActorSheetV2 inicial
- CSS, Handlebars, idioma pt-BR

## Como gerar o botão de instalação do Foundry via GitHub

O GitHub precisa conter uma Release publicada com dois assets separados chamados exatamente `system.json` e `system.zip`.

1. Na branch `rebirth/clean-slate-2026-10-03`, importe/commite os arquivos de código do pacote de desenvolvimento completo. NÃO misture com o repo CSB.
2. Teste em Foundry VTT v14 num mundo descartável; ajuste os erros e valide criação de Actor slayer e persistência.
3. Após esses testes, publique uma GitHub Release (ou release de teste identificada, com URL específica) anexando `system.json` e `system.zip` como dois assets separados.
4. Use a URL HTTPS de download do asset `system.json` para instalar via Foundry → Game Systems → Install System → Manifest URL.

Uma URL `sandbox:/...` do chat não é uma URL de manifest HTTPS pública e não funciona no instalador do Foundry. O campo `manifest` atualmente aponta para `releases/latest`, que só funcionará quando existir uma Release elegível e seus assets estiverem publicados.

Não afirmar instalação/compatibilidade runtime verificada antes de testar no Foundry.
