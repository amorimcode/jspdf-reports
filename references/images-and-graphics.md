# Imagens, Logos e Watermarks

## Adicionar uma imagem

```typescript
doc.addImage(
  imageData,  // dataURL, base64, Uint8Array, ou HTMLImageElement
  'PNG',      // 'PNG' | 'JPEG' | 'WEBP'
  x, y, width, height,
)
```

## Logo no cabeçalho

A forma robusta — pré-carregar o logo como base64 num módulo:

```typescript
// src/pdf/assets/logo.ts
export const logoBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANS...'
```

E usar no header:

```typescript
import { logoBase64 } from './assets/logo'

const drawHeader = (pageNumber: number) => {
  doc.addImage(logoBase64, 'PNG', 14, 6, 30, 12)  // logo
  doc.text('Relatório de Vendas', 50, 14)         // título ao lado
}
```

## Carregar imagem de URL/upload em runtime

```typescript
async function urlToBase64(url: string): Promise<string> {
  const response = await fetch(url)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

const logo = await urlToBase64('/api/tenant/logo')
doc.addImage(logo, 'PNG', 14, 6, 30, 12)
```

Importante: o `fetch` precisa de CORS habilitado se a imagem está em outro domínio.

## Manter proporção da imagem

`addImage` aceita largura e altura independentes — distorce se você passar valores errados. Calcule:

```typescript
const targetWidth = 30  // mm
const img = new Image()
img.src = logoBase64
await new Promise(r => img.onload = r)
const aspectRatio = img.width / img.height
const targetHeight = targetWidth / aspectRatio

doc.addImage(logoBase64, 'PNG', 14, 6, targetWidth, targetHeight)
```

## Watermark "DRAFT" ou "CONFIDENCIAL"

Watermark é texto rotacionado e semi-transparente sobre cada página. jsPDF não tem opacidade real nativa simples, mas dá pra simular com cor clara:

```typescript
function addWatermark(doc: jsPDF, text: string) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const totalPages = doc.getNumberOfPages()

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.saveGraphicsState()
    doc.setGState(doc.GState({ opacity: 0.15 }))  // requer jsPDF advanced API
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(80)
    doc.setTextColor(200, 0, 0)
    doc.text(text, pageWidth / 2, pageHeight / 2, {
      angle: 45,
      align: 'center',
    })
    doc.restoreGraphicsState()
  }
}

// chame DEPOIS de toda a geração de conteúdo
addWatermark(doc, 'DRAFT')
```

Se `GState` não estiver disponível na sua versão, use cinza claro `[230, 230, 230]` em vez de opacidade — fica visualmente parecido.

## Imagens em células de tabela

Use o hook `didDrawCell` do autoTable:

```typescript
autoTable(doc, {
  head: [['Produto', 'Imagem', 'Preço']],
  body: products.map(p => [p.name, '', p.price]),
  columnStyles: { 1: { cellWidth: 25, minCellHeight: 25 } },
  didDrawCell: (data) => {
    if (data.section === 'body' && data.column.index === 1) {
      const product = products[data.row.index]
      doc.addImage(
        product.thumbnail,
        'PNG',
        data.cell.x + 2,
        data.cell.y + 2,
        20,
        20,
      )
    }
  },
})
```

## Compressão

PDFs com muitas imagens ficam pesados rapidamente. Estratégias:

1. **Comprima imagens antes** (TinyPNG, sharp, squoosh) — economia maior aqui
2. **Use JPEG ao invés de PNG** para fotos (5-10x menor)
3. **Habilite compressão do jsPDF**:

```typescript
const doc = new jsPDF({
  unit: 'mm',
  format: 'a4',
  compress: true,  // comprime streams de conteúdo
})
```

4. **Reduza resolução**: imagens em PDFs raramente precisam de mais de 150 DPI. 300 DPI só para impressão profissional.

## Formatos suportados

| Formato | Suporte | Notas |
|---------|---------|-------|
| PNG | ✅ Total | Use para logos, ícones, screenshots |
| JPEG | ✅ Total | Use para fotos. Sem transparência. |
| WEBP | ⚠️ Parcial | Funciona no browser, pode falhar em Node |
| SVG | ❌ Não nativo | Precisa converter para PNG ou usar `svg2pdf.js` |
| GIF | ❌ Não | Converta para PNG (perderá animação, óbvio) |

Para SVG, a opção mais limpa é renderizar num canvas e exportar como PNG:

```typescript
async function svgToPng(svgString: string): Promise<string> {
  const blob = new Blob([svgString], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const img = new Image()
  await new Promise((res, rej) => {
    img.onload = res
    img.onerror = rej
    img.src = url
  })
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  canvas.getContext('2d')!.drawImage(img, 0, 0)
  URL.revokeObjectURL(url)
  return canvas.toDataURL('image/png')
}
```
