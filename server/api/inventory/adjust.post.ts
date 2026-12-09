import { requireWriteUser } from '../../utils/auth-guard'
import { inventoryService } from '../../services/inventory.service'
import { InventoryAdjustmentInput } from '../../utils/validation/inventoryAdjustment'

export default defineEventHandler(async (event) => {
  const user = await requireWriteUser(event)
  const body = await readBody(event)
  const parsed = InventoryAdjustmentInput.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid input', data: parsed.error.flatten() })
  }
  const row = await inventoryService.adjustStock(parsed.data, user.id)
  setResponseStatus(event, 201)
  return row
})
