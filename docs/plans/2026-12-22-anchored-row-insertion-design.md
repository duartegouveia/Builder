# Inserção de registos entre linhas

## Objetivo

Permitir inserir um novo registo acima ou abaixo de uma linha da Folha de Cálculo e da tabela, usando o fluxo de criação existente. A posição deve persistir no modelo e manter-se coerente com a ordem manual, ordenação, filtros, hierarquia e desfazer.

## Criação ancorada

O menu de linha e a Folha de Cálculo oferecem «Inserir acima» e «Inserir abaixo». A ação passa `anchorId` e `side` ao fluxo Novo; a âncora é resolvida novamente no momento de guardar. O novo registo recebe identidade própria, valores por omissão e, em hierarquia, o pai do contexto. Nunca se copia o registo âncora nem se cria uma linha apenas no DOM.

Se a âncora desaparecer enquanto o formulário está aberto, conservar o rascunho e pedir uma nova posição. Se um filtro esconder a âncora, explicar a situação e oferecer mostrá-la, sem remover filtros sem aviso.

## Ordem

A ordem manual é mantida por identidade estável de registo. Reutiliza-se o atributo de ordem configurado quando existir; sem ele, a sequência de IDs pertence às opções do modelo e começa pela ordem atual. A sequência suporta IDs temporários e um desempate estável; um ID nunca serve como posição.

Com ordenação por valor ativa, a interface permite passar à ordem manual para inserir naquela posição ou criar mantendo a ordenação ativa. Ao guardar, inserir a nova identidade na posição escolhida e atualizar cálculos. Desfazer retira apenas essa identidade e restaura a ordem anterior.

## Integração e verificação

A criação reutiliza validação, defaults, auditoria e sincronização do fluxo Novo. Os testes devem cobrir A,B,C → A,B,X,C, preço 15 e cálculo dependente 30, ordenação por preço seguida do regresso à ordem manual, inserções nas extremidades, cancelamento e âncora removida. A interface local deve verificar o mesmo com dados fictícios e reportar comandos, resultados e limitações.

## Restrições

- Não inserir por índice transitório nem criar uma linha exclusivamente no DOM.
- Não alterar os filtros sem informar a pessoa.
- Não duplicar o registo âncora ou o seu ID.
- Reutilizar o fluxo de Novo para validação e criação; a ação de desfazer só remove o registo criado e restaura a ordem.
