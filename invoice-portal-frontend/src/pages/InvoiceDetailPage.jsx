import {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  Link,
  useNavigate,
  useParams,
} from 'react-router'
import Toast from '../components/Toast'
import {
  getCustomerById,
} from '../services/customerService'
import {
  cancelInvoice,
  getInvoiceById,
  getInvoiceItems,
  sendInvoice,
} from '../services/invoiceService'
import './DraftInvoicesPage.css'
import './InvoiceCreatePage.css'
import './InvoiceDetailPage.css'

const scenarioLabels = {
  BASIC_INVOICE: 'Temel Fatura',
  COMMERCIAL_INVOICE: 'Ticari Fatura',
}

const invoiceTypeLabels = {
  SALE: 'Satış',
  RETURN: 'İade',
}

const currencyLabels = {
  TRY: 'Türk Lirası',
  USD: 'Amerikan Doları',
  EUR: 'Euro',
}

const xsltLabels = {
  GIB_STANDARD: 'GİB Standart XSLT',
}

const statusLabels = {
  DRAFT: 'Taslak',
  SENT: 'Gönderildi',
  CANCELLED: 'İptal Edildi',
}

const getBackendErrorMessage = (
  error,
  fallbackMessage,
) => {
  const backendError = error.response?.data

  if (typeof backendError === 'string') {
    return backendError
  }

  return (
    backendError?.message ||
    backendError?.error ||
    fallbackMessage
  )
}

const formatDate = (dateValue) => {
  if (!dateValue) {
    return '-'
  }

  const [year, month, day] =
    String(dateValue).split('-')

  if (!year || !month || !day) {
    return dateValue
  }

  return `${day}.${month}.${year}`
}

const formatTime = (timeValue) => {
  if (!timeValue) {
    return '-'
  }

  return String(timeValue).slice(0, 5)
}

const formatDateTime = (dateTimeValue) => {
  if (!dateTimeValue) {
    return '-'
  }

  const date = new Date(dateTimeValue)

  if (Number.isNaN(date.getTime())) {
    return dateTimeValue
  }

  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

const formatAmount = (amount, currency) => {
  const numericAmount = Number(amount)

  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: currency || 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(
    Number.isFinite(numericAmount)
      ? numericAmount
      : 0,
  )
}

const formatRate = (rate) => {
  const numericRate = Number(rate)

  if (!Number.isFinite(numericRate)) {
    return '%0'
  }

  return `%${numericRate}`
}

const formatQuantity = (quantity) => {
  const numericQuantity = Number(quantity)

  if (!Number.isFinite(numericQuantity)) {
    return '0'
  }

  return new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: 2,
  }).format(numericQuantity)
}

