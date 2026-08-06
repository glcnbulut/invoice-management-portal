import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link } from 'react-router'
import Toast from '../components/Toast'
import {
  getCustomers,
} from '../services/customerService'
import {
  getCancelledInvoices,
  restoreInvoice,
} from '../services/invoiceService'
import './CancelledInvoicesPage.css'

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

  const parts = String(dateValue).split('-')

  if (parts.length !== 3) {
    return dateValue
  }

  const [year, month, day] = parts

  return `${day}.${month}.${year}`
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

const formatAmount = (
  amount,
  currency = 'TRY',
) => {
  const numericAmount = Number(amount)

  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(
    Number.isFinite(numericAmount)
      ? numericAmount
      : 0,
  )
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

function RestoreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M4 8V4m0 0h4M4 4l3.2 3.2A8 8 0 1 1 4.8 15"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />

      <path
        d="M12 8v4l2.8 1.8"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CancelledInvoicesPage() {
  const [
    cancelledInvoices,
    setCancelledInvoices,
  ] = useState([])

  const [customers, setCustomers] =
    useState([])

  const [searchText, setSearchText] =
    useState('')

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [
    selectedInvoiceForRestore,
    setSelectedInvoiceForRestore,
  ] = useState(null)

  const [restoring, setRestoring] =
    useState(false)

  const [restoreError, setRestoreError] =
    useState('')

  const [toastMessage, setToastMessage] =
    useState('')

  useEffect(() => {
    let cancelled = false

    const loadCancelledInvoices =
      async () => {
        try {
          setError('')

          const [
            invoiceResponse,
            customerResponse,
          ] = await Promise.all([
            getCancelledInvoices(),
            getCustomers(),
          ])

          if (cancelled) {
            return
          }

          const sortedInvoices = [
            ...invoiceResponse,
          ].sort(
            (
              firstInvoice,
              secondInvoice,
            ) => {
              const firstDate = new Date(
                firstInvoice.createdAt || 0,
              )

              const secondDate = new Date(
                secondInvoice.createdAt || 0,
              )

              return secondDate - firstDate
            },
          )

          setCancelledInvoices(
            sortedInvoices,
          )

          setCustomers(customerResponse)
        } catch (requestError) {
          if (cancelled) {
            return
          }

          setError(
            getBackendErrorMessage(
              requestError,
              'İptal edilen faturalar yüklenirken bir hata oluştu.',
            ),
          )
        } finally {
          if (!cancelled) {
            setLoading(false)
          }
        }
      }

    loadCancelledInvoices()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedInvoiceForRestore) {
      return undefined
    }

    const handleKeyDown = (event) => {
      if (
        event.key === 'Escape' &&
        !restoring
      ) {
        setSelectedInvoiceForRestore(null)
        setRestoreError('')
      }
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
    restoring,
    selectedInvoiceForRestore,
  ])

  const customerMap = useMemo(() => {
    return new Map(
      customers.map((customer) => [
        String(customer.id),
        customer,
      ]),
    )
  }, [customers])

  const filteredInvoices = useMemo(() => {
    const normalizedSearch = searchText
      .trim()
      .toLocaleLowerCase('tr-TR')

    if (!normalizedSearch) {
      return cancelledInvoices
    }

    return cancelledInvoices.filter(
      (invoice) => {
        const customer = customerMap.get(
          String(invoice.customerId),
        )

        const customerName =
          getCustomerName(customer)
            .toLocaleLowerCase('tr-TR')

        const invoiceNumber = String(
          invoice.invoiceNumber || '',
        ).toLocaleLowerCase('tr-TR')

        return (
          customerName.includes(
            normalizedSearch,
          ) ||
          invoiceNumber.includes(
            normalizedSearch,
          )
        )
      },
    )
  }, [
    cancelledInvoices,
    customerMap,
    searchText,
  ])

  const handleRestoreRequest = (invoice) => {
    setRestoreError('')
    setSelectedInvoiceForRestore(invoice)
  }

  const handleRestoreModalClose = () => {
    if (restoring) {
      return
    }

    setSelectedInvoiceForRestore(null)
    setRestoreError('')
  }

  const handleRestoreConfirm = async () => {
    if (!selectedInvoiceForRestore) {
      return
    }

    try {
      setRestoring(true)
      setRestoreError('')

      const response = await restoreInvoice(
        selectedInvoiceForRestore.id,
      )

      setCancelledInvoices(
        (currentInvoices) =>
          currentInvoices.filter(
            (invoice) =>
              invoice.id !==
              selectedInvoiceForRestore.id,
          ),
      )

      setSelectedInvoiceForRestore(null)

      setToastMessage(
        response?.message ||
          'Fatura başarıyla taslağa geri yüklendi.',
      )
    } catch (requestError) {
      setRestoreError(
        getBackendErrorMessage(
          requestError,
          'Fatura geri yüklenirken bir hata oluştu.',
        ),
      )
    } finally {
      setRestoring(false)
    }
  }

  const selectedInvoiceCustomer =
    selectedInvoiceForRestore
      ? customerMap.get(
          String(
            selectedInvoiceForRestore
              .customerId,
          ),
        )
      : null

  return (
    <section className="cancelled-invoices-page">
      <Toast
        message={toastMessage}
        onClose={() =>
          setToastMessage('')
        }
      />

      <div className="page-heading cancelled-invoices-heading">
        <div>
          <p className="dashboard-label">
            Faturalar
          </p>

          <h1>İptal Edilen Faturalar</h1>
        </div>
      </div>

      <div className="cancelled-invoices-toolbar">
        <div className="cancelled-search-field">
          <label htmlFor="cancelledInvoiceSearch">
            Fatura ara
          </label>

          <input
            id="cancelledInvoiceSearch"
            type="search"
            placeholder="Fatura numarası veya müşteri adı"
            value={searchText}
            onChange={(event) =>
              setSearchText(event.target.value)
            }
          />
        </div>

        <div className="cancelled-invoice-count">
          <span>İptal edilen</span>

          <strong>
            {cancelledInvoices.length}
          </strong>
        </div>
      </div>

      {loading && (
        <div className="content-card">
          <p>
            İptal edilen faturalar
            yükleniyor...
          </p>
        </div>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {!loading &&
        !error &&
        cancelledInvoices.length === 0 && (
          <div className="content-card cancelled-empty-state">
            <div className="cancelled-empty-icon">
              İ
            </div>

            <h2>
              İptal edilmiş fatura bulunmuyor
            </h2>

            <p>
              Sildiğiniz taslak faturalar bu
              alanda görüntülenecektir.
            </p>

            <Link
              className="primary-button"
              to="/invoices/drafts"
            >
              Taslak Faturalara Git
            </Link>
          </div>
        )}

      {!loading &&
        !error &&
        cancelledInvoices.length > 0 &&
        filteredInvoices.length === 0 && (
          <div className="content-card cancelled-empty-state">
            <h2>
              Aramanızla eşleşen fatura
              bulunamadı
            </h2>

            <p>
              Fatura numarasını veya müşteri
              adını kontrol ederek yeniden
              arayın.
            </p>
          </div>
        )}

      {!loading &&
        !error &&
        filteredInvoices.length > 0 && (
          <>
            <div className="cancelled-table-card">
              <div className="cancelled-table-wrapper">
                <table className="cancelled-table">
                  <thead>
                    <tr>
                      <th>Fatura Numarası</th>
                      <th>Müşteri</th>
                      <th>Fatura Tarihi</th>
                      <th>Toplam Tutar</th>
                      <th>Oluşturulma Tarihi</th>
                      <th>Durum</th>
                      <th>İşlem</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredInvoices.map(
                      (invoice) => {
                        const customer =
                          customerMap.get(
                            String(
                              invoice.customerId,
                            ),
                          )

                        const invoiceLabel =
                          invoice.invoiceNumber ||
                          'Fatura'

                        return (
                          <tr key={invoice.id}>
                            <td>
                              <strong className="cancelled-invoice-number">
                                {invoice.invoiceNumber ||
                                  '-'}
                              </strong>
                            </td>

                            <td>
                              <div className="cancelled-customer-cell">
                                <span>
                                  {getCustomerName(
                                    customer,
                                  )
                                    .charAt(0)
                                    .toLocaleUpperCase(
                                      'tr-TR',
                                    )}
                                </span>

                                <div>
                                  <strong>
                                    {getCustomerName(
                                      customer,
                                    )}
                                  </strong>

                                  <small>
                                    {customer?.taxNumber ||
                                      'Vergi numarası bulunmuyor'}
                                  </small>
                                </div>
                              </div>
                            </td>

                            <td>
                              {formatDate(
                                invoice.issueDate,
                              )}
                            </td>

                            <td>
                              <strong>
                                {formatAmount(
                                  invoice.grandTotal,
                                  invoice.currency,
                                )}
                              </strong>
                            </td>

                            <td>
                              {formatDateTime(
                                invoice.createdAt,
                              )}
                            </td>

                            <td>
                              <span className="cancelled-status-badge">
                                İptal Edildi
                              </span>
                            </td>

                            <td>
                              <button
                                className="cancelled-restore-button"
                                type="button"
                                title="Taslağa Geri Yükle"
                                aria-label={`${invoiceLabel} numaralı faturayı taslağa geri yükle`}
                                onClick={() =>
                                  handleRestoreRequest(
                                    invoice,
                                  )
                                }
                              >
                                <RestoreIcon />
                              </button>
                            </td>
                          </tr>
                        )
                      },
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="cancelled-mobile-list">
              {filteredInvoices.map(
                (invoice) => {
                  const customer =
                    customerMap.get(
                      String(invoice.customerId),
                    )

                  const invoiceLabel =
                    invoice.invoiceNumber ||
                    'Fatura'

                  return (
                    <article
                      className="cancelled-mobile-card"
                      key={invoice.id}
                    >
                      <div className="cancelled-mobile-header">
                        <div>
                          <span>
                            Fatura numarası
                          </span>

                          <strong>
                            {invoice.invoiceNumber ||
                              '-'}
                          </strong>
                        </div>

                        <span className="cancelled-status-badge">
                          İptal Edildi
                        </span>
                      </div>

                      <div className="cancelled-mobile-customer">
                        <span>
                          {getCustomerName(
                            customer,
                          )
                            .charAt(0)
                            .toLocaleUpperCase(
                              'tr-TR',
                            )}
                        </span>

                        <div>
                          <small>Müşteri</small>

                          <strong>
                            {getCustomerName(
                              customer,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="cancelled-mobile-details">
                        <div>
                          <span>Fatura Tarihi</span>

                          <strong>
                            {formatDate(
                              invoice.issueDate,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>Toplam Tutar</span>

                          <strong>
                            {formatAmount(
                              invoice.grandTotal,
                              invoice.currency,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>Oluşturulma</span>

                          <strong>
                            {formatDateTime(
                              invoice.createdAt,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="cancelled-mobile-actions">
                        <button
                          className="cancelled-restore-button"
                          type="button"
                          title="Taslağa Geri Yükle"
                          aria-label={`${invoiceLabel} numaralı faturayı taslağa geri yükle`}
                          onClick={() =>
                            handleRestoreRequest(
                              invoice,
                            )
                          }
                        >
                          <RestoreIcon />
                        </button>
                      </div>
                    </article>
                  )
                },
              )}
            </div>
          </>
        )}

      {selectedInvoiceForRestore && (
        <div
          className="cancelled-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              handleRestoreModalClose()
            }
          }}
        >
          <div
            className="cancelled-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="restoreInvoiceTitle"
          >
            <div className="cancelled-modal-icon">
              ↻
            </div>

            <div className="cancelled-modal-content">
              <h2 id="restoreInvoiceTitle">
                Fatura taslağa geri yüklensin mi?
              </h2>

              <p>
                Onayladığınızda fatura yeniden
                taslak durumuna getirilecek ve
                düzenlenebilir hâle gelecektir.
              </p>

              <div className="cancelled-modal-information">
                <div>
                  <span>Fatura numarası</span>

                  <strong>
                    {selectedInvoiceForRestore
                      .invoiceNumber || '-'}
                  </strong>
                </div>

                <div>
                  <span>Müşteri</span>

                  <strong>
                    {getCustomerName(
                      selectedInvoiceCustomer,
                    )}
                  </strong>
                </div>

                <div>
                  <span>Toplam tutar</span>

                  <strong>
                    {formatAmount(
                      selectedInvoiceForRestore
                        .grandTotal,
                      selectedInvoiceForRestore
                        .currency,
                    )}
                  </strong>
                </div>
              </div>

              <div className="cancelled-restore-information">
                Geri yüklenen fatura Taslak
                Faturalar sayfasında yeniden
                görüntülenecektir.
              </div>

              {restoreError && (
                <p className="cancelled-restore-error">
                  {restoreError}
                </p>
              )}

              <div className="cancelled-modal-actions">
                <button
                  className="cancelled-modal-cancel-button"
                  type="button"
                  disabled={restoring}
                  onClick={
                    handleRestoreModalClose
                  }
                >
                  Vazgeç
                </button>

                <button
                  className="cancelled-modal-confirm-button"
                  type="button"
                  disabled={restoring}
                  onClick={handleRestoreConfirm}
                >
                  {restoring
                    ? 'Fatura geri yükleniyor...'
                    : 'Evet, Taslağa Geri Yükle'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default CancelledInvoicesPage