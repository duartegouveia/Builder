/**
 * @file keyboard.js — Commercial topic: "Escreva em qualquer língua do mundo".
 *
 * Primary lens: interface (Virtual Keyboard). Level: beginner. Feature tags: keyboard.
 * Carries an href-based live example that the foundation example launcher opens directly
 * (the Virtual Keyboard page). Ships four coherent time variants (2/5/10/20 min) via
 * {@link module:material/topic}.
 *
 * Audience: anyone who needs special characters — researchers, linguists, multilingual
 * teams — without installing operating-system keyboard layouts.
 *
 * @module material/topics/keyboard
 */

import { defineTopic } from '../topic.js';

/** Href-based live example reused by every variant: opens the Virtual Keyboard page. */
const KEYBOARD_EXAMPLE = {
  tool: 'keyboard',
  label: { pt: 'Abrir o Teclado Virtual', en: 'Open the Virtual Keyboard' },
  href: '/keyboard.html',
};

const HANDOUT = {
  pt: [
    'Escreva em qualquer língua sem instalar disposições de teclado no sistema.',
    'Navegue nos blocos Unicode e encontre o carácter exato que precisa.',
    'Romanize para obter きゃ ou 한 a partir do teclado que já conhece.',
    'Acentos, emoji com tom de pele e dicionários PT/EN/ES/FR/DE ao seu alcance.',
  ],
  en: [
    'Type in any language without installing operating-system keyboard layouts.',
    'Browse Unicode blocks and find the exact character you need.',
    'Romanize to get きゃ or 한 straight from the keyboard you already know.',
    'Accents, emoji with skin tones and PT/EN/ES/FR/DE dictionaries at your fingertips.',
  ],
};

