# Migrando para jspdf@^4 + jspdf-autotable@^5

Este guia cobre os pontos onde tutoriais antigos e código legado quebram nas versões alvo.

## Resumo das versões

| Pacote | Versão alvo | Última major | Quebras relevantes |
|--------|-------------|--------------|-------------------|
| `jspdf` | `^4.0.0` | 4.0.0 (Jan 2026) | Apenas remoção de file system access default em Node |
| `jspdf-autotable` | `^5.0.7` | 5.0.0 (Fev 2025) | Plugin não auto-aplicado em Node, novos imports nomeados |

## Imports — a mudança que pega todo mundo

```typescript
// ❌ jspdf-autotable v3/v4 (default import) — não funciona em v5
import autoTable from 'jspdf-autotable'

// ✅ v5 (named import)
import { autoTable } from 'jspdf-autotable'
```

## Chamando autoTable

```typescript
// ❌ Removido na v4 — assinatura legada de 3 argumentos
doc.autoTable(columns, rows, options)

// ❌ Funciona em browser via auto-apply, mas falha em Node v5
doc.autoTable({ head, body })

// ✅ Padrão recomendado, funciona em qualquer ambiente
import { autoTable } from 'jspdf-autotable'
autoTable(doc, { head, body })
```

## Mantendo o estilo antigo `doc.autoTable(...)`

Se você quer continuar chamando `doc.autoTable(...)` (por exemplo, code legado grande migrando incrementalmente), em Node precisa aplicar o plugin manualmente:

```typescript
import { jsPDF } from 'jspdf'
import { applyPlugin } from 'jspdf-autotable'

applyPlugin(jsPDF)

const doc = new jsPDF()
doc.autoTable({ head, body })  // funciona agora
```

No browser, `doc.autoTable` ainda funciona sem `applyPlugin`, mas a recomendação é migrar para `autoTable(doc, ...)`.

## Acessar a última tabela

```typescript
// ❌ Todos removidos na v4
doc.previousAutoTable.finalY
doc.autoTable.previous.finalY
doc.autoTableEndPosY()

// ✅ v4/v5
doc.lastAutoTable.finalY
```

## Hooks de página

```typescript
// ❌ Removido — método autoTableAddPageContent
doc.autoTableAddPageContent(() => {
  doc.text('Footer', 14, 280)
})

// ✅ Opção 1 — passar no didDrawPage de cada autoTable
autoTable(doc, {
  head, body,
  didDrawPage: (data) => {
    doc.text('Footer', 14, 280)
  },
})

// ✅ Opção 2 — defaults globais (aplica em TODAS as tabelas)
jsPDF.autoTableSetDefaults({
  didDrawPage: (data) => {
    doc.text('Footer', 14, 280)
  },
})
```

## Número da página

```typescript
// ❌ Renomeado
data.table.pageCount

// ✅
data.pageNumber           // dentro do hook didDrawPage
data.table.pageNumber     // se você tem a referência da tabela
```

## TypeScript — não precisa mais de `as any`

A v5 melhorou a tipagem. Estes hacks comuns em código antigo viraram desnecessários:

```typescript
// ❌ Antes (necessário em v3 com import default)
;(doc as any).autoTable({ head, body })
;(doc as any).lastAutoTable.finalY

// ✅ Agora
import { autoTable } from 'jspdf-autotable'
autoTable(doc, { head, body })
doc.lastAutoTable.finalY   // tipado
```

O tipo que costumava se chamar `autoTable` agora é `autoTableInstanceType`:

```typescript
// ❌ Antes
import autoTable from 'jspdf-autotable'
type TableType = autoTable

// ✅ Agora
import { autoTableInstanceType } from 'jspdf-autotable'
type TableType = autoTableInstanceType
```

## jsPDF v4 — file system em Node

Se você gera PDFs em Node (SSR, jobs, lambdas) e precisa **ler** arquivos (fontes TTF, imagens), o padrão mudou:

```typescript
// ❌ jsPDF v3 — lia qualquer caminho
const doc = new jsPDF()
doc.addImage('./logo.png', 'PNG', 10, 10, 30, 15)  // path traversal era possível

// ✅ jsPDF v4 — fechado por padrão. Duas opções:

// Opção A (recomendada): rodar Node com --permission
// node --permission --allow-fs-read=./assets app.js

// Opção B: setar allowFsRead explicitamente
import { jsPDF } from 'jspdf'
jsPDF.allowFsRead = ['./fonts/*', './assets/logo.png']
const doc = new jsPDF()
doc.addImage('./assets/logo.png', 'PNG', 10, 10, 30, 15)
```

No browser, nada disso se aplica — não há file system.

## Estilos legados

```typescript
// ❌ v3 e anteriores — `fillStyle` mágico
styles: { fillStyle: 'DF' }

// ✅ v4/v5 — derivado de lineWidth e fillColor
styles: { lineWidth: 0.5, fillColor: [200, 200, 200] }
```

## Texto em hooks

```typescript
// ❌ Antes
didParseCell: (data) => {
  const x = data.cell.textPos.x
  const y = data.cell.textPos.y
}

// ✅ Agora
didParseCell: (data) => {
  const x = data.cell.x
  const y = data.cell.y
}
```

## Checklist de migração

Cole no seu PR de upgrade:

- [ ] Trocar `import autoTable from 'jspdf-autotable'` → `import { autoTable } from 'jspdf-autotable'`
- [ ] Trocar `doc.autoTable(cols, rows, opts)` → `autoTable(doc, { columns, body, ...opts })` ou apenas `head` + `body`
- [ ] Buscar `previousAutoTable`, `autoTableEndPosY`, `autoTableAddPageContent` no projeto e migrar
- [ ] Buscar `as any` em chamadas autoTable e remover (a tipagem agora funciona)
- [ ] Buscar `textPos.x` / `textPos.y` em hooks e renomear para `data.cell.x` / `data.cell.y`
- [ ] Se rodar em Node, configurar `--permission` ou `jsPDF.allowFsRead`
- [ ] Rodar `tsc --noEmit` para pegar erros de tipagem antes do build
- [ ] Testar geração em browser E em ambiente Node (se aplicável) — comportamentos divergem em v5
