
RELATION BUILDER — Secções Adicionais (v1.2)

Secções 36–59 para anexar ao documento 01_Requisitos_RelationBuilder.docx


36. Sistema de Internacionalização (i18n)

36.1 Descrição

O Relation Builder suporta 6 idiomas: Português (pt, idioma por defeito), Inglês (en), Espanhol (es), Francês (fr), Italiano (it) e Alemão (de). O sistema de internacionalização é implementado no ficheiro `relation-translations.js` e contém mais de 850 chaves de tradução que cobrem todos os textos da interface.

36.2 Arquitetura

O objeto `RELATION_TRANSLATIONS` organiza todas as traduções por chave hierárquica (e.g., `relation.common.add`, `relation.filter.title`). Cada chave mapeia para um objeto com valores por idioma (`pt`, `en`, `es`, `fr`, `it`, `de`).

Duas funções globais são disponibilizadas:

`t(key)`: Retorna a tradução para a chave no idioma atual. Cadeia de fallback: idioma atual → en → pt → chave literal.

`tf(key, vars)`: Extensão de `t()` com suporte a substituição de placeholders `{variavel}` por valores do objeto `vars`.

36.3 Atualização do DOM

A função `applyTranslations()` realiza atualizações cirúrgicas no DOM utilizando atributos `data-i18n`. Elementos com este atributo têm o seu conteúdo textual atualizado sem reconstruir a árvore DOM, preservando event listeners e estado dos elementos.

36.4 Persistência e Eventos

O idioma selecionado é persistido em `localStorage` com a chave `relation_lang`. Quando o idioma é alterado, é disparado o evento `languageChanged`, que desencadeia a re-renderização dos separadores de vista, paginação e tabela.

36.5 Namespaces de Tradução

As chaves estão organizadas nos seguintes namespaces: `relation.common.*`, `relation.view.*`, `relation.pagination.*`, `relation.rowops.*`, `relation.toast.*`, `relation.colmenu.*`, `relation.dialog.*`, `relation.filter.*`, `relation.sort.*`, `relation.derive.*`, `relation.binning.*`, `relation.stats.*`, `relation.analysis.*`, `relation.pivot.*`, `relation.ai.*`, `relation.saved.*`, `relation.structure.*`, `relation.export.*`, `relation.import.*`, `relation.multiops.*`, `relation.confirm.*`, `relation.calendar.*`.

36.6 Justificação

O sistema de i18n garante que a aplicação é utilizável por falantes de 6 idiomas europeus sem necessidade de versões separadas. A cadeia de fallback assegura que nenhum texto fica em branco mesmo que uma tradução específica esteja ausente. A atualização cirúrgica do DOM via `data-i18n` é mais eficiente do que a reconstrução completa da interface.


37. Sistema de Atributos (att)

37.1 Descrição

As colunas de uma relação podem ser definidas como strings simples de tipo (e.g., `"string"`, `"int"`) ou como objetos complexos de atributo (att) com propriedades configuráveis que controlam o comportamento, apresentação e validação da coluna.

37.2 Propriedades do Objeto att

kind: Tipo base da coluna. Resolvido através da lista `KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE` que mapeia kinds complexos para tipos de renderização conhecidos.

name: Objeto i18n com o nome de apresentação da coluna em múltiplos idiomas (e.g., `{pt: "Nome", en: "Name"}`).

short_name: Nome abreviado para uso em espaços reduzidos (cabeçalhos de tabela estreitos).

attribute_kind: Array que especifica o tipo semântico da coluna (e.g., `['association']`, `['range']`, `['pointer']`, `['lookup']`, `['date']`).

visible: Booleano que controla se a coluna é visível na interface.

readonly: Booleano que impede a edição do valor da coluna.

new_fast: Booleano que indica se a coluna deve aparecer no formulário de criação rápida.

labels: Configuração de etiquetas decorativas para o campo.

validation: Regras de validação do valor da coluna.

37.3 Resolução de Kind