export const KEYBOARD_TOPIC = defineTopic({
  id: 'keyboard',
  interface: 'keyboard',
  level: 'iniciacao',
  features: ['keyboard'],
  title: { pt: 'Escreva em qualquer língua do mundo', en: 'Type in any language on Earth' },
  subtitle: {
    pt: 'Todos os caracteres, todos os alfabetos, num só teclado.',
    en: 'Every character, every script, in a single keyboard.',
  },
  example: KEYBOARD_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: { pt: 'O mundo inteiro à distância de uma tecla.', en: 'The whole world one key away.' },
      slides: [
        {
          id: 'hook',
          title: { pt: 'O carácter que lhe falta', en: 'The character you are missing' },
          body: {
            pt: 'Já parou um relatório só para procurar um ç, um ø ou um 北? Copiar da internet, colar e torcer para ficar certo. Há uma forma melhor.',
            en: 'Ever stopped a report just to hunt for a ç, an ø or a 北? Copy from the web, paste and hope it sticks. There is a better way.',
          },
          notes: {
            pt: 'Comece pela frustração universal: o carácter que não está no teclado. Vinte segundos, direto ao assunto.',
            en: 'Open with the universal frustration: the character that is not on your keyboard. Twenty seconds, straight to the point.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Qualquer alfabeto, sem instalar nada', en: 'Any script, nothing to install' },
          body: [
            { pt: 'Navegue nos blocos Unicode e clique no carácter certo.', en: 'Browse Unicode blocks and click the right character.' },
            { pt: 'Escreva "kya" e obtenha きゃ; escreva "han" e obtenha 한.', en: 'Type "kya" and get きゃ; type "han" and get 한.' },
          ],
          notes: {
            pt: 'Mostre a romanização ao vivo — é o momento "uau" que vende sozinho.',
            en: 'Show romanization live — it is the "wow" moment that sells itself.',
          },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Experimente agora', en: 'Try it now' },
          body: {
            pt: 'Abra o Teclado Virtual e escreva o seu nome em três alfabetos diferentes.',
            en: 'Open the Virtual Keyboard and write your name in three different scripts.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir o Teclado Virtual" projetado. Convite direto.',
            en: 'End with the "Open the Virtual Keyboard" button on screen. A direct invitation.',
          },
          seconds: 40,
        },
      ],
    },
    /* ----------------------------------------------------------------- 5 min */
    5: {
      slides: [
        {
          id: 'problem',
          title: { pt: 'Quando o teclado não chega', en: 'When the keyboard is not enough' },
          body: {
            pt: 'Investigadores, linguistas e equipas multilingues batem todos na mesma parede: o teclado físico só conhece uma língua. O resto é copiar, colar e rezar.',
            en: 'Researchers, linguists and multilingual teams all hit the same wall: the physical keyboard only knows one language. The rest is copy, paste and pray.',
          },
          notes: { pt: 'Ancore na audiência concreta: quem precisa mesmo de caracteres especiais.', en: 'Anchor on the concrete audience: those who truly need special characters.' },
          seconds: 50,
        },
        {
          id: 'blocks',
          title: { pt: 'Todo o Unicode ao seu alcance', en: 'All of Unicode within reach' },
          body: [
            { pt: 'Percorra os blocos: latino, grego, cirílico, árabe, CJK…', en: 'Browse the blocks: Latin, Greek, Cyrillic, Arabic, CJK…' },
            { pt: 'Pesquise pelo nome do carácter e insira com um clique.', en: 'Search by character name and insert with a click.' },
          ],
          notes: { pt: 'Abra um bloco menos óbvio (ex.: símbolos matemáticos) para mostrar a amplitude.', en: 'Open a less obvious block (e.g. mathematical symbols) to show the breadth.' },
          seconds: 60,
        },
        {
          id: 'romanize',
          title: { pt: 'Romanize e deixe o teclado escrever', en: 'Romanize and let the keyboard write' },
          body: {
            pt: 'Não sabe onde fica o ぎ no teclado japonês? Escreva "gi" no alfabeto que já domina e a transliteração faz o resto — japonês, coreano e mais.',
            en: 'Do not know where ぎ lives on a Japanese keyboard? Type "gi" in the alphabet you already master and transliteration does the rest — Japanese, Korean and more.',
          },
          notes: { pt: 'Escreva "kya" → きゃ e "han" → 한 ao vivo.', en: 'Type "kya" → きゃ and "han" → 한 live.' },
          method: { pt: 'Peça uma palavra ao público e romanize-a em tempo real.', en: 'Ask the audience for a word and romanize it in real time.' },
          seconds: 70,
        },
        {
          id: 'accents-emoji',
          title: { pt: 'Acentos e emoji sem ginástica', en: 'Accents and emoji without gymnastics' },
          body: [
            { pt: 'Variantes acentuadas de qualquer letra num gesto.', en: 'Accented variants of any letter in a single gesture.' },
            { pt: 'Emoji com tons de pele à escolha.', en: 'Emoji with skin tones of your choice.' },
          ],
          notes: { pt: 'Mostre as variantes acentuadas de uma vogal e um emoji com tom de pele.', en: 'Show accented variants of a vowel and an emoji with skin tone.' },
          seconds: 60,
        },
        {
          id: 'cta',
          title: { pt: 'Mãos à obra', en: 'Get hands-on' },
          body: {
            pt: 'Abra o Teclado Virtual e escreva uma frase que misture dois alfabetos e um emoji.',
            en: 'Open the Virtual Keyboard and write a sentence mixing two scripts and an emoji.',
          },
          notes: { pt: 'Deixe um desafio concreto que o exemplo resolve em segundos.', en: 'Leave a concrete challenge the example solves in seconds.' },
          seconds: 60,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é o Teclado Virtual?', en: 'What is the Virtual Keyboard?' },
          body: {
            pt: 'Um teclado no ecrã que escreve qualquer carácter de qualquer alfabeto — sem instalar disposições no sistema operativo nem mudar de máquina.',
            en: 'An on-screen keyboard that types any character from any script — with no operating-system layouts to install and no switching machines.',
          },
          notes: { pt: 'Situe a ferramenta antes de entrar nas capacidades.', en: 'Place the tool before getting into the capabilities.' },
          seconds: 60,
        },
        {
          id: 'pain',
          title: { pt: 'O custo de copiar e colar', en: 'The cost of copy and paste' },
          body: [
            { pt: 'Tempo perdido a caçar caracteres na internet.', en: 'Time lost hunting for characters on the web.' },
            { pt: 'Erros invisíveis: o carácter parecido mas errado.', en: 'Invisible errors: the lookalike but wrong character.' },
            { pt: 'Disposições de sistema que ninguém quer instalar.', en: 'System layouts nobody wants to install.' },
          ],
          notes: { pt: 'Mostre dois caracteres quase idênticos para ilustrar o erro invisível.', en: 'Show two nearly identical characters to illustrate the invisible error.' },
          seconds: 70,
        },
        {
          id: 'blocks',
          title: { pt: 'Navegar nos blocos Unicode', en: 'Browsing Unicode blocks' },
          body: {
            pt: 'O Unicode organiza os caracteres por blocos. Aqui percorre-os por nome, salta para o que precisa e insere com um clique.',
            en: 'Unicode organises characters into blocks. Here you browse them by name, jump to the one you need and insert with a click.',
          },
          notes: { pt: 'Abra a lista de blocos e salte para um pouco habitual.', en: 'Open the block list and jump to an uncommon one.' },
          seconds: 70,
        },
        {
          id: 'romanize',
          title: { pt: 'Transliteração para CJK', en: 'Transliteration for CJK' },
          body: [
            { pt: 'Escreva em alfabeto latino e obtenha o carácter alvo.', en: 'Type in the Latin alphabet and get the target character.' },
            { pt: '"kya" → きゃ, "han" → 한, sem decorar disposições.', en: '"kya" → きゃ, "han" → 한, with no layouts to memorise.' },
          ],
          notes: { pt: 'Faça a romanização ao vivo com palavras sugeridas pelo público.', en: 'Do live romanization with words suggested by the audience.' },
          method: { pt: 'Convide alguém a ditar uma palavra para transliterar.', en: 'Invite someone to dictate a word to transliterate.' },
          seconds: 80,
        },
        {
          id: 'accents',
          title: { pt: 'Variantes acentuadas', en: 'Accented variants' },
          body: {
            pt: 'A partir de uma letra, abra todas as suas variantes acentuadas e escolha a certa — perfeito para nomes próprios e citações em línguas europeias.',
            en: 'From a single letter, open all its accented variants and pick the right one — perfect for proper names and quotes in European languages.',
          },
          notes: { pt: 'Demonstre as variantes de uma vogal frequente.', en: 'Demonstrate the variants of a common vowel.' },
          seconds: 70,
        },
        {
          id: 'emoji-dict',
          title: { pt: 'Emoji e dicionários de apoio', en: 'Emoji and helper dictionaries' },
          body: [
            { pt: 'Emoji com tons de pele para uma escrita inclusiva.', en: 'Emoji with skin tones for inclusive writing.' },
            { pt: 'Autocompletar com dicionários PT/EN/ES/FR/DE.', en: 'Autocomplete with PT/EN/ES/FR/DE dictionaries.' },
          ],
          notes: { pt: 'Mostre o autocompletar a sugerir numa língua e depois noutra.', en: 'Show autocomplete suggesting in one language and then another.' },
          seconds: 80,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Qualquer alfabeto, sem instalar nada.', en: 'Any script, nothing to install.' },
            { pt: 'Blocos, romanização, acentos, emoji e dicionários.', en: 'Blocks, romanization, accents, emoji and dictionaries.' },
            { pt: 'Abra o exemplo e escreva na sua próxima língua.', en: 'Open the example and write in your next language.' },
          ],
          notes: { pt: 'Convide à exploração imediata com o exemplo à mão.', en: 'Invite immediate exploration with the example at hand.' },
          seconds: 90,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'Quando uma língua não chega', en: 'When one language is not enough' },
          body: {
            pt: 'O mundo escreve em centenas de alfabetos, mas o nosso teclado conhece um. Para quem trabalha entre línguas, essa fronteira custa tempo todos os dias.',
            en: 'The world writes in hundreds of scripts, yet our keyboard knows one. For those who work across languages, that border costs time every single day.',
          },
          notes: { pt: 'História partilhada: ganhe a sala com a fronteira invisível do teclado.', en: 'A shared story: win the room with the keyboard\'s invisible border.' },
          seconds: 80,
        },
        {
          id: 'audience',
          title: { pt: 'Para quem isto muda o dia', en: 'Who this changes the day for' },
          body: [
            { pt: 'Investigadores que citam fontes em vários alfabetos.', en: 'Researchers citing sources across several scripts.' },
            { pt: 'Linguistas que precisam do carácter exato.', en: 'Linguists who need the exact character.' },
            { pt: 'Equipas multilingues que escrevem para o mundo.', en: 'Multilingual teams writing for the world.' },
          ],
          notes: { pt: 'Identifique o perfil presente na sala e fale diretamente para ele.', en: 'Identify the profile in the room and speak directly to it.' },
          seconds: 80,
        },
        {
          id: 'no-install',
          title: { pt: 'Zero instalação, zero atrito', en: 'Zero install, zero friction' },
          body: {
            pt: 'Nada de disposições de teclado para configurar no sistema, nada de pedir permissões de TI. Abre a página e escreve — em qualquer computador.',
            en: 'No keyboard layouts to configure in the system, no asking IT for permissions. Open the page and write — on any computer.',
          },
          notes: { pt: 'Reforce a ausência de barreiras técnicas: funciona no browser.', en: 'Reinforce the absence of technical barriers: it works in the browser.' },
          seconds: 90,
        },
        {
          id: 'blocks',
          title: { pt: 'Navegar todo o Unicode', en: 'Browsing all of Unicode' },
          body: [
            { pt: 'Blocos organizados: latino, grego, cirílico, árabe, hebraico, CJK…', en: 'Organised blocks: Latin, Greek, Cyrillic, Arabic, Hebrew, CJK…' },
            { pt: 'Símbolos, moedas, setas, matemática e muito mais.', en: 'Symbols, currencies, arrows, mathematics and much more.' },
          ],
          notes: { pt: 'Percorra vários blocos para mostrar a verdadeira amplitude.', en: 'Cycle through several blocks to show the true breadth.' },
          seconds: 100,
        },
        {
          id: 'search',
          title: { pt: 'Encontrar pelo nome', en: 'Finding by name' },
          body: {
            pt: 'Não sabe em que bloco vive um carácter? Pesquise pelo nome — "coração", "soma", "yen" — e ele aparece, pronto a inserir.',
            en: 'Not sure which block a character lives in? Search by name — "heart", "sum", "yen" — and it appears, ready to insert.',
          },
          notes: { pt: 'Pesquise um carácter por nome a partir de um pedido do público.', en: 'Search a character by name from an audience request.' },
          seconds: 90,
        },
        {
          id: 'romanize',
          title: { pt: 'Romanização para CJK', en: 'Romanization for CJK' },
          body: [
            { pt: 'Escreva no alfabeto que domina e obtenha o carácter alvo.', en: 'Type in the alphabet you master and get the target character.' },
            { pt: '"kya" → きゃ; "han" → 한; rápido e natural.', en: '"kya" → きゃ; "han" → 한; fast and natural.' },
          ],
          notes: { pt: 'Demonstre romanização para japonês e coreano ao vivo.', en: 'Demonstrate romanization to Japanese and Korean live.' },
          method: { pt: 'Faça o público ditar uma palavra e transliterar em conjunto.', en: 'Have the audience dictate a word and transliterate it together.' },
          seconds: 110,
        },
        {
          id: 'accents',
          title: { pt: 'Variantes acentuadas em qualquer letra', en: 'Accented variants on any letter' },
          body: {
            pt: 'A partir de uma letra base, abra todas as variantes — circunflexos, tils, cedilhas, diéreses — e escolha a correta sem hesitar.',
            en: 'From a base letter, open all its variants — circumflexes, tildes, cedillas, umlauts — and pick the correct one without hesitation.',
          },
          notes: { pt: 'Mostre como acertar num nome próprio estrangeiro.', en: 'Show how to nail a foreign proper name.' },
          seconds: 90,
        },
        {
          id: 'codepoint',
          title: { pt: 'Carregar e segurar para detalhe', en: 'Long-press for the detail' },
          body: {
            pt: 'Carregue e segure num carácter para ver o seu ponto de código Unicode e nome oficial — precioso para quem precisa de rigor técnico.',
            en: 'Long-press a character to see its Unicode codepoint and official name — invaluable for anyone who needs technical precision.',
          },
          notes: { pt: 'Faça long-press num carácter e leia o ponto de código em voz alta.', en: 'Long-press a character and read the codepoint aloud.' },
          seconds: 90,
        },
        {
          id: 'emoji',
          title: { pt: 'Emoji com tom de pele', en: 'Emoji with skin tones' },
          body: {
            pt: 'Comunicação humana também é emoji. Escolha o tom de pele e escreva mensagens que representam toda a gente.',
            en: 'Human communication is emoji too. Pick the skin tone and write messages that represent everyone.',
          },
          notes: { pt: 'Demonstre a escolha de tom de pele num emoji comum.', en: 'Demonstrate skin-tone selection on a common emoji.' },
          seconds: 80,
        },
        {
          id: 'dictionaries-layouts',
          title: { pt: 'Dicionários e disposições múltiplas', en: 'Dictionaries and multiple layouts' },
          body: [
            { pt: 'Autocompletar com dicionários PT/EN/ES/FR/DE.', en: 'Autocomplete with PT/EN/ES/FR/DE dictionaries.' },
            { pt: 'Várias disposições para se sentir em casa em cada língua.', en: 'Multiple layouts to feel at home in every language.' },
          ],
          notes: { pt: 'Alterne de dicionário e mostre as sugestões a mudar de língua.', en: 'Switch dictionaries and show the suggestions changing language.' },
          seconds: 100,
        },
        {
          id: 'recap',
          title: { pt: 'Do impossível ao imediato', en: 'From impossible to instant' },
          body: [
            { pt: 'Qualquer carácter, qualquer alfabeto, sem instalar nada.', en: 'Any character, any script, nothing to install.' },
            { pt: 'Blocos, pesquisa, romanização, acentos, emoji, dicionários.', en: 'Blocks, search, romanization, accents, emoji, dictionaries.' },
            { pt: 'Abra o Teclado Virtual e escreva para o mundo hoje.', en: 'Open the Virtual Keyboard and write for the world today.' },
          ],
          notes: { pt: 'Feche com um convite claro e o exemplo à mão.', en: 'Close with a clear invitation and the example at hand.' },
          seconds: 90,
        },
      ],
    },
  },
});
