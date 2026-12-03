import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'profile', 'projects');
const owner = 'SatriaPK';
const token = process.env.GITHUB_TOKEN;
const projects = [
  { name: 'hardware-catalog-pipeline', description: 'A pipeline for collecting and organizing hardware catalog data.' },
  { name: 'klasifikasi_suara_burung', description: 'Bird sound classification using machine learning.' },
  { name: 'thymidra-scavange-tracker', description: 'A scavenger hunt tracking application.' },
  { name: 'sistem-manajemen-mahasiswa', description: 'A student management system.' },
  { name: 'tungku-erp', description: 'An ERP system for managing business operations.' },
];

const escapeXml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}[char]));

function text(value, x, y, size, color, weight = 400) {
  return `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${escapeXml(value)}</text>`;
}

async function fetchRepository(repository) {
  const url = `https://api.github.com/repos/${owner}/${repository.name}`;
  const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'SatriaPK-profile-project-cards',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { headers });

  if (!response.ok) {
    throw new Error(`GitHub API request failed for ${repository.name}: HTTP ${response.status}`);
  }

  return response.json();
}

function renderCard(repository, project) {
  const width = 280;
  const height = 130;
  const title = repository.name;
  const description = project.description;
  const language = repository.language || 'Multiple technologies';
  const stars = new Intl.NumberFormat('en-US').format(repository.stargazers_count);
  const forks = new Intl.NumberFormat('en-US').format(repository.forks_count);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">
  <title id="title">${escapeXml(title)} project card</title>
  <desc id="description">${escapeXml(description)} Main language: ${escapeXml(language)}. ${stars} stars and ${forks} forks.</desc>
  <rect x="1" y="1" width="278" height="128" rx="8" fill="#0d1117" stroke="#30363d" />
  <g transform="translate(18 20)" fill="#8b949e"><path d="M7 2C3.1 2 0 5.1 0 9c0 3.1 2 5.8 4.8 6.7.4.1.5-.2.5-.4v-1.4c-2 .4-2.5-.5-2.7-1-.1-.3-.5-1-.9-1.2-.3-.2-.8-.6 0-.6.7 0 1.2.6 1.4.9.8 1.3 2.1.9 2.6.7.1-.6.3-1 .6-1.2-1.8-.2-3.7-.9-3.7-4 0-.9.3-1.6.9-2.2-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.3.9a8 8 0 0 1 4.2 0c1.6-1.1 2.3-.9 2.3-.9.5 1.1.2 1.9.1 2.1.6.6.9 1.3.9 2.2 0 3.1-1.9 3.8-3.7 4 .3.3.6.8.6 1.6v2.3c0 .2.1.5.5.4A7 7 0 0 0 14 9c0-3.9-3.1-7-7-7Z" transform="scale(1.1)"/></g>
  ${text(title, 42, 33, 15, '#58a6ff', 600)}
  ${text(description.slice(0, 44) + (description.length > 44 ? '…' : ''), 18, 63, 12, '#8b949e')}
  ${description.length > 44 ? text(description.slice(44, 88) + (description.length > 88 ? '…' : ''), 18, 81, 12, '#8b949e') : ''}
  <circle cx="23" cy="108" r="5" fill="#${languageColor(language)}" />
  ${text(language, 34, 112, 11, '#8b949e')}
  <path d="M196 107a5 5 0 1 0 5 5 5 5 0 0 0-5-5Zm0 2a3 3 0 1 1-3 3 3 3 0 0 1 3-3Z" fill="#8b949e"/>
  ${text(stars, 207, 112, 11, '#8b949e')}
  <path d="M238 108a3 3 0 0 0-3 3v4h2v-3h4v3h2v-4a3 3 0 0 0-3-3h-2Z" fill="#8b949e"/>
  ${text(forks, 249, 112, 11, '#8b949e')}
</svg>
`;
}

function languageColor(language) {
  const colors = {
    JavaScript: 'f1e05a',
    TypeScript: '3178c6',
    Python: '3572a5',
    Dart: '00b4ab',
    PHP: '4f5d95',
    Java: 'b07219',
    'C++': 'f34b7d',
    C: '555555',
    HTML: 'e34c26',
    CSS: '563d7c',
  };
  return colors[language] || '8b949e';
}

await mkdir(outputDirectory, { recursive: true });

for (const project of projects) {
  const repository = await fetchRepository(project);
  const outputPath = path.join(outputDirectory, `${project.name}.svg`);
  await writeFile(outputPath, renderCard(repository, project), 'utf8');
  console.log(`Generated ${path.relative(root, outputPath)}`);
}

const readmePath = path.join(root, 'README.md');
const readme = await readFile(readmePath, 'utf8');
const expectedCards = projects.length;
const actualCards = (readme.match(/profile\/projects\/[a-zA-Z0-9_-]+\.svg/g) || []).length;
if (actualCards !== expectedCards) {
  throw new Error(`README should reference exactly ${expectedCards} generated cards; found ${actualCards}.`);
}