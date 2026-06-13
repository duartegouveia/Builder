/**
 * @file keyboard-basics.js — Topic: introduction to the Virtual Keyboard.
 *
 * Lens placement: interface = Virtual Keyboard, level = beginner,
 * features = keyboard. Published as FOUR method-variant decks
 * (demonstrativo / expositivo / desafio / grupo), all sharing one live example
 * that opens the Virtual Keyboard tool page directly. See
 * {@link module:material/decks/_method} for the method factory and
 * {@link module:material/content-registry} for the deck schema.
 *
 * @module material/decks/keyboard-basics
 */

import { buildTopicDecks } from './_method.js';
import { keyboardKeys, searchGlass, transliterate, keyboardTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'keyboard-basics',
  interface: 'keyboard',
  level: 'iniciacao',
  features: ['keyboard'],
  title: { pt: 'Teclado Virtual', en: 'Virtual Keyboard' },
  subtitle: {
    pt: 'Inserir qualquer carácter Unicode com facilidade.',
    en: 'Inserting any Unicode character with ease.',
  },
  example: {
    tool: 'keyboard',
    label: { pt: 'Abrir o Teclado Virtual', en: 'Open the Virtual Keyboard' },
    href: '/keyboard.html',
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Demonstração ao vivo: o formador insere caracteres especiais passo a passo.',
    en: 'Live demo: the trainer inserts special characters step by step.',
  },
  handout: {
    pt: [
      'O Teclado Virtual dá acesso a qualquer carácter Unicode, não só aos do teclado físico.',
      'Os caracteres estão organizados por categorias e blocos navegáveis em árvore.',
      'A transliteração permite escrever em latim e obter outros alfabetos.',
      'A pesquisa por nome com autocompletar encontra rapidamente o carácter certo.',
      'Cada carácter inserido pode ser copiado para usar noutra aplicação.',
    ],
    en: [
      'The Virtual Keyboard gives access to any Unicode character, not just those on the physical keyboard.',
      'Characters are organised into navigable categories and blocks in a tree.',
      'Transliteration lets you type in Latin and get other scripts.',
      'Name search with autocomplete quickly finds the right character.',
      'Each inserted character can be copied for use in another app.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'O que é o Teclado Virtual?', en: 'What is the Virtual Keyboard?' },
      body: {
        pt: 'É uma ferramenta para inserir qualquer carácter Unicode — símbolos, letras de outros alfabetos e emojis — mesmo que não existam no teclado físico.',
        en: 'A tool to insert any Unicode character — symbols, letters from other scripts and emojis — even when they are not on the physical keyboard.',
      },
      notes: {
        pt: 'Pergunte ao público que caracteres costumam ter dificuldade em escrever (ex.: ©, €, π).',
        en: 'Ask the audience which characters they usually struggle to type (e.g. ©, €, π).',
      },
      method: { pt: 'Abra o Teclado Virtual do exemplo e mostre o ecrã principal.', en: 'Open the sample Virtual Keyboard and show the main screen.' },
      image: {
        svg: keyboardKeys,
        alt: { pt: 'Teclado com teclas a mostrar símbolos Unicode.', en: 'Keyboard with keys showing Unicode symbols.' },
        caption: { pt: 'Qualquer carácter Unicode à distância de um clique.', en: 'Any Unicode character one click away.' },
      },
      seconds: 60,
    },
    {
      id: 'browse',
      title: { pt: 'Navegar por categorias e blocos', en: 'Browsing categories and blocks' },
      body: [
        { pt: 'Os caracteres estão agrupados em categorias (setas, moedas, matemática…).', en: 'Characters are grouped into categories (arrows, currency, maths…).' },
        { pt: 'Cada categoria abre em blocos mais específicos.', en: 'Each category opens into more specific blocks.' },
        { pt: 'A navegação é hierárquica, como uma árvore de pastas.', en: 'Navigation is hierarchical, like a folder tree.' },
      ],
      notes: {
        pt: 'Mostre como descer na árvore até encontrar um símbolo concreto.',
        en: 'Show how to drill down the tree until you find a concrete symbol.',
      },
      method: { pt: 'Navegue ao vivo até à categoria de matemática e insira o símbolo ∑.', en: 'Browse live to the maths category and insert the ∑ symbol.' },
      seconds: 90,
    },
    {
      id: 'search',
      title: { pt: 'Pesquisar pelo nome', en: 'Searching by name' },
      body: [
        { pt: 'Escreva parte do nome do carácter (ex.: "pi", "euro").', en: 'Type part of the character name (e.g. "pi", "euro").' },
        { pt: 'O autocompletar sugere os caracteres correspondentes.', en: 'Autocomplete suggests the matching characters.' },
        { pt: 'Escolha um resultado para o inserir.', en: 'Pick a result to insert it.' },
      ],
      notes: {
        pt: 'Útil quando se sabe o nome mas não a categoria do carácter.',
        en: 'Useful when you know the name but not the category of the character.',
      },
      method: { pt: 'Pesquise "pi" e insira π; depois pesquise "euro" e insira €.', en: 'Search "pi" and insert π; then search "euro" and insert €.' },
      seconds: 90,
    },
    {
      id: 'transliterate',
      title: { pt: 'Transliteração entre alfabetos', en: 'Transliteration between scripts' },
      body: [
        { pt: 'Escreva em latim e obtenha o texto noutro alfabeto.', en: 'Type in Latin and get the text in another script.' },
        { pt: 'Ideal para grego, cirílico e outros sistemas de escrita.', en: 'Ideal for Greek, Cyrillic and other writing systems.' },
        { pt: 'Cada carácter inserido pode ser copiado para outro sítio.', en: 'Each inserted character can be copied elsewhere.' },
      ],
      notes: {
        pt: 'Demonstre que "alpha" produz α e que o resultado é copiável.',
        en: 'Demonstrate that "alpha" produces α and that the result is copyable.',
      },
      method: { pt: 'Escreva "alpha beta" em modo transliteração e copie o resultado.', en: 'Type "alpha beta" in transliteration mode and copy the result.' },
      image: {
        svg: transliterate,
        alt: { pt: '"abc" em latim transformado em "αβγ" em grego.', en: 'Latin "abc" turning into Greek "αβγ".' },
        caption: { pt: 'Escreva em latim, obtenha outro alfabeto.', en: 'Type in Latin, get another script.' },
      },
      seconds: 90,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Qualquer carácter Unicode está a um clique de distância.', en: 'Any Unicode character is one click away.' },
        { pt: 'Navegue por categorias, pesquise por nome ou translitere.', en: 'Browse categories, search by name or transliterate.' },
        { pt: 'Funciona bem no telemóvel e o que insere é copiável.', en: 'It works well on mobile and what you insert is copyable.' },
      ],
      notes: {
        pt: 'Convide o público a abrir o exemplo e procurar um símbolo de que precise.',
        en: 'Invite the audience to open the example and find a symbol they need.',
      },
      seconds: 30,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida, em formato de exposição.',
    en: 'A quick lecture-style overview.',
  },
  handout: {
    pt: [
      'Teclado Virtual = acesso a qualquer carácter Unicode.',
      'Três formas de encontrar caracteres: navegar, pesquisar por nome, transliterar.',
      'Os caracteres organizam-se por categorias e blocos.',
      'Funciona no telemóvel e o resultado é copiável.',
    ],
    en: [
      'Virtual Keyboard = access to any Unicode character.',
      'Three ways to find characters: browse, search by name, transliterate.',
      'Characters are organised by categories and blocks.',
      'It works on mobile and the result is copyable.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'Uma ferramenta para inserir qualquer carácter Unicode.', en: 'A tool to insert any Unicode character.' },
        { pt: 'Caracteres agrupados em categorias e blocos.', en: 'Characters grouped into categories and blocks.' },
        { pt: 'Pensada para iniciantes, em qualquer ecrã.', en: 'Designed for beginners, on any screen.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; deixe os detalhes para o handout.',
        en: 'Speak in a flowing way; leave details for the handout.',
      },
      method: { pt: 'Exponha sem interagir com a ferramenta; ritmo rápido.', en: 'Present without interacting with the tool; keep the pace quick.' },
      image: {
        svg: keyboardKeys,
        alt: { pt: 'Teclado com teclas a mostrar símbolos Unicode.', en: 'Keyboard with keys showing Unicode symbols.' },
        caption: { pt: 'Caracteres organizados em categorias e blocos.', en: 'Characters organised into categories and blocks.' },
      },
      seconds: 60,
    },
    {
      id: 'ways',
      title: { pt: 'Três formas de encontrar', en: 'Three ways to find' },
      body: [
        { pt: 'Navegar pela árvore de categorias e blocos.', en: 'Browse the tree of categories and blocks.' },
        { pt: 'Pesquisar pelo nome com autocompletar.', en: 'Search by name with autocomplete.' },
        { pt: 'Transliterar: escrever em latim, obter outro alfabeto.', en: 'Transliterate: type in Latin, get another script.' },
      ],
      notes: {
        pt: 'Resuma sem demonstrar; mencione que há um exemplo para explorar.',
        en: 'Summarise without demonstrating; mention there is an example to explore.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Qualquer carácter Unicode, sem decorar atalhos.', en: 'Any Unicode character, no shortcuts to memorise.' },
        { pt: 'Navegar, pesquisar ou transliterar — e copiar.', en: 'Browse, search or transliterate — and copy.' },
      ],
      notes: {
        pt: 'Aponte para o exemplo como trabalho autónomo.',
        en: 'Point to the example as self-paced work.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos procuram e inserem caracteres específicos.',
    en: 'Learners search for and insert specific characters.',
  },
  handout: {
    pt: [
      'Abra o Teclado Virtual do exemplo.',
      'Desafio 1: insira os símbolos matemáticos ±, ∑ e π.',
      'Desafio 2: insira uma letra grega à sua escolha pelo nome.',
      'Desafio 3: insira um emoji usando a pesquisa por nome.',
      'Copie tudo o que inseriu e cole numa nota.',
    ],
    en: [
      'Open the sample Virtual Keyboard.',
      'Challenge 1: insert the maths symbols ±, ∑ and π.',
      'Challenge 2: insert a Greek letter of your choice by name.',
      'Challenge 3: insert an emoji using name search.',
      'Copy everything you inserted and paste it into a note.',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra o Teclado Virtual. Vai resolver pequenos desafios sozinho(a) e comparar os caracteres encontrados no fim.',
        en: 'Open the Virtual Keyboard. You will solve small challenges on your own and compare the characters you found at the end.',
      },
      notes: {
        pt: 'Garanta que todos abriram o exemplo antes de avançar.',
        en: 'Make sure everyone has opened the example before moving on.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Símbolos matemáticos', en: 'Challenge 1 — Maths symbols' },
      body: [
        { pt: 'Insira ±, ∑ e π usando a categoria de matemática.', en: 'Insert ±, ∑ and π using the maths category.' },
        { pt: 'Em que bloco encontrou cada um?', en: 'In which block did you find each one?' },
      ],
      notes: {
        pt: 'Respostas: ± "mais-menos", ∑ "somatório/n-ary summation", π "pi grego". Também acessíveis por pesquisa de nome.',
        en: 'Answers: ± "plus-minus", ∑ "n-ary summation", π "Greek pi". Also reachable via name search.',
      },
      seconds: 240,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Letra grega', en: 'Challenge 2 — Greek letter' },
      body: [
        { pt: 'Escolha uma letra grega e insira-a pelo nome.', en: 'Choose a Greek letter and insert it by name.' },
        { pt: 'Experimente também a transliteração (ex.: "omega").', en: 'Also try transliteration (e.g. "omega").' },
      ],
      notes: {
        pt: 'Resposta exemplo: "omega" → ω. Confirme que a transliteração dá o mesmo carácter.',
        en: 'Example answer: "omega" → ω. Confirm transliteration gives the same character.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Emoji', en: 'Challenge 3 — Emoji' },
      body: [
        { pt: 'Insira um emoji usando a pesquisa por nome.', en: 'Insert an emoji using name search.' },
        { pt: 'Copie todos os caracteres que inseriu.', en: 'Copy all the characters you inserted.' },
      ],
      notes: {
        pt: 'Resposta exemplo: pesquisar "smiling" → 😀. Confirme que a cópia funciona.',
        en: 'Example answer: search "smiling" → 😀. Confirm copying works.',
      },
      image: {
        svg: searchGlass,
        alt: { pt: 'Lupa a destacar um carácter entre vários.', en: 'Magnifier highlighting one character among many.' },
        caption: { pt: 'Pesquise pelo nome para encontrar o carácter certo.', en: 'Search by name to find the right character.' },
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem os caracteres encontrados. Que método foi mais rápido: navegar, pesquisar ou transliterar?',
        en: 'Compare the characters you found. Which method was fastest: browsing, searching or transliterating?',
      },
      notes: {
        pt: 'Recolha 2-3 dúvidas comuns e responda a todos.',
        en: 'Collect 2-3 common doubts and answer them for everyone.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo escreve uma frase num alfabeto não latino.',
    en: 'In teams, each group writes a phrase in a non-Latin script.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo recebe um alfabeto diferente (grego, cirílico, …).',
      'Construam uma pequena frase ou saudação nesse alfabeto.',
      'Cada Relator copia e apresenta a frase do seu grupo.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group gets a different script (Greek, Cyrillic, …).',
      'Build a short phrase or greeting in that script.',
      'Each Reporter copies and presents their group’s phrase.',
    ],
  },
  slides: [
    {
      id: 'teams',
      title: { pt: 'Formar equipas', en: 'Form teams' },
      body: [
        { pt: 'Grupos de 3-4 com papéis rotativos.', en: 'Groups of 3-4 with rotating roles.' },
        { pt: 'Piloto, Navegador e Relator.', en: 'Pilot, Navigator and Reporter.' },
      ],
      notes: {
        pt: 'Atribua alfabetos diferentes a cada grupo (grego, cirílico, hebraico, japonês…).',
        en: 'Assign a different script to each group (Greek, Cyrillic, Hebrew, Japanese…).',
      },
      method: { pt: 'Defina papéis claros antes de abrir a ferramenta.', en: 'Set clear roles before opening the tool.' },
      image: {
        svg: keyboardTeam,
        alt: { pt: 'Três pessoas, cada uma a escrever num alfabeto diferente.', en: 'Three people, each writing in a different script.' },
        caption: { pt: 'Cada equipa escreve num alfabeto diferente.', en: 'Each team writes in a different script.' },
      },
      seconds: 120,
    },
    {
      id: 'work',
      title: { pt: 'Mãos à obra', en: 'Get to work' },
      body: [
        { pt: 'Usem a transliteração ou a pesquisa para o vosso alfabeto.', en: 'Use transliteration or search for your script.' },
        { pt: 'Construam uma saudação curta (ex.: "olá").', en: 'Build a short greeting (e.g. "hello").' },
        { pt: 'Copiem a frase para a colar mais tarde.', en: 'Copy the phrase to paste it later.' },
      ],
      notes: {
        pt: 'Circule pelos grupos e desbloqueie quem ficar preso na navegação.',
        en: 'Circulate among groups and unblock anyone stuck in navigation.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator mostra a frase do grupo e explica como a construiu em 1 minuto.',
        en: 'Each Reporter shows their group’s phrase and explains how they built it in 1 minute.',
      },
      notes: {
        pt: 'Compare métodos: qual alfabeto foi mais fácil pela transliteração?',
        en: 'Compare methods: which script was easiest via transliteration?',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos, escrevemos em vários alfabetos a partir do mesmo teclado.',
        en: 'Together, we wrote in several scripts from the same keyboard.',
      },
      notes: {
        pt: 'Ligue a atividade ao valor de escrever em qualquer língua sem teclado dedicado.',
        en: 'Tie the activity to the value of writing in any language without a dedicated keyboard.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const KEYBOARD_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
