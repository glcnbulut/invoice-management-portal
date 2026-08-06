import {
  Fragment,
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
  cancelInvoice,
  getInvoices,
  sendInvoice,
} from '../services/invoiceService'
import './DraftInvoicesPage.css'
import './DraftInvoicesPage.mobile.css'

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

const formatDateTime = (
  dateTimeValue,
) => {
  if (!dateTimeValue) {
    return '-'
  }

  const date = new Date(dateTimeValue)

  if (Number.isNaN(date.getTime())) {
    return dateTimeValue
  }

  return new Intl.DateTimeFormat(
    'tr-TR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
    },
  ).format(date)
}

const formatAmount = (
  amount,
  currency,
) => {
  const numericAmount = Number(amount)

  return new Intl.NumberFormat(
    'tr-TR',
    {
      style: 'currency',
      currency: currency || 'TRY',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(
    Number.isFinite(numericAmount)
      ? numericAmount
      : 0,
  )
}

const getCustomerDisplayName = (
  customer,
) => {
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

const getCustomerInitial = (
  customer,
) => {
  return getCustomerDisplayName(customer)
    .charAt(0)
    .toLocaleUpperCase('tr-TR')
}

function ViewIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />

      <circle
        cx="12"
        cy="12"
        r="2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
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
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="m6 6 12 12M18 6 6 18"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function DraftInvoicesPage() {
  const [invoices, setInvoices] =
    useState([])

  const [customers, setCustomers] =
    useState([])

  const [searchText, setSearchText] =
    useState('')

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [openMenuId, setOpenMenuId] =
    useState(null)

  const [
    selectedInvoiceForSend,
    setSelectedInvoiceForSend,
  ] = useState(null)

  const [sending, setSending] =
    useState(false)

  const [sendError, setSendError] =
    useState('')

  const [
    selectedInvoiceForDelete,
    setSelectedInvoiceForDelete,
  ] = useState(null)

  const [deleting, setDeleting] =
    useState(false)

  const [deleteError, setDeleteError] =
    useState('')

  const [
    toastMessage,
    setToastMessage,
  ] = useState('')

  useEffect(() => {
    const loadDraftInvoices =
      async () => {
        try {
          setError('')

          const [
            invoiceResponse,
            customerResponse,
          ] = await Promise.all([
            getInvoices(),
            getCustomers(),
          ])

          const draftInvoices =
            invoiceResponse
              .filter(
                (invoice) =>
                  invoice.status ===
                  'DRAFT',
              )
              .sort(
                (
                  firstInvoice,
                  secondInvoice,
                ) => {
                  const firstDate =
                    new Date(
                      firstInvoice.createdAt ||
                        0,
                    )

                  const secondDate =
                    new Date(
                      secondInvoice.createdAt ||
                        0,
                    )

                  return (
                    secondDate -
                    firstDate
                  )
                },
              )

          setInvoices(draftInvoices)
          setCustomers(customerResponse)
        } catch (requestError) {
          setError(
            getBackendErrorMessage(
              requestError,
              'Taslak faturalar yüklenirken bir hata oluştu.',
            ),
          )
        } finally {
          setLoading(false)
        }
      }

    loadDraftInvoices()
  }, [])

  useEffect(() => {
    const isActionLayerOpen =
      openMenuId !== null ||
      selectedInvoiceForSend ||
      selectedInvoiceForDelete

    if (!isActionLayerOpen) {
      return undefined
    }

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') {
        return
      }

      if (sending || deleting) {
        return
      }

      setOpenMenuId(null)
      setSelectedInvoiceForSend(null)
      setSelectedInvoiceForDelete(null)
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
    deleting,
    openMenuId,
    selectedInvoiceForDelete,
    selectedInvoiceForSend,
    sending,
  ])

  const customerMap = useMemo(() => {
    return new Map(
      customers.map((customer) => [
        String(customer.id),
        customer,
      ]),
    )
  }, [customers])

  const filteredInvoices =
    useMemo(() => {
      const normalizedSearch =
        searchText
          .trim()
          .toLocaleLowerCase(
            'tr-TR',
          )

      if (!normalizedSearch) {
        return invoices
      }

      return invoices.filter(
        (invoice) => {
          const customer =
            customerMap.get(
              String(
                invoice.customerId,
              ),
            )

          const customerName =
            getCustomerDisplayName(
              customer,
            ).toLocaleLowerCase(
              'tr-TR',
            )

          const invoiceNumber =
            String(
              invoice.invoiceNumber ||
                '',
            ).toLocaleLowerCase(
              'tr-TR',
            )

          return (
            invoiceNumber.includes(
              normalizedSearch,
            ) ||
            customerName.includes(
              normalizedSearch,
            )
          )
        },
      )
    }, [
      customerMap,
      invoices,
      searchText,
    ])

  const handleMenuToggle = (
    invoiceId,
  ) => {
    setOpenMenuId((currentId) =>
      currentId === invoiceId
        ? null
        : invoiceId,
    )
  }

  const handleSendRequest = (
    invoice,
  ) => {
    setOpenMenuId(null)
    setSendError('')
    setSelectedInvoiceForDelete(null)
    setSelectedInvoiceForSend(invoice)
  }

  const handleSendModalClose = () => {
    if (sending) {
      return
    }

    setSelectedInvoiceForSend(null)
    setSendError('')
  }

  const handleSendConfirm =
    async () => {
      if (!selectedInvoiceForSend) {
        return
      }

      try {
        setSending(true)
        setSendError('')

        const response =
          await sendInvoice(
            selectedInvoiceForSend.id,
          )

        setInvoices(
          (currentInvoices) =>
            currentInvoices.filter(
              (invoice) =>
                invoice.id !==
                selectedInvoiceForSend.id,
            ),
        )

        setSelectedInvoiceForSend(null)

        setToastMessage(
          response?.message ||
            'Fatura başarıyla gönderildi.',
        )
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

  const handleDeleteRequest = (
    invoice,
  ) => {
    setOpenMenuId(null)
    setDeleteError('')
    setSelectedInvoiceForSend(null)
    setSelectedInvoiceForDelete(
      invoice,
    )
  }

  const handleDeleteModalClose =
    () => {
      if (deleting) {
        return
      }

      setSelectedInvoiceForDelete(
        null,
      )

      setDeleteError('')
    }

  const handleDeleteConfirm =
    async () => {
      if (!selectedInvoiceForDelete) {
        return
      }

      try {
        setDeleting(true)
        setDeleteError('')

        const response =
          await cancelInvoice(
            selectedInvoiceForDelete.id,
          )

        setInvoices(
          (currentInvoices) =>
            currentInvoices.filter(
              (invoice) =>
                invoice.id !==
                selectedInvoiceForDelete.id,
            ),
        )

        setSelectedInvoiceForDelete(
          null,
        )

        setToastMessage(
          response?.message ||
            'Taslak fatura başarıyla silindi.',
        )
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

  const selectedSendInvoiceCustomer =
    selectedInvoiceForSend
      ? customerMap.get(
          String(
            selectedInvoiceForSend
              .customerId,
          ),
        )
      : null

  const selectedDeleteInvoiceCustomer =
    selectedInvoiceForDelete
      ? customerMap.get(
          String(
            selectedInvoiceForDelete
              .customerId,
          ),
        )
      : null

  return (
    <section className="draft-invoices-page">
      <Toast
        message={toastMessage}
        onClose={() =>
          setToastMessage('')
        }
      />

      <div className="page-heading draft-invoices-heading">
        <div>
          <p className="dashboard-label">
            Faturalar
          </p>

          <h1>Taslak Faturalar</h1>
        </div>

        <Link
          className="primary-button draft-create-button"
          to="/invoices/new"
        >
          Yeni Fatura Oluştur
        </Link>
      </div>

      <div className="draft-invoices-toolbar">
        <div className="draft-search-field">
          <label htmlFor="draftInvoiceSearch">
            Fatura ara
          </label>

          <input
            id="draftInvoiceSearch"
            type="search"
            placeholder="Fatura numarası veya müşteri adı"
            value={searchText}
            onChange={(event) => {
              setSearchText(
                event.target.value,
              )

              setOpenMenuId(null)
            }}
          />
        </div>

        <div className="draft-invoice-count">
          <span>Taslak sayısı</span>

          <strong>
            {invoices.length}
          </strong>
        </div>
      </div>

      {loading && (
        <div className="content-card">
          <p>
            Taslak faturalar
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
        invoices.length === 0 && (
          <div className="content-card draft-empty-state">
            <div className="draft-empty-icon">
              F
            </div>

            <h2>
              Henüz taslak fatura
              bulunmuyor
            </h2>

            <p>
              Oluşturduğunuz taslak
              faturalar bu alanda
              listelenecektir.
            </p>

            <Link
              className="primary-button"
              to="/invoices/new"
            >
              İlk Faturanızı Oluşturun
            </Link>
          </div>
        )}

      {!loading &&
        !error &&
        invoices.length > 0 &&
        filteredInvoices.length ===
          0 && (
          <div className="content-card draft-empty-state">
            <h2>
              Aramanızla eşleşen fatura
              bulunamadı
            </h2>

            <p>
              Fatura numarasını veya
              müşteri adını kontrol ederek
              yeniden arayın.
            </p>
          </div>
        )}

      {!loading &&
        !error &&
        filteredInvoices.length > 0 && (
          <>
            <div className="draft-invoices-table-card">
              <div className="draft-invoices-table-wrapper">
                <table className="draft-invoices-table">
                  <thead>
                    <tr>
                      <th>
                        Fatura Numarası
                      </th>

                      <th>Müşteri</th>

                      <th>
                        Fatura Tarihi
                      </th>

                      <th>
                        Toplam Tutar
                      </th>

                      <th>
                        Oluşturulma Tarihi
                      </th>

                      <th>Durum</th>

                      <th className="draft-actions-column">
                        İşlemler
                      </th>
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

                        const isActionsOpen =
                          openMenuId ===
                          invoice.id

                        return (
                          <Fragment
                            key={invoice.id}
                          >
                            <tr
                              className={
                                isActionsOpen
                                  ? 'draft-invoice-row draft-invoice-row-active'
                                  : 'draft-invoice-row'
                              }
                            >
                              <td>
                                <strong className="draft-invoice-number">
                                  {invoice.invoiceNumber ||
                                    '-'}
                                </strong>
                              </td>

                              <td>
                                <div className="draft-customer-cell">
                                  <span className="draft-customer-avatar">
                                    {getCustomerInitial(
                                      customer,
                                    )}
                                  </span>

                                  <div>
                                    <strong>
                                      {getCustomerDisplayName(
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
                                <strong className="draft-total-amount">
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
                                <span className="draft-status-badge">
                                  Taslak
                                </span>
                              </td>

                              <td className="draft-actions-column">
                                <div className="draft-actions">
                                  <button
                                    className={
                                      isActionsOpen
                                        ? 'draft-menu-button draft-menu-button-active'
                                        : 'draft-menu-button'
                                    }
                                    type="button"
                                    aria-label={`${invoice.invoiceNumber || 'Fatura'} işlemlerini göster`}
                                    aria-expanded={
                                      isActionsOpen
                                    }
                                    title="İşlemler"
                                    onClick={() =>
                                      handleMenuToggle(
                                        invoice.id,
                                      )
                                    }
                                  >
                                    •••
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {isActionsOpen && (
                              <tr className="draft-expanded-actions-row">
                                <td colSpan="7">
                                  <div className="draft-expanded-actions">

                                    <div className="draft-expanded-buttons">
                                      <Link
                                        className="draft-expanded-action-button draft-view-action"
                                        to={`/invoices/${invoice.id}`}
                                        aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı görüntüle`}
                                        title="Görüntüle"
                                        onClick={() =>
                                          setOpenMenuId(
                                            null,
                                          )
                                        }
                                      >
                                        <ViewIcon />
                                      </Link>

                                      <Link
                                        className="draft-expanded-action-button draft-edit-action"
                                        to={`/invoices/${invoice.id}/edit`}
                                        aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı düzenle`}
                                        title="Düzenle"
                                        onClick={() =>
                                          setOpenMenuId(
                                            null,
                                          )
                                        }
                                      >
                                        <EditIcon />
                                      </Link>

                                      <button
                                        className="draft-expanded-action-button draft-send-action"
                                        type="button"
                                        aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı gönder`}
                                        title="Gönder"
                                        onClick={() =>
                                          handleSendRequest(
                                            invoice,
                                          )
                                        }
                                      >
                                        <SendIcon />
                                      </button>

                                      <button
                                        className="draft-expanded-action-button draft-delete-action"
                                        type="button"
                                        aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı sil`}
                                        title="Sil"
                                        onClick={() =>
                                          handleDeleteRequest(
                                            invoice,
                                          )
                                        }
                                      >
                                        <DeleteIcon />
                                      </button>

                                      <button
                                        className="draft-expanded-action-button draft-close-action"
                                        type="button"
                                        aria-label="İşlem menüsünü kapat"
                                        title="Kapat"
                                        onClick={() =>
                                          setOpenMenuId(
                                            null,
                                          )
                                        }
                                      >
                                        <CloseIcon />
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        )
                      },
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="draft-mobile-list">
              {filteredInvoices.map(
                (invoice) => {
                  const customer =
                    customerMap.get(
                      String(
                        invoice.customerId,
                      ),
                    )

                  const isActionsOpen =
                    openMenuId === invoice.id

                  return (
                    <article
                      className="draft-mobile-card"
                      key={invoice.id}
                    >
                      <div className="draft-mobile-card-header">
                        <div className="draft-mobile-card-number">
                          <span>
                            Fatura numarası
                          </span>

                          <strong>
                            {invoice.invoiceNumber ||
                              '-'}
                          </strong>
                        </div>

                        <span className="draft-mobile-status">
                          Taslak
                        </span>
                      </div>

                      <div className="draft-mobile-customer">
                        <span className="draft-mobile-customer-avatar">
                          {getCustomerInitial(
                            customer,
                          )}
                        </span>

                        <div>
                          <small>Müşteri</small>

                          <strong>
                            {getCustomerDisplayName(
                              customer,
                            )}
                          </strong>

                          <p>
                            {customer?.taxNumber ||
                              'Vergi numarası bulunmuyor'}
                          </p>
                        </div>
                      </div>

                      <div className="draft-mobile-information">
                        <div>
                          <span>
                            Fatura tarihi
                          </span>

                          <strong>
                            {formatDate(
                              invoice.issueDate,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Toplam tutar
                          </span>

                          <strong className="draft-mobile-total">
                            {formatAmount(
                              invoice.grandTotal,
                              invoice.currency,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Oluşturulma
                          </span>

                          <strong>
                            {formatDateTime(
                              invoice.createdAt,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="draft-mobile-menu-row">
                        <button
                          className={
                            isActionsOpen
                              ? 'draft-mobile-menu-button draft-mobile-menu-button-active'
                              : 'draft-mobile-menu-button'
                          }
                          type="button"
                          aria-label={`${invoice.invoiceNumber || 'Fatura'} işlemlerini göster`}
                          aria-expanded={
                            isActionsOpen
                          }
                          title="İşlemler"
                          onClick={() =>
                            handleMenuToggle(
                              invoice.id,
                            )
                          }
                        >
                          •••
                        </button>
                      </div>

                      {isActionsOpen && (
                        <div className="draft-mobile-expanded-actions">
                          <Link
                            className="draft-mobile-action-button draft-mobile-view-action"
                            to={`/invoices/${invoice.id}`}
                            aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı görüntüle`}
                            title="Görüntüle"
                            onClick={() =>
                              setOpenMenuId(
                                null,
                              )
                            }
                          >
                            <ViewIcon />
                          </Link>

                          <Link
                            className="draft-mobile-action-button draft-mobile-edit-action"
                            to={`/invoices/${invoice.id}/edit`}
                            aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı düzenle`}
                            title="Düzenle"
                            onClick={() =>
                              setOpenMenuId(
                                null,
                              )
                            }
                          >
                            <EditIcon />
                          </Link>

                          <button
                            className="draft-mobile-action-button draft-mobile-send-action"
                            type="button"
                            aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı gönder`}
                            title="Gönder"
                            onClick={() =>
                              handleSendRequest(
                                invoice,
                              )
                            }
                          >
                            <SendIcon />
                          </button>

                          <button
                            className="draft-mobile-action-button draft-mobile-delete-action"
                            type="button"
                            aria-label={`${invoice.invoiceNumber || 'Fatura'} numaralı faturayı sil`}
                            title="Sil"
                            onClick={() =>
                              handleDeleteRequest(
                                invoice,
                              )
                            }
                          >
                            <DeleteIcon />
                          </button>

                          <button
                            className="draft-mobile-action-button draft-mobile-close-action"
                            type="button"
                            aria-label="İşlem menüsünü kapat"
                            title="Kapat"
                            onClick={() =>
                              setOpenMenuId(
                                null,
                              )
                            }
                          >
                            <CloseIcon />
                          </button>
                        </div>
                      )}
                    </article>
                  )
                },
              )}
            </div>
          </>
        )}

      {selectedInvoiceForSend && (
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
            aria-labelledby="draftSendTitle"
          >
            <div className="draft-send-modal-icon">
              ✓
            </div>

            <div className="draft-action-modal-content">
              <h2 id="draftSendTitle">
                Taslak fatura gönderilsin
                mi?
              </h2>

              <p>
                Onayladığınızda fatura
                gönderilecek ve taslak
                listesinden kaldırılacaktır.
              </p>

              <div className="draft-action-invoice-information">
                <div>
                  <span>
                    Fatura numarası
                  </span>

                  <strong>
                    {selectedInvoiceForSend
                      .invoiceNumber || '-'}
                  </strong>
                </div>

                <div>
                  <span>Müşteri</span>

                  <strong>
                    {getCustomerDisplayName(
                      selectedSendInvoiceCustomer,
                    )}
                  </strong>
                </div>

                <div>
                  <span>Toplam tutar</span>

                  <strong>
                    {formatAmount(
                      selectedInvoiceForSend
                        .grandTotal,
                      selectedInvoiceForSend
                        .currency,
                    )}
                  </strong>
                </div>
              </div>

              <div className="draft-send-warning">
                Gönderilen fatura artık
                düzenlenemez veya
                silinemez.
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
                  onClick={
                    handleSendModalClose
                  }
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

      {selectedInvoiceForDelete && (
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
            aria-labelledby="draftDeleteTitle"
          >
            <div className="draft-delete-modal-icon">
              !
            </div>

            <div className="draft-action-modal-content">
              <h2 id="draftDeleteTitle">
                Taslak fatura silinsin mi?
              </h2>

              <p>
                Seçilen fatura taslak
                listesinden kaldırılacaktır.
              </p>

              <div className="draft-action-invoice-information">
                <div>
                  <span>
                    Fatura numarası
                  </span>

                  <strong>
                    {selectedInvoiceForDelete
                      .invoiceNumber || '-'}
                  </strong>
                </div>

                <div>
                  <span>Müşteri</span>

                  <strong>
                    {getCustomerDisplayName(
                      selectedDeleteInvoiceCustomer,
                    )}
                  </strong>
                </div>

                <div>
                  <span>Toplam tutar</span>

                  <strong>
                    {formatAmount(
                      selectedInvoiceForDelete
                        .grandTotal,
                      selectedInvoiceForDelete
                        .currency,
                    )}
                  </strong>
                </div>
              </div>

              <div className="draft-delete-warning">
                Silinen fatura, İptal
                Edilenler sayfasından yeniden
                taslağa alınabilir.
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
                  onClick={
                    handleDeleteModalClose
                  }
                >
                  Vazgeç
                </button>

                <button
                  className="draft-delete-confirm-button"
                  type="button"
                  disabled={deleting}
                  onClick={
                    handleDeleteConfirm
                  }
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

export default DraftInvoicesPage