const getCustomerName = (customer) => {
  if (!customer) {
    return 'Müşteri bilgisi bulunamadı'
  }

  const fullName = [
    customer.firstName,
    customer.lastName,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    customer.title ||
    fullName ||
    `Müşteri #${customer.id}`
  )
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M4 20h4.2L19 9.2a2.1 2.1 0 0 0 0-3L17.8 5a2.1 2.1 0 0 0-3 0L4 15.8V20Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />

      <path
        d="m13.5 6.5 4 4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="m3 11 17-7-7 17-2.4-7.6L3 11Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />

      <path
        d="M10.6 13.4 20 4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M4 7h16"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />

      <path
        d="M9 7V4h6v3"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />

      <path
        d="m6.5 7 .8 13h9.4l.8-13"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />

      <path
        d="M10 11v5M14 11v5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function InvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [invoice, setInvoice] =
    useState(null)

  const [customer, setCustomer] =
    useState(null)

  const [invoiceItems, setInvoiceItems] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [toastMessage, setToastMessage] =
    useState('')

  const [sendModalOpen, setSendModalOpen] =
    useState(false)

  const [deleteModalOpen, setDeleteModalOpen] =
    useState(false)

  const [sending, setSending] =
    useState(false)

  const [deleting, setDeleting] =
    useState(false)

  const [sendError, setSendError] =
    useState('')

  const [deleteError, setDeleteError] =
    useState('')

  const deleteRedirectTimerRef =
    useRef(null)

  useEffect(() => {
    let cancelled = false

    const loadInvoiceDetails = async () => {
      try {
        setError('')

        const invoiceResponse =
          await getInvoiceById(id)

        const [
          customerResponse,
          itemsResponse,
        ] = await Promise.all([
          getCustomerById(
            invoiceResponse.customerId,
          ),
          getInvoiceItems(id),
        ])

        if (cancelled) {
          return
        }

        setInvoice(invoiceResponse)
        setCustomer(customerResponse)
        setInvoiceItems(itemsResponse)
      } catch (requestError) {
        if (cancelled) {
          return
        }

        setError(
          getBackendErrorMessage(
            requestError,
            'Fatura bilgileri alınırken bir hata oluştu.',
          ),
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInvoiceDetails()

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!toastMessage) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      setToastMessage('')
    }, 4000)

    return () => {
      window.clearTimeout(timer)
    }
  }, [toastMessage])

  useEffect(() => {
    const modalOpen =
      sendModalOpen || deleteModalOpen

    if (!modalOpen) {
      return undefined
    }

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') {
        return
      }

      if (sending || deleting) {
        return
      }

      setSendModalOpen(false)
      setDeleteModalOpen(false)
      setSendError('')
      setDeleteError('')
    }

    window.addEventListener(
      'keydown',
      handleKeyDown,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
      )
    }
  }, [
    deleteModalOpen,
    deleting,
    sendModalOpen,
    sending,
  ])

  useEffect(() => {
    return () => {
      if (deleteRedirectTimerRef.current) {
        window.clearTimeout(
          deleteRedirectTimerRef.current,
        )

        deleteRedirectTimerRef.current =
          null
      }
    }
  }, [])

  const handleSendModalOpen = () => {
    setDeleteModalOpen(false)
    setDeleteError('')
    setSendError('')
    setSendModalOpen(true)
  }

  const handleSendModalClose = () => {
    if (sending) {
      return
    }

    setSendModalOpen(false)
    setSendError('')
  }

  const handleDeleteModalOpen = () => {
    setSendModalOpen(false)
    setSendError('')
    setDeleteError('')
    setDeleteModalOpen(true)
  }

  const handleDeleteModalClose = () => {
    if (deleting) {
      return
    }

    setDeleteModalOpen(false)
    setDeleteError('')
  }

  const handleSendConfirm = async () => {
    if (
      !invoice ||
      invoice.status !== 'DRAFT'
    ) {
      return
    }

    try {
      setSending(true)
      setSendError('')

      const response = await sendInvoice(
        invoice.id,
      )

      setInvoice((currentInvoice) => ({
        ...currentInvoice,
        status: 'SENT',
      }))

      setSendModalOpen(false)

      setToastMessage(
        response?.message ||
          'Fatura başarıyla gönderildi.',
      )

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })
    } catch (requestError) {
      setSendError(
        getBackendErrorMessage(
          requestError,
          'Fatura gönderilirken bir hata oluştu.',
        ),
      )
    } finally {
      setSending(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (
      !invoice ||
      invoice.status !== 'DRAFT'
    ) {
      return
    }

    try {
      setDeleting(true)
      setDeleteError('')

      await cancelInvoice(
        invoice.id,
      )

      setDeleteModalOpen(false)

      setToastMessage(
        'Taslak fatura İptal Edilenler bölümüne taşındı.',
      )

      deleteRedirectTimerRef.current =
        window.setTimeout(() => {
          navigate('/invoices/drafts', {
            replace: true,
          })
        }, 1400)
    } catch (requestError) {
      setDeleteError(
        getBackendErrorMessage(
          requestError,
          'Taslak fatura silinirken bir hata oluştu.',
        ),
      )
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <section className="invoice-detail-page">
        <div className="content-card">
          <p>
            Fatura bilgileri yükleniyor...
          </p>
        </div>
      </section>
    )
  }

  if (error || !invoice) {
    return (
      <section className="invoice-detail-page">
        <p className="error-message">
          {error ||
            'Fatura bilgisi bulunamadı.'}
        </p>

        <Link
          className="secondary-button invoice-detail-back-link"
          to="/invoices"
        >
          Tüm Faturalara Dön
        </Link>
      </section>
    )
  }

  const statusClass = String(
    invoice.status || 'DRAFT',
  ).toLocaleLowerCase('tr-TR')

  const isDraft =
    invoice.status === 'DRAFT'

  const invoiceLabel =
    invoice.invoiceNumber || 'Fatura'

  return (
    <section className="invoice-detail-page">
      <Toast
        message={toastMessage}
        onClose={() =>
          setToastMessage('')
        }
      />

      <div className="page-heading invoice-detail-page-heading">
        <div>
          <p className="dashboard-label">
            Faturalar
          </p>

          <h1>Fatura Detayı</h1>
        </div>

        <Link
          className="secondary-button invoice-detail-back-link"
          to={
            isDraft
              ? '/invoices/drafts'
              : '/invoices'
          }
        >
          {isDraft
            ? 'Taslaklara Dön'
            : 'Tüm Faturalara Dön'}
        </Link>
      </div>

      <div className="invoice-detail-hero">
        <div className="invoice-detail-identity">
          <span className="invoice-detail-document-icon">
            F
          </span>

          <div>
            <p>Fatura numarası</p>

            <h2>
              {invoice.invoiceNumber || '-'}
            </h2>
          </div>
        </div>

        <div className="invoice-detail-hero-meta">
          <span
            className={`invoice-detail-status invoice-detail-status-${statusClass}`}
          >
            {statusLabels[invoice.status] ||
              invoice.status ||
              '-'}
          </span>

          <small>
            Oluşturulma:{' '}
            {formatDateTime(
              invoice.createdAt,
            )}
          </small>

          {isDraft && (
            <div className="invoice-detail-hero-actions">
              <Link
                className="invoice-detail-action-button invoice-detail-edit-action"
                to={`/invoices/${invoice.id}/edit`}
                aria-label={`${invoiceLabel} numaralı taslak faturayı düzenle`}
                title="Taslağı Düzenle"
              >
                <EditIcon />
              </Link>

              <button
                className="invoice-detail-action-button invoice-detail-send-action"
                type="button"
                disabled={sending || deleting}
                aria-label={`${invoiceLabel} numaralı taslak faturayı gönder`}
                title="Taslağı Gönder"
                onClick={handleSendModalOpen}
              >
                <SendIcon />
              </button>

              <button
                className="invoice-detail-action-button invoice-detail-delete-action"
                type="button"
                disabled={sending || deleting}
                aria-label={`${invoiceLabel} numaralı taslak faturayı sil`}
                title="Taslağı Sil"
                onClick={handleDeleteModalOpen}
              >
                <DeleteIcon />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="invoice-detail-information-grid">
        <article className="invoice-detail-card">
          <div className="invoice-detail-card-heading">
            <span>M</span>

            <div>
              <p>Alıcı bilgileri</p>
              <h2>Müşteri</h2>
            </div>
          </div>

          <div className="invoice-detail-customer-name">
            <strong>
              {getCustomerName(customer)}
            </strong>

            <small>
              {[
                customer?.firstName,
                customer?.lastName,
              ]
                .filter(Boolean)
                .join(' ') || '-'}
            </small>
          </div>

          <div className="invoice-detail-fields">
            <div>
              <span>VKN / TCKN</span>

              <strong>
                {customer?.taxNumber || '-'}
              </strong>
            </div>

            <div>
              <span>Vergi Dairesi</span>

              <strong>
                {customer?.taxOffice || '-'}
              </strong>
            </div>

            <div>
              <span>Telefon</span>

              <strong>
                {customer?.phone || '-'}
              </strong>
            </div>

            <div>
              <span>E-Posta</span>

              <strong>
                {customer?.email || '-'}
              </strong>
            </div>

            <div>
              <span>Faks</span>

              <strong>
                {customer?.fax || '-'}
              </strong>
            </div>

            <div>
              <span>Web Sitesi</span>

              <strong>
                {customer?.website || '-'}
              </strong>
            </div>
          </div>

          <div className="invoice-detail-address">
            <span>Adres</span>

            <p>
              {customer?.address ||
                'Adres bilgisi bulunmuyor.'}
            </p>
          </div>
        </article>

        <article className="invoice-detail-card">
          <div className="invoice-detail-card-heading">
            <span>B</span>

            <div>
              <p>Belge bilgileri</p>
              <h2>Fatura</h2>
            </div>
          </div>

          <div className="invoice-detail-fields">
            <div>
              <span>Senaryo Türü</span>

              <strong>
                {scenarioLabels[
                  invoice.scenarioType
                ] ||
                  invoice.scenarioType ||
                  '-'}
              </strong>
            </div>

            <div>
              <span>Fatura Türü</span>

              <strong>
                {invoiceTypeLabels[
                  invoice.invoiceType
                ] ||
                  invoice.invoiceType ||
                  '-'}
              </strong>
            </div>

            <div>
              <span>Düzenlenme Tarihi</span>

              <strong>
                {formatDate(
                  invoice.issueDate,
                )}
              </strong>
            </div>

            <div>
              <span>Düzenlenme Saati</span>

              <strong>
                {formatTime(
                  invoice.issueTime,
                )}
              </strong>
            </div>

            <div>
              <span>Para Birimi</span>

              <strong>
                {currencyLabels[
                  invoice.currency
                ] ||
                  invoice.currency ||
                  '-'}
              </strong>
            </div>

            <div>
              <span>XSLT Dosyası</span>

              <strong>
                {invoice.xsltFile
                  ? xsltLabels[
                      invoice.xsltFile
                    ] ||
                    invoice.xsltFile
                  : 'Kullanılmıyor'}
              </strong>
            </div>
          </div>

          <div className="invoice-detail-dispatch">
            <span>İrsaliye yerine geçer</span>

            <strong>
              {invoice.isDispatchReplacement
                ? 'Evet'
                : 'Hayır'}
            </strong>
          </div>
        </article>
      </div>

      <article className="invoice-detail-card invoice-detail-items-card">
        <div className="invoice-detail-card-heading">
          <span>Ü</span>

          <div>
            <p>Fatura kalemleri</p>

            <h2>
              Ürün / Hizmet Satırları
            </h2>
          </div>

          <strong className="invoice-detail-item-count">
            {invoiceItems.length} satır
          </strong>
        </div>

        {invoiceItems.length === 0 ? (
          <div className="invoice-detail-empty-items">
            Bu faturaya ait ürün veya hizmet
            satırı bulunmuyor.
          </div>
        ) : (
          <>
            <div className="invoice-detail-table-wrapper">
              <table className="invoice-detail-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Ürün Kodu</th>
                    <th>Ürün / Hizmet</th>
                    <th>Miktar</th>
                    <th>Birim Fiyat</th>
                    <th>İskonto</th>
                    <th>KDV</th>
                    <th>Satır Toplamı</th>
                  </tr>
                </thead>

                <tbody>
                  {invoiceItems.map(
                    (item, index) => (
                      <tr
                        key={
                          item.id ||
                          `${item.productCode}-${index}`
                        }
                      >
                        <td>{index + 1}</td>

                        <td>
                          <strong>
                            {item.productCode ||
                              '-'}
                          </strong>
                        </td>

                        <td>
                          {item.productService ||
                            '-'}
                        </td>

                        <td>
                          {formatQuantity(
                            item.quantity,
                          )}
                          {' '}
                          {item.unit || ''}
                        </td>

                        <td>
                          {formatAmount(
                            item.unitPrice,
                            invoice.currency,
                          )}
                        </td>

                        <td>
                          <span>
                            {formatAmount(
                              item.discountAmount,
                              invoice.currency,
                            )}
                          </span>

                          <small>
                            {formatRate(
                              item.discountRate,
                            )}
                          </small>
                        </td>

                        <td>
                          <span>
                            {formatAmount(
                              item.vatAmount,
                              invoice.currency,
                            )}
                          </span>

                          <small>
                            {formatRate(
                              item.vatRate,
                            )}
                          </small>
                        </td>

                        <td>
                          <strong className="invoice-detail-line-total">
                            {formatAmount(
                              item.lineTotal,
                              invoice.currency,
                            )}
                          </strong>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>

            <div className="invoice-detail-mobile-items">
              {invoiceItems.map(
                (item, index) => (
                  <article
                    className="invoice-detail-mobile-item-card"
                    key={
                      item.id ||
                      `mobile-${item.productCode}-${index}`
                    }
                  >
                    <div className="invoice-detail-mobile-item-header">
                      <span className="invoice-detail-mobile-item-number">
                        {index + 1}
                      </span>

                      <div>
                        <p>
                          {item.productCode ||
                            'Ürün kodu bulunmuyor'}
                        </p>

                        <h3>
                          {item.productService ||
                            'Ürün / hizmet bilgisi bulunmuyor'}
                        </h3>
                      </div>
                    </div>

                    <div className="invoice-detail-mobile-item-grid">
                      <div>
                        <span>Miktar</span>

                        <strong>
                          {formatQuantity(
                            item.quantity,
                          )}
                          {' '}
                          {item.unit || ''}
                        </strong>
                      </div>

                      <div>
                        <span>Birim Fiyat</span>

                        <strong>
                          {formatAmount(
                            item.unitPrice,
                            invoice.currency,
                          )}
                        </strong>
                      </div>

                      <div>
                        <span>İskonto</span>

                        <strong>
                          {formatRate(
                            item.discountRate,
                          )}
                        </strong>

                        <small>
                          {formatAmount(
                            item.discountAmount,
                            invoice.currency,
                          )}
                        </small>
                      </div>

                      <div>
                        <span>KDV</span>

                        <strong>
                          {formatRate(
                            item.vatRate,
                          )}
                        </strong>

                        <small>
                          {formatAmount(
                            item.vatAmount,
                            invoice.currency,
                          )}
                        </small>
                      </div>
                    </div>

                    <div className="invoice-detail-mobile-item-total">
                      <div>
                        <span>Satır Toplamı</span>

                        <small>
                          İskonto ve KDV dahil
                        </small>
                      </div>

                      <strong>
                        {formatAmount(
                          item.lineTotal,
                          invoice.currency,
                        )}
                      </strong>
                    </div>
                  </article>
                ),
              )}
            </div>
          </>
        )}
      </article>

      <div className="invoice-detail-bottom-grid">
        <article className="invoice-detail-card">
          <div className="invoice-detail-card-heading">
            <span>A</span>

            <div>
              <p>Fatura notu</p>
              <h2>Açıklama</h2>
            </div>
          </div>

          <div className="invoice-detail-description">
            {invoice.description ||
              'Bu faturaya açıklama eklenmemiştir.'}
          </div>
        </article>

        <article className="invoice-detail-totals-card">
          <div className="invoice-detail-totals-heading">
            <div>
              <p>Fatura özeti</p>
              <h2>Toplamlar</h2>
            </div>

            <span>
              {invoice.currency || 'TRY'}
            </span>
          </div>

          <div className="invoice-detail-total-list">
            <div>
              <span>
                Ürün / Hizmet Toplamı
              </span>

              <strong>
                {formatAmount(
                  invoice.productServiceTotal,
                  invoice.currency,
                )}
              </strong>
            </div>

            <div>
              <span>İskonto Toplamı</span>

              <strong>
                {Number(
                  invoice.discountTotal,
                ) > 0
                  ? '− '
                  : ''}

                {formatAmount(
                  invoice.discountTotal,
                  invoice.currency,
                )}
              </strong>
            </div>

            <div>
              <span>Vergi Hariç Tutar</span>

              <strong>
                {formatAmount(
                  invoice.amountWithoutTax,
                  invoice.currency,
                )}
              </strong>
            </div>

            <div>
              <span>KDV Toplamı</span>

              <strong>
                {formatAmount(
                  invoice.vatTotal,
                  invoice.currency,
                )}
              </strong>
            </div>

            <div>
              <span>Vergi Dahil Tutar</span>

              <strong>
                {formatAmount(
                  invoice.amountWithTax,
                  invoice.currency,
                )}
              </strong>
            </div>
          </div>

          <div className="invoice-detail-grand-total">
            <span>Genel Toplam</span>

            <strong>
              {formatAmount(
                invoice.grandTotal,
                invoice.currency,
              )}
            </strong>
          </div>
        </article>
      </div>

      {sendModalOpen && (
        <div
          className="draft-action-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              handleSendModalClose()
            }
          }}
        >
          <div
            className="draft-action-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoiceDetailSendTitle"
          >
            <div className="draft-send-modal-icon">
              ✓
            </div>

            <div className="draft-action-modal-content">
              <h2 id="invoiceDetailSendTitle">
                Taslak fatura gönderilsin mi?
              </h2>

              <p>
                Onayladığınızda fatura gönderilmiş
                durumuna alınacak ve artık
                düzenlenemeyecektir.
              </p>

              <div className="draft-action-invoice-information">
                <div>
                  <span>Fatura numarası</span>

                  <strong>
                    {invoice.invoiceNumber || '-'}
                  </strong>
                </div>

                <div>
                  <span>Müşteri</span>

                  <strong>
                    {getCustomerName(customer)}
                  </strong>
                </div>

                <div>
                  <span>Toplam tutar</span>

                  <strong>
                    {formatAmount(
                      invoice.grandTotal,
                      invoice.currency,
                    )}
                  </strong>
                </div>
              </div>

              <div className="draft-send-warning">
                Gönderilen faturanın müşteri,
                belge ve ürün/hizmet bilgileri
                sonradan değiştirilemez.
              </div>

              {sendError && (
                <p className="draft-action-error">
                  {sendError}
                </p>
              )}

              <div className="draft-action-modal-actions">
                <button
                  className="draft-action-cancel-button"
                  type="button"
                  disabled={sending}
                  onClick={handleSendModalClose}
                >
                  Vazgeç
                </button>

                <button
                  className="draft-send-confirm-button"
                  type="button"
                  disabled={sending}
                  onClick={handleSendConfirm}
                >
                  {sending
                    ? 'Fatura gönderiliyor...'
                    : 'Evet, Faturayı Gönder'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteModalOpen && (
        <div
          className="draft-action-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              handleDeleteModalClose()
            }
          }}
        >
          <div
            className="draft-action-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoiceDetailDeleteTitle"
          >
            <div className="draft-delete-modal-icon">
              !
            </div>

            <div className="draft-action-modal-content">
              <h2 id="invoiceDetailDeleteTitle">
                Taslak fatura silinsin mi?
              </h2>

              <p>
                Taslak fatura İptal Edilenler
                bölümüne taşınacaktır.
              </p>

              <div className="draft-action-invoice-information">
                <div>
                  <span>Fatura numarası</span>

                  <strong>
                    {invoice.invoiceNumber || '-'}
                  </strong>
                </div>

                <div>
                  <span>Müşteri</span>

                  <strong>
                    {getCustomerName(customer)}
                  </strong>
                </div>

                <div>
                  <span>Toplam tutar</span>

                  <strong>
                    {formatAmount(
                      invoice.grandTotal,
                      invoice.currency,
                    )}
                  </strong>
                </div>
              </div>

              <div className="draft-delete-warning">
                Bu faturayı daha sonra İptal
                Edilenler bölümünden tekrar
                taslağa geri yükleyebilirsiniz.
              </div>

              {deleteError && (
                <p className="draft-action-error">
                  {deleteError}
                </p>
              )}

              <div className="draft-action-modal-actions">
                <button
                  className="draft-action-cancel-button"
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteModalClose}
                >
                  Vazgeç
                </button>

                <button
                  className="draft-delete-confirm-button"
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteConfirm}
                >
                  {deleting
                    ? 'Taslak siliniyor...'
                    : 'Evet, Taslağı Sil'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default InvoiceDetailPage