import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import XlsxPopulate from 'xlsx-populate'

const SOURCE_TEMPLATE_PATH = fileURLToPath(
  new URL(
    '../components/instruction-sheet/assets/instruction-block-template.xlsx',
    import.meta.url,
  ),
)
const PUBLIC_TEMPLATE_PATH = fileURLToPath(
  new URL(
    '../../../.output/public/assets/instruction-block-template.xlsx',
    import.meta.url,
  ),
)
const TEMPLATE_PATH = existsSync(SOURCE_TEMPLATE_PATH)
  ? SOURCE_TEMPLATE_PATH
  : PUBLIC_TEMPLATE_PATH

const BLOCK_COLS = 5
const BLOCK_ROWS = 51

let cachedTemplateBuffer: Buffer | null = null
function getTemplateBuffer(): Buffer {
  if (!cachedTemplateBuffer) cachedTemplateBuffer = readFileSync(TEMPLATE_PATH)
  return cachedTemplateBuffer
}

export const fillInstructionSheetTemplate = async (
  entries: Array<Record<string, string | undefined>>,
): Promise<Buffer> => {
  const templateBuffer = getTemplateBuffer()
  const STYLE_NAMES = [
    'bold',
    'italic',
    'underline',
    'strikethrough',
    'subscript',
    'superscript',
    'fontSize',
    'fontFamily',
    'fontGenericFamily',
    'fontScheme',
    'fontColor',
    'horizontalAlignment',
    'justifyLastLine',
    'indent',
    'verticalAlignment',
    'wrapText',
    'shrinkToFit',
    'textDirection',
    'textRotation',
    'angleTextCounterclockwise',
    'angleTextClockwise',
    'rotateTextUp',
    'rotateTextDown',
    'verticalText',
    'fill',
    'border',
    'borderColor',
    'borderStyle',
    'diagonalBorderDirection',
    'numberFormat',
  ] as const

  const TEMPLATE_MERGES: Array<[number, number, number, number]> = [
    [6, 2, 6, 3],
    [23, 3, 24, 5],
    [44, 1, 44, 5],
  ]

  // Load template and output workbook synchronously from the buffer array
  const templateWorkbook = await XlsxPopulate.fromDataAsync(templateBuffer)
  const templateSheet = templateWorkbook.sheet(0)

  const outputWorkbook = await XlsxPopulate.fromBlankAsync()
  const sheet = outputWorkbook.sheet(0)
  sheet.name('Form')

  entries.forEach((values, index) => {
    const rowOffset = 1
    const colOffset = index * BLOCK_COLS + 1

    // 1. Copy Column Widths
    for (let c = 1; c <= BLOCK_COLS; c++) {
      const srcColWidth = templateSheet.column(c).width()
      if (srcColWidth !== undefined) {
        sheet.column(colOffset + c - 1).width(srcColWidth)
      }
    }

    // 2. Map Cells and Style Models
    for (let r = 1; r <= BLOCK_ROWS; r++) {
      const targetRow = rowOffset + r - 1
      const srcRowHeight = templateSheet.row(r).height()
      if (srcRowHeight) sheet.row(targetRow).height(srcRowHeight)

      for (let c = 1; c <= BLOCK_COLS; c++) {
        const targetCol = colOffset + c - 1
        const srcCell = templateSheet.cell(r, c)
        const targetCell = sheet.cell(targetRow, targetCol)

        let val = srcCell.value()
        if (typeof val === 'string' && val.includes('{{')) {
          val = val.replace(/\{\{(\w+)\}\}/g, (_, token) => values[token] ?? '')
        }

        targetCell.value(val as string | number | boolean | null | undefined)

        const srcStyle = (srcCell as any).style?.(STYLE_NAMES) as
          | Record<string, unknown>
          | undefined
        if (srcStyle) {
          const cleanStyle = Object.fromEntries(
            Object.entries(srcStyle).filter(([, v]) => v !== undefined),
          )
          if (Object.keys(cleanStyle).length > 0) {
            targetCell.style(cleanStyle)
          }
        }
      }
    }

    // Terapin merge ke posisi absolut blok ini
    for (const [r1, c1, r2, c2] of TEMPLATE_MERGES) {
      sheet
        .range(
          rowOffset + r1 - 1,
          colOffset + c1 - 1,
          rowOffset + r2 - 1,
          colOffset + c2 - 1,
        )
        .merged(true)
    }
  })

  // Return Node Buffer array directly
  return (await outputWorkbook.outputAsync()) as Buffer
}
