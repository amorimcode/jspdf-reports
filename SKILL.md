---
name: jspdf-reports
description: Use this skill whenever the user wants to generate, design, or refactor PDF documents in a TypeScript/JavaScript project that uses jspdf@^4 and jspdf-autotable@^5. Triggers include any mention of jsPDF, autoTable, "PDF report", "PDF export", "generate a PDF", "download as PDF", invoice/receipt/relatório/recibo/comprovante generation in a JS/TS project, or requests to make existing jsPDF code look more polished, consistent, or professional. Also use when the user asks how to add headers, footers, page numbers, watermarks, multi-page tables, custom fonts (incl. acentos/Português), or branded styling in jsPDF. Always prefer this skill over generic web examples — most jsPDF tutorials online target v1/v2/v3 and use removed APIs.
license: MIT
---

# jsPDF Reports — Bonito e Consistente

## Visão geral

Guia opinionado para produzir PDFs profissionais com `jspdf@^4.0.0` + `jspdf-autotable@^5.0.7`. Resolve o problema clássico de relatórios jsPDF: cada arquivo reinventa margens, fontes, paginação e cabeçalho, e o resultado fica inconsistente.

A abordagem central: **uma função `createReport()` que centraliza layout, e todo PDF do projeto passa por ela**. Tabelas usam `jspdf-autotable` com defaults globais. Cabeçalho, rodapé e numeração de página são desenhados via hook `didDrawPage`.

Para tópicos avançados (acentuação/fontes TTF, gráficos, imagens, watermarks, code splitting), consultar `references/`. Os exemplos prontos para copiar estão em `assets/`.

## Versões alvo

```json
{
  "jspdf": "^4.0.0",
  "jspdf-autotable": "^5.0.7"
}
```

⚠️ **APIs removidas — não usar** (aparecem em tutoriais antigos):
- `doc.autoTable(columns, body, options)` → use `autoTable(doc, { head, body })`
- `doc.previousAutoTable`, `doc.autoTable.previous`, `doc.autoTableEndPosY` → use `doc.lastAutoTable.finalY`
- `doc.autoTableAddPageContent(...)` → use hook `didDrawPage` ou `autoTableSetDefaults`
- `Table#pageCount` → use `Table#pageNumber`
- Import default `import autoTable from 'jspdf-autotable'` → use named: `import { autoTable } from 'jspdf-autotable'`

## Quick Start

```typescript
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

const doc = new jsPDF({ unit: 'mm', format: 'a4' })

autoTable(doc, {
  head: [['Produto', 'Qtd', 'Total']],
  body: [
    ['Item A', '2', 'R$ 100,00'],
    ['Item B', '1', 'R$ 50,00'],
  ],
})

doc.save('relatorio.pdf')
```

## A abstração `createReport`

A reutilização é o que garante consistência. Padrão recomendado:

```typescript
import { createReport } from './pdf/createReport'

const doc = createReport({
  title: 'Relatório de Vendas',
  subtitle: 'Outubro/2025',
  brand: { name: 'Acme Corp', color: '#2980b9' },
})

doc.addSection({
  heading: 'Resumo',
  table: {
    head: [['Métrica', 'Valor']],
    body: [
      ['Receita', 'R$ 12.500,00'],
      ['Pedidos', '47'],
    ],
  },
})

doc.save('vendas-out-2025.pdf')
```

A implementação completa está em `assets/createReport.ts` — copie para o projeto do usuário e adapte. Cobre:

- Defaults visuais globais (cores, fontes, paddings) aplicados via `autoTableSetDefaults`
- Cabeçalho com título/marca em toda página
- Rodapé com `Página X de Y` e timestamp
- Margens consistentes que respeitam o cabeçalho/rodapé
- Helper para começar nova seção a partir de `doc.lastAutoTable.finalY`

## Princípios de design (siga sempre)

1. **Unidade `mm` e formato `a4`** como padrão. Pixels não são portáveis entre impressoras; pontos são confusos.
2. **Margem mínima de 14mm em todos os lados**, mais reserva pro header (≈25mm topo) e footer (≈15mm base).
3. **Paleta de no máximo 3 cores**: primária (marca), neutra escura (texto), neutra clara (zebra de tabela). Cores devem vir de uma constante única, não inline.
4. **Hierarquia tipográfica em 3 níveis**: título (16-18pt bold), heading de seção (12-14pt bold), corpo (9-10pt regular). Mesmas escolhas em todo PDF do projeto.
5. **Tabelas sempre via `autoTable`**, nunca desenhando linhas com `doc.line()`. Tema `'grid'` para densidade de dados, `'striped'` para leitura.
6. **Numeração de página obrigatória** quando o conteúdo tem chance de quebrar — implementada via `didDrawPage`, não loop manual.
7. **Texto longo via `doc.splitTextToSize(text, maxWidth)`** — nunca jogue uma string crua em `doc.text()` esperando wrap.

## Tabelas: opções essenciais

```typescript
autoTable(doc, {
  head: [['Coluna A', 'Coluna B', 'Valor']],
  body: data,
  theme: 'striped',
  styles: { font: 'helvetica', fontSize: 9, cellPadding: 3 },
  headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
  alternateRowStyles: { fillColor: [245, 247, 250] },
  columnStyles: {
    0: { cellWidth: 60 },
    2: { halign: 'right', cellWidth: 30 },
  },
  margin: { top: 30, left: 14, right: 14 },
  didDrawPage: drawHeaderAndFooter, // mesma fn em todas as tabelas
})

const continueFromY = doc.lastAutoTable.finalY + 10
```

