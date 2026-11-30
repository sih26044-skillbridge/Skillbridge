/**
 * Resume parser and skill extraction module.
 * Ported directly from resume_parser.py using pdf-parse for text extraction
 * and the identical SKILL_CATALOG with regex word-boundary matching.
 */

const pdfParse = require('pdf-parse');

// Master Canonical Skill Catalog with Aliases (identical to Python version)
const SKILL_CATALOG = [
  // Languages
  { name: 'Python', category: 'Programming Languages', aliases: ['python', 'python3'] },
  { name: 'Java', category: 'Programming Languages', aliases: ['java', 'core java', 'advanced java'] },
  { name: 'JavaScript', category: 'Programming Languages', aliases: ['javascript', 'js', 'ecmascript'] },
  { name: 'TypeScript', category: 'Programming Languages', aliases: ['typescript', 'ts'] },
  { name: 'C++', category: 'Programming Languages', aliases: ['c++', 'cpp'] },
  { name: 'C#', category: 'Programming Languages', aliases: ['c#', 'c-sharp', 'csharp'] },
  { name: 'PHP', category: 'Programming Languages', aliases: ['php'] },
  { name: 'Ruby', category: 'Programming Languages', aliases: ['ruby'] },
  { name: 'Go', category: 'Programming Languages', aliases: ['golang', 'go_special'] },
  { name: 'Rust', category: 'Programming Languages', aliases: ['rust'] },

  // Web & Frontend / Backend
  { name: 'React', category: 'Web Development', aliases: ['react', 'reactjs', 'react.js', 'react native'] },
  { name: 'Django', category: 'Web Development', aliases: ['django', 'django rest framework', 'drf'] },
  { name: 'Node.js', category: 'Web Development', aliases: ['node', 'nodejs', 'node.js'] },
  { name: 'Express.js', category: 'Web Development', aliases: ['express', 'expressjs', 'express.js'] },
  { name: 'HTML', category: 'Web Development', aliases: ['html', 'html5'] },
  { name: 'CSS', category: 'Web Development', aliases: ['css', 'css3', 'tailwind', 'tailwind css', 'bootstrap'] },
  { name: 'Next.js', category: 'Web Development', aliases: ['nextjs', 'next.js'] },
  { name: 'Angular', category: 'Web Development', aliases: ['angular', 'angularjs'] },
  { name: 'Vue.js', category: 'Web Development', aliases: ['vue', 'vuejs', 'vue.js'] },
  { name: 'FastAPI', category: 'Web Development', aliases: ['fastapi', 'fast-api'] },
  { name: 'Flask', category: 'Web Development', aliases: ['flask'] },

  // Databases
  { name: 'SQL', category: 'Databases', aliases: ['sql', 'rdbms'] },
  { name: 'PostgreSQL', category: 'Databases', aliases: ['postgresql', 'postgres', 'psql'] },
  { name: 'MongoDB', category: 'Databases', aliases: ['mongodb', 'mongo'] },
  { name: 'MySQL', category: 'Databases', aliases: ['mysql'] },
  { name: 'Redis', category: 'Databases', aliases: ['redis'] },
  { name: 'SQLite', category: 'Databases', aliases: ['sqlite', 'sqlite3'] },

  // AI, Data Science & Machine Learning
  { name: 'Machine Learning', category: 'AI & Data Science', aliases: ['machine learning', 'ml'] },
  { name: 'Deep Learning', category: 'AI & Data Science', aliases: ['deep learning', 'dl', 'neural networks', 'ann', 'cnn', 'rnn'] },
  { name: 'Natural Language Processing', category: 'AI & Data Science', aliases: ['natural language processing', 'nlp'] },
  { name: 'TensorFlow', category: 'AI & Data Science', aliases: ['tensorflow', 'tf'] },
  { name: 'PyTorch', category: 'AI & Data Science', aliases: ['pytorch'] },
  { name: 'Pandas', category: 'AI & Data Science', aliases: ['pandas'] },
  { name: 'NumPy', category: 'AI & Data Science', aliases: ['numpy'] },
  { name: 'Scikit-Learn', category: 'AI & Data Science', aliases: ['scikit-learn', 'scikit learn', 'sklearn'] },
  { name: 'Data Analysis', category: 'AI & Data Science', aliases: ['data analysis', 'data analytics', 'exploratory data analysis', 'eda'] },
  { name: 'Excel', category: 'Data & Analytics', aliases: ['excel', 'ms excel', 'microsoft excel', 'spreadsheets'] },
  { name: 'Power BI', category: 'Data & Analytics', aliases: ['power bi', 'powerbi', 'power-bi'] },
  { name: 'Tableau', category: 'Data & Analytics', aliases: ['tableau'] },

  // Cloud & DevOps
  { name: 'AWS', category: 'Cloud & DevOps', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'] },
  { name: 'Docker', category: 'Cloud & DevOps', aliases: ['docker', 'containerization'] },
  { name: 'Kubernetes', category: 'Cloud & DevOps', aliases: ['kubernetes', 'k8s'] },
  { name: 'Git', category: 'Cloud & DevOps', aliases: ['git', 'github', 'gitlab'] },
  { name: 'Linux', category: 'Cloud & DevOps', aliases: ['linux', 'ubuntu', 'bash', 'shell scripting'] },
  { name: 'Azure', category: 'Cloud & DevOps', aliases: ['azure', 'microsoft azure'] },
  { name: 'GCP', category: 'Cloud & DevOps', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
];

const SOFT_SKILL_CATALOG = [
  { name: 'Communication', aliases: ['communication', 'communication skills', 'verbal communication', 'written communication', 'active listening'] },
  { name: 'Teamwork', aliases: ['teamwork', 'team work', 'team player', 'team-oriented', 'collaboration', 'collaborative'] },
  { name: 'Leadership', aliases: ['leadership', 'team leadership', 'led a team'] },
  { name: 'Problem Solving', aliases: ['problem solving', 'troubleshooting'] },
  { name: 'Adaptability', aliases: ['adaptability', 'adaptable', 'flexibility', 'flexible'] },
  { name: 'Time Management', aliases: ['time management', 'prioritization', 'prioritisation', 'prioritizing', 'prioritising'] },
  { name: 'Critical Thinking', aliases: ['critical thinking', 'analytical thinking'] },
  { name: 'Creativity', aliases: ['creativity', 'creative thinking'] },
  { name: 'Conflict Resolution', aliases: ['conflict resolution', 'conflict management'] },
  { name: 'Interpersonal Skills', aliases: ['interpersonal skills', 'interpersonal communication'] },
  { name: 'Presentation Skills', aliases: ['presentation skills', 'presentations'] },
  { name: 'Attention to Detail', aliases: ['attention to detail', 'detail oriented', 'detail-oriented'] },
  { name: 'Organization and Planning', aliases: ['organizational skills', 'organisational skills', 'organization and planning', 'planning skills', 'organized', 'organised'] },
  { name: 'Work Ethic', aliases: ['work ethic', 'strong work ethic'] },
  { name: 'Initiative', aliases: ['initiative', 'self starter', 'self-starter', 'proactive'] },
  { name: 'Mentoring', aliases: ['mentoring', 'mentorship', 'coaching'] },
  { name: 'Empathy', aliases: ['empathy', 'empathetic'] },
  { name: 'Emotional Intelligence', aliases: ['emotional intelligence'] },
  { name: 'Decision Making', aliases: ['decision making', 'decision-making', 'decision making skills'] },
  { name: 'Customer Service', aliases: ['customer service', 'customer support', 'client service'] },
  { name: 'Negotiation', aliases: ['negotiation', 'negotiation skills'] },
  { name: 'Public Speaking', aliases: ['public speaking', 'speech delivery'] },
  { name: 'Learning Agility', aliases: ['quick learner', 'fast learner', 'eager to learn', 'willingness to learn'] },
  { name: 'Multitasking', aliases: ['multitasking', 'multi-tasking'] },
  { name: 'Reliability', aliases: ['reliability', 'reliable', 'dependable'] },
  { name: 'Resilience', aliases: ['resilience', 'resilient'] },
  { name: 'Stress Management', aliases: ['stress management', 'working under pressure', 'works well under pressure'] },
  { name: 'Project Management', aliases: ['project management', 'project coordination'] },
];

/**
 * Extracts plain text from a PDF file buffer.
 * @param {Buffer} buffer - PDF file buffer
 * @returns {Promise<string>} extracted text content
 */
async function extractTextFromPdf(buffer) {
  try {
    const data = await pdfParse(buffer);
    return data.text || '';
  } catch (err) {
    console.error('Error extracting text from PDF:', err.message);
    return '';
  }
}

/**
 * Builds a regex pattern for a given alias, applying special-case handling
 * identical to the Python resume_parser.py implementation.
 * @param {string} alias
 * @returns {RegExp}
 */
function buildPattern(alias) {
  switch (alias) {
    case 'c++':
    case 'cpp':
      return /(?:\bc\+\+|\bcpp\b)/i;
    case 'c#':
    case 'csharp':
    case 'c-sharp':
      return /(?:\bc#\b|\bcsharp\b|\bc-sharp\b)/i;
    case 'go_special':
      return /\bgo\b(?!\s+(?:to|on|ahead|away|into|through|back))/i;
    case 'node':
    case 'nodejs':
    case 'node.js':
      return /(?:\bnode\.js\b|\bnodejs\b|\bnode\s+js\b|\bnode\b(?!\s+(?:red|balancer)))/i;
    case 'react':
    case 'reactjs':
    case 'react.js':
      return /(?:\breact\.js\b|\breactjs\b|\breact\b(?!\s+(?:ion|or|ant)))/i;
    case 'vue':
    case 'vuejs':
    case 'vue.js':
      return /(?:\bvue\.js\b|\bvuejs\b|\bvue\b)/i;
    case 'nextjs':
    case 'next.js':
      return /(?:\bnext\.js\b|\bnextjs\b)/i;
    case 'git':
    case 'github':
    case 'gitlab':
      return /(?:\bgit\b|\bgithub\b|\bgitlab\b)/i;
    case 'java':
      return /\bjava\b(?!\s*script)/i;
    case 'js':
      return /\bjs\b/i;
    case 'ml':
      return /\bml\b/i;
    case 'dl':
      return /\bdl\b/i;
    case 'nlp':
      return /\bnlp\b/i;
    case 'aws':
      return /\baws\b/i;
    case 'gcp':
      return /\bgcp\b/i;
    case 'sql':
      return /\bsql\b/i;
    default: {
      // Escape special regex chars and wrap in word boundaries
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i');
    }
  }
}

/**
 * Identifies and extracts normalized skills from raw text.
 * Uses word-boundary regex to avoid false positives.
 * @param {string} text - raw text from PDF
 * @returns {string[]} sorted list of unique canonical skill names found
 */
function extractSkills(text) {
  if (!text) return [];

  // Normalize text exactly as Python version does
  let normalized = ' ' + text.toLowerCase() + ' ';
  normalized = normalized.replace(/[\r\n\t,;/()\[\]{}:|]/g, ' ');
  normalized = normalized.replace(/\s+/g, ' ');

  const foundSkills = new Set();

  for (const item of SKILL_CATALOG) {
    const canonicalName = item.name;
    const aliases = item.aliases || [canonicalName.toLowerCase()];

    for (const alias of aliases) {
      const pattern = buildPattern(alias);
      if (pattern.test(normalized)) {
        foundSkills.add(canonicalName);
        break; // found this skill, no need to check more aliases
      }
    }
  }

  return Array.from(foundSkills).sort();
}

function extractSoftSkills(text) {
  if (!text) return [];

  const normalized = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const foundSoftSkills = SOFT_SKILL_CATALOG
    .filter(({ aliases }) =>
      aliases.some((alias) => {
        const normalizedAlias = alias.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        return normalized.includes(` ${normalizedAlias} `);
      })
    )
    .map(({ name }) => name);

  return foundSoftSkills.sort();
}

const PROJECT_SECTION_HEADER = /^(?:(?:\d+|[A-Z])[.)]\s*)?(?:(?:academic|personal|key|selected|major|relevant)\s+)?projects?(?:\s+(?:experience|portfolio))?$/i;
const OTHER_SECTION_HEADER = /^(?:(?:\d+|[A-Z])[.)]\s*)?(?:education|academic background|skills?|technical skills|experience|work experience|professional experience|internships?|certifications?|achievements?|publications?|extracurricular activities|awards?|summary|objective|profile|contact|references|languages|coursework|leadership|volunteer experience)$/i;
const DESCRIPTION_START = /^(?:[-*•▪◦‣]\s*|\d+[.)]\s+)/;
const DESCRIPTION_VERB = /^(?:built|created|developed|designed|implemented|engineered|deployed|integrated|led|worked|used|improved|automated|launched|managed|analyzed|analysed|prototyped|programmed|delivered|constructed|implemented|utilized|leveraged|enabled|provides?|develops?|is\s|an\s|a\s)/i;

