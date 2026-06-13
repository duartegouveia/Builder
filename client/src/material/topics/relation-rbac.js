/**
 * @file relation-rbac.js — Commercial topic: "Cada um vê o que lhe compete".
 *
 * Primary lens: interface (Relation Builder). Level: advanced. Feature tags: rbac, table.
 * Carries an inline curated team relation that the foundation example launcher opens in a
 * new Relation Builder tab. Ships four coherent time variants (2/5/10/20 min) via
 * {@link module:material/topic}.
 *
 * The story is governance and confident sharing: viewers, editors and admins; column- and
 * row-level control; an audit trail you can trust. The 2-min variant is a sharing pitch;
 * the 20-min variant is the full governance narrative.
 *
 * @module material/topics/relation-rbac
 */

import { defineTopic } from '../topic.js';

/** Curated team relation reused by every variant's live example. */
const TEAM_EXAMPLE = {
  tool: 'relation',
  label: { pt: 'Abrir relação de equipa', en: 'Open team relation' },
  relation: {
    pot: 'relation',
    name: 'material_team',
    title: { pt: 'Equipa (exemplo)', en: 'Team (sample)' },
    columns: {
      id: 'id',
      member: { attribute_kind: ['text'], name: { pt: 'Membro', en: 'Member' }, mandatory: true },
      role: { attribute_kind: ['text'], name: { pt: 'Função', en: 'Role' } },
      department: { attribute_kind: ['text'], name: { pt: 'Departamento', en: 'Department' } },
      can_edit: { attribute_kind: ['boolean'], name: { pt: 'Pode editar', en: 'Can edit' } },
    },
    items: [
      [1, 'Ana Martins', 'Admin', 'Direção', true],
      [2, 'Bruno Costa', 'Editor', 'Vendas', true],
      [3, 'Carla Dias', 'Viewer', 'Vendas', false],
      [4, 'Diogo Lopes', 'Editor', 'Marketing', true],
      [5, 'Eva Ribeiro', 'Viewer', 'Marketing', false],
      [6, 'Filipe Sousa', 'Admin', 'Finanças', true],
      [7, 'Gabriela Nunes', 'Viewer', 'Finanças', false],
    ],
  },
};

const HANDOUT = {
  pt: [
    'Partilhe com confiança: cada pessoa vê e edita só o que lhe compete.',
    'Controlo ao nível da coluna e da linha — sem duplicar a relação.',
    'Três papéis claros: quem vê, quem edita, quem administra.',
    'Histórico auditável: sabe sempre quem mudou o quê e quando.',
  ],
  en: [
    'Share with confidence: each person sees and edits only what they should.',
    'Column- and row-level control — without duplicating the relation.',
    'Three clear roles: who views, who edits, who administers.',
    'An auditable history: you always know who changed what and when.',
  ],
};