A lista `KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE` define os tipos de coluna reconhecidos pelo sistema para efeitos de renderização e comportamento. Quando um att contém `attribute_kind`, o sistema verifica se o primeiro elemento está nesta lista para determinar o tipo de input, formatação e validação a aplicar.

37.4 Justificação

O sistema de atributos permite definir colunas com semântica rica sem alterar o formato base da relação. A distinção entre tipo simples e objeto att garante compatibilidade retroativa com relações existentes enquanto suporta funcionalidades avançadas como associations, pointers, lookups e validação.


38. Tipos de Coluna Estendidos

38.1 Descrição

Para além dos tipos base (id, string, int, float, boolean, textarea, relation, date, datetime, time, select), o sistema suporta tipos de coluna estendidos com renderização, validação e comportamento específicos.

38.2 Tipos Estendidos Suportados

password: Input de texto com mascaramento de caracteres.

email: Input com validação de formato de e-mail e link `mailto:`.

tel: Input para números de telefone com link `tel:`.

url: Input com validação de URL e link clicável.

search: Input com funcionalidade de pesquisa.

color: Input nativo de seleção de cor HTML com pré-visualização visual.

radio: Grupo de botões de rádio para seleção exclusiva entre opções definidas.

file: Upload de ficheiros com suporte a drag & drop e galeria de imagens.

gps: Input para coordenadas GPS com visualização em mapa.

html: Input de texto com pré-visualização de conteúdo HTML renderizado.

button: Coluna que apresenta um botão de ação com diálogo associado.

qr_code: Renderização de código QR a partir de dados textuais com visualização em canvas.

tabsheet: Organização de colunas em separadores (tabs).

multi_select: Lista de valores selecionáveis (múltipla seleção).

multi_string: Lista de valores textuais.

multi_int: Lista de valores inteiros.

multi_float: Lista de valores decimais.

38.3 Justificação

Os tipos estendidos permitem que o Relation Builder represente dados com semântica específica sem necessidade de campos genéricos. Cada tipo inclui renderização otimizada (e.g., color picker para cores, mapa para GPS) e validação contextual, reduzindo erros de entrada de dados e melhorando a experiência do utilizador.


39. Atributo Association

39.1 Descrição

Colunas com `attribute_kind: ['association']` representam relações bidirecionais entre entidades. Cada associação é configurada como uma relação aninhada que gere as ligações entre a entidade atual e entidades relacionadas.

39.2 Configuração

A função `configureAssociationRelation(assocRelation, att)` analisa os counterparts (contrapartes) definidos no atributo para configurar a relação aninhada. As colunas geradas automaticamente incluem:

entity: Identificador da entidade relacionada.

foreign_key: Chave estrangeira que referencia o registo na entidade alvo.

counterpart_attribute: Coluna adicionada automaticamente quando múltiplos counterparts referenciam diferentes atributos da mesma entidade.

39.3 Regras de Visibilidade

Quando existe apenas um counterpart, a coluna `entity` é ocultada por ser redundante.

O array `counterpart_visible_columns` ao nível do att especifica quais colunas devem ser visíveis na relação aninhada. Quando definido, apenas essas colunas são apresentadas.

Sem `counterpart_visible_columns`, a visibilidade por defeito inclui: `entity` (se múltiplos counterparts), `counterpart_attribute` (se existem entidades duplicadas) e `foreign_key`.

39.4 Seleção em Registos Novos

Para registos ainda não guardados, a seleção de associações utiliza `openSelectOneDialog` com callback, permitindo a escolha de entidades relacionadas antes da persistência do registo.

39.5 Justificação

O atributo association permite modelar relações muitos-para-muitos entre entidades de forma nativa, sem necessidade de tabelas de junção manuais. A configuração automática de colunas e visibilidade reduz a complexidade de setup para o utilizador.


40. Atributo Range

40.1 Descrição

Colunas com `attribute_kind: ['range']` apresentam controlos de slider interativos para valores numéricos limitados. O slider permite a seleção visual de valores dentro de limites configurados.

40.2 Configuração

