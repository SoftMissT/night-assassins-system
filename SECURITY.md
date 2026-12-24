---
title: "Night Assassins — Política de Segurança"
created: "2026-10-24"
last_updated: "2026-12-02"
status: active
type: politica
---

# Política de segurança

## Versões suportadas

O sistema ainda está em desenvolvimento (`0.0.x`). Somente a versão mais recente recebe correções; nenhuma versão deve ser tratada como pronta para produção até os gates de migração e runtime serem fechados.

## Como relatar

Não publique vulnerabilidades, dados de mundo, exports de Actors, tokens ou credenciais em issues abertas. Use o recurso privado **Security → Report a vulnerability** do repositório `SoftMissT/night-assassins-system`.

Inclua versão do Foundry, versão do sistema, módulos ativos, passos mínimos, impacto e logs sanitizados. Remova nomes de jogadores, URLs privadas, tokens e conteúdo não necessário do mundo.

## Limites de confiança

- O migrador deve criar documentos novos, ser idempotente e nunca apagar os documentos CSB de origem automaticamente.
- Operações privilegiadas precisam validar o usuário GM no serviço, não apenas na interface.
- HTML proveniente de dados do mundo deve ser escapado ou sanitizado antes de renderizar.
- Segredos não pertencem a manifests, logs, fixtures, Compendiums nem artefatos de release.

## Credenciais locais de QA

- O arquivo `.env` na raiz é de uso pessoal de teste/desenvolvimento e guarda somente credenciais da instância isolada (`D:\FoundryData-Test`, porta 30001). Ele é ignorado pelo Git e não entra no ZIP nem no release; nunca deve ser commitado.
- Use `.env.example` como modelo; nunca escreva senhas nele.
- `.env` é texto puro. Faça backup em um gerenciador de senhas e restrinja o acesso à máquina; não é garantia de recuperação se o disco for perdido.
- Não registre senhas em issues, logs, chat, exports de mundo, fixtures, memória de agente ou capturas de tela.
- Se uma senha vazar ou for esquecida, troque-a no Foundry (GM em `Game Settings → User Management`; administrador em `Config/admin.txt`) em vez de tentar recuperar o hash.
