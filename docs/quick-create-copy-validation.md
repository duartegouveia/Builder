# Validação da criação rápida e cópia

## Resultado

`npm test` executa `node --test tests/` e passou com **2.229 testes aprovados, 0 falhas**.
`npm run build` também concluiu com sucesso.

## Reprodução local com dados fictícios

Os testes em `tests/quick-create-copy.test.js` conduzem os diálogos reais de criação e cópia em jsdom:

- Relação de 39 colunas: Novo Rápido mostra os campos obrigatórios/recomendados e permite alternar entre Mostrar todos e Mostrar menos.
- Sem sinalizações: a seleção inicial usa campos como `name` e `shortDescription`; colunas primitivas continuam disponíveis em Novo.
- Um campo obrigatório oculto bloqueia a inserção, expande o formulário e recebe foco. Limpar restaura `default_value` sem inserir linhas.
- Um código declarado único repetido marca o campo e bloqueia a criação.
- Gravar e Novo cria exatamente uma linha por clique e repõe os valores iniciais; A e B mantêm valores distintos.
- Cancelar fecha o diálogo sem criar uma linha.
- Cópias com `unique_in_relation` ou uma chave composta declarada pedem novos valores. A cópia recebe um ID novo; `StandardCode` continua igual quando o modelo não declara a sua unicidade.
- A leitura e gravação do esquema convertem `recomended` legado para `recommended`.

## Limites da verificação

Os passos de interação foram reproduzidos localmente com jsdom e dados fictícios, não num navegador gráfico. A captura do navegador confirmou que a aplicação inicializa, mas não abriu os diálogos de criação/cópia. A compatibilidade antiga foi testada com objetos de modelo, não com um ficheiro de relação legado completo.

Executar `node --test` sem especificar a pasta também tenta carregar testes de dependências em `.cache`, que falham por dependências opcionais ausentes. Para a suite do projeto, usar `npm test` ou `node --test tests/`.
