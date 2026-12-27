import { foldAccents } from "./lexical";

/**
 * The corpus and the embedding model are English, the site is in seven
 * languages. Each rule adds the English words the corpus uses for a topic, so
 * "¿Dónde vive Marc?" reaches the same chunks as "Where is Marc based?".
 * Patterns run on lower-cased, accent-folded text and match from a word start.
 */
const RULES: ReadonlyArray<readonly [pattern: string, terms: string]> = [
  // Location
  [
    "where|locat|live|donde|vive|ubica|reside|on viu|on es|wo|wohn|ansassig|standort|ou|habite|situe|dove|abita|onde|mora",
    "based Barcelona Spain",
  ],
  // Remote work and availability
  [
    "remot|teletrabaj|teletreball|fernarbeit|homeoffice|home office|distance|teletravail|distanza|teletrabalho|hybrid|hibrid",
    "open remote roles",
  ],
  [
    "hir|availab|recruit|disponib|contrat|fichar|verfugbar|einstell|embauch|recrut|dispo|assum|open to|abiert|obert|offen|ouvert|apert|abert",
    "open roles partnerships",
  ],
  // Spoken languages
  [
    "speak|spoken|idioma|habla|parla|llengu|lengua|sprach|sprich|langue|lingu",
    "languages Spanish Catalan English",
  ],
  // Work history
  [
    "career|employ|worked|years|experien|trabaj|laboral|trajectoria|trayectoria|treball|feina|erfahrung|beruf|arbeit|gearbeitet|carriere|travail|esperienz|lavor|trabalh|carreira",
    "experience enterprise Dynatrace software engineer",
  ],
  // Current role and who he is
  [
    "who|current|role|job|title|quien|cargo|puesto|actual|qui es|carrec|wer|rolle|derzeit|aktuell|stelle|qui est|poste|actuel|chi e|ruol|attual|quem|funcao|atual",
    "CEO CTO Fors Corp engineer",
  ],
  // Education
  [
    "stud|degree|educat|universit|formaci|estudi|titul|ausbildung|abschluss|etud|diplom|formation|laurea|formac|licenciatura|curso",
    "education degree studied",
  ],
  // Contact
  [
    "contact|email|e-mail|mail|reach|correo|correu|escrib|escri|kontakt|erreich|joindre|contatt|scriv",
    "contact mailbox developer@marcfors.com LinkedIn",
  ],
  // Skills
  [
    "skill|stack|tech|habilidad|tecnolog|habilitat|kenntniss|fahigkeit|technolog|kompetenz|competen|compete|abilita",
    "skills TypeScript React Python",
  ],
  // AI work
  [
    "ai|ia|ki|llm|artificial|kunstliche|artificiel|artificiale|intelligen|inteligen|intel.ligen",
    "AI LLM agents RAG LMaaS Kevin Forsight",
  ],
  // Projects
  [
    "project|proyect|project|projekt|projet|progett|projeto|portfolio|portafoli|built|build",
    "projects case study",
  ],
];

/** Short stems would match inside unrelated words, so they must be whole words. */
const WHOLE_WORD_MAX = 4;

function ruleRegExp(pattern: string): RegExp {
  const alternatives = pattern
    .split("|")
    .map((stem) => (stem.length <= WHOLE_WORD_MAX ? `${stem}(?![\\p{L}\\p{N}])` : stem));
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${alternatives.join("|")})`, "u");
}

const COMPILED = RULES.map(([pattern, terms]) => [ruleRegExp(pattern), terms] as const);

/** The question, followed by the corpus's own English words for its topics. */
export function expandQuestion(question: string): string {
  const folded = foldAccents(question.toLowerCase());
  const terms = COMPILED.filter(([pattern]) => pattern.test(folded)).map(([, text]) => text);
  return terms.length === 0 ? question : `${question} ${terms.join(" ")}`;
}
