import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link } from 'react-router'
import {
  getCustomers,
} from '../services/customerService'
import {
  getInvoices,
} from '../services/invoiceService'
import './AllInvoicesPage.css'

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

  const parts =
    String(dateValue).split('-')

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

const getStatusInformation = (
  status,
) => {
  if (status === 'DRAFT') {
    return {
      label: 'Taslak',
      className:
        'all-invoices-status all-invoices-status-draft',
    }
  }

  if (status === 'SENT') {
    return {
      label: 'Gönderildi',
      className:
        'all-invoices-status all-invoices-status-sent',
    }
  }

  return {
    label: status || 'Bilinmiyor',
    className:
      'all-invoices-status all-invoices-status-default',
  }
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

function AllInvoicesPage() {
  const [invoices, setInvoices] =
    useState([])

  const [customers, setCustomers] =
    useState([])

  const [searchText, setSearchText] =
    useState('')

  const [
    statusFilter,
    setStatusFilter,
  ] = useState('ALL')

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  useEffect(() => {
    let cancelled = false

    const loadInvoices = async () => {
      try {
        setError('')

        const [
          invoiceResponse,
          customerResponse,
        ] = await Promise.all([
          getInvoices(),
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

            return secondDate - firstDate
          },
        )

        setInvoices(sortedInvoices)
        setCustomers(customerResponse)
      } catch (requestError) {
        if (cancelled) {
          return
        }

        setError(
          getBackendErrorMessage(
            requestError,
            'Faturalar yüklenirken bir hata oluştu.',
          ),
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInvoices()

    return () => {
      cancelled = true
    }
  }, [])

  const customerMap = useMemo(() => {
    return new Map(
      customers.map((customer) => [
        String(customer.id),
        customer,
      ]),
    )
  }, [customers])

  const filteredInvoices = useMemo(() => {
    const normalizedSearch =
      searchText
        .trim()
        .toLocaleLowerCase('tr-TR')

    return invoices.filter(
      (invoice) => {
        const customer =
          customerMap.get(
            String(invoice.customerId),
          )

        const customerName =
          getCustomerDisplayName(
            customer,
          ).toLocaleLowerCase(
            'tr-TR',
          )

        const invoiceNumber =
          String(
            invoice.invoiceNumber || '',
          ).toLocaleLowerCase(
            'tr-TR',
          )

        const matchesSearch =
          !normalizedSearch ||
          invoiceNumber.includes(
            normalizedSearch,
          ) ||
          customerName.includes(
            normalizedSearch,
          )

        const matchesStatus =
          statusFilter === 'ALL' ||
          invoice.status ===
            statusFilter

        return (
          matchesSearch &&
          matchesStatus
        )
      },
    )
  }, [
    customerMap,
    invoices,
    searchText,
    statusFilter,
  ])

  return (
    <section className="all-invoices-page">
      <div className="page-heading all-invoices-heading">
        <div>
          <p className="dashboard-label">
            Faturalar
          </p>

          <h1>Tüm Faturalar</h1>
        </div>

        <Link
          className="primary-button all-invoices-create-button"
          to="/invoices/new"
        >
          Yeni Fatura Oluştur
        </Link>
      </div>

      <div className="all-invoices-toolbar">
        <div className="all-invoices-search-field">
          <label htmlFor="allInvoicesSearch">
            Fatura ara
          </label>

          <input
            id="allInvoicesSearch"
            type="search"
            placeholder="Fatura numarası veya müşteri adı"
            value={searchText}
            onChange={(event) =>
              setSearchText(
                event.target.value,
              )
            }
          />
        </div>

        <div className="all-invoices-filter-field">
          <label htmlFor="invoiceStatusFilter">
            Durum
          </label>

          <select
            id="invoiceStatusFilter"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value,
              )
            }
          >
            <option value="ALL">
              Tüm durumlar
            </option>

            <option value="DRAFT">
              Taslak
            </option>

            <option value="SENT">
              Gönderildi
            </option>
          </select>
        </div>

        <div className="all-invoices-result-count">
          <span>Gösterilen</span>

          <strong>
            {filteredInvoices.length}
          </strong>
        </div>
      </div>

      {loading && (
        <div className="content-card">
          <p>
            Faturalar yükleniyor...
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
          <div className="content-card all-invoices-empty-state">
            <div className="all-invoices-empty-icon">
              F
            </div>

            <h2>
              Henüz fatura bulunmuyor
            </h2>

            <p>
              Oluşturduğunuz faturalar bu
              alanda listelenecektir.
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
          <div className="content-card all-invoices-empty-state">
            <h2>
              Aramanızla eşleşen fatura
              bulunamadı
            </h2>

            <p>
              Arama metnini veya durum
              filtresini değiştirerek yeniden
              deneyin.
            </p>
          </div>
        )}

      {!loading &&
        !error &&
        filteredInvoices.length > 0 && (
          <>
            <div className="all-invoices-table-card">
              <div className="all-invoices-table-wrapper">
                <table className="all-invoices-table">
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

                      <th className="all-invoices-actions-column">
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

                        const statusInformation =
                          getStatusInformation(
                            invoice.status,
                          )

                        const invoiceLabel =
                          invoice.invoiceNumber ||
                          'Fatura'

                        return (
                          <tr
                            key={invoice.id}
                          >
                            <td>
                              <strong className="all-invoices-number">
                                {invoice.invoiceNumber ||
                                  '-'}
                              </strong>
                            </td>

                            <td>
                              <div className="all-invoices-customer">
                                <span className="all-invoices-customer-avatar">
                                  {getCustomerDisplayName(
                                    customer,
                                  )
                                    .charAt(0)
                                    .toLocaleUpperCase(
                                      'tr-TR',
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
                              <span
                                className={
                                  statusInformation
                                    .className
                                }
                              >
                                {
                                  statusInformation
                                    .label
                                }
                              </span>
                            </td>

                            <td className="all-invoices-actions-column">
                              <div className="all-invoices-actions">
                                <Link
                                  className="all-invoices-icon-button all-invoices-view-icon-button"
                                  to={`/invoices/${invoice.id}`}
                                  aria-label={`${invoiceLabel} numaralı faturayı görüntüle`}
                                  title="Görüntüle"
                                >
                                  <ViewIcon />
                                </Link>

                                {invoice.status ===
                                  'DRAFT' && (
                                  <Link
                                    className="all-invoices-icon-button all-invoices-edit-icon-button"
                                    to={`/invoices/${invoice.id}/edit`}
                                    aria-label={`${invoiceLabel} numaralı faturayı düzenle`}
                                    title="Düzenle"
                                  >
                                    <EditIcon />
                                  </Link>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      },
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="all-invoices-mobile-list">
              {filteredInvoices.map(
                (invoice) => {
                  const customer =
                    customerMap.get(
                      String(
                        invoice.customerId,
                      ),
                    )

                  const statusInformation =
                    getStatusInformation(
                      invoice.status,
                    )

                  const invoiceLabel =
                    invoice.invoiceNumber ||
                    'Fatura'

                  return (
                    <article
                      className="all-invoices-mobile-card"
                      key={invoice.id}
                    >
                      <div className="all-invoices-mobile-header">
                        <div>
                          <span>
                            Fatura Numarası
                          </span>

                          <strong>
                            {invoice.invoiceNumber ||
                              '-'}
                          </strong>
                        </div>

                        <span
                          className={
                            statusInformation
                              .className
                          }
                        >
                          {
                            statusInformation
                              .label
                          }
                        </span>
                      </div>

                      <div className="all-invoices-mobile-customer">
                        <span className="all-invoices-customer-avatar">
                          {getCustomerDisplayName(
                            customer,
                          )
                            .charAt(0)
                            .toLocaleUpperCase(
                              'tr-TR',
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

                      <div className="all-invoices-mobile-details">
                        <div>
                          <span>
                            Fatura Tarihi
                          </span>

                          <strong>
                            {formatDate(
                              invoice.issueDate,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Toplam Tutar
                          </span>

                          <strong>
                            {formatAmount(
                              invoice.grandTotal,
                              invoice.currency,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Oluşturulma Tarihi
                          </span>

                          <strong>
                            {formatDateTime(
                              invoice.createdAt,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="all-invoices-mobile-actions">
                        <Link
                          className="all-invoices-icon-button all-invoices-view-icon-button"
                          to={`/invoices/${invoice.id}`}
                          aria-label={`${invoiceLabel} numaralı faturayı görüntüle`}
                          title="Görüntüle"
                        >
                          <ViewIcon />
                        </Link>

                        {invoice.status ===
                          'DRAFT' && (
                          <Link
                            className="all-invoices-icon-button all-invoices-edit-icon-button"
                            to={`/invoices/${invoice.id}/edit`}
                            aria-label={`${invoiceLabel} numaralı faturayı düzenle`}
                            title="Düzenle"
                          >
                            <EditIcon />
                          </Link>
                        )}
                      </div>
                    </article>
                  )
                },
              )}
            </div>
          </>
        )}
    </section>
  )
}

export default AllInvoicesPage