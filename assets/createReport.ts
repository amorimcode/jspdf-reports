import { jsPDF, jsPDFOptions } from 'jspdf'
import { autoTable, UserOptions } from 'jspdf-autotable'

declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable: { finalY: number; pageNumber: number }
    putTotalPages: (placeholder: string) => jsPDF
    autoTable?: (options: UserOptions) => jsPDF
  }
}

/**
 * Theme tokens — a única fonte de verdade para cores, fontes e tamanhos.
 * Edite este objeto para rebranding; nada mais precisa mudar.
 */
export const theme = {
  colors: {
    primary: [41, 128, 185] as [number, number, number],
    text: [44, 62, 80] as [number, number, number],
    muted: [127, 140, 141] as [number, number, number],
    zebra: [245, 247, 250] as [number, number, number],
    danger: [192, 57, 43] as [number, number, number],
  },
  fonts: {
    family: 'helvetica',
    title: 16,
    heading: 12,
    body: 9,
    small: 8,
  },
  spacing: {
    pageMarginTop: 30,
    pageMarginBottom: 20,
    pageMarginX: 14,
    headerHeight: 22,
    footerHeight: 12,
    sectionGap: 10,
  },
} as const

export interface CreateReportOptions {
  title: string
  subtitle?: string
  brand?: {
    name: string
    color?: [number, number, number]
  }
  documentOptions?: jsPDFOptions
}

export interface AddSectionOptions {
  heading?: string
  description?: string
  table?: UserOptions
}

export interface Report {
  doc: jsPDF
  addSection: (options: AddSectionOptions) => Report
  addParagraph: (text: string) => Report
  addSpacer: (mm?: number) => Report
  save: (filename: string) => void
  toBlob: () => Blob
  toDataUri: () => string
}

/**
 * Cria um documento PDF com layout consistente.
 *
 * Garante:
 * - Cabeçalho com título e marca em todas as páginas
 * - Rodapé com "Página X de Y" e timestamp
 * - Margens reservadas para header/footer
 * - Defaults de tabela aplicados via autoTableSetDefaults
 */
export function createReport(options: CreateReportOptions): Report {
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: 'portrait',
    ...options.documentOptions,
  })

  const brandColor = options.brand?.color ?? theme.colors.primary
  const totalPagesExp = '{total_pages_count_string}'
  const generatedAt = new Date().toLocaleString('pt-BR')

  const drawHeaderAndFooter = (pageNumber: number): void => {
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    doc.setFillColor(...brandColor)
    doc.rect(0, 0, pageWidth, theme.spacing.headerHeight, 'F')

    doc.setFont(theme.fonts.family, 'bold')
    doc.setFontSize(theme.fonts.title)
    doc.setTextColor(255, 255, 255)
    doc.text(options.title, theme.spacing.pageMarginX, 12)

    if (options.subtitle) {
      doc.setFont(theme.fonts.family, 'normal')
      doc.setFontSize(theme.fonts.small)
      doc.text(options.subtitle, theme.spacing.pageMarginX, 18)
    }

    if (options.brand?.name) {
      doc.setFont(theme.fonts.family, 'normal')
      doc.setFontSize(theme.fonts.small)
      doc.text(
        options.brand.name,
        pageWidth - theme.spacing.pageMarginX,
        12,
        { align: 'right' },
      )
    }

    doc.setTextColor(...theme.colors.muted)
    doc.setFont(theme.fonts.family, 'normal')
    doc.setFontSize(theme.fonts.small)

    doc.text(
      `Gerado em ${generatedAt}`,
      theme.spacing.pageMarginX,
      pageHeight - 8,
    )

    doc.text(
      `Página ${pageNumber} de ${totalPagesExp}`,
      pageWidth - theme.spacing.pageMarginX,
      pageHeight - 8,
      { align: 'right' },
    )
  }

  drawHeaderAndFooter(1)

  let cursorY = theme.spacing.pageMarginTop

  const ensureSpace = (needed: number): void => {
    const pageHeight = doc.internal.pageSize.getHeight()
    if (cursorY + needed > pageHeight - theme.spacing.pageMarginBottom) {
      doc.addPage()
      drawHeaderAndFooter(doc.getCurrentPageInfo().pageNumber)
      cursorY = theme.spacing.pageMarginTop
    }
  }

  const api: Report = {
    doc,

    addSection({ heading, description, table }) {
      const pageWidth = doc.internal.pageSize.getWidth()
      const contentWidth = pageWidth - theme.spacing.pageMarginX * 2

      if (heading) {
        ensureSpace(10)
        doc.setFont(theme.fonts.family, 'bold')
        doc.setFontSize(theme.fonts.heading)
        doc.setTextColor(...theme.colors.text)
        doc.text(heading, theme.spacing.pageMarginX, cursorY)
        cursorY += 6
      }

      if (description) {
        doc.setFont(theme.fonts.family, 'normal')
        doc.setFontSize(theme.fonts.body)
        doc.setTextColor(...theme.colors.muted)
        const lines = doc.splitTextToSize(description, contentWidth) as string[]
        ensureSpace(lines.length * 5)
        doc.text(lines, theme.spacing.pageMarginX, cursorY)
        cursorY += lines.length * 5 + 2
      }

      if (table) {
        autoTable(doc, {
          startY: cursorY,
          margin: {
            top: theme.spacing.pageMarginTop,
            bottom: theme.spacing.pageMarginBottom,
            left: theme.spacing.pageMarginX,
            right: theme.spacing.pageMarginX,
          },
          ...table,
          didDrawPage: (data) => {
            drawHeaderAndFooter(data.pageNumber)
            table.didDrawPage?.(data)
          },
        })
        cursorY = doc.lastAutoTable.finalY + theme.spacing.sectionGap
      }

      return api
    },

    addParagraph(text) {
      const pageWidth = doc.internal.pageSize.getWidth()
      const contentWidth = pageWidth - theme.spacing.pageMarginX * 2

      doc.setFont(theme.fonts.family, 'normal')
      doc.setFontSize(theme.fonts.body)
      doc.setTextColor(...theme.colors.text)

      const lines = doc.splitTextToSize(text, contentWidth) as string[]
      ensureSpace(lines.length * 5)
      doc.text(lines, theme.spacing.pageMarginX, cursorY)
      cursorY += lines.length * 5 + 3
      return api
    },

    addSpacer(mm = theme.spacing.sectionGap) {
      cursorY += mm
      return api
    },

    save(filename) {
      if (typeof doc.putTotalPages === 'function') {
        doc.putTotalPages(totalPagesExp)
      }
      doc.save(filename)
    },

    toBlob() {
      if (typeof doc.putTotalPages === 'function') {
        doc.putTotalPages(totalPagesExp)
      }
      return doc.output('blob')
    },

    toDataUri() {
      if (typeof doc.putTotalPages === 'function') {
        doc.putTotalPages(totalPagesExp)
      }
      return doc.output('datauristring')
    },
  }

  return api
}

/**
 * Aplica defaults visuais para todas as tabelas do projeto.
 * Chame uma vez, no bootstrap da app.
 */
export function configureGlobalTableDefaults(): void {
  const jsPDFWithDefaults = jsPDF as unknown as {
    autoTableSetDefaults: (opts: UserOptions) => void
  }
  jsPDFWithDefaults.autoTableSetDefaults({
    styles: {
      font: theme.fonts.family,
      fontSize: theme.fonts.body,
      cellPadding: 3,
      textColor: [...theme.colors.text],
    },
    headStyles: {
      fillColor: [...theme.colors.primary],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [...theme.colors.zebra],
    },
    theme: 'striped',
  })
}
