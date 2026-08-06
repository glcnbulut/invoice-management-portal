import './InvoiceSummarySection.css'

const toNumber = (value) => {
  const numberValue = Number(value)

  return Number.isFinite(numberValue)
    ? numberValue
    : 0
}

const calculateInvoiceTotals = (items) => {
  return items.reduce(
    (totals, item) => {
      const quantity = toNumber(item.quantity)
      const unitPrice = toNumber(item.unitPrice)
      const discountRate = toNumber(
        item.discountRate,
      )
      const vatRate = toNumber(item.vatRate)

      const grossAmount =
        quantity * unitPrice

      const discountAmount =
        grossAmount * (discountRate / 100)

      const amountAfterDiscount =
        grossAmount - discountAmount

      const vatAmount =
        amountAfterDiscount * (vatRate / 100)

      const lineTotal =
        amountAfterDiscount + vatAmount

      return {
        productServiceTotal:
          totals.productServiceTotal +
          grossAmount,

        discountTotal:
          totals.discountTotal +
          discountAmount,

        amountWithoutTax:
          totals.amountWithoutTax +
          amountAfterDiscount,

        vatTotal:
          totals.vatTotal +
          vatAmount,

        grandTotal:
          totals.grandTotal +
          lineTotal,
      }
    },
    {
      productServiceTotal: 0,
      discountTotal: 0,
      amountWithoutTax: 0,
      vatTotal: 0,
      grandTotal: 0,
    },
  )
}

const formatAmount = (amount, currency) => {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: currency || 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function InvoiceSummarySection({
  items,
  currency,
  description,
  onDescriptionChange,
}) {
  const totals = calculateInvoiceTotals(items)

  return (
    <div className="invoice-section-card invoice-summary-section">
      <div className="invoice-summary-heading">
        <span className="invoice-section-number">
          4
        </span>

        <div>
          <h2>Açıklama ve Toplamlar</h2>

          <p>
            Fatura açıklamasını girin ve genel
            toplamları kontrol edin.
          </p>
        </div>
      </div>

      <div className="invoice-summary-content">
        <div className="invoice-description-area">
          <label htmlFor="invoiceDescription">
            Fatura Açıklaması
          </label>

          <textarea
            id="invoiceDescription"
            name="description"
            rows="8"
            placeholder="Faturayla ilgili açıklama veya not ekleyin..."
            value={description}
            onChange={onDescriptionChange}
          />

          <div className="invoice-description-footer">
            <span>
              Açıklama alanı isteğe bağlıdır.
            </span>

            <span>
              {description.length} karakter
            </span>
          </div>
        </div>

        <div className="invoice-totals-card">
          <div className="invoice-totals-header">
            <div>
              <p>Fatura özeti</p>

              <h3>Genel Toplamlar</h3>
            </div>

            <span className="invoice-currency-badge">
              {currency}
            </span>
          </div>

          <div className="invoice-totals-list">
            <div className="invoice-total-row">
              <span>Ürün / Hizmet Toplamı</span>

              <strong>
                {formatAmount(
                  totals.productServiceTotal,
                  currency,
                )}
              </strong>
            </div>

            <div className="invoice-total-row invoice-total-discount">
              <span>İskonto Toplamı</span>

              <strong>
                {formatAmount(
                  totals.discountTotal,
                  currency,
                )}
              </strong>
            </div>

            <div className="invoice-total-row">
              <span>Vergi Hariç Tutar</span>

              <strong>
                {formatAmount(
                  totals.amountWithoutTax,
                  currency,
                )}
              </strong>
            </div>

            <div className="invoice-total-row">
              <span>KDV Toplamı</span>

              <strong>
                {formatAmount(
                  totals.vatTotal,
                  currency,
                )}
              </strong>
            </div>
          </div>

          <div className="invoice-grand-total">
            <div>
              <span>Ödenecek Tutar</span>

              <small>KDV dahil genel toplam</small>
            </div>

            <strong>
              {formatAmount(
                totals.grandTotal,
                currency,
              )}
            </strong>
          </div>
        </div>
      </div>
    </div>
  )
}

export default InvoiceSummarySection