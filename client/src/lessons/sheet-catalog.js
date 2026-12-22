// Stable IDs: never derive a lesson or action ID from its display order.
const text = (s) => {
  const [pt, en, es, fr, it, de] = s.split('|');
  return { pt, en, es, fr, it, de };
};
function ref(...ids) {
  return {
    pot: 'relation',
    guid: '',
    name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: { editable: false },
    items: ids.map((id, i) => [String(-1 - i), 'interface_class', String(id)]),
  };
}
const cell = (id, col) => `[data-product="${id}"] td[data-col="${col}"]`;
const mark = (id) => `[data-product="${id}"] .row-select-checkbox`;
const price = '.relation-th-sortable[data-col="2"]';
const next = '.btn-next';
const formula = '[data-testid="input-ss-formula"]';
const course = text(
  'Folha de Cálculo · treino local|Spreadsheet · local practice|Hoja de cálculo · práctica local|Tableur · exercice local|Foglio di calcolo · pratica locale|Tabellenkalkulation · lokale Übungen',
);
export const sheetLessons = [['60', course, '0', ref(1), ref(), 5, 0, course]];
export const sheetActions = [];
export const sheetStepMeta = new Map();
function lesson(id, title, steps) {
  const label = text(title);
  sheetLessons[0][4] = ref(...sheetLessons.slice(1).map((r) => r[0]), id);
  sheetLessons.push([String(id), label, '0', ref(60), ref(), id - 60, 5, steps[0][2]]);
  steps.forEach(([key, result, context, target, targets, on = 'click', keys, meta], i) => {
    const milestone = { result, target, match: 'closest', on: Array.isArray(on) ? on : [on] };
    if (keys) milestone.key = keys;
    const demo = { repeatable: true, steps: targets.map((target) => ({ target, click: true })) };
    sheetActions.push([String(key), ref(id), context, { v: 1, milestone, demo }, i + 1]);
    if (meta) sheetStepMeta.set(String(key), meta);
  });
}

