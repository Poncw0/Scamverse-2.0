# SCAMVERSE 2.0

Simulador narrativo de central de atendimento fictícia, ambientado em uma estação de trabalho corporativa com 12 aplicativos integrados, economia cenográfica, sistema de desconfiança dinâmico, investigações e progressão de carreira.

> **Aviso de Ficção:** Todos os personagens, empresas, documentos, cartões, contas bancárias e créditos financeiros presentes no jogo são 100% fictícios e cenográficos. O simulador não utiliza dados reais nem ensina procedimentos reais de fraude.

---

## Principais Funcionalidades

- **Central Telefônica (Phone):** Recebimento, atendimento e recusa de chamadas com diálogo livre controlado exclusivamente pelo jogador.
- **Sistema de Desconfiança (0–100):** Atualizado dinamicamente por coerência, contradições e pedidos suspeitos, com desligamento automático ao atingir `100/100` e desligamento antecipado em perfis investigadores/céticos.
- **Gerador Dinâmico:** Personagens inspirados em diversas obras de ficção e originais, com controle anti-repetição e separação entre dados públicos, pistas descobertas e segredos internos.
- **12 Aplicativos Oficiais:** `Phone`, `AnyViewer`, `Identity`, `Credit Card`, `Gift Cards`, `Bank Access`, `Browser`, `Script`, `DarkTrace`, `Victim Profile`, `MoneyFlow` e `Call Analytics`.
- **Terminal de Comandos:** Suporte completo a comandos principais (`/start`, `/stop`, `/difficulty`, `/status`, `/perfil`, `/extrato`, `/próximo`, `/reset`, `/comandos`), operacionais (`/abrir_protocolo`, `/transferir`, `/consultar_*`, `/registrar_nota`, `/encerrar_atendimento`) e adicionais.
- **Economia e Carreira:** Saldo e extrato com proteção contra duplicação de transações, metas, avaliações de supervisores/gerentes e 6 cargos (`Funcionário iniciante` até `Gerente`).
- **Persistência em Banco de Dados:** Estado completo da campanha salvo automaticamente em SQLite (`data/scamverse.db`).

---

## Tecnologias Utilizadas

- **Frontend:** React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express
- **Banco de Dados:** SQLite (`node:sqlite`)
