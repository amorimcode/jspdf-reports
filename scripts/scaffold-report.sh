#!/usr/bin/env bash
# scaffold-report.sh
#
# Cria um novo módulo de relatório baseado em createReport.
# Uso: ./scaffold-report.sh <nome-em-camelCase>
#
# Exemplo: ./scaffold-report.sh salesReport
# Cria: src/pdf/reports/salesReport.ts

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Uso: $0 <nome-do-relatório>"
  echo "Exemplo: $0 salesReport"
  exit 1
fi

NAME="$1"
TARGET_DIR="${REPORT_DIR:-src/pdf/reports}"
TARGET_FILE="$TARGET_DIR/${NAME}.ts"

mkdir -p "$TARGET_DIR"

if [ -f "$TARGET_FILE" ]; then
  echo "❌ Arquivo já existe: $TARGET_FILE"
  exit 1
fi

# CamelCase → Title Case para exibição
TITLE=$(echo "$NAME" | sed -E 's/([A-Z])/ \1/g' | sed -E 's/^./\U&/')

cat > "$TARGET_FILE" <<EOF
import { createReport } from '../createReport'

export interface ${NAME^}Data {
  // TODO: defina o shape dos dados de entrada
  items: Array<{
    name: string
    value: number
  }>
}

export function generate${NAME^}(data: ${NAME^}Data): Blob {
  const report = createReport({
    title: '${TITLE}',
    subtitle: new Date().toLocaleDateString('pt-BR'),
    brand: { name: 'Sua Empresa' },
  })

  report.addSection({
    heading: 'Resumo',
    description: 'Descrição da seção de resumo.',
    table: {
      head: [['Item', 'Valor']],
      body: data.items.map((item) => [
        item.name,
        item.value.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }),
      ]),
    },
  })

  return report.toBlob()
}
EOF

echo "✅ Criado: $TARGET_FILE"
echo ""
echo "Próximos passos:"
echo "  1. Ajuste a interface ${NAME^}Data com o shape real"
echo "  2. Implemente as seções em generate${NAME^}"
echo "  3. Importe e use: const blob = generate${NAME^}(dados)"
