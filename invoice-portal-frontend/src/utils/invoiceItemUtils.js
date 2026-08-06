export const createEmptyInvoiceItem = () => ({
  clientId: `${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`,
  productCode: '',
  productService: '',
  quantity: '1',
  unit: 'ADET',
  unitPrice: '',
  discountRate: '0',
  vatRate: '0',
})