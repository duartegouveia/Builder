# Colagem focada e transacional na Folha de Cálculo

## Objetivo

Impedir que os atalhos de cópia e colagem da Folha de Cálculo intercetem conteúdo de campos e formulários. A colagem tabulada deve validar o bloco inteiro antes de alterar a relação, preservar tipos e oferecer uma única ação para desfazer.

## Desenho

Os handlers de clipboard só atuam quando a Folha de Cálculo está ativa, o foco pertence à grelha da instância que mantém a seleção e o evento ainda não foi tratado. Inputs, textareas, selects, elementos contenteditable, diálogos, relações aninhadas e eventos cancelados pelo browser mantêm a colagem nativa. Os listeners são ligados uma vez por montagem e removidos quando a grelha deixa de existir ou de estar montada.

A grelha continua focável. A cópia serializa a seleção da instância ativa. A colagem interpreta o texto tabulado como um rascunho e resolve cada destino pela identidade estável da linha e pela chave da coluna visível, não apenas por índices de posição.

## Validação e aplicação

Antes de gravar, validar todos os destinos: limites da grelha, identidade da linha, ID, permissões, atributos read-only ou derivados, associação resolvida e conversão tipada fornecida pela edição inline. Erros são apresentados com coordenadas da folha; qualquer erro bloqueia todo o bloco sem mutações.

Um bloco válido é aplicado de uma vez, invalida cálculos dependentes, cria um único registo de operação e oferece uma ação de desfazer que restaura todos os valores originais do bloco.

## Verificação

Os testes devem garantir que colar `=G1*2` na barra mantém o texto até Enter; colar `12,5` num formulário altera só esse formulário; pesquisa e relação aninhada mantêm a colagem nativa; um bloco 2×2 com ID protegido não altera célula alguma; e abrir a folha cinco vezes não multiplica handlers. A interface local usa dados fictícios e reporta os passos, comandos, resultados e o que ficou por testar.

## Restrições

- Usar o conversor tipado da edição inline; não voltar a inferir valores a partir do texto.
- Não interceptar operações de clipboard fora da grelha focada nem de outra instância.
- Não aplicar parcialmente blocos inválidos.
- A operação em lote precisa de uma única reversão que restaure o estado anterior completo.
