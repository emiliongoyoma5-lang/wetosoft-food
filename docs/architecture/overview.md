# WetoSoft Food — arquitetura

## Decisões confirmadas
- Atender restaurantes, padarias, pastelarias, cafés, bares e negócios mistos desde o início.
- Modalidades: mesas, takeaway, delivery e balcão.
- Suportar um ou vários dispositivos.
- Maximizar funcionalidades offline.
- Infraestrutura híbrida: local + nuvem.
- Instalação independente por empresa.
- Comunicação offline multidispositivo por Wi-Fi/Ethernet local.
- Português como idioma inicial.
- Pequenos negócios não devem ser obrigados a comprar um computador.

## Modos de operação

### Dispositivo único
A PWA utiliza armazenamento local e sincroniza com a nuvem quando existe internet. A capacidade offline deve ser testada em dispositivos reais, sobretudo iOS e Android.

### Vários dispositivos
Um computador existente ou mini-PC pode executar o servidor local. Os terminais comunicam com ele pela rede local. A internet não é necessária para coordenar operações dentro dessa rede. Sem internet e sem rede local, não há coordenação entre dispositivos.

## Arquitetura lógica
- Client/PWA responsivo.
- Núcleo de domínio modular.
- Persistência local no modo individual.
- Servidor e base de dados local no modo multidispositivo.
- Serviços de nuvem para backup, sincronização, atualizações e serviços centrais.
- Adaptador de licenciamento para o WetoSoft Licensing Server.

Começar como monólito modular. Não introduzir microserviços prematuramente.

## Módulos
Núcleo: produtos, categorias, clientes, vendas, pagamentos, caixa, stock, utilizadores, permissões, configurações e relatórios.

Restaurante: mesas, áreas, pedidos/comandas, preparação/cozinha, reservas, takeaway, delivery e pagamentos parciais.

Padaria/pastelaria: ingredientes, receitas, produção, lotes, fornadas, validade, encomendas e desperdícios.

Café/bar/geladaria/pizzaria: balcão, pedidos rápidos, variantes, mesas e preparação por estação.

As atividades são combináveis e configuráveis. Produto comercial não é ingrediente: receita liga um produto a ingredientes e quantidades consumidas.

## Regras de consistência
- IDs únicos, operações idempotentes e auditoria.
- Transações para stock, caixa, pagamentos e vendas.
- Fila de sincronização e repetição controlada.
- Resolução de conflitos explícita.
- Pedido/comanda é distinto de venda financeira.
- Não apagar dados operacionais por expiração de licença.

## Limites de projeto
O Food é desenvolvido apenas neste repositório. Não modificar WetoSoft Business nem WetoSoft Licensing Server durante este trabalho.
