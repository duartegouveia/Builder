# Edição inline tipada na Folha de Cálculo

## Objetivo

Editar valores diretamente na célula sem abrir acidentalmente a ficha inteira e sem divergir do contrato de dados usado pelos formulários. O editor deve preservar tipos, conversões, validações e registos de operação existentes.

## Desenho

Ao duplo clique, F2 ou início de digitação, a célula abre o controlo tipado correspondente ao atributo e ao tipo da coluna, reaproveitando `createInputForType`. Tipos de texto preservam zeros iniciais; números seguem as regras e a configuração regional do atributo; booleanos, datas, datetimes, opções, textarea e tipos complexos usam os controlos existentes. Associações usam o seletor de relação, nunca texto livre como chave.

ID, campos de auditoria e campos derivados permanecem só de leitura e apresentam o motivo. Tipos sem controlo direto mantêm um caminho explícito para a ficha de linha.

## Gravação e validação

O editor recolhe um rascunho tipado sem alterar a linha original. Uma cópia candidata passa pelas validações existentes da linha, incluindo regras de campo e chaves únicas; só depois de passar os valores são aplicados, dependências calculadas invalidadas e a operação registada uma vez. Erros mantêm o valor original e o foco no editor.

Enter confirma e move para baixo; Escape descarta o rascunho. Tab e Shift+Tab percorrem células editáveis. Digitação e F2 iniciam edição sem deixar o mesmo evento chegar ao tratamento de linha, e atalhos da grelha ignoram composição de texto e diálogos.

## Verificação

Os testes devem cobrir texto `0012`, número local `12,50` → `12.5`, inteiro inválido `2,5`, datas válidas/inválidas, booleano falso, chave de opção, associação, valor nulo, ID não editável, Enter/blur sem gravação duplicada e Escape sem mutação. Um campo derivado que duplica o preço deve resultar em `25` depois de alterar `10` para `12,50`, com exatamente uma operação registada.

Também é necessário percorrer os mesmos casos na interface local com dados fictícios e reportar comandos executados, resultados observados e limitações.

## Restrições

- Reutilizar editores, parsing, validação e registo do formulário; não manter conversões numéricas paralelas.
- Validar a cópia candidata antes de mutar a linha.
- Não permitir que um gesto de edição abra também a ficha de linha nem que uma edição falhada altere o modelo.