Os parâmetros de configuração incluem: valor mínimo (min), valor máximo (max) e incremento (step). O controlo apresenta o valor atual e permite ajuste via arrastar ou clique.

40.3 Justificação

O atributo range é ideal para campos numéricos com limites conhecidos (e.g., percentagens, classificações 1-10), oferecendo uma interface mais intuitiva do que inputs numéricos genéricos.


41. Atributo Pointer

41.1 Descrição

Colunas com `attribute_kind: ['pointer']` gerem referências unidirecionais a entidades. Diferentemente das associations (bidirecionais), os pointers são ligações simples de uma entidade para outra.

41.2 Comportamento em Pivot/Análise

Nas vistas Pivot e Análise, colunas pointer são tratadas como categóricas, permitindo o seu uso como dimensões de agrupamento e em tabelas de contingência.

41.3 Justificação

O pointer complementa a association para cenários onde a relação é unidirecional (e.g., "responsável por", "criado por"). O tratamento como categórica em análise permite explorar distribuições por entidade referenciada.


42. Atributo Date Multi-Calendário

42.1 Descrição

Colunas com `attribute_kind: ['date']` suportam input de datas com múltiplos sistemas de calendário. A configuração inclui três propriedades: `calendar` (tipo de calendário), `min_unit` (unidade mínima) e `max_unit` (unidade máxima).

42.2 Calendários Suportados

O sistema suporta 7 tipos de calendário:

Gregorian: Calendário gregoriano standard com inputs nativos HTML.

Gregorian Swatch Beats: Calendário gregoriano com tempo em Swatch Internet Time (.beats).

Chinese: Calendário chinês tradicional com conversão para equivalente gregoriano.

Japanese: Calendário japonês com eras imperiais.

Hijri: Calendário islâmico lunar.

Rumi: Calendário fiscal otomano/Rumi.

French Republican: Calendário republicano francês.

42.3 Renderização

Para o calendário gregoriano standard, são utilizados inputs nativos HTML (`<input type="date">`). Para todos os outros calendários, são renderizados inputs compostos com campos separados para cada componente da data, cálculo automático do dia da semana e apresentação do equivalente gregoriano.

42.4 Justificação

O suporte multi-calendário é essencial para aplicações que necessitam de trabalhar com datas históricas ou em contextos culturais onde calendários não-gregorianos são prevalentes. A apresentação do equivalente gregoriano facilita a referência cruzada.


43. Vista de Cartões Enriquecida

43.1 Descrição

A vista de cartões estende a renderização básica de campos com visualizações enriquecidas para tipos de coluna especiais.

43.2 Renderizações Específicas

GPS: Coordenadas clicáveis com links para OpenStreetMap, permitindo visualização da localização num mapa externo.

HTML: Snippet de pré-visualização do conteúdo HTML com possibilidade de abrir um diálogo com o conteúdo completamente renderizado.

Button: Botão de ação que abre um diálogo associado à operação definida.

QR Code: Padrão visual do código QR renderizado em canvas HTML5 com o texto dos dados apresentado abaixo.

File: Galeria de imagens para ficheiros de imagem com pré-visualização em miniatura.

43.3 Justificação

A renderização enriquecida transforma a vista de cartões de uma simples apresentação de texto para uma interface interativa que apresenta cada tipo de dados na sua forma visual mais natural, melhorando significativamente a usabilidade.


44. Suporte de Kinds Complexos em Pivot/Análise

44.1 Descrição

As funções `getCategoricalOrNumericColumns`, `matrixToNumeric` e `calculateMatrix` foram estendidas para suportar kinds complexos para além dos tipos numéricos e textuais básicos.

44.2 Mapeamentos

number/range: Tratados como numéricos (valores diretos).

relation: Contagem de itens na sub-relação (numérico).

file: Contagem de ficheiros (numérico).

multi_select, multi_string, multi_int, multi_float: Contagem de valores no array (numérico).

boolean: Conversão para 0 (falso) / 1 (verdadeiro).

pointer: Tratado como categórico (valor da referência).

44.3 Justificação

