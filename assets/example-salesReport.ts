/**
 * Exemplo completo: relatório de vendas mensal.
 *
 * Demonstra:
 * - Uso de createReport
 * - Múltiplas seções
 * - Tabela com formatação condicional (valores negativos em vermelho)
 * - Linha de totais (foot)
 * - Parágrafos com texto longo (splitTextToSize automático)
 *
 * Pré-requisitos:
 *   npm install jspdf@^4 jspdf-autotable@^5
 *
 * Ao copiar para seu projeto:
 *   - Se colocar este arquivo em src/pdf/reports/ e createReport em src/pdf/,
 *     ajuste o import para '../createReport'
 *   - Se ambos ficarem no mesmo diretório, mantenha './createReport'
 *
 * Uso:
 *   const blob = generateSalesReport({ month: 'Outubro', year: 2026, items: [...] })
 *   downloadBlob(blob, 'vendas.pdf')
 */

import { createReport, configureGlobalTableDefaults } from './createReport'
import type { CellHookData } from 'jspdf-autotable'

configureGlobalTableDefaults()

export interface SalesItem {
  product: string
  quantity: number
  unitPrice: number
  total: number
}

export interface SalesReportData {
  month: string
  year: number
  items: SalesItem[]
  previousMonthTotal: number
}

const formatBRL = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const formatPercent = (value: number): string =>
  `${value >= 0 ? '+' : ''}${(value * 100).toFixed(1)}%`

export function generateSalesReport(data: SalesReportData): Blob {
  const grandTotal = data.items.reduce((sum, item) => sum + item.total, 0)
  const growth = (grandTotal - data.previousMonthTotal) / data.previousMonthTotal

  const report = createReport({
    title: 'Relatório de Vendas',
    subtitle: `${data.month}/${data.year}`,
    brand: { name: 'Acme Corp' },
  })

  report.addParagraph(
    `Este relatório consolida as vendas realizadas no período de ${data.month}/${data.year}. ` +
    `O total apurado foi de ${formatBRL(grandTotal)}, ` +
    `representando ${formatPercent(growth)} em relação ao mês anterior ` +
    `(${formatBRL(data.previousMonthTotal)}).`
  )

  report.addSpacer(5)

  report.addSection({
    heading: 'Vendas por Produto',
    table: {
      head: [['Produto', 'Qtd', 'Preço Unit.', 'Total']],
      body: data.items.map((item) => [
        item.product,
        String(item.quantity),
        formatBRL(item.unitPrice),
        formatBRL(item.total),
      ]),
      foot: [
        [
          { content: 'TOTAL', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
          { content: formatBRL(grandTotal), styles: { fontStyle: 'bold' } },
        ],
      ],
      showFoot: 'lastPage',
      columnStyles: {
        1: { halign: 'center', cellWidth: 20 },
        2: { halign: 'right', cellWidth: 35 },
        3: { halign: 'right', cellWidth: 35 },
      },
    },
  })

  report.addSection({
    heading: 'Variação em Relação ao Mês Anterior',
    description:
      'A tabela abaixo destaca a variação de cada produto. ' +
      'Valores em vermelho indicam queda nas vendas.',
    table: {
      head: [['Produto', 'Mês Anterior', 'Atual', 'Variação']],
      body: data.items.map((item) => {
        const previous = item.total * (0.7 + Math.random() * 0.6)
        const variation = item.total - previous
        return [
          item.product,
          formatBRL(previous),
          formatBRL(item.total),
          formatBRL(variation),
        ]
      }),
      didParseCell: (cellData: CellHookData) => {
        if (cellData.section === 'body' && cellData.column.index === 3) {
          const raw = String(cellData.cell.raw)
          if (raw.includes('-')) {
            cellData.cell.styles.textColor = [192, 57, 43]
            cellData.cell.styles.fontStyle = 'bold'
          } else {
            cellData.cell.styles.textColor = [39, 174, 96]
          }
        }
      },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
      },
    },
  })

  return report.toBlob()
}

/**
 * Helper auxiliar — não faz parte do report, mas útil em apps web.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
