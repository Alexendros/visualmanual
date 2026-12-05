// Genera entrada de CHANGELOG desde commits convencionales
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const CHANGELOG = join(ROOT, 'CHANGELOG.md')
const VERSION = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim()

/**
 *
 */
function getCommitsSinceLastTag() {
  try {
    const lastTag = execSync("git describe --tags --abbrev=0 2>/dev/null || echo ''", {
      encoding: 'utf8'
    }).trim()
    const range = lastTag ? `${lastTag}..HEAD` : 'HEAD'
    const log = execSync(`git log ${range} --pretty=format:"%s%n%b%n---"`, { encoding: 'utf8' })
    return log.split('\n---').filter(c => c.trim())
  } catch {
    return []
  }
}

/**
 *
 * @param commit
 */
function categorize(commit) {
  const match = commit.match(
    /^(build|feat|fix|refactor|chore|docs|test|perf|ci|style)(\(.+\))?:?\s+(.+)/i
  )
  if (!match) return { type: 'other', scope: '', description: commit.trim() }
  return {
    type: match[1],
    scope: match[2] ? match[2].slice(1, -1) : '',
    description: match[3].trim()
  }
}

/**
 *
 */
function generateEntry() {
  const date = new Date().toISOString().split('T')[0]
  const commits = getCommitsSinceLastTag()
  const categorized = {
    build: [],
    feat: [],
    fix: [],
    refactor: [],
    chore: [],
    docs: [],
    test: [],
    perf: [],
    ci: [],
    style: [],
    other: []
  }
  for (const c of commits) {
    const cat = categorize(c)
    categorized[cat.type].push(cat)
  }

  let output = `## ${VERSION} · ${date}\n\n`
  const sectionOrder = [
    'feat',
    'fix',
    'refactor',
    'perf',
    'build',
    'chore',
    'docs',
    'test',
    'ci',
    'style',
    'other'
  ]
  const sectionTitles = {
    feat: 'Nuevas características',
    fix: 'Correcciones',
    refactor: 'Refactorización',
    perf: 'Rendimiento',
    build: 'Build y empaquetado',
    chore: 'Mantenimiento',
    docs: 'Documentación',
    test: 'Tests',
    ci: 'CI/CD',
    style: 'Estilo',
    other: 'Otros'
  }

  for (const type of sectionOrder) {
    const items = categorized[type]
    if (items.length === 0) continue
    output += `### ${sectionTitles[type]}\n`
    for (const item of items) {
      const scopePart = item.scope ? ` (${item.scope})` : ''
      output += `- ${item.description}${scopePart}\n`
    }
    output += '\n'
  }

  if (commits.length === 0) {
    output += 'Sin cambios desde la versión anterior.\n\n'
  }

  process.stdout.write(output)
}

generateEntry()
