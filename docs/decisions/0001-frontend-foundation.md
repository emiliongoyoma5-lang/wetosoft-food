# ADR 0001 — Fundação do cliente

- Data: 2027-01-01
- Estado: adotado para iniciar a fundação; validar com testes.

## Decisão
React + TypeScript + Vite + vite-plugin-pwa para a aplicação cliente.

## Motivo
Interface responsiva para computador, tablet e smartphone, com instalação PWA e organização modular. Esta escolha não resolve automaticamente persistência offline ou coordenação multi-dispositivo.

## Consequências
- Tipos verificados estaticamente.
- UI organizada por módulos.
- Testes reais em navegadores e dispositivos são obrigatórios.
- Persistência local, servidor local e sincronização serão decididos em ADRs separados antes de implementação.