Sem esta extensão, colunas com kinds complexos seriam ignoradas nas análises estatísticas. A conversão para métricas numéricas significativas (contagens, 0/1) permite que estas colunas participem em correlações, PCA, clustering e outras análises multivariadas.


45. Registo Global de Entidades

45.1 Descrição

O objeto global `all_entities` é populado na inicialização da página com todas as constantes JSON de demonstração disponíveis. Cada entrada representa uma entidade com os seus registos e metadados.

45.2 Utilizações

Resolução de associations: Determinar labels de entidades referenciadas em colunas association.

Display de pointers: Apresentar o nome/label da entidade referenciada em vez do ID interno.

Entity lookups: Pesquisa de registos em entidades externas para preenchimento de colunas lookup.

45.3 Justificação

O registo centralizado de entidades elimina a necessidade de carregar dados de entidades ad-hoc em cada ponto de utilização. Garante consistência nas resoluções de referências e simplifica a implementação de funcionalidades que cruzam múltiplas entidades.


46. Vista de Estrutura

46.1 Descrição

A vista de Estrutura apresenta todas as colunas da relação como uma meta-tabela editável, permitindo a configuração detalhada da estrutura de dados sem editar JSON diretamente.

46.2 Colunas da Meta-Tabela

order: Posição ordinal da coluna.

name: Nome técnico da coluna.

kind: Tipo da coluna (com suporte a conversão entre tipos).

display name: Nome de apresentação (i18n).

short name: Nome abreviado.

multiple: Indicador de campo multi-valor.

46.3 Painel de Opções da Relação

O painel de Relation Options utiliza um sistema de aplicação diferida (deferred apply). As alterações são acumuladas como pending changes, apresentadas visualmente, e só são aplicadas ao clicar no botão Apply. O botão Cancel descarta as alterações pendentes.

Os títulos de secção incluem checkboxes de três estados (tri-state) para ativação/desativação em bloco das opções dessa secção.

46.4 Re-inicialização

A função `reinitRelationFromStructure(st)` é invocada quando qualquer alteração estrutural é aplicada (guardar detalhes de coluna, edição inline de linha ou aplicar Relation Options). Esta função re-inicializa completamente a instância da relação no mesmo container e retorna à vista de Estrutura.

46.5 Justificação

A vista de Estrutura permite que utilizadores modifiquem a estrutura de dados de forma visual e segura, com feedback imediato e a possibilidade de reverter alterações antes de aplicar. O sistema de deferred apply previne alterações acidentais.


47. Pesquisa Avançada (Advanced Search)

47.1 Descrição

A Pesquisa Avançada é um query builder de estilo álgebra relacional acessível a partir do menu de contexto da coluna. Permite construir consultas complexas através de uma interface visual de pipeline.

47.2 Arquitetura de Pipeline

A consulta é construída como uma sequência de operações encadeadas:

Filtros: Condições sobre valores de colunas com operadores de comparação.

Operações de conjuntos: União (union), interseção (intersection) e diferença (difference) entre conjuntos de resultados.

Operações de junção: Inner join, left join, right join, full join e cross join entre relações.

Group by com agregações: Agrupamento por uma ou mais colunas com funções de agregação: count, sum, avg, min, max, entre outras.

47.3 Justificação

A Pesquisa Avançada traz capacidades de álgebra relacional completa para a interface do utilizador, permitindo consultas que normalmente requerem SQL ou linguagens de query especializadas. A interface visual de pipeline torna estas operações acessíveis a utilizadores sem conhecimento de linguagens de consulta.


48. Restrições de Cardinalidade

48.1 Descrição

As propriedades `cardinality_min` e `cardinality_max` em `rel_options` ou `options` permitem definir limites no número de linhas de uma relação.

48.2 Comportamento

cardinality_min: Impede a remoção de linhas quando o número de registos atingiria um valor inferior ao mínimo definido.

cardinality_max: Impede a adição de novas linhas quando o número de registos atingiria um valor superior ao máximo definido.

Ambos os limites são verificados antes de operações de adição e remoção de linhas, com feedback ao utilizador quando a operação é bloqueada.

