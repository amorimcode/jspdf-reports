# Tabelas Avançadas

## Mesclando células (colSpan / rowSpan)

`autoTable` aceita objetos no lugar de strings nas células para configurar spans:

```typescript
autoTable(doc, {
  head: [
    [
      { content: 'Período', colSpan: 2, styles: { halign: 'center' } },
      { content: 'Resultado', colSpan: 2, styles: { halign: 'center' } },
    ],
    ['Início', 'Fim', 'Receita', 'Lucro'],
  ],
  body: [
    ['Jan/25', 'Mar/25', 'R$ 120k', 'R$ 30k'],
    ['Abr/25', 'Jun/25', 'R$ 150k', 'R$ 45k'],
  ],
})
```

rowSpan funciona igual:

```typescript
body: [
  [
    { content: 'Q1', rowSpan: 3, styles: { valign: 'middle', halign: 'center' } },
    'Janeiro', 'R$ 40k',
  ],
  ['Fevereiro', 'R$ 35k'],
  ['Março', 'R$ 45k'],
]
```

## Linha de totais (footer)

```typescript
autoTable(doc, {
  head: [['Produto', 'Qtd', 'Total']],
  body: items.map(i => [i.name, i.qty, i.total]),
  foot: [[
    { content: 'TOTAL', colSpan: 2, styles: { halign: 'right', fontStyle: 'bold' } },
    { content: grandTotal, styles: { fontStyle: 'bold' } },
  ]],
  showFoot: 'lastPage',  // footer só na última página
})
```

`showFoot` aceita `'everyPage'` (padrão), `'lastPage'`, ou `'never'`.

## Formatação condicional por dado

Tipos de números, status, valores fora de range — use `didParseCell`:

```typescript
autoTable(doc, {
  head: [['Cliente', 'Status', 'Valor']],
  body: data,
  didParseCell: (data) => {
    if (data.section !== 'body') return

    if (data.column.index === 1) {
      const status = String(data.cell.raw)
      if (status === 'Atrasado') {
        data.cell.styles.fillColor = [255, 230, 230]
        data.cell.styles.textColor = [192, 57, 43]
        data.cell.styles.fontStyle = 'bold'
      } else if (status === 'Pago') {
        data.cell.styles.textColor = [39, 174, 96]
      }
    }

    if (data.column.index === 2) {
      const value = Number(data.cell.raw)
      if (value < 0) data.cell.styles.textColor = [192, 57, 43]
      data.cell.styles.halign = 'right'
    }
  },
})
```

## Quebra de página controlada

Por padrão, `autoTable` quebra páginas automaticamente. Para forçar uma linha a NÃO ser dividida no meio:

```typescript
autoTable(doc, {
  body: data,
  rowPageBreak: 'avoid',  // evita quebrar uma linha no meio
})
```

Para forçar quebra de página antes de uma seção, encerre a tabela atual e use `doc.addPage()` antes da próxima.

## Tabelas lado a lado

Não é nativo. Truque: rode `autoTable` com `margin.left` e `tableWidth` ajustados para a primeira tabela, salve o `finalY`, depois rode a segunda com `startY: cursorBeforeFirst` e margem deslocada:

```typescript
const startY = 30
const pageWidth = doc.internal.pageSize.getWidth()
const colWidth = (pageWidth - 14 * 3) / 2  // 14mm margem em 3 espaços

autoTable(doc, {
  startY,
  head: [['Esquerda', 'Valor']],
  body: leftData,
  margin: { left: 14 },
  tableWidth: colWidth,
})

autoTable(doc, {
  startY,
  head: [['Direita', 'Valor']],
  body: rightData,
  margin: { left: 14 + colWidth + 14 },
  tableWidth: colWidth,
})
```

## Estilos por seção (head/body/foot)

```typescript
autoTable(doc, {
  styles: { fontSize: 9 },              // todos
  headStyles: { fillColor: [...], fontStyle: 'bold' },
  bodyStyles: { textColor: [44, 62, 80] },
  footStyles: { fillColor: [230, 230, 230], fontStyle: 'bold' },
  alternateRowStyles: { fillColor: [248, 250, 252] },
})
```

## Texto multilinha em célula

Funciona automaticamente — `autoTable` quebra strings longas respeitando `cellWidth`. Para forçar quebra explícita, use `\n`:

```typescript
body: [
  ['Endereço', 'Rua das Flores, 123\nBairro Centro\nCampinas/SP'],
]
```

## Imagens em células

Ver `images-and-graphics.md` — usa `didDrawCell` + `doc.addImage`.

## Performance com muitas linhas

Para tabelas com 500+ linhas:

1. Considere paginação em nível de domínio (gerar um PDF por mês ao invés de um único anual)
2. Desligue `alternateRowStyles` se não for visualmente necessário (cada linha vira menos trabalho)
3. Use `theme: 'plain'` se a estética permitir — menos shapes renderizadas
4. Evite `didParseCell` ou `didDrawCell` complexos — são chamados N vezes

Benchmark típico em laptop moderno:
- 100 linhas: <100ms
- 1.000 linhas: ~500ms
- 10.000 linhas: 5-15s (e PDFs ficam pesados — considere split)

## Posicionando texto fora da tabela

`doc.lastAutoTable.finalY` te dá o Y onde a tabela terminou:

```typescript
autoTable(doc, { /* ... */ })

const y = doc.lastAutoTable.finalY + 10
doc.text('Observações:', 14, y)
doc.text('Total apurado conforme dados acima.', 14, y + 6)
```

## Mesma configuração em várias tabelas

Use `autoTableSetDefaults` no bootstrap (visto em `createReport.ts`) — qualquer chamada `autoTable` posterior herda esses defaults. Útil para padronizar:

```typescript
jsPDF.autoTableSetDefaults({
  styles: { font: 'Roboto', fontSize: 9 },
  headStyles: { fillColor: [41, 128, 185] },
  margin: { left: 14, right: 14 },
})
```
