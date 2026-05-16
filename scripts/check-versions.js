#!/usr/bin/env node
/**
 * check-versions.js
 *
 * Valida que o projeto está usando jspdf@^4 e jspdf-autotable@^5,
 * e procura por APIs deprecated/removidas no código fonte.
 *
 * Uso: node check-versions.js [diretorio-do-projeto]
 */

const fs = require('fs')
const path = require('path')

const projectRoot = process.argv[2] || process.cwd()
const pkgPath = path.join(projectRoot, 'package.json')

if (!fs.existsSync(pkgPath)) {
  console.error(`❌ package.json não encontrado em ${projectRoot}`)
  process.exit(1)
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
const deps = { ...pkg.dependencies, ...pkg.devDependencies }

let issues = 0

function warn(msg) {
  console.log(`⚠️  ${msg}`)
  issues++
}

function ok(msg) {
  console.log(`✅ ${msg}`)
}

console.log(`\nVerificando ${pkgPath}\n`)

const jspdfVersion = deps['jspdf']
const autotableVersion = deps['jspdf-autotable']

if (!jspdfVersion) {
  warn('jspdf não está nas dependências')
} else if (!/^[\^~]?4\./.test(jspdfVersion)) {
  warn(`jspdf está em "${jspdfVersion}" — alvo recomendado: ^4.0.0`)
} else {
  ok(`jspdf ${jspdfVersion}`)
}

if (!autotableVersion) {
  warn('jspdf-autotable não está nas dependências')
} else if (!/^[\^~]?5\./.test(autotableVersion)) {
  warn(`jspdf-autotable está em "${autotableVersion}" — alvo recomendado: ^5.0.7`)
} else {
  ok(`jspdf-autotable ${autotableVersion}`)
}

const deprecatedPatterns = [
  {
    pattern: /import\s+autoTable\s+from\s+['"]jspdf-autotable['"]/,
    msg: 'Default import de autoTable (deprecated em v5)',
    fix: "Use: import { autoTable } from 'jspdf-autotable'",
  },
  {
    pattern: /\bpreviousAutoTable\b/,
    msg: 'previousAutoTable foi removido',
    fix: 'Use: doc.lastAutoTable',
  },
  {
    pattern: /autoTable\.previous/,
    msg: 'doc.autoTable.previous foi removido',
    fix: 'Use: doc.lastAutoTable',
  },
  {
    pattern: /autoTableEndPosY/,
    msg: 'doc.autoTableEndPosY foi removido',
    fix: 'Use: doc.lastAutoTable.finalY',
  },
  {
    pattern: /autoTableAddPageContent/,
    msg: 'doc.autoTableAddPageContent foi removido',
    fix: "Use o hook didDrawPage ou jsPDF.autoTableSetDefaults({ didDrawPage: ... })",
  },
  {
    pattern: /textPos\.[xy]/,
    msg: 'data.cell.textPos.x/y foi renomeado',
    fix: 'Use: data.cell.x / data.cell.y',
  },
  {
    pattern: /\(\s*doc\s+as\s+any\s*\)\s*\.\s*autoTable/,
    msg: '(doc as any).autoTable não é mais necessário (typings melhoraram em v5)',
    fix: 'Use a função importada: autoTable(doc, options)',
  },
  {
    pattern: /\bfillStyle\s*:\s*['"][DFS]+['"]/,
    msg: 'styles.fillStyle é legado',
    fix: 'Derive de lineWidth + fillColor',
  },
]

const scanExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs'])
const skipDirs = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'out'])

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(full)
    } else if (scanExtensions.has(path.extname(entry.name))) {
      const content = fs.readFileSync(full, 'utf8')
      for (const { pattern, msg, fix } of deprecatedPatterns) {
        const lines = content.split('\n')
        lines.forEach((line, i) => {
          if (pattern.test(line)) {
            warn(`${path.relative(projectRoot, full)}:${i + 1} — ${msg}`)
            console.log(`     ${fix}`)
            console.log(`     ${line.trim()}`)
          }
        })
      }
    }
  }
}

console.log('\nVerificando código fonte...\n')

const srcDirs = ['src', 'app', 'lib', 'pages', 'components'].filter((d) =>
  fs.existsSync(path.join(projectRoot, d))
)

if (srcDirs.length === 0) {
  console.log('Nenhum diretório src/, app/, lib/, pages/, components/ encontrado. Escaneando raiz.')
  walk(projectRoot)
} else {
  for (const d of srcDirs) walk(path.join(projectRoot, d))
}

console.log()
if (issues === 0) {
  console.log('✅ Tudo certo. Nenhuma API deprecated detectada.')
  process.exit(0)
} else {
  console.log(`Encontrados ${issues} pontos a corrigir.`)
  console.log('Consulte references/migration.md para o guia completo.')
  process.exit(1)
}