48.3 Justificação

As restrições de cardinalidade são essenciais para relações que representam estruturas com limites inerentes (e.g., uma relação de "membros de equipa" com máximo de 5, ou um formulário que requer pelo menos 1 entrada).


49. Tema Light/Dark

49.1 Descrição

O sistema suporta dois temas visuais: claro (light, por defeito) e escuro (dark). A alternância é controlada por um botão toggle (☀️/🌙) posicionado junto ao seletor de fuso horário.

49.2 Implementação

O tema ativo é definido pelo atributo `data-theme="dark"` no elemento `<html>`. As variáveis CSS no seletor `:root` definem os valores para o modo claro; o seletor `[data-theme="dark"]` define overrides para o modo escuro.

A paleta escura é inspirada no tema Catppuccin, com cores suaves de alto contraste otimizadas para leitura prolongada.

49.3 Prevenção de FOUC

Um script inline no `<head>` da página lê o tema guardado em `localStorage` e aplica o atributo `data-theme` antes do rendering do DOM, prevenindo o Flash of Unstyled Content (FOUC) na transição de tema.

49.4 Persistência

O tema selecionado é persistido em `localStorage` com a chave `relation_theme`.

49.5 Justificação

O suporte a tema escuro é uma funcionalidade essencial para aplicações modernas, reduzindo a fadiga visual em ambientes com pouca luz e respeitando as preferências do utilizador. A prevenção de FOUC garante uma experiência visual consistente desde o primeiro instante de carregamento.


50. Seletor de Fuso Horário

50.1 Descrição

Um seletor de fuso horário UTC é apresentado junto ao seletor de idioma, permitindo ao utilizador definir o fuso horário para apresentação e interpretação de datas e horas.

50.2 Comportamento

Na primeira utilização, o sistema deteta automaticamente o fuso horário do navegador. O valor selecionado é disponibilizado globalmente como `window.currentUserUTC`.

50.3 Persistência

O fuso horário é persistido em `localStorage` com a chave `relation_utc`.

50.4 Justificação

O seletor de fuso horário é importante para utilizadores que trabalham com dados de múltiplas regiões geográficas, garantindo que as datas e horas são interpretadas corretamente independentemente da localização do utilizador.


51. Título da Relação

51.1 Descrição

As relações suportam uma propriedade `.title` como objeto i18n (e.g., `{pt: "Inventário", en: "Inventory"}`). O título é renderizado como cabeçalho H2 acima da instância principal da relação.

51.2 Fallback

Se a propriedade `.title` não estiver definida, o sistema utiliza a propriedade `.name` da relação como fallback para o título.

51.3 Justificação

O título i18n permite identificar claramente cada relação na interface com texto traduzido, melhorando a orientação do utilizador quando múltiplas relações estão presentes na página.


52. AI Multi-Provider e Comparação de Modelos

52.1 Descrição

O sistema de IA suporta múltiplos providers de modelos de linguagem, com routing inteligente entre OpenAI (acesso direto) e OpenRouter (acesso a providers terceiros).

52.2 Providers Suportados

OpenAI (direto): Modelos GPT-4.1 Mini, GPT-4.1 Nano, GPT-4.1.

OpenRouter: Anthropic (Claude Sonnet 4, Claude 3.5 Haiku), Google (Gemini 2.5 Flash, Gemini 2.5 Pro), Meta (Llama 4 Maverick, Llama 3.3 70B), DeepSeek (V3, R1), Mistral (Medium 3, Small 3.1), Qwen (Qwen3 235B).

52.3 Gestão de Modelos

A lista de modelos é obtida dinamicamente via endpoint `/api/ai/models` com cache de 1 hora no servidor. O seletor de modelos no frontend utiliza `<optgroup>` para agrupar por empresa e persiste a seleção em `localStorage`.

52.4 Comparação de Modelos