export const RELATION_RBAC = defineTopic({
  id: 'relation-rbac',
  interface: 'relation',
  level: 'avancado',
  features: ['rbac', 'table'],
  title: { pt: 'Cada um vê o que lhe compete', en: 'Everyone sees what they should' },
  subtitle: {
    pt: 'Partilhe os seus dados sem perder o controlo.',
    en: 'Share your data without losing control.',
  },
  example: TEAM_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: { pt: 'Partilha segura em dois minutos.', en: 'Safe sharing in two minutes.' },
      slides: [
        {
          id: 'hook',
          title: { pt: 'Partilhar não devia dar medo', en: 'Sharing should not be scary' },
          body: {
            pt: 'A folha vai por email, alguém apaga uma coluna sem querer e ninguém sabe quem. Partilhar dados sensíveis não tem de ser assim.',
            en: 'The sheet goes out by email, someone deletes a column by accident and nobody knows who. Sharing sensitive data does not have to be like this.',
          },
          notes: {
            pt: 'Abra com o receio universal: dar acesso e perder o controlo. Vinte segundos.',
            en: 'Open with the universal fear: granting access and losing control. Twenty seconds.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Acesso à medida de cada pessoa', en: 'Access tailored to each person' },
          body: [
            { pt: 'Viewers veem; editores editam; admins governam.', en: 'Viewers view; editors edit; admins govern.' },
            { pt: 'Esconda colunas sensíveis e limite linhas por departamento.', en: 'Hide sensitive columns and limit rows by department.' },
          ],
          notes: {
            pt: 'Abra a relação de equipa e mostre a coluna "Pode editar" a distinguir papéis.',
            en: 'Open the team relation and show the "Can edit" column separating roles.',
          },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Partilhe já com confiança', en: 'Share with confidence today' },
          body: {
            pt: 'Abra o exemplo de equipa e veja como os papéis mudam o que cada pessoa pode fazer.',
            en: 'Open the team example and see how roles change what each person can do.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir exemplo" no ecrã. Convite direto.',
            en: 'End with the "Open example" button on screen. A direct invitation.',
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
          title: { pt: 'O risco de partilhar tudo a todos', en: 'The risk of sharing everything with everyone' },
          body: {
            pt: 'Quando toda a gente pode editar tudo, basta um clique para estragar dados de meses. O acesso aberto é cómodo até ao dia em que deixa de ser.',
            en: 'When everyone can edit everything, a single click can ruin months of data. Open access is convenient until the day it is not.',
          },
          notes: { pt: 'Ancore no custo do erro humano, não na tecnologia.', en: 'Anchor on the cost of human error, not the technology.' },
          seconds: 55,
        },
        {
          id: 'roles',
          title: { pt: 'Três papéis, uma só relação', en: 'Three roles, one single relation' },
          body: [
            { pt: 'Viewer: lê e filtra, mas não altera nada.', en: 'Viewer: reads and filters, but changes nothing.' },
            { pt: 'Editor: cria e atualiza registos.', en: 'Editor: creates and updates records.' },
            { pt: 'Admin: gere colunas, regras e acessos.', en: 'Admin: manages columns, rules and access.' },
          ],
          notes: { pt: 'Use a relação de equipa para apontar exemplos de cada papel.', en: 'Use the team relation to point at examples of each role.' },
          seconds: 65,
        },
        {
          id: 'columns',
          title: { pt: 'Controlo ao nível da coluna', en: 'Column-level control' },
          body: {
            pt: 'Esconda salários, notas internas ou contactos privados de quem não precisa de os ver — sem criar uma segunda cópia da relação.',
            en: 'Hide salaries, internal notes or private contacts from those who do not need them — without creating a second copy of the relation.',
          },
          notes: { pt: 'Esconda uma coluna sensível ao vivo para quem é Viewer.', en: 'Hide a sensitive column live for the Viewer role.' },
          method: { pt: 'Pergunte ao público que coluna esconderiam primeiro.', en: 'Ask the audience which column they would hide first.' },
          seconds: 65,
        },
        {
          id: 'rows',
          title: { pt: 'Controlo ao nível da linha', en: 'Row-level control' },
          body: {
            pt: 'Cada pessoa vê apenas as linhas do seu departamento. A mesma relação serve toda a empresa, sem se atropelarem.',
            en: 'Each person sees only the rows of their own department. The same relation serves the whole company, without anyone stepping on toes.',
          },
          notes: { pt: 'Filtre Departamento = Vendas para mostrar o âmbito de um editor.', en: 'Filter Department = Sales to show an editor\'s scope.' },
          seconds: 60,
        },
        {
          id: 'cta',
          title: { pt: 'Partilhe sem hesitar', en: 'Share without hesitation' },
          body: {
            pt: 'Abra a relação de equipa e responda: quem pode editar em Finanças?',
            en: 'Open the team relation and answer: who can edit in Finance?',
          },
          notes: { pt: 'Deixe uma pergunta que o exemplo responde num filtro.', en: 'Leave a question the example answers with one filter.' },
          seconds: 55,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é o controlo de acesso por papéis?', en: 'What is role-based access control?' },
          body: {
            pt: 'É a forma de decidir quem vê, quem edita e quem administra cada relação — pela função da pessoa, não pela sua memória ou boa vontade.',
            en: 'It is how you decide who views, who edits and who administers each relation — by a person\'s role, not by their memory or goodwill.',
          },
          notes: { pt: 'Situe o tema antes de entrar nos mecanismos.', en: 'Frame the topic before diving into mechanics.' },
          seconds: 70,
        },
        {
          id: 'roles',
          title: { pt: 'Viewer, Editor, Admin', en: 'Viewer, Editor, Admin' },
          body: [
            { pt: 'Viewer: consulta, filtra e exporta o que lhe é permitido.', en: 'Viewer: consults, filters and exports what they are allowed.' },
            { pt: 'Editor: acrescenta e corrige dados dentro do seu âmbito.', en: 'Editor: adds and corrects data within their scope.' },
            { pt: 'Admin: define colunas, regras e quem tem cada papel.', en: 'Admin: defines columns, rules and who holds each role.' },
          ],
          notes: { pt: 'Mostre os três papéis na coluna Função da relação de equipa.', en: 'Show the three roles in the Role column of the team relation.' },
          seconds: 85,
        },
        {
          id: 'columns',
          title: { pt: 'Esconder o que é sensível', en: 'Hiding what is sensitive' },
          body: {
            pt: 'Nem toda a gente precisa de ver tudo. O controlo por coluna deixa-o partilhar a relação inteira mas reservar os campos delicados.',
            en: 'Not everyone needs to see everything. Column control lets you share the whole relation while reserving the delicate fields.',
          },
          notes: { pt: 'Esconda a coluna "Pode editar" para um Viewer e mostre o resultado.', en: 'Hide the "Can edit" column for a Viewer and show the result.' },
          seconds: 85,
        },
        {
          id: 'rows',
          title: { pt: 'Cada um no seu âmbito', en: 'Everyone in their own scope' },
          body: [
            { pt: 'Regras de linha mostram só o departamento certo.', en: 'Row rules show only the right department.' },
            { pt: 'Vendas vê Vendas; Finanças vê Finanças.', en: 'Sales sees Sales; Finance sees Finance.' },
            { pt: 'Uma relação, muitas perspetivas seguras.', en: 'One relation, many safe perspectives.' },
          ],
          notes: { pt: 'Filtre por Departamento para simular o âmbito de cada pessoa.', en: 'Filter by Department to simulate each person\'s scope.' },
          method: { pt: 'Peça um departamento ao público e aplique o filtro.', en: 'Ask the audience for a department and apply the filter.' },
          seconds: 90,
        },
        {
          id: 'edit-rights',
          title: { pt: 'Editar com responsabilidade', en: 'Editing with responsibility' },
          body: {
            pt: 'A coluna "Pode editar" torna explícito quem tem mão na massa. Os outros consultam em paz, sem risco de estragar.',
            en: 'The "Can edit" column makes explicit who has hands on the data. The rest consult in peace, with no risk of breaking things.',
          },
          notes: { pt: 'Aponte para Viewers com "Pode editar" a falso.', en: 'Point at Viewers with "Can edit" set to false.' },
          seconds: 75,
        },
        {
          id: 'audit',
          title: { pt: 'Rasto que se segue', en: 'A trail you can follow' },
          body: {
            pt: 'Cada alteração fica registada com autor e momento. Se algo correr mal, sabe exatamente onde olhar — e dorme melhor.',
            en: 'Every change is logged with author and timestamp. If something goes wrong, you know exactly where to look — and you sleep better.',
          },
          notes: { pt: 'Sublinhe o valor do histórico para conformidade e confiança.', en: 'Stress the value of history for compliance and trust.' },
          seconds: 65,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Papéis claros para ver, editar e administrar.', en: 'Clear roles to view, edit and administer.' },
            { pt: 'Controlo por coluna e por linha numa só relação.', en: 'Column and row control in one relation.' },
            { pt: 'Abra o exemplo de equipa e explore os papéis.', en: 'Open the team example and explore the roles.' },
          ],
          notes: { pt: 'Convide à exploração imediata com o exemplo curado.', en: 'Invite immediate exploration with the curated example.' },
          seconds: 55,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'Quando partilhar se torna um risco', en: 'When sharing becomes a risk' },
          body: {
            pt: 'Toda a gente já recebeu o ficheiro "final_v3_revisto". Quando os dados circulam sem regras, a confiança evapora-se com cada cópia.',
            en: 'Everyone has received the "final_v3_revised" file. When data circulates without rules, trust evaporates with every copy.',
          },
          notes: { pt: 'Ganhe a sala com a dor partilhada antes de propor a solução.', en: 'Win the room with shared pain before proposing the solution.' },
          seconds: 75,
        },
        {
          id: 'concept',
          title: { pt: 'A ideia central: acesso pela função', en: 'The core idea: access by role' },
          body: {
            pt: 'Em vez de gerir permissões pessoa a pessoa, define papéis. Quem entra na função herda o acesso certo no primeiro dia.',
            en: 'Instead of managing permissions person by person, you define roles. Whoever joins the role inherits the right access on day one.',
          },
          notes: { pt: 'Enquadre os papéis como escala, não como burocracia.', en: 'Frame roles as scale, not bureaucracy.' },
          seconds: 75,
        },
        {
          id: 'three-roles',
          title: { pt: 'Os três papéis fundamentais', en: 'The three fundamental roles' },
          body: [
            { pt: 'Viewer: a maioria das pessoas só precisa de ler.', en: 'Viewer: most people only need to read.' },
            { pt: 'Editor: poucos precisam de mudar dados.', en: 'Editor: a few need to change data.' },
            { pt: 'Admin: pouquíssimos governam a estrutura.', en: 'Admin: very few govern the structure.' },
          ],
          notes: { pt: 'Use a coluna Função para mostrar a distribuição realista.', en: 'Use the Role column to show a realistic distribution.' },
          seconds: 90,
        },
        {
          id: 'column-control',
          title: { pt: 'Controlo ao nível da coluna', en: 'Column-level control' },
          body: {
            pt: 'Partilhe a relação inteira e reserve as colunas sensíveis. O Viewer vê o que precisa; o resto fica invisível, não apenas bloqueado.',
            en: 'Share the entire relation and reserve the sensitive columns. The Viewer sees what they need; the rest stays invisible, not merely blocked.',
          },
          notes: { pt: 'Esconda uma coluna delicada e mostre a vista limpa do Viewer.', en: 'Hide a delicate column and show the Viewer\'s clean view.' },
          method: { pt: 'Crie uma coluna "Salário" fictícia e esconda-a ao vivo.', en: 'Create a mock "Salary" column and hide it live.' },
          seconds: 95,
        },
        {
          id: 'row-control',
          title: { pt: 'Controlo ao nível da linha', en: 'Row-level control' },
          body: {
            pt: 'Regras por linha entregam a cada pessoa apenas o seu universo: o seu departamento, a sua região, os seus clientes.',
            en: 'Row rules hand each person only their universe: their department, their region, their customers.',
          },
          notes: { pt: 'Filtre Departamento = Marketing para encenar o âmbito de um editor.', en: 'Filter Department = Marketing to stage an editor\'s scope.' },
          seconds: 90,
        },
        {
          id: 'edit-rights',
          title: { pt: 'Direitos de edição explícitos', en: 'Explicit edit rights' },
          body: [
            { pt: 'A coluna "Pode editar" torna a permissão visível a todos.', en: 'The "Can edit" column makes permission visible to all.' },
            { pt: 'Sem ambiguidade sobre quem mexe e quem consulta.', en: 'No ambiguity about who touches and who consults.' },
          ],
          notes: { pt: 'Compare um Editor e um Viewer lado a lado na relação.', en: 'Compare an Editor and a Viewer side by side in the relation.' },
          seconds: 85,
        },
        {
          id: 'delegation',
          title: { pt: 'Delegar sem abdicar', en: 'Delegate without surrendering' },
          body: {
            pt: 'Um admin pode dar a um colega o papel de editor por um projeto e retirá-lo depois. O acesso acompanha a necessidade, não fica para sempre.',
            en: 'An admin can give a colleague the editor role for one project and revoke it afterwards. Access follows the need, it does not linger forever.',
          },
          notes: { pt: 'Sublinhe a reversibilidade: conceder e retirar é simétrico.', en: 'Stress reversibility: granting and revoking are symmetric.' },
          seconds: 85,
        },
        {
          id: 'audit',
          title: { pt: 'Auditoria e responsabilidade', en: 'Audit and accountability' },
          body: {
            pt: 'Cada criação, edição e remoção fica registada com autor e momento. Numa auditoria, a pergunta "quem fez isto?" tem sempre resposta.',
            en: 'Every creation, edit and deletion is logged with author and timestamp. In an audit, the question "who did this?" always has an answer.',
          },
          notes: { pt: 'Ligue o histórico a requisitos de conformidade reais.', en: 'Tie the history to real compliance requirements.' },
          seconds: 90,
        },
        {
          id: 'compliance',
          title: { pt: 'Conformidade sem dor', en: 'Compliance without pain' },
          body: [
            { pt: 'Mínimo privilégio: cada um só vê o necessário.', en: 'Least privilege: each one sees only what is needed.' },
            { pt: 'Provas de acesso prontas quando o regulador pergunta.', en: 'Access evidence ready when the regulator asks.' },
          ],
          notes: { pt: 'Mostre como os papéis facilitam respostas a auditorias.', en: 'Show how roles ease answering audits.' },
          seconds: 85,
        },
        {
          id: 'rollout',
          title: { pt: 'Como começar na sua equipa', en: 'How to start in your team' },
          body: {
            pt: 'Comece por listar quem vê, quem edita e quem administra. Depois aplique uma relação só, com papéis — e deite fora as cópias soltas.',
            en: 'Start by listing who views, who edits and who administers. Then apply a single relation, with roles — and throw away the loose copies.',
          },
          notes: { pt: 'Dê um plano de três passos concreto e acionável.', en: 'Give a concrete, actionable three-step plan.' },
          seconds: 80,
        },
        {
          id: 'recap',
          title: { pt: 'Partilhar com confiança', en: 'Sharing with confidence' },
          body: [
            { pt: 'Papéis claros substituem permissões caóticas.', en: 'Clear roles replace chaotic permissions.' },
            { pt: 'Controlo por coluna e linha, e rasto auditável.', en: 'Column and row control, and an auditable trail.' },
            { pt: 'Abra o exemplo de equipa e desenhe os seus papéis hoje.', en: 'Open the team example and design your roles today.' },
          ],
          notes: { pt: 'Feche com um convite claro e o exemplo à mão.', en: 'Close with a clear invitation and the example at hand.' },
          seconds: 65,
        },
      ],
    },
  },
});
