# Revisão antes da confirmação

## Alterações

- `client/src/views/selection-scope.js`, `client/src/data/export.js`, `client/src/ui/advanced-search.js`, `client/src/ui/row-operations.js`: índices da grelha, conjuntos revistos, registo de origem e prévia paginada. Resultados segue a ordenação antes da paginação. Marcados inclui também os registos fora do filtro. O formulário em branco não depende de um registo ativo.
- `client/src/data/parsers.js`, `client/src/data/import.js`, `client/src/relation-builder.js`, `client/src/css/relation-help.css`: CSV, conversão, prévia das dez primeiras linhas e das inválidas, mapeamento e confirmação do destino. IDs mapeados podem ser conservados numa relação vazia; ao acrescentar a uma relação não vazia, são gerados novos IDs.
- `client/relation.html`, `client/src/relation-translations.js`, `client/src/ui/feedback-dialog.js`: comandos distintos para gestão e redação, revisão e envio confirmado.
- `tests/output-scope.test.js`: regressões dos quatro percursos.

## Verificação

```sh
node --test --test-concurrency=4 tests/print-dialog-conditional.test.js tests/import*.test.js tests/row-selection-scoped-removal.test.js tests/export*.test.js $(ls tests/paper-form-*.test.js | grep -v browser) tests/output-scope.test.js tests/translation-*.test.js
git diff --check
```

Resultado final: 311 testes passaram, zero falhas e zero ignorados no conjunto acima. Sem erros de espaços. Uma execução anterior teve 13 falhas no papel porque a geração em branco tentava ler uma relação ausente nos testes de configuração; a correção foi verificada na repetição.

No navegador local, uma página temporária carregou os diálogos reais com estado fictício, índices filtrados e ordenados `[4,2,0]`, página 2 de tamanho 1 e marcas nos índices 2 e 5. Os serviços foram simulados. Observações:

1. Todos / Resultados / Marcados / Registo: 6 / 3 / 2 / 1. No papel, os títulos mostraram IDs 1–6, 5/3/1, 3/6 e 2, respetivamente. Marcados começou pelo ID 3, com `0012` e nota em duas linhas. Duas páginas, dois registos; o formulário em branco não mostrou IDs. Imprimir esteve desativado durante a paginação.
2. Capturou-se o conteúdo do download CSV dos dois marcados e carregou-se como ficheiro numa cópia vazia. Cancelar manteve a cópia vazia. A confirmação reproduziu os IDs textuais 3 e 6, `0012`, ç, vírgula, aspas, CRLF, inteiros e booleanos. A comparação integral dos registos coincidiu e a origem manteve-se intacta.
3. Redigir, rever, voltar a editar e cancelar: zero envios. Nova revisão e confirmação com duplo clique: um envio simulado com a mensagem revista.

Limites: a simulação não percorreu os menus da aplicação de ponta a ponta nem escreveu no sistema de ficheiros do utilizador. Não houve envio real, impressão física ou alteração do servidor. A verificação manual no navegador cobriu a prévia, não o PDF gerado pelo controlador de impressão. O comando dirigido não inclui a prova opcional de Chromium. A primeira validação geral com `npm test` detetou 19 falhas na impressão individual por uma referência ao botão de outro diálogo. Depois de separar a verificação do botão, os testes de impressão individual passaram no conjunto acima. Incluí também casos para inteiros com separador de milhares português e campos de grupo visíveis só em consulta.
