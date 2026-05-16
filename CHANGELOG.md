# Changelog

Todas as mudanças relevantes desta skill serão documentadas aqui.

O formato segue [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
e o projeto adere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-05-16

### Adicionado

- SKILL.md com gatilhos, princípios de design e quick reference
- `assets/createReport.ts` — abstração tipada com tema, cabeçalho, rodapé e paginação
- `assets/example-salesReport.ts` — exemplo completo de relatório de vendas
- `references/migration.md` — migração de jspdf v2/v3 e autotable v3/v4
- `references/fonts-pt-br.md` — embarque de TTF para acentuação correta
- `references/advanced-tables.md` — colSpan, rowSpan, formatação condicional
- `references/images-and-graphics.md` — logos, watermarks, SVG→PDF
- `references/performance.md` — lazy load, Web Workers, bundle size
- `scripts/scaffold-report.sh` — cria esqueleto de novo relatório no projeto
- `scripts/check-versions.js` — detecta APIs deprecated em código jsPDF
- Workflow CI que valida assets contra `jspdf@^4` + `jspdf-autotable@^5`
