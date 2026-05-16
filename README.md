# jspdf-reports

> Skill do Claude para gerar PDFs profissionais e consistentes em projetos TypeScript/JavaScript usando `jspdf@^4.0.0` + `jspdf-autotable@^5.0.7`.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Claude Skill](https://img.shields.io/badge/Claude-Skill-D97757)](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)
[![jsPDF](https://img.shields.io/badge/jspdf-%5E4.0.0-blue)](https://github.com/parallax/jsPDF)
[![autoTable](https://img.shields.io/badge/jspdf--autotable-%5E5.0.7-blue)](https://github.com/simonbengtsson/jsPDF-AutoTable)

## Por que esta skill existe

A maioria dos tutoriais de jsPDF na internet usa APIs que foram **removidas** em `jspdf-autotable@5` (Fev/2025) e `jspdf@4` (Jan/2026). Código copiado dali quebra silenciosamente, ou pior — funciona em browser e falha em Node.

Esta skill resolve três coisas:

1. **APIs corretas pra v4/v5** — só código que compila e roda
2. **Abstração `createReport()`** — centraliza tema, margens, cabeçalho, rodapé e paginação para consistência visual entre relatórios
3. **PT-BR de verdade** — guia completo para embarcar TTF e ter acentuação correta

## Instalação

### Claude Code (terminal)

```bash
# Via OpenSkills (recomendado — sem fork local)
npx openskills install amorimcode/jspdf-reports

# Ou via npx skills (Vercel Labs)
npx skills add amorimcode/jspdf-reports

# Ou manual
git clone https://github.com/amorimcode/jspdf-reports.git ~/.claude/skills/jspdf-reports
```

### Claude.ai (web/desktop)

1. Baixe o ZIP em [Releases](https://github.com/amorimcode/jspdf-reports/releases) (ou clone e zipe a pasta)
2. Acesse **Customize → Skills** nas configurações do Claude.ai
3. Faça upload do ZIP

### Projeto-específico (compartilhar com a equipe)

```bash
mkdir -p .claude/skills
git clone https://github.com/amorimcode/jspdf-reports.git .claude/skills/jspdf-reports
rm -rf .claude/skills/jspdf-reports/.git
git add .claude/skills/jspdf-reports
git commit -m "feat(skills): add jspdf-reports"
```

Todo mundo que clonar o repo passa a ter a skill.

## Como usar

A skill é acionada automaticamente. Basta mencionar algo como:

- _"Crie um relatório PDF com essa tabela de vendas"_
- _"Exporte essa view como PDF"_
- _"Migrar meu código jsPDF v3 para v4"_
- _"Adicionar cabeçalho e numeração de página ao meu PDF"_
- _"Corrigir acentuação em Português no PDF que gerei"_

Claude carrega o `SKILL.md`, navega nas referências quando precisa de detalhe (fontes, imagens, tabelas avançadas, performance) e gera código que compila contra `jspdf@^4` + `jspdf-autotable@^5.0.7`.

## O que tem dentro

```
jspdf-reports/
├── SKILL.md                         Guia principal (gatilhos, princípios, quick reference)
├── assets/
│   ├── createReport.ts              Abstração principal — copie pro seu projeto
│   └── example-salesReport.ts       Exemplo completo de relatório de vendas
├── references/
│   ├── fonts-pt-br.md               Acentuação, TTF embarcada, code splitting
│   ├── images-and-graphics.md       Logos, watermarks, células com imagem, SVG→PDF
│   ├── advanced-tables.md           colSpan, rowSpan, formatação condicional
│   ├── performance.md               Lazy load, Web Workers, bundle size
│   └── migration.md                 Migrar de v2/v3 (jspdf) ou v3/v4 (autotable)
└── scripts/
    ├── scaffold-report.sh           Cria esqueleto de novo relatório no projeto
    └── check-versions.js            Valida versões e detecta APIs deprecated
```

## Quick start (sem instalar a skill)

Se você só quer o código, pega o `assets/createReport.ts` e cola no seu projeto:

```typescript
import { createReport } from './pdf/createReport'

const report = createReport({
  title: 'Relatório de Vendas',
  subtitle: 'Outubro/2026',
  brand: { name: 'Acme Corp' },
})

report.addSection({
  heading: 'Resumo',
  table: {
    head: [['Produto', 'Total']],
    body: [
      ['Item A', 'R$ 1.250,00'],
      ['Item B', 'R$ 800,00'],
    ],
  },
})

report.save('vendas.pdf')
```

Você ganha cabeçalho, rodapé, paginação "X de Y" e formatação consistente sem reinventar.

## Checar projetos existentes

O script `check-versions.js` escaneia código jsPDF antigo e aponta o que precisa migrar:

```bash
node ~/.claude/skills/jspdf-reports/scripts/check-versions.js .
```

Detecta:
- `import autoTable from 'jspdf-autotable'` (default import deprecated em v5)
- `doc.previousAutoTable`, `doc.autoTableEndPosY`, `autoTableAddPageContent` (removidos)
- `data.cell.textPos.x/y` (renomeado)
- `(doc as any).autoTable` (typing legado, hoje desnecessário)

## Compatibilidade

Validada contra:
- ✅ `jspdf@4.0.x`
- ✅ `jspdf-autotable@5.0.x`
- ✅ TypeScript 5.x em modo `strict`
- ✅ Node 20+ e browsers modernos
- ✅ Bundlers: Webpack, Vite, Rollup, Next.js, Remix

A skill **não** cobre `jspdf<4` ou `jspdf-autotable<5` — para esses, veja `references/migration.md` que mostra o caminho de upgrade.

## Stack típica que se beneficia mais

- React/Vue/Svelte SPAs que exportam relatórios PDF
- Aplicações Node geradoras de invoice/contrato/recibo em lambdas ou jobs
- Migração de projetos jsPDF antigos para v4/v5

## Contribuindo

PRs são bem-vindas. Antes de abrir:

1. Mantenha o SKILL.md sob ~500 linhas (regra de progressive disclosure)
2. Conteúdo extenso vai pra `references/` ou `assets/`
3. Qualquer código em `assets/*.ts` precisa compilar com `tsc --strict` contra `jspdf@^4` + `jspdf-autotable@^5`
4. Teste o `check-versions.js` antes de mexer nele

```bash
git clone https://github.com/amorimcode/jspdf-reports.git
cd jspdf-reports
npm install --no-save typescript jspdf@^4 jspdf-autotable@^5
npx tsc --noEmit --strict --moduleResolution bundler --skipLibCheck assets/createReport.ts
```

## Roadmap

- [ ] Asset `createInvoice.ts` — template específico de nota fiscal/invoice
- [ ] Reference `charts.md` — gráficos inline (barras, pizza) sem dep extra
- [ ] Action de CI no GitHub que roda `check-versions.js` em PRs

## Créditos

Adaptada da [skill oficial `pdf` da Anthropic](https://github.com/anthropics/skills/tree/main/skills/pdf), com foco em **geração** (não manipulação) e na stack TypeScript/jsPDF v4 + autotable v5.

## Licença

[MIT](LICENSE)