O badge ℹ na vista de IA inclui uma secção de comparação dinâmica que invoca `/api/ai/compare-models` para gerar uma tabela comparativa de todos os modelos disponíveis (data de lançamento, pontos fortes, pontos fracos, nível de custo). Esta funcionalidade utiliza um endpoint separado de `/api/ai/analyze` e não adiciona entradas ao histórico de IA. Os resultados são cached por idioma e limpos quando o idioma é alterado via evento `languageChanged`.

52.5 Justificação

O suporte multi-provider garante que o utilizador pode escolher o modelo mais adequado para cada tarefa de análise, equilibrando custo, velocidade e qualidade. A comparação dinâmica de modelos informa esta escolha sem necessidade de pesquisa externa.


53. Dependências de Colunas

53.1 Descrição

O mapa `columnDependencies` regista as relações de dependência entre colunas (source → dependent). Quando uma coluna fonte é alterada num formulário de edição ou criação, as colunas dependentes (tipicamente colunas lookup) são automaticamente recalculadas.

53.2 Construção

O mapa é construído na inicialização da relação e reconstruído quando a estrutura de colunas é alterada (e.g., adição/remoção de colunas lookup).

53.3 Justificação

As dependências de colunas eliminam a necessidade de recalcular manualmente campos derivados quando os campos fonte são alterados. O recálculo automático garante consistência dos dados em tempo real durante a edição.


54. Componente Multi-Input

54.1 Descrição

A função `buildMultiInput` renderiza um componente reutilizável para edição de listas de valores do mesmo tipo. É utilizado para colunas multi_select, multi_string, multi_int e multi_float.

54.2 Funcionalidades

Apresentação como lista de inputs com botões de adicionar e remover.

Cada input respeita o tipo base (text, number, select) da coluna.

Suporte para reordenação de valores.

54.3 Justificação

O componente multi-input fornece uma interface consistente para todos os tipos multi-valor, evitando a duplicação de lógica de edição de listas em diferentes pontos do código.


55. Hierarquia como Association

55.1 Descrição

A coluna de hierarquia de uma relação pode ser definida como association (auto-referencial) em vez de um inteiro simples. Isto permite a seleção do pai hierárquico através do diálogo Select One em vez de input manual de ID.

55.2 Resolução do Parent ID

A função `getHierarchyParentId(st, item)` extrai o ID do pai a partir de objetos association ou valores simples, abstraindo o formato de armazenamento subjacente.

55.3 Justificação

A utilização de associations para hierarquias melhora significativamente a usabilidade, substituindo o input manual de IDs (propenso a erros) por uma seleção visual assistida. A função de abstração garante que o código de hierarquia funciona independentemente do formato de armazenamento.


56. Editor de Opções Select/Radio

56.1 Descrição

Na vista de Estrutura, as colunas do tipo select e radio incluem um editor de opções integrado. As opções são armazenadas como estrutura chave → array de `{key: i18n}`, com editores i18n inline para cada item.

56.2 Funcionalidades

Adição de novas opções com chave e labels i18n.

Remoção de opções existentes.

Reordenação de opções via interface visual.

Edição inline dos labels em todos os idiomas suportados.

56.3 Justificação

O editor de opções integrado elimina a necessidade de editar JSON manualmente para configurar as opções de colunas select e radio. A edição i18n inline garante que as labels são traduzidas durante a configuração, não como passo posterior.


57. Atributo File

57.1 Descrição

Colunas com tipo `file` suportam upload de ficheiros com interface de drag & drop. Os metadados dos ficheiros são armazenados como objetos JSON.

57.2 Funcionalidades

Upload via clique ou drag & drop sobre a zona de upload.

Pré-visualização de imagens em miniatura.

Galeria de imagens na vista de Cartões.

Armazenamento de metadados: nome, tipo MIME, tamanho.

57.3 Justificação

O atributo file permite que relações incluam ficheiros como parte dos seus dados, uma necessidade comum em sistemas de gestão de informação. A galeria de imagens na vista de cartões oferece uma visualização natural para coleções de ficheiros visuais.


58. [PLANEADO] Accordion Select Options

58.1 Descrição

