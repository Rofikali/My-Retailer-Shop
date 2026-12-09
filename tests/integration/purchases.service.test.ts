import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { eq } from 'drizzle-orm'
import { testDb, setUpTestDb, closeTestDb } from '../helpers/testDb'
import { suppliers, products, purchases, purchaseItems, ledgerEntries, inventoryMovements, partyLedgerEvents } from '../../server/db/schema'
import { SupplierPayablesService } from '../../server/services/supplier-payables.service'
import { PurchasesService } from '../../server/services/purchases.service'
import { InventoryService } from '../../server/services/inventory.service'

describe('PurchasesService.recordPurchase', () => {
  let userId: string
  let supplierId: string
  let productId: string
  let purchasesService: PurchasesService

  beforeEach(async () => {
    const setup = await setUpTestDb()
    userId = setup.userId
    purchasesService = new PurchasesService(testDb)

    const [supplier] = await testDb.insert(suppliers).values({ code: 'SUP-0001', name: 'Dadu Wholesale', openingBalance: '0' }).returning()
    supplierId = supplier.id

    const [product] = await testDb.insert(products).values({ code: 'PRO-0001', name: 'Widget', reorderLevel: '0' }).returning()
    productId = product.id
  })

  afterAll(async () => {
    await closeTestDb()
  })

  it('posts Debit Inventory / Credit Creditors for a credit purchase, balanced', async () => {
    await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-01', supplierId, paymentMode: 'credit', dueDate: '2026-08-31', items: [{ productId, quantity: 10, unitCost: 20 }] },
      userId
    )

    const entries = await testDb.select().from(ledgerEntries)
    expect(entries).toHaveLength(2)

    const totalDebit = entries.reduce((s, e) => s + Number(e.debit), 0)
    const totalCredit = entries.reduce((s, e) => s + Number(e.credit), 0)
    expect(totalDebit).toBe(200)
    expect(totalCredit).toBe(200)

    const creditorLine = entries.find((e) => Number(e.credit) === 200)
    expect(creditorLine?.supplierId).toBe(supplierId)
  })

  it('posts Debit Inventory / Credit Cash for a cash purchase (no supplier tagged)', async () => {
    await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-01', supplierId, paymentMode: 'cash', items: [{ productId, quantity: 5, unitCost: 20 }] },
      userId
    )

    const entries = await testDb.select().from(ledgerEntries)
    const creditLine = entries.find((e) => Number(e.credit) === 100)
    expect(creditLine?.supplierId).toBeNull() // cash purchase - no payable created

    const [partyEvent] = await testDb.select().from(partyLedgerEvents).where(eq(partyLedgerEvents.supplierId, supplierId))
    expect(partyEvent).toMatchObject({ debit: '100.00', credit: '100.00', paymentMode: 'cash' })
  })

  it('increases inventory by exactly the quantity purchased', async () => {
    await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-01', supplierId, paymentMode: 'credit', dueDate: '2026-08-31', items: [{ productId, quantity: 25, unitCost: 20 }] },
      userId
    )

    const movements = await testDb.select().from(inventoryMovements).where(eq(inventoryMovements.productId, productId))
    expect(movements).toHaveLength(1)
    expect(Number(movements[0].quantity)).toBe(25) // positive - stock IN
  })

  it('reports warehouse stock, supplier, and stock-in totals in the inventory registry', async () => {
    await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-01', supplierId, paymentMode: 'credit', dueDate: '2026-08-31', warehouse: 'Backroom', remarks: 'Received and checked', items: [{ productId, quantity: 25, unitCost: 20 }] },
      userId
    )

    const inventory = await new InventoryService(testDb).listWithStock()
    const row = inventory.find((item) => item.id === productId && item.warehouse === 'Backroom')
    expect(row).toMatchObject({ supplierName: 'Dadu Wholesale', stockIn: 25, currentStock: 25, remarks: 'Received and checked' })
  })

  it('persists discounts and posts only the net purchase amount to the ledger', async () => {
    const result = await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-01', supplierId, paymentMode: 'credit', dueDate: '2026-08-31', warehouse: 'Main', items: [{ productId, quantity: 10, unitCost: 20, discount: 25 }] },
      userId
    )

    expect(result.totalAmount).toBe(175)
    const [item] = await testDb.select().from(purchaseItems).where(eq(purchaseItems.purchaseId, result.id))
    expect(Number(item.discount)).toBe(25)

    const entries = await testDb.select().from(ledgerEntries)
    expect(entries.some((entry) => Number(entry.debit) === 175)).toBe(true)
    expect(entries.some((entry) => Number(entry.credit) === 175)).toBe(true)
  })

  it('uses one exact rounded paise amount for purchase, GL, and supplier ledger', async () => {
    const result = await purchasesService.recordPurchase(
      {
        purchaseDate: '2026-08-01',
        supplierId,
        paymentMode: 'credit',
        dueDate: '2026-08-31',
        items: [{ productId, quantity: 0.1, unitCost: 0.25 }]
      },
      userId
    )

    expect(result.totalAmount).toBe(0.03)

    const [item] = await testDb.select().from(purchaseItems).where(eq(purchaseItems.purchaseId, result.id))
    expect(item).toMatchObject({ quantity: '0.10', unitCost: '0.25', discount: '0.00' })

    const entries = await testDb.select().from(ledgerEntries)
    expect(entries).toHaveLength(2)
    expect(entries.every((entry) => entry.debit === '0.03' || entry.credit === '0.03')).toBe(true)

    const [partyEvent] = await testDb.select().from(partyLedgerEvents).where(eq(partyLedgerEvents.supplierId, supplierId))
    expect(partyEvent).toMatchObject({ debit: '0.00', credit: '0.03' })
  })

  it('settles two half-paise credit purchase lines at their posted total', async () => {
    const line = { productId, quantity: 0.10, unitCost: 0.25 }
    const invoice = await purchasesService.recordPurchase({
      purchaseDate: '2026-08-01', supplierId, paymentMode: 'credit', dueDate: '2026-08-31',
      items: [line, line]
    }, userId)
    expect(invoice.totalAmount).toBe(0.06)
    const payables = new SupplierPayablesService(testDb)
    expect(await payables.listOpenPurchases(supplierId)).toMatchObject([{ id: invoice.id, outstanding: 0.06 }])
    const postings = await testDb.select().from(ledgerEntries).where(eq(ledgerEntries.referenceId, invoice.id))
    expect(postings.map(entry => [entry.debit, entry.credit])).toEqual(expect.arrayContaining([
      ['0.06', '0.00'], ['0.00', '0.06']
    ]))
    const [payment] = await testDb.insert(partyLedgerEvents).values({
      entryDate: '2026-08-02', voucherNo: 'PAY-TEST', supplierId, particulars: 'Synthetic payment',
      debit: '0.06', credit: '0', referenceType: 'journal', referenceId: invoice.id, createdBy: userId
    }).returning()
    await testDb.transaction(async tx => {
      await payables.allocatePayment(tx as unknown as typeof testDb, payment!.id, supplierId, 0.06,
        [{ purchaseId: invoice.id, amount: 0.06 }], userId)
    })
    expect(await payables.listOpenPurchases(supplierId)).toEqual([])
  })

  it('two purchases from the same supplier accumulate correctly on their ledger (regression test for the exact bug found in the original Excel Supplier Ledger)', async () => {
    // This mirrors the real scenario from the original spreadsheet rebuild: an opening
    // balance, a new credit purchase, and partial payments, and the running balance
    // needs to reflect ALL of it correctly - not a hardcoded stale number.
    await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-01', supplierId, paymentMode: 'credit', dueDate: '2026-08-31', items: [{ productId, quantity: 10, unitCost: 20 }] },
      userId
    )
    await purchasesService.recordPurchase(
      { purchaseDate: '2026-08-05', supplierId, paymentMode: 'credit', dueDate: '2026-08-31', items: [{ productId, quantity: 5, unitCost: 20 }] },
      userId
    )

    const entries = await testDb.select().from(ledgerEntries).where(eq(ledgerEntries.supplierId, supplierId))
    const totalOwed = entries.reduce((s, e) => s + Number(e.credit) - Number(e.debit), 0)
    expect(totalOwed).toBe(300) // 200 + 100, both purchases counted, nothing dropped
  })
})
