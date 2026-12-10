import { and, eq, inArray, sql } from 'drizzle-orm'
import type { Database } from '../db/client'
import { purchaseItems, purchases, supplierPaymentAllocations } from '../db/schema'

export class SupplierPayablesRepo {
  constructor(private db: Database) {}
  private selectInvoice() {
    // Drizzle renders selection columns unqualified. Correlate both sums to the outer invoice.
    const invoiceId = sql`${purchases}.${sql.identifier(purchases.id.name)}`
    return {
      id: purchases.id, purchaseNo: purchases.purchaseNo, purchaseDate: purchases.purchaseDate, dueDate: purchases.dueDate, supplierId: purchases.supplierId,
      // Match calculatePurchaseMoney: round each gross line before subtracting its discount.
      total: sql<string>`COALESCE((SELECT SUM(ROUND(${purchaseItems.quantity} * ${purchaseItems.unitCost}, 2) - ${purchaseItems.discount}) FROM ${purchaseItems} WHERE ${purchaseItems.purchaseId} = ${invoiceId}), 0)`,
      allocated: sql<string>`COALESCE((SELECT SUM(${supplierPaymentAllocations.amount}) FROM ${supplierPaymentAllocations} WHERE ${supplierPaymentAllocations.purchaseId} = ${invoiceId}), 0)`
    }
  }
  listCreditPurchases(supplierId: string) { return this.db.select(this.selectInvoice()).from(purchases).where(and(eq(purchases.supplierId, supplierId), eq(purchases.paymentMode, 'credit'))) }
  getCreditPurchases(tx: Database, supplierId: string, ids: string[]) { return tx.select(this.selectInvoice()).from(purchases).where(and(eq(purchases.supplierId, supplierId), eq(purchases.paymentMode, 'credit'), inArray(purchases.id, ids))) }
  insertAllocations(tx: Database, values: (typeof supplierPaymentAllocations.$inferInsert)[]) { return values.length ? tx.insert(supplierPaymentAllocations).values(values).returning() : Promise.resolve([]) }
}
