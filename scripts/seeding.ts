import { prisma } from '@/db'
import { createSlug } from '@/lib/utils'
import { Department, YarnMovementType } from '@/prisma-generated/enums'

const YARN_ID = 'cmolx5e750005l0eome6ri5tl'
// Sama seperti createMovement: "yyyy-MM-dd" diparse sebagai UTC tengah malam
const MOVEMENT_DATE = new Date('2026-10-19')

// lotNo, jumlah cone, berat kg: disalin dari tabel stok awal.
// Kolom bale tidak disimpan, karena dihitung dari kg (1 bale = 181,44 kg).
const STOCK_ROWS: Array<{
  lotNo: string
  coneCount: number
  weightKg: number
}> = [{ lotNo: 'I8620-620B', coneCount: 40, weightKg: 116.432 }]

const main = async () => {
  const yarn = await prisma.yarn.findUnique({
    where: { id: YARN_ID },
    select: { id: true, name: true },
  })
  if (!yarn) throw new Error(`Benang dengan id ${YARN_ID} tidak ditemukan.`)

  // Semua baris atau tidak sama sekali
  const result = await prisma.$transaction(async (tx) => {
    let created = 0
    let skipped = 0

    for (const row of STOCK_ROWS) {
      const lot = await tx.yarnLot.upsert({
        where: { yarnId_lotNo: { yarnId: YARN_ID, lotNo: row.lotNo } },
        create: {
          yarnId: YARN_ID,
          lotNo: row.lotNo.toUpperCase(),
          slug: createSlug(row.lotNo),
        },
        update: {},
      })

      // Aman dijalankan ulang: lewati kalau saldo awal lot ini sudah ada
      const existing = await tx.yarnMovement.findFirst({
        where: {
          lotId: lot.id,
          type: YarnMovementType.STOCK,
          date: MOVEMENT_DATE,
        },
        select: { id: true },
      })
      if (existing) {
        skipped++
        continue
      }

      await tx.yarnMovement.create({
        data: {
          lotId: lot.id,
          date: MOVEMENT_DATE,
          type: YarnMovementType.STOCK,
          fromLocation: null,
          toLocation: Department.YARN_WAREHOUSE,
          coneCount: row.coneCount,
          weightKg: row.weightKg,
        },
      })
      created++
    }

    return { created, skipped }
  })

  const totalCones = STOCK_ROWS.reduce((sum, r) => sum + r.coneCount, 0)
  const totalKg = STOCK_ROWS.reduce((sum, r) => sum + r.weightKg, 0)

  console.log(`Seed stok awal untuk "${yarn.name}" selesai.`)
  console.log(`  Mutasi dibuat : ${result.created}`)
  console.log(`  Dilewati      : ${result.skipped} (sudah ada)`)
  console.log(
    `  Total tabel   : ${totalCones} cone, ${totalKg.toFixed(3)} kg, ${(totalKg / 181.44).toFixed(2)} bale`,
  )
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
