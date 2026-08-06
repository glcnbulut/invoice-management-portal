import {
  createEmptyInvoiceItem,
} from '../utils/invoiceItemUtils'
import './InvoiceItemsSection.css'

const unitOptions = [
  'ADET',
  'HİZMET',
  'SAAT',
  'GÜN',
  'KG',
  'METRE',
  'PAKET',
]

const toNumber = (value) => {
  const numberValue = Number(value)

  return Number.isFinite(numberValue)
    ? numberValue
    : 0
}

const calculateItemAmounts = (item) => {
  const quantity = toNumber(item.quantity)

  const unitPrice = toNumber(
    item.unitPrice,
  )

  const discountRate = toNumber(
    item.discountRate,
  )

  const vatRate = toNumber(
    item.vatRate,
  )

  const grossAmount =
    quantity * unitPrice

  const discountAmount =
    grossAmount *
    (discountRate / 100)

  const amountAfterDiscount =
    grossAmount - discountAmount

  const vatAmount =
    amountAfterDiscount *
    (vatRate / 100)

  const lineTotal =
    amountAfterDiscount + vatAmount

  return {
    grossAmount,
    discountAmount,
    vatAmount,
    lineTotal,
  }
}

const formatAmount = (
  amount,
  currency,
) => {
  return new Intl.NumberFormat(
    'tr-TR',
    {
      style: 'currency',
      currency: currency || 'TRY',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(amount)
}

function InvoiceItemsSection({
  items,
  setItems,
  currency,
  itemErrors = {},
  itemsGeneralError = '',
  onClearItemError,
  onItemRemoved,
  onItemsGeneralErrorClear,
}) {
  const handleItemChange = (
    clientId,
    event,
  ) => {
    const { name, value } =
      event.target

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.clientId === clientId
          ? {
              ...item,
              [name]: value,
            }
          : item,
      ),
    )

    onClearItemError?.(
      clientId,
      name,
    )
  }

  const handleAddItem = () => {
    setItems((currentItems) => [
      ...currentItems,
      createEmptyInvoiceItem(),
    ])

    onItemsGeneralErrorClear?.()
  }

  const handleRemoveItem = (
    clientId,
  ) => {
    setItems((currentItems) => {
      if (
        currentItems.length === 1
      ) {
        return currentItems
      }

      return currentItems.filter(
        (item) =>
          item.clientId !== clientId,
      )
    })

    onItemRemoved?.(clientId)
  }

  const hasSectionErrors =
    Boolean(itemsGeneralError) ||
    Object.keys(itemErrors).length > 0

  return (
    <div
      id="invoiceItemsSection"
      className={`invoice-section-card invoice-lines-section${
        hasSectionErrors
          ? ' invoice-section-card-error'
          : ''
      }`}
      tabIndex="-1"
    >
      <div className="invoice-lines-heading">
        <div className="invoice-lines-heading-left">
          <span className="invoice-section-number">
            3
          </span>

          <div>
            <div className="invoice-lines-title-row">
              <h2>
                Ürün / Hizmet Bilgileri
              </h2>

              <span className="invoice-lines-count">
                {items.length} satır
              </span>
            </div>

            <p>
              Faturaya eklenecek ürün veya
              hizmet bilgilerini giriniz.
            </p>
          </div>
        </div>

        <button
          className="invoice-lines-add-button"
          type="button"
          onClick={handleAddItem}
        >
          <span aria-hidden="true">
            +
          </span>

          Yeni Satır Ekle
        </button>
      </div>

      {itemsGeneralError && (
        <p
          className="invoice-items-general-error"
          role="alert"
        >
          {itemsGeneralError}
        </p>
      )}

      <div className="invoice-lines-list">
        {items.map((item, index) => {
          const amounts =
            calculateItemAmounts(item)

          const currentItemErrors =
            itemErrors[item.clientId] ||
            {}

          const hasItemErrors =
            Object.keys(
              currentItemErrors,
            ).length > 0

          const itemTitle =
            String(
              item.productService || '',
            ).trim() ||
            `Ürün / Hizmet ${index + 1}`

          return (
            <article
              className={`invoice-line-card${
                hasItemErrors
                  ? ' invoice-line-card-error'
                  : ''
              }`}
              key={item.clientId}
            >
              <div className="invoice-line-card-header">
                <div className="invoice-line-heading">
                  <span className="invoice-line-number">
                    {index + 1}
                  </span>

                  <div className="invoice-line-heading-text">
                    <p>Fatura satırı</p>

                    <h3 title={itemTitle}>
                      {itemTitle}
                    </h3>
                  </div>
                </div>

                <button
                  className="invoice-line-delete-button"
                  type="button"
                  onClick={() =>
                    handleRemoveItem(
                      item.clientId,
                    )
                  }
                  disabled={
                    items.length === 1
                  }
                  title={
                    items.length === 1
                      ? 'Faturada en az bir satır bulunmalıdır.'
                      : 'Bu ürün veya hizmet satırını sil'
                  }
                  aria-label={`${
                    index + 1
                  }. ürün veya hizmet satırını sil`}
                >
                  Satırı Sil
                </button>
              </div>

              <div className="invoice-line-form-grid">
                <div className="invoice-line-field invoice-line-product-code">
                  <label
                    htmlFor={`productCode-${item.clientId}`}
                  >
                    Ürün Kodu
                    <span> *</span>
                  </label>

                  <input
                    id={`productCode-${item.clientId}`}
                    name="productCode"
                    type="text"
                    className={
                      currentItemErrors
                        .productCode
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    placeholder="Örn. HIZMET-001"
                    value={
                      item.productCode
                    }
                    aria-invalid={
                      Boolean(
                        currentItemErrors
                          .productCode,
                      )
                    }
                    aria-describedby={
                      currentItemErrors
                        .productCode
                        ? `productCode-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  />

                  {currentItemErrors
                    .productCode && (
                    <p
                      id={`productCode-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors
                          .productCode
                      }
                    </p>
                  )}
                </div>

                <div className="invoice-line-field invoice-line-product-name">
                  <label
                    htmlFor={`productService-${item.clientId}`}
                  >
                    Ürün / Hizmet Adı
                    <span> *</span>
                  </label>

                  <input
                    id={`productService-${item.clientId}`}
                    name="productService"
                    type="text"
                    className={
                      currentItemErrors
                        .productService
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    placeholder="Ürün veya hizmet açıklamasını girin"
                    value={
                      item.productService
                    }
                    aria-invalid={
                      Boolean(
                        currentItemErrors
                          .productService,
                      )
                    }
                    aria-describedby={
                      currentItemErrors
                        .productService
                        ? `productService-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  />

                  {currentItemErrors
                    .productService && (
                    <p
                      id={`productService-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors
                          .productService
                      }
                    </p>
                  )}
                </div>

                <div className="invoice-line-field invoice-line-quantity">
                  <label
                    htmlFor={`quantity-${item.clientId}`}
                  >
                    Miktar
                    <span> *</span>
                  </label>

                  <input
                    id={`quantity-${item.clientId}`}
                    name="quantity"
                    type="number"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    className={
                      currentItemErrors
                        .quantity
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    value={item.quantity}
                    aria-invalid={
                      Boolean(
                        currentItemErrors
                          .quantity,
                      )
                    }
                    aria-describedby={
                      currentItemErrors
                        .quantity
                        ? `quantity-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  />

                  {currentItemErrors
                    .quantity && (
                    <p
                      id={`quantity-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors
                          .quantity
                      }
                    </p>
                  )}
                </div>

                <div className="invoice-line-field invoice-line-unit">
                  <label
                    htmlFor={`unit-${item.clientId}`}
                  >
                    Birim
                    <span> *</span>
                  </label>

                  <select
                    id={`unit-${item.clientId}`}
                    name="unit"
                    className={
                      currentItemErrors.unit
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    value={item.unit}
                    aria-invalid={
                      Boolean(
                        currentItemErrors.unit,
                      )
                    }
                    aria-describedby={
                      currentItemErrors.unit
                        ? `unit-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  >
                    <option value="">
                      Birim seçin
                    </option>

                    {unitOptions.map(
                      (unit) => (
                        <option
                          key={unit}
                          value={unit}
                        >
                          {unit}
                        </option>
                      ),
                    )}
                  </select>

                  {currentItemErrors.unit && (
                    <p
                      id={`unit-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors.unit
                      }
                    </p>
                  )}
                </div>

                <div className="invoice-line-field invoice-line-unit-price">
                  <label
                    htmlFor={`unitPrice-${item.clientId}`}
                  >
                    Birim Fiyat
                    <span> *</span>
                  </label>

                  <input
                    id={`unitPrice-${item.clientId}`}
                    name="unitPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    className={
                      currentItemErrors
                        .unitPrice
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    placeholder="0,00"
                    value={item.unitPrice}
                    aria-invalid={
                      Boolean(
                        currentItemErrors
                          .unitPrice,
                      )
                    }
                    aria-describedby={
                      currentItemErrors
                        .unitPrice
                        ? `unitPrice-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  />

                  {currentItemErrors
                    .unitPrice && (
                    <p
                      id={`unitPrice-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors
                          .unitPrice
                      }
                    </p>
                  )}
                </div>

                <div className="invoice-line-field invoice-line-discount">
                  <label
                    htmlFor={`discountRate-${item.clientId}`}
                  >
                    İskonto (%)
                  </label>

                  <input
                    id={`discountRate-${item.clientId}`}
                    name="discountRate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    inputMode="decimal"
                    className={
                      currentItemErrors
                        .discountRate
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    value={
                      item.discountRate
                    }
                    aria-invalid={
                      Boolean(
                        currentItemErrors
                          .discountRate,
                      )
                    }
                    aria-describedby={
                      currentItemErrors
                        .discountRate
                        ? `discountRate-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  />

                  {currentItemErrors
                    .discountRate && (
                    <p
                      id={`discountRate-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors
                          .discountRate
                      }
                    </p>
                  )}
                </div>

                <div className="invoice-line-field invoice-line-vat">
                  <label
                    htmlFor={`vatRate-${item.clientId}`}
                  >
                    KDV (%)
                  </label>

                  <input
                    id={`vatRate-${item.clientId}`}
                    name="vatRate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    inputMode="decimal"
                    className={
                      currentItemErrors
                        .vatRate
                        ? 'invoice-line-control-error'
                        : ''
                    }
                    value={item.vatRate}
                    aria-invalid={
                      Boolean(
                        currentItemErrors
                          .vatRate,
                      )
                    }
                    aria-describedby={
                      currentItemErrors
                        .vatRate
                        ? `vatRate-${item.clientId}-error`
                        : undefined
                    }
                    onChange={(event) =>
                      handleItemChange(
                        item.clientId,
                        event,
                      )
                    }
                  />

                  {currentItemErrors.vatRate && (
                    <p
                      id={`vatRate-${item.clientId}-error`}
                      className="invoice-line-error-message"
                      role="alert"
                    >
                      {
                        currentItemErrors
                          .vatRate
                      }
                    </p>
                  )}
                </div>
              </div>

              <div className="invoice-line-summary">
                <div className="invoice-line-summary-item">
                  <span>Brüt Tutar</span>

                  <strong>
                    {formatAmount(
                      amounts.grossAmount,
                      currency,
                    )}
                  </strong>
                </div>

                <div className="invoice-line-summary-item">
                  <span>
                    İskonto Tutarı
                  </span>

                  <strong>
                    {formatAmount(
                      amounts.discountAmount,
                      currency,
                    )}
                  </strong>
                </div>

                <div className="invoice-line-summary-item">
                  <span>KDV Tutarı</span>

                  <strong>
                    {formatAmount(
                      amounts.vatAmount,
                      currency,
                    )}
                  </strong>
                </div>

                <div className="invoice-line-summary-item invoice-line-summary-total">
                  <span>
                    Satır Toplamı
                  </span>

                  <strong>
                    {formatAmount(
                      amounts.lineTotal,
                      currency,
                    )}
                  </strong>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <p className="invoice-lines-help">
        En az bir ürün veya hizmet satırı ekleyin.
      </p>
    </div>
  )
}

export default InvoiceItemsSection