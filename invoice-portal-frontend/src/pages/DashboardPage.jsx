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
import './DashboardPage.css'

const currencyLabels = {
  TRY: 'Türk Lirası',
  USD: 'Amerikan Doları',
  EUR: 'Euro',
}

const currencyOrder = [
  'TRY',
  'USD',
  'EUR',
]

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

const getStatusInformation = (status) => {
  if (status === 'DRAFT') {
    return {
      label: 'Taslak',
      className:
        'dashboard-invoice-status dashboard-invoice-status-draft',
    }
  }

  if (status === 'SENT') {
    return {
      label: 'Gönderildi',
      className:
        'dashboard-invoice-status dashboard-invoice-status-sent',
    }
  }

  return {
    label: status || 'Bilinmiyor',
    className:
      'dashboard-invoice-status dashboard-invoice-status-default',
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

function DashboardPage() {
  const username =
    localStorage.getItem('username') ||
    'Kullanıcı'

  const [customers, setCustomers] =
    useState([])

  const [invoices, setInvoices] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  useEffect(() => {
    let cancelled = false

    const loadDashboardData = async () => {
      try {
        setError('')

        const [
          customerResponse,
          invoiceResponse,
        ] = await Promise.all([
          getCustomers(),
          getInvoices(),
        ])

        if (cancelled) {
          return
        }

        setCustomers(customerResponse)
        setInvoices(invoiceResponse)
      } catch (requestError) {
        if (cancelled) {
          return
        }

        setError(
          getBackendErrorMessage(
            requestError,
            'Ana sayfa bilgileri yüklenirken bir hata oluştu.',
          ),
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadDashboardData()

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

  const dashboardSummary = useMemo(() => {
    const draftInvoices = invoices.filter(
      (invoice) =>
        invoice.status === 'DRAFT',
    )

    const sentInvoices = invoices.filter(
      (invoice) =>
        invoice.status === 'SENT',
    )

    const sentTotalsByCurrency =
      sentInvoices.reduce(
        (totals, invoice) => {
          const currency =
            invoice.currency || 'TRY'

          const grandTotal = Number(
            invoice.grandTotal || 0,
          )

          const safeGrandTotal =
            Number.isFinite(grandTotal)
              ? grandTotal
              : 0

          totals[currency] =
            (totals[currency] || 0) +
            safeGrandTotal

          return totals
        },
        {},
      )

    return {
      customerCount: customers.length,
      invoiceCount: invoices.length,
      draftCount: draftInvoices.length,
      sentCount: sentInvoices.length,
      sentTotalsByCurrency,
    }
  }, [customers, invoices])

  const sentCurrencyTotals = useMemo(() => {
    const totals =
      dashboardSummary.sentTotalsByCurrency

    const knownCurrencies =
      currencyOrder
        .filter(
          (currency) =>
            totals[currency] !== undefined,
        )
        .map((currency) => ({
          currency,
          amount: totals[currency],
        }))

    const otherCurrencies =
      Object.entries(totals)
        .filter(
          ([currency]) =>
            !currencyOrder.includes(currency),
        )
        .map(([currency, amount]) => ({
          currency,
          amount,
        }))

    const allCurrencyTotals = [
      ...knownCurrencies,
      ...otherCurrencies,
    ]

    if (allCurrencyTotals.length === 0) {
      return [
        {
          currency: 'TRY',
          amount: 0,
        },
      ]
    }

    return allCurrencyTotals
  }, [
    dashboardSummary.sentTotalsByCurrency,
  ])

  const recentInvoices = useMemo(() => {
    return [...invoices]
      .sort(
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
      .slice(0, 5)
  }, [invoices])

  return (
    <section className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <p className="dashboard-label">
            Ana Sayfa
          </p>

          <h1>
            Hoş geldiniz, {username}.
          </h1>
        </div>

        <Link
          className="primary-button dashboard-create-invoice-button"
          to="/invoices/new"
        >
          Yeni Fatura Oluştur
        </Link>
      </div>

      {loading && (
        <div className="content-card">
          <p>
            Ana sayfa bilgileri yükleniyor...
          </p>
        </div>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <div className="dashboard-statistics-grid">
            <Link
              className="dashboard-stat-card"
              to="/customers"
            >
              <div className="dashboard-stat-card-header">
                <span className="dashboard-stat-icon">
                  M
                </span>

                <span className="dashboard-stat-link">
                  Listeyi Gör
                </span>
              </div>

              <div>
                <p>Toplam Müşteri</p>

                <strong>
                  {
                    dashboardSummary
                      .customerCount
                  }
                </strong>

                <small>
                  Aktif müşteri kaydı
                </small>
              </div>
            </Link>

            <Link
              className="dashboard-stat-card"
              to="/invoices"
            >
              <div className="dashboard-stat-card-header">
                <span className="dashboard-stat-icon">
                  F
                </span>

                <span className="dashboard-stat-link">
                  Listeyi Gör
                </span>
              </div>

              <div>
                <p>Toplam Fatura</p>

                <strong>
                  {
                    dashboardSummary
                      .invoiceCount
                  }
                </strong>

                <small>
                  Taslak ve gönderilmiş
                </small>
              </div>
            </Link>

            <Link
              className="dashboard-stat-card dashboard-stat-card-draft"
              to="/invoices/drafts"
            >
              <div className="dashboard-stat-card-header">
                <span className="dashboard-stat-icon">
                  T
                </span>

                <span className="dashboard-stat-link">
                  Taslaklara Git
                </span>
              </div>

              <div>
                <p>Taslak Fatura</p>

                <strong>
                  {
                    dashboardSummary
                      .draftCount
                  }
                </strong>

                <small>
                  İşlem bekleyen faturalar
                </small>
              </div>
            </Link>

            <Link
              className="dashboard-stat-card dashboard-stat-card-sent"
              to="/invoices"
            >
              <div className="dashboard-stat-card-header">
                <span className="dashboard-stat-icon">
                  G
                </span>

                <span className="dashboard-stat-link">
                  Faturaları Gör
                </span>
              </div>

              <div>
                <p>Gönderilmiş Fatura</p>

                <strong>
                  {
                    dashboardSummary
                      .sentCount
                  }
                </strong>

                <small>
                  Tamamlanan faturalar
                </small>
              </div>
            </Link>
          </div>

          <div className="dashboard-content-grid">
            <article className="dashboard-panel dashboard-recent-invoices-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <p>Son işlemler</p>

                  <h2>Son Faturalar</h2>
                </div>

                <Link to="/invoices">
                  Tümünü Gör
                </Link>
              </div>

              {recentInvoices.length === 0 ? (
                <div className="dashboard-empty-state">
                  <span>F</span>

                  <h3>
                    Henüz fatura bulunmuyor
                  </h3>

                  <p>
                    Oluşturduğunuz faturalar burada
                    görüntülenecektir.
                  </p>

                  <Link
                    className="primary-button"
                    to="/invoices/new"
                  >
                    İlk Faturayı Oluştur
                  </Link>
                </div>
              ) : (
                <>
                  <div className="dashboard-invoice-table-wrapper">
                    <table className="dashboard-invoice-table">
                      <thead>
                        <tr>
                          <th>Fatura</th>
                          <th>Müşteri</th>
                          <th>Tutar</th>
                          <th>Durum</th>
                          <th>Oluşturulma</th>
                          <th>İşlem</th>
                        </tr>
                      </thead>

                      <tbody>
                        {recentInvoices.map(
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
                              <tr key={invoice.id}>
                                <td>
                                  <strong className="dashboard-invoice-number">
                                    {invoice.invoiceNumber ||
                                      '-'}
                                  </strong>
                                </td>

                                <td>
                                  <div className="dashboard-customer-cell">
                                    <span>
                                      {getCustomerName(
                                        customer,
                                      )
                                        .charAt(0)
                                        .toLocaleUpperCase(
                                          'tr-TR',
                                        )}
                                    </span>

                                    <strong>
                                      {getCustomerName(
                                        customer,
                                      )}
                                    </strong>
                                  </div>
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

                                <td>
                                  {formatDateTime(
                                    invoice.createdAt,
                                  )}
                                </td>

                                <td>
                                  <Link
                                    className="dashboard-invoice-view-button"
                                    to={`/invoices/${invoice.id}`}
                                    aria-label={`${invoiceLabel} numaralı faturayı görüntüle`}
                                    title="Görüntüle"
                                  >
                                    <ViewIcon />
                                  </Link>
                                </td>
                              </tr>
                            )
                          },
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="dashboard-mobile-invoice-list">
                    {recentInvoices.map(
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
                            className="dashboard-mobile-invoice-card"
                            key={invoice.id}
                          >
                            <div className="dashboard-mobile-invoice-header">
                              <div>
                                <span>
                                  Fatura numarası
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

                            <div className="dashboard-mobile-customer">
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

                            <div className="dashboard-mobile-invoice-information">
                              <div>
                                <span>Toplam</span>

                                <strong>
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

                            <div className="dashboard-mobile-invoice-actions">
                              <Link
                                className="dashboard-invoice-view-button"
                                to={`/invoices/${invoice.id}`}
                                aria-label={`${invoiceLabel} numaralı faturayı görüntüle`}
                                title="Görüntüle"
                              >
                                <ViewIcon />
                              </Link>
                            </div>
                          </article>
                        )
                      },
                    )}
                  </div>
                </>
              )}
            </article>

            <aside className="dashboard-side-column">
              <article className="dashboard-panel dashboard-total-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <p>Gönderilmiş faturalar</p>

                    <h2>
                      Para Birimine Göre Toplam
                    </h2>
                  </div>

                  <span className="dashboard-total-icon">
                    ₺
                  </span>
                </div>

                <div className="dashboard-currency-total-list">
                  {sentCurrencyTotals.map(
                    ({
                      currency,
                      amount,
                    }) => (
                      <div
                        className="dashboard-currency-total-row"
                        key={currency}
                      >
                        <div>
                          <span>
                            {currencyLabels[
                              currency
                            ] ||
                              currency}
                          </span>

                          <small>
                            {currency}
                          </small>
                        </div>

                        <strong>
                          {formatAmount(
                            amount,
                            currency,
                          )}
                        </strong>
                      </div>
                    ),
                  )}
                </div>

                <p className="dashboard-total-description">
                  Farklı para birimleri birbirine
                  dönüştürülmeden ayrı ayrı
                  hesaplanmıştır.
                </p>

                <Link
                  className="secondary-button dashboard-full-width-button"
                  to="/invoices"
                >
                  Gönderilmiş Faturaları Gör
                </Link>
              </article>

              <article className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <p>Hızlı erişim</p>

                    <h2>İşlemler</h2>
                  </div>
                </div>

                <div className="dashboard-quick-actions">
                  <Link to="/customers/new">
                    <span>+</span>

                    <div>
                      <strong>
                        Yeni Müşteri
                      </strong>

                      <small>
                        Yeni müşteri kaydı oluştur
                      </small>
                    </div>
                  </Link>

                  <Link to="/invoices/new">
                    <span>+</span>

                    <div>
                      <strong>
                        Yeni Fatura
                      </strong>

                      <small>
                        Taslak fatura oluştur
                      </small>
                    </div>
                  </Link>

                  <Link to="/invoices/drafts">
                    <span>T</span>

                    <div>
                      <strong>
                        Taslak Faturalar
                      </strong>

                      <small>
                        Bekleyen taslakları yönet
                      </small>
                    </div>
                  </Link>
                </div>
              </article>
            </aside>
          </div>
        </>
      )}
    </section>
  )
}

export default DashboardPage