function cleanProjectLine(line) {
  return line
    .replace(/^[\s•▪◦‣*-]+/, '')
    .replace(/^\d+[.)]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract project titles and descriptions only from a clearly labeled CV projects section.
 * The parser deliberately ignores isolated keywords and entries without descriptive text.
 * @param {string} text - extracted PDF text
 * @returns {{title: string, description: string}[]}
 */
function extractProjects(text) {
  if (!text) return [];

  const lines = text.replace(/\r/g, '\n').split('\n').map((line) => line.trim());
  const projects = [];
  let inProjectsSection = false;
  let currentProject = null;

  const saveCurrentProject = () => {
    if (currentProject && currentProject.description.length >= 20) {
      projects.push({
        title: currentProject.title,
        description: currentProject.description.trim(),
      });
    }
    currentProject = null;
  };

  for (const rawLine of lines) {
    const line = cleanProjectLine(rawLine);
    if (!line) continue;

    if (PROJECT_SECTION_HEADER.test(line)) {
      saveCurrentProject();
      inProjectsSection = true;
      continue;
    }

    if (inProjectsSection && OTHER_SECTION_HEADER.test(line)) {
      saveCurrentProject();
      inProjectsSection = false;
      continue;
    }

    if (!inProjectsSection || /^[-_=]{3,}$/.test(line)) continue;

    const markedAsDescription = DESCRIPTION_START.test(rawLine);
    const projectWithTechnologies = !markedAsDescription && line.match(/^(.{3,80}?)\s+\|\s+(.{3,80})$/);
    if (projectWithTechnologies && !DESCRIPTION_VERB.test(line)) {
      saveCurrentProject();
      currentProject = {
        title: projectWithTechnologies[1].trim(),
        description: `Technologies: ${projectWithTechnologies[2].trim()}`,
      };
      continue;
    }

    const inlineDescription = line.match(/^(.{3,100}?)\s*[:|—–-]\s+(.{20,})$/);
    if (!markedAsDescription && inlineDescription && !DESCRIPTION_VERB.test(line)) {
      saveCurrentProject();
      currentProject = {
        title: inlineDescription[1].trim(),
        description: inlineDescription[2].trim(),
      };
      continue;
    }

    const looksLikeTitle =
      !markedAsDescription &&
      line.length <= 100 &&
      !/[.!?]$/.test(line) &&
      !DESCRIPTION_VERB.test(line) &&
      line.split(/\s+/).length <= 12;

    if (looksLikeTitle) {
      saveCurrentProject();
      currentProject = { title: line, description: '' };
      continue;
    }

    if (currentProject) {
      currentProject.description = `${currentProject.description} ${line}`.trim();
    }
  }

  saveCurrentProject();
  return projects;
}

module.exports = {
  extractTextFromPdf,
  extractSkills,
  extractSoftSkills,
  extractProjects,
  SKILL_CATALOG,
  SOFT_SKILL_CATALOG,
};
