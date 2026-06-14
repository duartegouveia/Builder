/**
 * @file i18n.js — Lightweight bilingual (PT/EN) language state for the Material section.
 *
 * The Material section is fully data-driven: deck and slide content carry `{pt, en}`
 * objects, and the UI chrome uses the small `UI_STRINGS` dictionary below. The active
 * language is shared with the rest of the app through the `relation_lang` localStorage
 * key. The page accepts all six app languages (pt/en/es/fr/it/de) so an author can keep
 * their language consistent across tools; deck/chrome content that only carries `{pt, en}`
 * falls back to Portuguese for the four languages without dedicated strings.
 *
 * @module material/i18n
 */

const STORAGE_KEY = 'relation_lang';
const SUPPORTED = ['pt', 'en', 'es', 'fr', 'it', 'de'];

const listeners = new Set();

/**
 * Returns the active Material language, coerced to one of the supported codes.
 * @returns {'pt'|'en'|'es'|'fr'|'it'|'de'}
 */
export function getLang() {
  let v = 'pt';
  try { v = localStorage.getItem(STORAGE_KEY) || 'pt'; } catch (_) { /* ignore */ }
  return SUPPORTED.indexOf(v) >= 0 ? v : 'pt';
}

/**
 * Sets the active Material language and notifies subscribers.
 * @param {'pt'|'en'|'es'|'fr'|'it'|'de'} lang
 */
export function setLang(lang) {
  const next = SUPPORTED.indexOf(lang) >= 0 ? lang : 'pt';
  try { localStorage.setItem(STORAGE_KEY, next); } catch (_) { /* ignore */ }
  if (typeof window !== 'undefined') window.currentLang = next;
  listeners.forEach((fn) => { try { fn(next); } catch (_) { /* ignore */ } });
}

/**
 * Subscribes to language changes. Returns an unsubscribe function.
 * @param {(lang:string)=>void} fn
 * @returns {()=>void}
 */
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Resolves a bilingual value (`{pt, en}` object or plain string) to a display string.
 * @param {string|{pt?:string, en?:string}|null|undefined} value
 * @param {string} [lang] - Override language; defaults to the active language.
 * @returns {string}
 */
export function L(value, lang) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  const l = lang || getLang();
  return value[l] || value.pt || value.en || '';
}

/**
 * UI chrome strings for the Material section, keyed by a dot-notation id.
 * @type {Object<string, {pt:string, en:string}>}
 */
