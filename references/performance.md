# Performance e Bundle Size

## O custo do jspdf

Sem nada extra, `jspdf` minified+gzipped ronda **80-120KB**. Com `jspdf-autotable`, mais **25-35KB**. Fontes TTF embarcadas adicionam **60-700KB** dependendo do subset.

Para uma SPA que talvez nunca gere PDF, isso é peso morto. Para uma app que gera muitos PDFs, é tolerável. Decida com base no uso.

## Lazy load — não carregue até precisar

Padrão recomendado em apps React/Vue/Next:

```typescript
// src/pdf/generateReport.ts
export async function generateReport(data: ReportData) {
  const { jsPDF } = await import('jspdf')
  const { autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF()
  autoTable(doc, { head: [['...']], body: data.rows })
  return doc.output('blob')
}
```

```typescript
// Componente
async function handleExport() {
  const { generateReport } = await import('@/pdf/generateReport')
  const blob = await generateReport(currentData)
  downloadBlob(blob, 'relatorio.pdf')
}
```

Resultado: o usuário só baixa o jspdf quando clica "Exportar". Webpack/Vite/Next isolam o chunk automaticamente.

## Lazy load das fontes

Fontes embarcadas são o maior peso. Importe-as dentro da função:

```typescript
export async function generateReport(data: ReportData) {
  const [{ jsPDF }, { autoTable }, { robotoRegular, robotoBold }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    import('./fonts/Roboto'),
  ])

  const doc = new jsPDF()
  doc.addFileToVFS('Roboto-Regular.ttf', robotoRegular)
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal')
  doc.addFileToVFS('Roboto-Bold.ttf', robotoBold)
  doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold')

  // ...
}
```

## Compressão do PDF

Aumenta CPU na geração, reduz tamanho do output:

```typescript
const doc = new jsPDF({
  unit: 'mm',
  format: 'a4',
  compress: true,
})
```

Para PDFs com muito texto, redução típica de 30-50%. Para PDFs com imagens, o ganho é menor (imagens já são comprimidas).

## Optional dependencies

`jspdf` usa lazy loading interno para algumas features pesadas:

- `html2canvas` — só carregado se você chamar `doc.html(...)`
- `dompurify` — só com `doc.html(string)`
- `fflate` — para compressão, carregado sob demanda

Se você não usa essas features, mantenha-as fora do bundle. Bundlers modernos geralmente já fazem isso, mas se você ver `html2canvas` no seu bundle e não usa, configure como external:

```javascript
// webpack.config.js
module.exports = {
  externals: {
    'html2canvas': 'html2canvas',
    'dompurify': 'dompurify',
  },
}
```

```javascript
// vite.config.js
export default {
  build: {
    rollupOptions: {
      external: ['html2canvas', 'dompurify'],
    },
  },
}
```

## Geração em Web Worker

Para PDFs grandes (1000+ linhas, muitas imagens), gerar na main thread trava a UI. Mova para Worker:

```typescript
// src/workers/pdf.worker.ts
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

self.addEventListener('message', (e) => {
  const { data } = e
  const doc = new jsPDF()
  autoTable(doc, { head: data.head, body: data.body })
  const blob = doc.output('blob')
  self.postMessage({ blob })
})
```

```typescript
// Componente
const worker = new Worker(new URL('./workers/pdf.worker.ts', import.meta.url), {
  type: 'module',
})
worker.postMessage({ head, body })
worker.onmessage = (e) => downloadBlob(e.data.blob, 'relatorio.pdf')
```

Não funciona com `doc.html()` (requer DOM).

## Tamanhos de output típicos

| Conteúdo | Tamanho de PDF |
|----------|----------------|
| 1 página, só texto | 3-8 KB |
| 1 página, tabela com 50 linhas | 10-15 KB |
| 10 páginas, tabelas | 50-80 KB |
| 1 página com logo (PNG 500KB) | ~500 KB |
| 1 página com logo (JPEG 80KB) | ~85 KB |
| 100 páginas, tabelas, fonte embarcada | 200-400 KB |

PDFs gerados via `doc.html()` tendem a ser 5-10x maiores que PDFs construídos diretamente — porque renderizam via canvas (vira imagem) ao invés de texto vetorial.

## Memória

Cada `doc.text()`, `addImage`, `autoTable` aloca estruturas. Para PDFs muito grandes:

- Libere referências externas após chamar `doc.save()` ou `doc.output()`
- Não acumule múltiplas instâncias de `jsPDF` no mesmo tick — gere um, salve, descarte
- Em Node, monitore heap se gerar PDFs em loop (jobs batch) — adicione `--max-old-space-size` se necessário

## Profile rápido

Para descobrir gargalo:

```typescript
console.time('pdf')
console.time('jspdf-init')
const doc = new jsPDF()
console.timeEnd('jspdf-init')

console.time('autotable')
autoTable(doc, { head, body })
console.timeEnd('autotable')

console.time('output')
const blob = doc.output('blob')
console.timeEnd('output')
console.timeEnd('pdf')
```

Em geral: `autoTable` domina para tabelas grandes; `output('blob')` domina se `compress: true`.
