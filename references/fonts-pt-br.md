# Fontes e Acentuação em Português

## O problema

As 14 fontes-padrão do PDF (Helvetica, Times, Courier, etc.) cobrem apenas ASCII básico. Caracteres como `ã`, `ç`, `é`, `ô` podem renderizar incorretamente — alguns viewers fazem fallback decente, outros mostram glyphs vazios ou substituem por `?`.

Para conteúdo profissional em Português, **embarque uma fonte TrueType**.

## Solução: embarcar uma TTF

jsPDF suporta TTF via `addFileToVFS` + `addFont`. O fluxo:

1. Converta o arquivo `.ttf` para base64
2. Salve como um módulo TypeScript exportando a string
3. Registre no doc antes de usar

### 1. Converter TTF → base64

```bash
# Em qualquer máquina Linux/Mac
base64 -w 0 Roboto-Regular.ttf > roboto-regular.base64.txt

# Em Node
node -e "console.log(require('fs').readFileSync('Roboto-Regular.ttf').toString('base64'))" > roboto-regular.base64.txt
```

### 2. Criar módulo de fonte

```typescript
// src/pdf/fonts/Roboto.ts
export const robotoRegular = 'AAEAAAARAQAABAAQR0RFRgBKAAQAA...' // base64 completo
export const robotoBold = 'AAEAAAARAQAABAAQR0RFRgBKAAQAA...'
```

### 3. Registrar no createReport

Adicione antes da primeira escrita de texto:

```typescript
import { robotoRegular, robotoBold } from './fonts/Roboto'

const doc = new jsPDF({ unit: 'mm', format: 'a4' })

doc.addFileToVFS('Roboto-Regular.ttf', robotoRegular)
doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal')

doc.addFileToVFS('Roboto-Bold.ttf', robotoBold)
doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold')

doc.setFont('Roboto', 'normal')
```

E ajuste o `theme.fonts.family` para `'Roboto'`.

## Tamanho do bundle

Roboto Regular + Bold em base64 ≈ 350KB cada. Isso vai entrar no seu bundle final.

Alternativas:
- **Code splitting**: importe os módulos de fonte dinamicamente quando o usuário pedir o PDF (`await import('./fonts/Roboto')`)
- **Subset**: ferramentas como `pyftsubset` (fonttools) cortam glyphs não usados, reduzindo 350KB → ~60KB para conteúdo latino
- **CDN**: carregue a TTF em runtime via `fetch` + `arrayBuffer` + converte para base64. Tradeoff: requer rede no momento da geração.

```typescript
async function loadFont(url: string): Promise<string> {
  const response = await fetch(url)
  const buffer = await response.arrayBuffer()
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
}

const fontData = await loadFont('https://meucdn.com/fonts/Roboto-Regular.ttf')
doc.addFileToVFS('Roboto-Regular.ttf', fontData)
doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal')
```

## Fontes recomendadas para PT-BR

| Fonte | Tipo | Bom para |
|-------|------|----------|
| **Roboto** | Sans-serif | UI moderna, leitura em tela |
| **Inter** | Sans-serif | Documentos corporativos modernos |
| **Lato** | Sans-serif | Documentos formais, RH |
| **Source Sans Pro** | Sans-serif | Relatórios técnicos |
| **Merriweather** | Serif | Documentos editoriais/longos |
| **DejaVu Sans** | Sans-serif | Já vem no Linux, cobertura completa |

Todas têm cobertura Latin Extended (cobre PT, ES, FR, DE) e estão disponíveis no Google Fonts em licença permissiva.

## Atalho — "preciso que funcione agora"

Se acentos básicos estão quebrando e você está sem tempo:

```typescript
// Antes de qualquer doc.text
doc.setLanguage('pt-BR')
doc.setFont('helvetica')
```

Funciona em **a maioria dos viewers modernos** (Chrome PDF viewer, Acrobat, Preview do Mac) por causa de fallback Latin1. Falha em viewers mais antigos ou impressão direta.

**Não use isso em produção** para PDFs que serão arquivados ou impressos profissionalmente.

## Checklist de troubleshooting

- [ ] A fonte foi registrada **antes** do primeiro `doc.text()`?
- [ ] Está chamando `doc.setFont('NomeRegistrado')` com o mesmo nome usado em `addFont`?
- [ ] O base64 da TTF está completo (sem quebras de linha que tenham virado `\n` literal)?
- [ ] O `theme.fonts.family` foi atualizado se você está usando `createReport`?
- [ ] As tabelas (`autoTable`) recebem `styles: { font: 'Roboto' }`? `autoTable` não herda automaticamente o font do doc.
