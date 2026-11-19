import { z } from 'zod'

const tableSearch = {
  page: z.number().optional(),
  pageSize: z.number().optional(),
  filter: z.string().optional(),
}

export const tableSearchSchema = z.object(tableSearch)

export const requirementsSearchSchema = z.object({
  ...tableSearch,
  wbNo: z.string().optional(),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'DONE', 'CLOSED']).optional(),
})

export const stockCardSearchSchema = z.object({
  ...tableSearch,
  lot: z.string().optional(),
  type: z.enum(['STOCK', 'CONSUMPTION', 'ITEM_RETURN']).optional(),
})