Funcionalidade planeada para enriquecer colunas select e association com secções de opções suplementares organizadas em accordion: Fixed (fixas/mais úteis), Recently Used (usadas recentemente), Most Used (mais usadas) e All (todas).

58.2 Estrutura de Dados

Para uma coluna `xpto`, o objeto `options` pode conter:

`xpto`: Opções principais (chave → label ou chave → array i18n).

`xpto_fixed`: `{ "username1": ["key1", "key2"], "all": ["key3"] }` — opções fixas explícitas por utilizador ou fallback global.

`xpto_recently_used`: `{ "username1": ["key1", "key2", ...] }` — lista automática por utilizador, máximo 5.

`xpto_most_used`: `["key1", "key2", ...]` — calculado automaticamente, máximo 5.

58.3 Regras de Apresentação

| Secção | Máximo | Visível em select | Visível em association |
|---|---|---|---|
| Fixed | Sem limite | Configurada e chaves existem | Configurada e chaves existem |
| Recently Used | 5 | Opções > 10 | Sempre (se tem itens) |
| Most Used | 5 | Opções > 10 E linhas ≥ 20 | Se tem dados |
| All | Todas | Sempre (apenas select) | Nunca |

Excluídos: radio (não se espera >10 opções), tabsheet (usa opções de forma diferente).

58.4 Atualização Automática

As listas de Recently Used e Most Used são atualizadas automaticamente quando linhas são guardadas (criação ou edição). O Most Used é recalculado com base na frequência de valores nos items da relação.

58.5 Justificação

Para colunas select com muitas opções (>10), o accordion reduz o tempo de seleção apresentando primeiro as opções mais relevantes. A personalização por utilizador (fixed e recently used) adapta a interface ao padrão de uso individual.


59. [PLANEADO] Color Kind Enhancements

59.1 Descrição

Funcionalidade planeada para enriquecer o input de cor com dois seletores adicionais: uma paleta de cores reutilizando as paletas existentes (COLOR_PALETTES) e um diálogo de cores nomeadas com as 140 cores CSS organizadas em 7 painéis com visualização PCA scatter.

59.2 Interface de Edição

Cada campo de cor no formulário de edição apresenta três controlos:

Input nativo HTML: `<input type="color">` standard para seleção livre.

Botão Paleta (🎨): Abre diálogo de paleta com swatches organizados, reutilizando o layout existente de `showDataBarColorDialog` e a constante `COLOR_PALETTES` com display de contraste WCAG.

Botão Cores Nomeadas (📛): Abre diálogo de cores nomeadas com seletor de painel e scatter plot PCA.

59.3 Diálogo de Cores Nomeadas

Seletor de painéis: Botões de rádio horizontais para os 7 painéis (Vermelhos, Amarelo-Laranja-Castanho, Azuis-Verdes claros, Verdes, Azuis escuros, Roxo-Violeta, Cinzas).

Scatter plot: Área ~500×400px com posicionamento absoluto de pontos coloridos (20px) usando coordenadas PCA (x, y normalizadas 0–100). Labels com nomes das cores posicionados usando offsets (lx, ly) para evitar sobreposição.

Toggle de fundo: Dois painéis clicáveis (⬜ branco, ⬛ preto) para alternar o fundo da área de scatter, facilitando a visualização de cores claras ou escuras.

Interação: Clique num ponto seleciona a cor. Hover apresenta tooltip com nome completo e código hex.

59.4 Dados das Cores Nomeadas

A constante `NAMED_COLORS_RELATION` contém as 140 cores CSS nomeadas como uma relação válida com colunas: id, hex, name (i18n em 6 idiomas), panel, x, y, lx, ly. As coordenadas PCA são calculadas por painel (redução RGB→2D normalizada 0–100).

59.5 Justificação

A paleta de cores e o diálogo de cores nomeadas complementam o input nativo HTML com métodos de seleção mais intuitivos. A organização por painéis temáticos e a visualização PCA scatter permitem ao utilizador descobrir e comparar cores visualmente, enquanto os nomes i18n facilitam a comunicação sobre cores em equipas multilingues.