export const UI_STRINGS = {
  'material.title': { pt: 'Material', en: 'Material' },
  'material.subtitle': {
    pt: 'Apresentações e exemplos guiados para conhecer as ferramentas.',
    en: 'Guided presentations and examples for getting to know the tools.',
  },
  'material.lens.interface': { pt: 'Por interface', en: 'By interface' },
  'material.lens.level': { pt: 'Por nível', en: 'By level' },
  'material.lens.features': { pt: 'Por funcionalidade avançada', en: 'By advanced feature' },
  'material.level.iniciacao': { pt: 'Iniciação', en: 'Beginner' },
  'material.level.intermedio': { pt: 'Intermédio', en: 'Intermediate' },
  'material.level.avancado': { pt: 'Avançado', en: 'Advanced' },
  'material.card.minutes': { pt: 'min', en: 'min' },
  'material.card.slides': { pt: 'slides', en: 'slides' },
  'material.card.preview': { pt: 'Primeiro slide', en: 'First slide' },
  'material.card.preview_open_image': { pt: 'Apresentar a partir deste slide', en: 'Present from this slide' },
  'material.action.present': { pt: 'Apresentar', en: 'Present' },
  'material.action.handout': { pt: 'Folha de apoio', en: 'Handout' },
  'material.action.example': { pt: 'Abrir exemplo', en: 'Open example' },
  'material.action.mark_done': { pt: 'Marcar como concluído', en: 'Mark as completed' },
  'material.action.mark_undone': { pt: 'Marcar como não concluído', en: 'Mark as not completed' },
  'material.card.completed': { pt: 'Concluído', en: 'Completed' },
  'material.progress.completed': { pt: 'concluídos', en: 'completed' },
  'material.progress.bar_label': { pt: 'Progresso de conclusão', en: 'Completion progress' },
  'material.filter.label': { pt: 'Mostrar', en: 'Show' },
  'material.filter.all': { pt: 'Todos', en: 'All' },
  'material.filter.todo': { pt: 'Por concluir', en: 'Not completed' },
  'material.filter.done': { pt: 'Concluídos', en: 'Completed' },
  'material.source.label': { pt: 'Origem', en: 'Source' },
  'material.source.all': { pt: 'Todas', en: 'All' },
  'material.source.mine': { pt: 'Meus', en: 'Mine' },
  'material.source.colleagues': { pt: 'Partilhados por colegas', en: 'Shared by colleagues' },
  'material.source.colleagues_count': { pt: 'partilhados por colegas', en: 'shared by colleagues' },
  'material.empty': { pt: 'Sem material nesta categoria.', en: 'No material in this category.' },
  'material.empty.filter': { pt: 'Sem decks que correspondam a este filtro.', en: 'No decks match this filter.' },
  'material.deck.prev': { pt: 'Anterior', en: 'Previous' },
  'material.deck.next': { pt: 'Seguinte', en: 'Next' },
  'material.deck.exit': { pt: 'Fechar', en: 'Close' },
  'material.deck.notes': { pt: 'Notas do orador', en: 'Speaker notes' },
  'material.deck.method': { pt: 'Método', en: 'Method' },
  'material.deck.fullscreen': { pt: 'Ecrã inteiro', en: 'Fullscreen' },
  'material.deck.play': { pt: 'Reproduzir', en: 'Play' },
  'material.deck.pause': { pt: 'Pausar', en: 'Pause' },
  'material.deck.suggested': { pt: 'sugerido', en: 'suggested' },
  'material.handout.title': { pt: 'Folha de apoio', en: 'Handout' },
  'material.handout.print': { pt: 'Imprimir', en: 'Print' },
  'material.handout.summary': { pt: 'Resumo', en: 'Summary' },
  'material.handout.notes': { pt: 'Notas', en: 'Notes' },
  'material.handout.method': { pt: 'Método', en: 'Method' },
  'material.handout.estimated': { pt: 'Duração estimada', en: 'Estimated duration' },
  'material.theme.toggle': { pt: 'Tema', en: 'Theme' },
  // Deck authoring (custom decks)
  'material.editor.new_deck': { pt: '+ Criar deck', en: '+ Create deck' },
  'material.editor.import': { pt: 'Importar', en: 'Import' },
  'material.editor.export': { pt: 'Exportar JSON', en: 'Export JSON' },
  'material.editor.import_failed': { pt: 'Não foi possível importar o ficheiro. Verifique se é um deck JSON válido.', en: 'Could not import the file. Check that it is a valid deck JSON.' },
  'material.editor.title_new': { pt: 'Novo deck', en: 'New deck' },
  'material.editor.title_edit': { pt: 'Editar deck', en: 'Edit deck' },
  'material.editor.save': { pt: 'Guardar', en: 'Save' },
  'material.editor.cancel': { pt: 'Cancelar', en: 'Cancel' },
  'material.editor.confirm_discard': { pt: 'Tem alterações por guardar. Sair sem guardar?', en: 'You have unsaved changes. Close without saving?' },
  'material.editor.edit': { pt: 'Editar', en: 'Edit' },
  'material.editor.delete': { pt: 'Eliminar', en: 'Delete' },
  'material.editor.confirm_delete': { pt: 'Eliminar este deck? Esta ação não pode ser anulada.', en: 'Delete this deck? This cannot be undone.' },
  'material.editor.custom_tag': { pt: 'Personalizado', en: 'Custom' },
  'material.editor.shared_tag': { pt: 'Partilhado', en: 'Shared' },
  'material.editor.colleague_tag': { pt: 'De um colega', en: 'From a colleague' },
  'material.editor.shared_by': { pt: 'Partilhado por {owner}', en: 'Shared by {owner}' },
  'material.editor.shared_by_unknown': { pt: 'Partilhado por outro professor', en: 'Shared by another teacher' },
  'material.editor.readonly_note': { pt: 'Só leitura — pode apresentar e usar, mas não editar.', en: 'Read-only — you can present and use it, but not edit.' },
  'material.editor.share': { pt: 'Partilhar', en: 'Share' },
  'material.editor.unshare': { pt: 'Não partilhar', en: 'Unshare' },
  // Favorites (stars) on shared decks
  'material.favorite.add': { pt: 'Marcar como favorito', en: 'Add to favorites' },
  'material.favorite.remove': { pt: 'Remover dos favoritos', en: 'Remove from favorites' },
  'material.favorite.count_one': { pt: 'Favorito de 1 colega', en: 'Favorited by 1 colleague' },
  'material.favorite.count_other': { pt: 'Favorito de {n} colegas', en: 'Favorited by {n} colleagues' },
  'material.favorite.roster_show': { pt: 'Ver quem marcou como favorito', en: 'See who favorited it' },
  'material.favorite.roster_hide': { pt: 'Ocultar quem marcou como favorito', en: 'Hide who favorited it' },
  'material.favorite.most': { pt: 'Mais favoritado', en: 'Most favorited' },
  'material.favorite.new_one': { pt: '1 novo', en: '1 new' },
  'material.favorite.new_other': { pt: '{n} novos', en: '{n} new' },
  'material.favorite.new_label': { pt: 'Novos favoritos desde a última vez que viu', en: 'New favorites since you last looked' },
  'material.editor.deck_title': { pt: 'Título', en: 'Title' },
  'material.editor.deck_subtitle': { pt: 'Subtítulo', en: 'Subtitle' },
  'material.editor.interface': { pt: 'Ferramenta', en: 'Tool' },
  'material.editor.level': { pt: 'Nível', en: 'Level' },
  'material.editor.minutes': { pt: 'Duração (min)', en: 'Duration (min)' },
  'material.editor.features': { pt: 'Funcionalidades', en: 'Features' },
  'material.editor.example': { pt: 'Exemplo (opcional)', en: 'Example (optional)' },
  'material.editor.example_label': { pt: 'Texto do botão de exemplo', en: 'Example button label' },
  'material.editor.example_href': { pt: 'Ligação a abrir (URL)', en: 'Link to open (URL)' },
  'material.editor.handout': { pt: 'Folha de apoio (opcional)', en: 'Handout (optional)' },
  'material.editor.handout_bullets': { pt: 'Pontos da folha de apoio', en: 'Handout bullets' },
  'material.editor.slides': { pt: 'Slides', en: 'Slides' },
  'material.editor.slide': { pt: 'Slide', en: 'Slide' },
  'material.editor.add_slide': { pt: '+ Adicionar slide', en: '+ Add slide' },
  'material.editor.slide_title': { pt: 'Título do slide', en: 'Slide title' },
  'material.editor.slide_body': { pt: 'Conteúdo', en: 'Body' },
  'material.editor.slide_notes': { pt: 'Notas do orador', en: 'Speaker notes' },
  'material.editor.slide_method': { pt: 'Como ensinar (método)', en: 'How to teach (method)' },
  'material.editor.slide_seconds': { pt: 'Tempo sugerido (s)', en: 'Suggested time (s)' },
  'material.editor.body_hint': { pt: 'Uma linha por tópico (deixe uma só linha para um parágrafo).', en: 'One line per bullet (leave a single line for a paragraph).' },
  'material.editor.slide_image': { pt: 'Imagem (opcional)', en: 'Image (optional)' },
  'material.editor.image_src': { pt: 'Ligação da imagem (URL)', en: 'Image link (URL)' },
  'material.editor.image_upload': { pt: 'Carregar imagem', en: 'Upload image' },
  'material.editor.image_clear': { pt: 'Remover imagem', en: 'Remove image' },
  'material.editor.image_alt': { pt: 'Texto alternativo (acessibilidade)', en: 'Alt text (accessibility)' },
  'material.editor.image_caption': { pt: 'Legenda', en: 'Caption' },
  'material.editor.image_too_large': { pt: 'A imagem é demasiado grande (máx. 2 MB).', en: 'The image is too large (max 2 MB).' },
  'material.editor.image_read_error': { pt: 'Não foi possível ler o ficheiro de imagem. Tente novamente.', en: 'Could not read the image file. Please try again.' },
  'material.editor.err_title': { pt: 'Indique um título para o deck.', en: 'Please provide a deck title.' },
  'material.editor.err_slides': { pt: 'Adicione pelo menos um slide com título.', en: 'Add at least one slide with a title.' },
  'material.editor.err_generic': { pt: 'O ficheiro não é um deck válido.', en: 'The file is not a valid deck.' },
};

/**
 * Translates a UI chrome key to the active language.
 * @param {string} key
 * @param {string} [lang]
 * @returns {string}
 */
export function tUI(key, lang) {
  const entry = UI_STRINGS[key];
  if (!entry) return key;
  return L(entry, lang);
}