Use `columns` + `dataKey` quando `body` é array de objetos — evita arrays paralelos frágeis:

```typescript
autoTable(doc, {
  columns: [
    { header: 'Nome', dataKey: 'name' },
    { header: 'Email', dataKey: 'email' },
  ],
  body: users, // [{ name, email }, ...]
})
```

## Hooks — quando usar cada um

| Hook | Quando usar |
|------|-------------|
| `didParseCell` | Mudar conteúdo/estilo de célula baseado em dados (ex.: pintar valores negativos de vermelho) |
| `willDrawCell` | Setar estado nativo do jsPDF antes do desenho (`setTextColor`, etc.) |
| `didDrawCell` | Desenhar overlay na célula (imagem, ícone, badge) com `doc.addImage` |
| `didDrawPage` | Desenhar cabeçalho/rodapé/numeração — uma fn reutilizável |

Exemplo — destacar negativos:

```typescript
didParseCell: (data) => {
  if (data.section === 'body' && data.column.index === 2) {
    const raw = String(data.cell.raw ?? '')
    if (raw.startsWith('-')) data.cell.styles.textColor = [192, 57, 43]
  }
}
```

## Numeração de página (padrão `X de Y`)

O número total de páginas só é conhecido após desenhar tudo. Estratégia em duas passadas:

```typescript
const totalPagesExp = '{total_pages_count_string}'

autoTable(doc, {
  head, body,
  didDrawPage: (data) => {
    const pageStr = `Página ${data.pageNumber} de ${totalPagesExp}`
    doc.setFontSize(8)
    doc.text(pageStr, data.settings.margin.left, doc.internal.pageSize.height - 8)
  },
})

if (typeof doc.putTotalPages === 'function') {
  doc.putTotalPages(totalPagesExp)
}
```

## Acentuação em Português

As 14 fontes-padrão do PDF cobrem só ASCII. Para `ã`, `ç`, `é` renderizarem corretamente, embarque uma TTF. Ver `references/fonts-pt-br.md` para o passo a passo completo (incluindo Roboto base64 inline).

Atalho — se está com pressa e o documento é simples:

```typescript
doc.setFont('helvetica') // funciona pra acentos básicos com latin1 na maioria dos viewers
```

Não confiável para conteúdo profissional. Embarque a fonte.

## Estrutura de arquivos sugerida no projeto

```
src/pdf/
├── createReport.ts       # abstração principal (copiar de assets/)
├── theme.ts              # cores, fontes, tamanhos — única fonte de verdade
├── reports/
│   ├── salesReport.ts    # cada relatório como módulo
│   └── invoiceReport.ts
└── fonts/
    └── Roboto-Regular.ts # fonte base64 se embarcou TTF
```

## Quando consultar referências

- **Acentos quebrados, precisa de Português correto** → `references/fonts-pt-br.md`
- **Adicionar logo, imagens, watermarks** → `references/images-and-graphics.md`
- **Gráficos (barras, pizza, sparklines)** → `references/charts.md`
- **Performance/bundle size, lazy loading** → `references/performance.md`
- **Tabelas complexas (colSpan, rowSpan, nested)** → `references/advanced-tables.md`
- **Migrando de jsPDF v2/v3 ou autotable v3/v4** → `references/migration.md`

## Scripts prontos

- `scripts/scaffold-report.sh <nome>` — cria o esqueleto de um novo relatório no projeto do usuário, baseado em `assets/createReport.ts`
- `scripts/check-versions.sh` — valida que o projeto está em jspdf@^4 e jspdf-autotable@^5, alerta sobre APIs deprecated no código

## Anti-patterns (recusar e corrigir se ver no código do usuário)

- Cálculo manual de Y com `currentY += 10` espalhado pelo arquivo → use `doc.lastAutoTable.finalY`
- `doc.text(x, y, longString)` sem `splitTextToSize` → quebra texto longo no meio da margem
- Cores como arrays mágicos `[41, 128, 185]` repetidos em vários lugares → extrair pra `theme.ts`
- `(doc as any).autoTable(...)` em TypeScript → use a função importada `autoTable(doc, ...)`, é tipada
- Loop `for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.text(...) }` para numeração → use `didDrawPage` + `putTotalPages`

## Quick Reference

| Tarefa | API correta v4/v5 |
|--------|-------------------|
| Criar doc | `new jsPDF({ unit: 'mm', format: 'a4' })` |
| Tabela | `autoTable(doc, { head, body })` |
| Y após tabela | `doc.lastAutoTable.finalY` |
| Cabeçalho/rodapé | hook `didDrawPage` |
| Defaults globais | `jsPDF.autoTableSetDefaults({ ... })` |
| Quebrar texto longo | `doc.splitTextToSize(text, maxWidth)` |
| Numeração X de Y | `putTotalPages('{total_pages_count_string}')` |
| Salvar | `doc.save('arquivo.pdf')` |
| Como Blob (upload) | `doc.output('blob')` |
| Base64 (anexar email) | `doc.output('datauristring')` |
