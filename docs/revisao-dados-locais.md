# Revisão de dados locais

## Comportamento

- **Remover Duplicados** considera todos os registos da relação, não só a página ou o filtro. A primeira ocorrência é a proposta para manter. Mostra os valores de conteúdo e, em separado, as ligações de entrada e saída. A seleção começa vazia. Confirmar elimina apenas os IDs marcados e retira as referências a esses IDs nas relações carregadas. Não há fusão. A ação **Anular** da notificação repõe o lote nas posições originais sem substituir a relação inteira. A operação recusa IDs ambíguos, alterações incompatíveis, falta de permissões, relações virtuais, referências obrigatórias que ficariam em falta e remoções que exijam decidir sobre herança. Uma referência hierárquica escalar de um sobrevivente também bloqueia a remoção em vez de ser reatribuída.
- **Selecionar uma linha**, **Marcar várias linhas**, **Mover entre listas**: na pesquisa, usar as setas e Enter para preparar a escolha, Tab para chegar a **Confirmar**. Na terceira opção, repetir na lista de escolhidos para retirar. O duplo clique é provisório. Esc, fechar, clicar fora ou cancelar descartam a seleção. Confirmar entrega um ID ou uma lista de IDs, preservando tipos. Sem função de retorno, a saída é JSON.
- **Gerar Dados Demo** cria primeiro uma prévia temporária. Cancelar ou premir Esc descarta-a. Para inserir os valores apresentados, marcar **Inserir na relação local** e confirmar. Só nessa altura se aplicam as recíprocas, os limites alargados e as predefinições solicitadas. A sincronização segue o fluxo normal da relação, sem envio pelo diálogo.

## Verificação

Comandos finais na raiz do projeto (Bash):

```bash
node --test tests/{duplicate-review,demo*,selection-dialog*,translation*,*delete*,*picker*,*assoc*,advanced-search*,distribution-rows-editor,relation-instance-views,structure*,*superadmin*,*template*}.test.js
npm run build
git diff --check
```

- 601 testes passaram, 0 falharam, 0 ignorados. Inclui os seis idiomas, chaves em falta e repetidas, tipos e propriedades reordenadas, IDs, alterações entre prévia e confirmação, anulação, rollback por integridade, bloqueio por permissões, limites, colunas abreviadas `int` e `float`, referências aninhadas obrigatórias e recíprocas diretas, múltiplas e aninhadas. A compilação terminou com aviso de blocos acima de 500 kB. Sem erros de espaços no diff.
- Falhas durante o desenvolvimento: oito testes ainda pressupunham escrita direta da geração nas relações ligadas. Os testes de sincronização passaram a verificar zero operações pendentes antes de confirmar e as operações esperadas depois. Um teste de alargamento esperava os extremos da distribuição em vez dos limites sugeridos pelo cálculo de caudas; passou a verificar a sugestão real.
- Em `/relation.html`, com uma instância local editável e dados fictícios, um guião temporário usou os comandos da interface e eventos DOM. A–F deram zero; a cópia de A (ID 7, pai 20 em vez de 10) surgiu desmarcada. Cancelar manteve sete linhas; confirmar deixou seis; anular repôs a sétima com o pai 20. A primeira tentativa de seleção ocultou todas as linhas por impor uma hierarquia na cópia; corrigido. Nos três modos, Esc não produziu saída e confirmar devolveu `1`, `[1]`, `[1]`. Descartar dez linhas demo manteve sete; a inserção explícita deixou dezassete com IDs locais negativos nas novas linhas. O guião foi removido.
- Não houve execução em produção nem uso de registos reais. Não foram realizados testes manuais com teclado físico, leitores de ecrã ou vários navegadores. Os testes de recíprocas e sincronização usaram dados sintéticos, não serviços de produção. Não foi executada a totalidade da suíte do projeto neste conjunto de comandos.

## Ficheiros

- `client/src/core/`: `duplicates.js`, `row-batch.js`, `associations.js`, `demo-preview.js`, `demo.js`.
- `client/src/ui/`: `advanced-search.js`, `duplicate-review.js`, `row-operations.js`, `selection-dialogs.js`, `cell-renderers.js`.
- `client/src/`: `relation-builder.js`, `relation-translations.js`, `css/relation-help.css`.
- `tests/`: `duplicate-review.test.js`, `selection-dialog-keyboard-nav.test.js`, `demo-association-bidirectional.test.js`, `demo-bundle-generation.test.js`, `demo-distribution-default-recall-ui.test.js`, `demo-reciprocal-sync-pending.test.js`, `demo-bundle-reciprocal-sync-pending.test.js`, `demo-multilink-reciprocal-sync-pending.test.js`, `demo-nested-bundle-reciprocal-sync-pending.test.js`.