lesson(
  61,
  '1 · Teclado e texto|1 · Keyboard and text|1 · Teclado y texto|1 · Clavier et texte|1 · Tastiera e testo|1 · Tastatur und Text',
  [
    [
      -301,
      'price',
      text(
        'Selecione Preço de A. Prima F2, escreva 12,50 e confirme com Enter (neste treino a vírgula separa decimais; em Produtos valem as Preferências do navegador).|Select A’s Preço. Press F2, type 12,50 and press Enter (this training uses comma for decimals; Products uses your browser Preferences).|En Preço de A, pulsa F2, escribe 12,50 y pulsa Enter (en este entrenamiento la coma separa decimales; en Productos rigen las Preferencias del navegador).|Dans Preço de A, tapez F2, 12,50 puis Entrée (cet entraînement utilise la virgule pour les décimales ; Produits utilise les Préférences du navigateur).|In Preço di A premi F2, digita 12,50 e premi Invio (in questo esercizio la virgola separa i decimali; in Prodotti valgono le Preferenze del browser).|Bei A in Preço F2 drücken, 12,50 eingeben und Enter drücken (in dieser Übung trennt das Komma Dezimalstellen; in Produkte gelten die Browser-Einstellungen).',
      ),
      '.ss-inline-editor',
      [cell(1, 2)],
      'keydown',
      ['Enter', 'Tab'],
    ],
    [
      -302,
      'code',
      text(
        'Em Código de A, use F2 e Enter para guardar 0012 como texto.|Use F2 and Enter to save 0012 as text in A’s Código.|En Código de A, guarda 0012 como texto con F2 y Enter.|Enregistrez 0012 en texte dans Código de A avec F2 et Entrée.|Salva 0012 come testo in Código di A con F2 e Invio.|In Código von A mit F2 und Enter 0012 als Text speichern.',
      ),
      '.ss-inline-editor',
      [cell(1, 5)],
      'keydown',
      ['Enter', 'Tab'],
    ],
  ],
);
lesson(
  62,
  '2 · Ordem manual|2 · Manual order|2 · Orden manual|2 · Ordre manuel|2 · Ordine manuale|2 · Manuelle Reihenfolge',
  [
    [
      -303,
      'insert',
      text(
        'Selecione B, use +↓ e guarde Produto X com Preço 15 entre B e C.|Select B, use +↓ and save Produto X with Preço 15 between B and C.|Selecciona B, usa +↓ y guarda Produto X con Preço 15 entre B y C.|Sélectionnez B, puis +↓ et enregistrez Produto X avec Preço 15 entre B et C.|Seleziona B, usa +↓ e salva Produto X con Preço 15 tra B e C.|B wählen, mit +↓ Produto X mit Preço 15 zwischen B und C speichern.',
      ),
      '.save-record',
      [cell(2, 1), '[data-testid="button-ss-insert-below"]'],
    ],
    [
      -304,
      'sort',
      text(
        'Clique em Preço para ordenar por valor crescente.|Click Preço to sort ascending.|Pulsa Preço para ordenar de menor a mayor.|Cliquez sur Preço pour trier par ordre croissant.|Premi Preço per ordinare in senso crescente.|Für aufsteigende Sortierung Preço anklicken.',
      ),
      '.relation-th-sortable',
      [price],
    ],
    [
      -305,
      'manual',
      text(
        'Clique mais duas vezes em Preço até retirar a ordenação. X volta para depois de B.|Click Preço twice more to clear sorting. X follows B again.|Pulsa Preço dos veces más para volver al orden manual.|Cliquez encore deux fois sur Preço pour revenir à l’ordre manuel.|Premi ancora due volte Preço per tornare all’ordine manuale.|Zweimal weiter auf Preço klicken, bis X wieder hinter B steht.',
      ),
      '.relation-th-sortable',
      [price, price],
    ],
    [
      -306,
      'undo',
      text(
        'Clique numa célula e prima Ctrl+Z para anular a criação de X.|Click a cell and press Ctrl+Z to undo creating X.|Pulsa una celda y Ctrl+Z para deshacer la creación de X.|Cliquez dans une cellule puis Ctrl+Z pour annuler la création de X.|Clicca su una cella e premi Ctrl+Z per annullare la creazione di X.|Eine Zelle anklicken und X mit Strg+Z rückgängig machen.',
      ),
      '.spreadsheet-table-container',
      [cell(2, 1)],
      'keydown',
      ['z', 'Z'],
    ],
  ],
);
lesson(
  63,
  '3 · Fórmula e exceção|3 · Formula and override|3 · Fórmula y excepción|3 · Formule et exception|3 · Formula ed eccezione|3 · Formel und Ausnahme',
  [
    [
      -307,
      'double',
      text(
        'Use ƒ +. Nome e título: Dobro. Fórmula: =C1*2. Crie o campo e confirme 25 para A.|Use ƒ +. Name and title: Dobro. Formula: =C1*2. Check A gives 25.|Usa ƒ +. Nombre y título: Dobro. Fórmula: =C1*2. A debe dar 25.|Avec ƒ +, nom et titre Dobro, formule =C1*2. Vérifiez 25 pour A.|Usa ƒ +. Nome e titolo: Dobro. Formula: =C1*2. Verifica 25 per A.|Mit ƒ + Name und Titel Dobro, Formel =C1*2 anlegen. A ergibt 25.',
      ),
      '.ss-calc-confirm',
      ['[data-testid="button-ss-add-formula"]'],
    ],
    [
      -308,
      'override',
      text(
        'Em Dobro de B escolha «Só este registo», escreva =60 na barra e prima Enter.|In B’s Dobro choose this record only, type =60 in the bar and press Enter.|En Dobro de B elige solo este registro, escribe =60 y pulsa Enter.|Dans Dobro de B, choisissez cet enregistrement seul, tapez =60 puis Entrée.|In Dobro di B scegli solo questo record, digita =60 e premi Invio.|Für B in Dobro nur diesen Datensatz wählen, =60 eingeben und Enter drücken.',
      ),
      formula,
      [cell(2, 6), formula],
      'keydown',
      ['Enter'],
    ],
  ],
);
lesson(
  64,
  '4 · Edição em duas páginas|4 · Edit across pages|4 · Edición entre páginas|4 · Modifier sur deux pages|4 · Modifica su due pagine|4 · Seitenübergreifend bearbeiten',
  [
    [
      -309,
      'first',
      text(
        'Marque apenas A na primeira página.|Check only A on page one.|Marca solo A en la primera página.|Cochez uniquement A sur la première page.|Seleziona solo A nella prima pagina.|Nur A auf Seite eins markieren.',
      ),
      '.row-select-checkbox',
      [mark(1)],
      'change',
    ],
    [
      -310,
      'page',
      text(
        'Avance com › sem perder a marca de A.|Go forward with › keeping A checked.|Avanza con › sin perder A.|Avancez avec › en gardant A.|Avanza con › mantenendo A.|Mit › weiter, A bleibt markiert.',
      ),
      next,
      [next],
    ],
    [
      -311,
      'both',
      text(
        'Marque F na segunda página. A deve continuar marcado.|Check F on page two, keeping A checked.|Marca F en la segunda página sin perder A.|Cochez F en page deux en gardant A.|Seleziona F a pagina due mantenendo A.|Auf Seite zwei F zusätzlich zu A markieren.',
      ),
      '.row-select-checkbox',
      [mark(6)],
      'change',
    ],
    [
      -312,
      'parallel',
      text(
        'Em Edição paralela, guarde preços diferentes: A = 11 e F = 61.|In parallel edit save different prices: A = 11, F = 61.|En edición paralela guarda precios distintos: A = 11 y F = 61.|En édition parallèle, enregistrez A = 11 et F = 61 pour Preço.|In modifica parallela salva prezzi diversi: A = 11 e F = 61.|Parallel bearbeiten: Preise A = 11 und F = 61 speichern.',
      ),
      '.mp-save-all,.ge-save-all',
      ['#parallel'],
    ],
    [
      -313,
      'common',
      text(
        'Em Alteração comum, defina apenas Taxa = 13 para ambos.|In common edit set only Taxa = 13 for both.|En cambio común define solo Taxa = 13 para ambos.|En modification commune, définissez seulement Taxa = 13 pour les deux.|Nella modifica comune imposta solo Taxa = 13 per entrambi.|Gemeinsam bearbeiten: nur Taxa für beide auf 13 setzen.',
      ),
      '.mp-save-all,.ge-save-all',
      ['#common'],
    ],
  ],
);
lesson(
  65,
  '5 · Remover sem perder dados|5 · Scoped removal|5 · Eliminación filtrada|5 · Suppression filtrée|5 · Rimozione filtrata|5 · Gefiltertes Löschen',
  [
    [
      -314,
      'search',
      text(
        'Pesquise USD. Só C e D devem aparecer.|Search USD. Only C and D should appear.|Busca USD. Solo deben aparecer C y D.|Recherchez USD. Seuls C et D doivent apparaître.|Cerca USD. Devono apparire solo C e D.|USD suchen. Nur C und D sollen erscheinen.',
      ),
      '.quick-search-input',
      ['[data-testid="input-quick-search"]'],
      'input',
    ],
    [
      -315,
      'select',
      text(
        'Marque apenas C nos resultados.|Check only C in the results.|Marca solo C en los resultados.|Cochez uniquement C dans les résultats.|Seleziona solo C nei risultati.|Nur C in den Ergebnissen markieren.',
      ),
      '.row-select-checkbox',
      [mark(3)],
      'change',
    ],
    [
      -316,
      'predict',
      text(
        'Quem desaparece ao remover os não marcados? Escolha a previsão.|Who disappears when unchecked rows are removed? Predict.|¿Quién desaparece al eliminar los no marcados? Elige.|Qui disparaît si on retire les lignes non cochées ? Choisissez.|Chi scompare rimuovendo i non selezionati? Scegli.|Wer verschwindet beim Entfernen nicht markierter Zeilen? Auswählen.',
      ),
      '#predict',
      ['#predict'],
      'change',
    ],
    [
      -317,
      'remove',
      text(
        'Remova os não marcados e confirme. Só D deve desaparecer; fora da pesquisa nada muda.|Remove unchecked and confirm. Only D disappears; other rows are safe.|Elimina los no marcados y confirma. Solo desaparece D.|Retirez les non cochés et confirmez. Seul D disparaît.|Rimuovi i non selezionati e conferma. Scompare solo D.|Nicht markierte entfernen und bestätigen. Nur D verschwindet.',
      ),
      '.confirm-dialog .btn-danger',
      ['#remove'],
    ],
  ],
);
lesson(
  66,
  '6 · Restaurar uma fotografia|6 · Restore a snapshot|6 · Restaurar una captura|6 · Restaurer un instantané|6 · Ripristinare una copia|6 · Momentaufnahme wiederherstellen',
  [
    [
      -318,
      'restore',
      text(
        'F falta e A foi alterado. Restaure a fotografia A–F e confira os seis produtos.|F is missing and A changed. Restore snapshot A–F and check all six products.|F falta y A cambió. Restaura A–F y comprueba los seis productos.|F manque et A a changé. Restaurez A–F et vérifiez les six produits.|Manca F e A è cambiato. Ripristina A–F e verifica i sei prodotti.|F fehlt und A wurde geändert. A–F wiederherstellen und alle sechs Produkte prüfen.',
      ),
      '#restore,#format',
      ['#restore'],
    ],
  ],
);
lesson(
  67,
  '7 · Pivot por moeda|7 · Pivot by currency|7 · Pivot por moneda|7 · Pivot par devise|7 · Pivot per valuta|7 · Pivot nach Währung',
  [
    [
      -319,
      'pivot',
      text(
        'Linhas: Moeda. Sem colunas. Some Preço e gere a Pivot. Confira EUR 142,50 e USD 70,00 separadamente.|Rows: Moeda. No columns. Sum Preço and generate. Check EUR 142.50 and USD 70.00 separately.|Filas: Moeda. Sin columnas. Suma Preço y genera. Verifica EUR 142,50 y USD 70,00.|Lignes : Moeda. Sans colonnes. Additionnez Preço et générez. Vérifiez EUR 142,50 et USD 70,00.|Righe: Moeda. Nessuna colonna. Somma Preço e genera. Verifica EUR 142,50 e USD 70,00.|Zeilen: Moeda. Keine Spalten. Preço summieren und erstellen. EUR 142,50 und USD 70,00 prüfen.',
      ),
      '.btn-generate-pivot',
      ['.pivot-rows', '.pivot-value-col', '.pivot-value-agg', '.btn-generate-pivot'],
    ],
  ],
);
lesson(
  68,
  '8 · Correlação de Pearson|8 · Pearson correlation|8 · Correlación de Pearson|8 · Corrélation de Pearson|8 · Correlazione di Pearson|8 · Pearson-Korrelation',
  [
    [
      -320,
      'pearson',
      text(
        'Calcule Pearson para Preço e Dobro. A fórmula Dobro = 2 × Preço impõe a relação linear perfeita (r = 1); não é uma descoberta independente.|Calculate Pearson for Preço and Dobro. Dobro = 2 × Preço forces a perfect linear relationship (r = 1), not an independent discovery.|Calcula Pearson para Preço y Dobro. Dobro = 2 × Preço impone la relación lineal perfecta (r = 1).|Calculez Pearson pour Preço et Dobro. Dobro = 2 × Preço impose la relation linéaire parfaite (r = 1).|Calcola Pearson per Preço e Dobro. Dobro = 2 × Preço impone la relazione lineare perfetta (r = 1).|Pearson für Preço und Dobro berechnen. Dobro = 2 × Preço erzwingt den perfekten linearen Zusammenhang (r = 1).',
      ),
      '.btn-calculate-corr',
      ['.corr-col-x', '.corr-col-y', '.corr-method', '.btn-calculate-corr'],
    ],
  ],
);
lesson(
  69,
  '9 · Alteração segura de atributo|9 · Safe attribute change|9 · Cambio seguro de atributo|9 · Modification sûre d’attribut|9 · Modifica sicura di attributo|9 · Sichere Attributänderung',
  [
    [
      -321,
      'open_qtd',
      text(
        'Na vista Estrutura, abra o detalhe do atributo qtd (botão ▶ ou duplo-clique na linha qtd).|In Structure view, open the qtd attribute detail (▶ button or double-click the qtd row).|En la vista Estructura, abre el detalle del atributo qtd (botón ▶ o doble clic en la fila qtd).|Dans la vue Structure, ouvrez le détail de l’attribut qtd (bouton ▶ ou double-clic sur la ligne qtd).|Nella vista Struttura, apri il dettaglio dell’attributo qtd (pulsante ▶ o doppio clic sulla riga qtd).|Öffne in der Strukturansicht das Detail des Attributs qtd (Schaltfläche ▶ oder Doppelklick auf die Zeile qtd).',
      ),
      '.structure-row-detail,.structure-columns-table tbody tr,.view-tab[data-view="structure"]',
      ['[data-att-name="qtd"] .structure-row-detail'],
      ['click', 'dblclick'],
      undefined,
      {
        hint: text(
          'Localize a linha qtd na tabela da vista Estrutura e clique no botão ▶ à direita.|Find the qtd row in the Structure table and click the ▶ button on the right.|Busca la fila qtd en la tabla de Estructura y pulsa el botón ▶ a la derecha.|Repérez la ligne qtd dans le tableau Structure et cliquez sur le bouton ▶ à droite.|Trova la riga qtd nella tabella Struttura e fai clic sul pulsante ▶ a destra.|Finde die Zeile qtd in der Strukturtabelle und klicke rechts auf ▶.',
        ),
        explanation: text(
          'Antes de alterar uma restrição, inspecione o atributo exato no painel de Estrutura em vez de assumir a sua configuração.|Before changing a constraint, inspect the exact attribute in Structure instead of guessing its configuration.|Antes de cambiar una restricción, inspecciona el atributo exacto en Estructura en lugar de asumir su configuración.|Avant de modifier une contrainte, inspectez l’attribut exact dans Structure plutôt que de supposer sa configuration.|Prima di modificare un vincolo, ispeziona l’attributo esatto in Struttura anziché ipotizzarne la configurazione.|Prüfe vor einer Regeländerung das genaue Attribut in der Struktur, statt seine Konfiguration zu raten.',
        ),
      },
    ],
    [
      -322,
      'identify_kind',
      text(
        'Observe o tipo real de qtd no detalhe aberto e selecione-o em «Tipo real de qtd».|Check the real kind of qtd in the open detail panel and select it in “Tipo real de qtd”.|Observa el tipo real de qtd en el detalle abierto y selecciónalo en «Tipo real de qtd».|Observez le vrai type de qtd dans le panneau ouvert et sélectionnez-le dans « Tipo real de qtd ».|Osserva il tipo reale di qtd nel pannello aperto e selezionalo in «Tipo real de qtd».|Prüfe den echten Typ von qtd im Detailbereich und wähle ihn unter „Tipo real de qtd“ aus.',
      ),
      '#att-kind',
      ['#att-kind'],
      'change',
      undefined,
      {
        hint: text(
          'Valores inteiros (4, 8, 6) não significam tipo int: confirme na etiqueta de tipo que qtd é number.|Whole numbers (4, 8, 6) do not mean int: confirm in the kind badge that qtd is number.|Valores enteros (4, 8, 6) no implican int: confirma en la etiqueta que qtd es number.|Des entiers (4, 8, 6) ne veulent pas dire int : vérifiez dans l’étiquette que qtd est number.|Valori interi (4, 8, 6) non implicano int: verifica nell’etichetta che qtd è number.|Ganze Zahlen (4, 8, 6) bedeuten nicht int: prüfe im Typ-Feld, dass qtd den Typ number hat.',
        ),
        explanation: text(
          'O tipo number suporta grupo numérico, mínimo e máximo configuráveis, ao contrário de int simples.|The number kind supports configurable numeric group, minimum and maximum bounds, unlike plain int.|El tipo number admite grupo numérico, mínimo y máximo configurables, a diferencia de int simple.|Le type number gère un groupe numérique ainsi que des bornes min et max configurables, contrairement à int.|Il tipo number supporta gruppo numerico, minimo e massimo configurabili, a differenza di int semplice.|Der Typ number unterstützt Zahlengruppe sowie konfigurierbare Min- und Max-Grenzen, anders als einfaches int.',
        ),
      },
    ],
    [
      -323,
      'set_max_10',
      text(
        'Nas propriedades de number de qtd, altere Max para 10 e clique em Guardar/Aplicar.|In qtd’s number properties, change Max to 10 and click Save/Apply.|En las propiedades de number de qtd, cambia Max a 10 y pulsa Guardar/Aplicar.|Dans les propriétés number de qtd, changez Max en 10 puis cliquez sur Enregistrer/Appliquer.|Nelle proprietà number di qtd, imposta Max a 10 e premi Salva/Applica.|Ändere in den number-Eigenschaften von qtd Max auf 10 und klicke auf Speichern/Anwenden.',
      ),
      '.structure-btn-apply,.structure-row-save,.view-tab[data-view="structure"]',
      ['[data-att-name="qtd"]'],
      'click',
      undefined,
      {
        hint: text(
          'No detalhe de qtd, substitua 100 por 10 no campo Max e confirme no botão ✓ Guardar painel.|In qtd’s detail panel, replace 100 with 10 in the Max field and click ✓ Save panel.|En el detalle de qtd, sustituye 100 por 10 en el campo Max y confirma con ✓ Guardar panel.|Dans le détail de qtd, remplacez 100 par 10 dans le champ Max et validez avec ✓ Enregistrer.|Nel dettaglio di qtd, sostituisci 100 con 10 nel campo Max e conferma con ✓ Salva.|Ersetze im Detail von qtd im Feld Max 100 durch 10 und bestätige mit ✓ Speichern.',
        ),
        explanation: text(
          'Uma alteração só entra em vigor quando é efetivamente aplicada no modelo (columns.qtd.number.max = 10).|A change only takes effect once applied to the model (columns.qtd.number.max = 10).|Un cambio solo surte efecto cuando se aplica realmente en el modelo (columns.qtd.number.max = 10).|Une modification ne prend effet qu’une fois appliquée au modèle (columns.qtd.number.max = 10).|Una modifica ha effetto solo quando viene applicata al modello (columns.qtd.number.max = 10).|Eine Änderung greift erst, wenn sie tatsächlich auf das Modell angewendet wurde (columns.qtd.number.max = 10).',
        ),
      },
    ],
    [
      -324,
      'reject_11',
      text(
        'Use «Testar em dados» (ou edite um registo na Tabela), escreva 11 em qtd e tente guardar para confirmar que a validação recusa.|Use “Testar em dados” (or edit a record in Table), enter 11 in qtd and try to save to confirm validation rejects it.|Usa «Testar em dados» (o edita un registro en Tabla), escribe 11 en qtd e intenta guardar para confirmar el rechazo.|Utilisez « Testar em dados » (ou modifiez un enregistrement), saisissez 11 dans qtd et essayez d’enregistrer pour vérifier le refus.|Usa «Testar em dados» (o modifica un record in Tabella), inserisci 11 in qtd e prova a salvare per confermare il rifiuto.|Nutze „Testar em dados“ (oder bearbeite einen Datensatz), gib 11 in qtd ein und versuche zu speichern, um die Ablehnung zu prüfen.',
      ),
      '.save-record',
      ['#test-data'],
      'click',
      undefined,
      {
        hint: text(
          'Abra a edição de um registo, coloque 11 no campo Quantidade e clique em Guardar: o erro de máximo deve impedir a gravação.|Open a record for editing, type 11 in Quantity and click Save: the max error must block saving.|Abre la edición de un registro, escribe 11 en Cantidad y pulsa Guardar: el error de máximo debe impedir guardar.|Ouvrez l’édition d’un enregistrement, saisissez 11 dans Quantité et cliquez sur Enregistrer : l’erreur de maximum doit bloquer.|Apri la modifica di un record, digita 11 in Quantità e premi Salva: l’errore di massimo deve bloccare il salvataggio.|Öffne einen Datensatz zum Bearbeiten, gib 11 bei Menge ein und klicke auf Speichern: der Max-Fehler muss blockieren.',
        ),
        explanation: text(
          'Testar um valor fora do limite (11 > 10) prova que a regra protege realmente os dados antes de confiar na alteração.|Testing an out-of-range value (11 > 10) proves the rule actually protects the data before trusting the change.|Probar un valor fuera de límite (11 > 10) demuestra que la regla protege realmente los datos.|Tester une valeur hors limite (11 > 10) prouve que la règle protège réellement les données.|Provare un valore fuori limite (11 > 10) dimostra che la regola protegge davvero i dati.|Ein Wert über dem Limit (11 > 10) beweist, dass die Regel die Daten tatsächlich schützt.',
        ),
      },
    ],
    [
      -325,
      'accept_10',
      text(
        'Altere qtd para 10 no diálogo de edição e guarde para confirmar que o valor limite é aceite e gravado.|Change qtd to 10 in the edit dialog and save to confirm the boundary value is accepted and stored.|Cambia qtd a 10 en el diálogo de edición y guarda para confirmar que el límite se acepta y graba.|Changez qtd en 10 dans le dialogue d’édition et enregistrez pour confirmer que la borne est acceptée.|Cambia qtd a 10 nella finestra di modifica e salva per confermare che il limite viene accettato.|Ändere qtd im Bearbeitungsdialog auf 10 und speichere, um zu prüfen, dass der Grenzwert akzeptiert wird.',
      ),
      '.save-record',
      ['#test-data'],
      'click',
      undefined,
      {
        hint: text(
          'Substitua 11 por 10 no campo Quantidade e clique em Guardar; o registo deve ficar gravado com 10.|Replace 11 with 10 in Quantity and click Save; the record must be saved with 10.|Sustituye 11 por 10 en Cantidad y pulsa Guardar; el registro debe guardarse con 10.|Remplacez 11 par 10 dans Quantité et enregistrez ; la ligne doit enregistrer 10.|Sostituisci 11 con 10 in Quantità e salva; il record deve salvare 10.|Ersetze 11 durch 10 im Feld Menge und speichere; der Datensatz muss 10 speichern.',
        ),
        explanation: text(
          'Confirmar o valor de fronteira (10) garante que a restrição não ficou demasiado restritiva nem bloqueia dados válidos.|Confirming the boundary value (10) ensures the rule is not overly strict and still allows valid data.|Confirmar el valor límite (10) garantiza que la regla no bloquea datos válidos.|Vérifier la valeur limite (10) garantit que la contrainte ne bloque pas les données valides.|Verificare il valore limite (10) assicura che il vincolo non blocchi dati validi.|Das Prüfen des Grenzwerts (10) stellt sicher, dass gültige Werte nicht blockiert werden.',
        ),
      },
    ],
    [
      -326,
      'restore_copy',
      text(
        'Clique em «Repor cópia inicial» para restaurar integralmente a estrutura (max = 100) e os registos originais de exemplo.json.|Click “Repor cópia inicial” to fully restore both structure (max = 100) and original records from exemplo.json.|Pulsa «Repor cópia inicial» para restaurar por completo la estructura (max = 100) y los registros de exemplo.json.|Cliquez sur « Repor cópia inicial » pour restaurer la structure (max = 100) et les enregistrements d’exemplo.json.|Premi «Repor cópia inicial» per ripristinare struttura (max = 100) e record originali di exemplo.json.|Klicke auf „Repor cópia inicial“, um Struktur (max = 100) und Datensätze aus exemplo.json vollständig wiederherzustellen.',
      ),
      '#restore-copy',
      ['#restore-copy'],
      'click',
      undefined,
      {
        hint: text(
          'Use o botão «Repor cópia inicial» na barra superior do treino para voltar ao estado exato de partida.|Use the “Repor cópia inicial” button in the top training bar to return to the exact initial state.|Usa el botón «Repor cópia inicial» en la barra superior para volver al estado inicial exacto.|Utilisez le bouton « Repor cópia inicial » en haut de l’exercice pour revenir à l’état initial exact.|Usa il pulsante «Repor cópia inicial» nella barra superiore per tornare allo stato iniziale esatto.|Nutze oben die Schaltfläche „Repor cópia inicial“, um den exakten Ausgangszustand wiederherzustellen.',
        ),
        explanation: text(
          'Manter uma cópia inicial imutável permite reverter tanto o esquema como os dados caso uma experiência precise de ser desfeita.|Keeping an immutable initial copy lets you roll back both schema and data whenever an experiment must be undone.|Mantener una copia inicial inmutable permite revertir tanto el esquema como los datos si hay que deshacer una prueba.|Garder une copie initiale immuable permet d’annuler aussi bien le schéma que les données.|Conservare una copia iniziale immutabile consente di ripristinare sia lo schema sia i dati.|Eine unveränderliche Ausgangskopie erlaubt das vollständige Zurücksetzen von Struktur und Daten.',
        ),
      },
    ],
  ],
);

const sheetIds = new Set(sheetLessons.slice(1).map((row) => row[0]));
export const isSheetLesson = (id) => sheetIds.has(String(id));
