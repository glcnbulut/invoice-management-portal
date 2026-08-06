import {
  useEffect,
  useState,
} from 'react'
import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import {
  deleteCustomer,
  getCustomers,
} from '../services/customerService'
import '../layouts/PortalLayout.css'
import './CustomersPage.css'

function CustomersPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [customers, setCustomers] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [deletingId, setDeletingId] =
    useState(null)

  const [
    customerToDelete,
    setCustomerToDelete,
  ] = useState(null)

  const [error, setError] =
    useState('')

  const [
    toastMessage,
    setToastMessage,
  ] = useState(
    location.state?.toastMessage || '',
  )

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setError('')

        const response =
          await getCustomers()

        setCustomers(response)
      } catch (requestError) {
        const backendError =
          requestError.response?.data

        if (
          typeof backendError === 'string'
        ) {
          setError(backendError)
        } else {
          setError(
            backendError?.message ||
              'Müşteri listesi alınırken bir hata oluştu.',
          )
        }
      } finally {
        setLoading(false)
      }
    }

    loadCustomers()
  }, [])

  useEffect(() => {
    if (!location.state?.toastMessage) {
      return
    }

    navigate(location.pathname, {
      replace: true,
      state: null,
    })
  }, [
    location.pathname,
    location.state,
    navigate,
  ])

  useEffect(() => {
    if (!toastMessage) {
      return undefined
    }

    const timer = window.setTimeout(
      () => {
        setToastMessage('')
      },
      3000,
    )

    return () => {
      window.clearTimeout(timer)
    }
  }, [toastMessage])

  const getCustomerName = (customer) => {
    if (!customer) {
      return 'Bu müşteri'
    }

    return (
      [
        customer.firstName,
        customer.lastName,
      ]
        .filter(Boolean)
        .join(' ') ||
      customer.title ||
      'Bu müşteri'
    )
  }

  const getCustomerInitial = (
    customer,
  ) => {
    return getCustomerName(customer)
      .charAt(0)
      .toLocaleUpperCase('tr-TR')
  }

  const getDisplayValue = (value) => {
    return value || '-'
  }

  const handleDeleteClick = (
    customer,
  ) => {
    setError('')
    setCustomerToDelete(customer)
  }

  const handleCancelDelete = () => {
    if (deletingId !== null) {
      return
    }

    setCustomerToDelete(null)
  }

  const handleConfirmDelete =
    async () => {
      if (!customerToDelete) {
        return
      }

      const customerId =
        customerToDelete.id

      setError('')
      setDeletingId(customerId)

      try {
        await deleteCustomer(customerId)

        setCustomers(
          (currentCustomers) =>
            currentCustomers.filter(
              (customer) =>
                customer.id !==
                customerId,
            ),
        )

        setCustomerToDelete(null)

        setToastMessage(
          'Müşteri başarıyla silindi.',
        )
      } catch (requestError) {
        const backendError =
          requestError.response?.data

        if (
          typeof backendError === 'string'
        ) {
          setError(backendError)
        } else {
          setError(
            backendError?.message ||
              'Müşteri silinirken bir hata oluştu.',
          )
        }

        setCustomerToDelete(null)
      } finally {
        setDeletingId(null)
      }
    }

  return (
    <section className="customers-page">
      <Toast
        message={toastMessage}
        onClose={() =>
          setToastMessage('')
        }
      />

      <ConfirmModal
        isOpen={Boolean(
          customerToDelete,
        )}
        title="Müşteriyi sil"
        message={`${getCustomerName(
          customerToDelete,
        )} adlı müşteriyi silmek istediğinize emin misiniz?`}
        confirmText="Müşteriyi Sil"
        cancelText="İptal"
        loading={
          deletingId ===
          customerToDelete?.id
        }
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />

      <div className="page-heading customers-page-heading">
        <div>
          <p className="dashboard-label">
            Müşteriler
          </p>

          <h1>Müşteri Listesi</h1>
        </div>

        <div className="page-heading-actions">
          <Link
            className="primary-button page-heading-button"
            to="/customers/new"
          >
            Yeni Müşteri Ekle
          </Link>
        </div>
      </div>

      {loading && (
        <div className="content-card">
          <p>Müşteriler yükleniyor...</p>
        </div>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {!loading &&
        !error &&
        customers.length === 0 && (
          <div className="content-card empty-state">
            <h2>
              Henüz müşteri bulunmuyor
            </h2>
          </div>
        )}

      {!loading &&
        !error &&
        customers.length > 0 && (
          <>
            <div className="table-card customers-desktop-table">
              <div className="table-wrapper">
                <table className="customers-table">
                  <thead>
                    <tr>
                      <th>Ad Soyad</th>
                      <th>Unvan</th>
                      <th>
                        Vergi Numarası
                      </th>
                      <th>E-Posta</th>
                      <th>Telefon</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>

                  <tbody>
                    {customers.map(
                      (customer) => (
                        <tr
                          key={customer.id}
                        >
                          <td>
                            {getCustomerName(
                              customer,
                            )}
                          </td>

                          <td>
                            {getDisplayValue(
                              customer.title,
                            )}
                          </td>

                          <td>
                            {getDisplayValue(
                              customer.taxNumber,
                            )}
                          </td>

                          <td>
                            {getDisplayValue(
                              customer.email,
                            )}
                          </td>

                          <td>
                            {getDisplayValue(
                              customer.phone,
                            )}
                          </td>

                          <td>
                            <div className="table-actions customer-icon-actions">
                              <Link
                                className="customer-icon-button customer-edit-icon-button"
                                to={`/customers/${customer.id}/edit`}
                                aria-label={`${getCustomerName(
                                  customer,
                                )} müşterisini düzenle`}
                                title="Düzenle"
                              >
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
                              </Link>

                              <button
                                className="customer-icon-button customer-delete-icon-button"
                                type="button"
                                onClick={() =>
                                  handleDeleteClick(
                                    customer,
                                  )
                                }
                                disabled={
                                  deletingId ===
                                  customer.id
                                }
                                aria-label={
                                  deletingId ===
                                  customer.id
                                    ? `${getCustomerName(
                                        customer,
                                      )} müşterisi siliniyor`
                                    : `${getCustomerName(
                                        customer,
                                      )} müşterisini sil`
                                }
                                title="Sil"
                              >
                                {deletingId ===
                                customer.id ? (
                                  <span
                                    className="customer-icon-spinner"
                                    aria-hidden="true"
                                  />
                                ) : (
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
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="customers-mobile-list">
              {customers.map(
                (customer) => (
                  <article
                    className="customer-mobile-card"
                    key={customer.id}
                  >
                    <div className="customer-mobile-header">
                      <span className="customer-mobile-avatar">
                        {getCustomerInitial(
                          customer,
                        )}
                      </span>

                      <div className="customer-mobile-identity">
                        <small>
                          Müşteri
                        </small>

                        <h2>
                          {getCustomerName(
                            customer,
                          )}
                        </h2>

                        <p>
                          {getDisplayValue(
                            customer.title,
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="customer-mobile-details">
                      <div className="customer-mobile-detail">
                        <span>
                          Vergi numarası
                        </span>

                        <strong>
                          {getDisplayValue(
                            customer.taxNumber,
                          )}
                        </strong>
                      </div>

                      <div className="customer-mobile-detail">
                        <span>
                          E-posta
                        </span>

                        <strong>
                          {getDisplayValue(
                            customer.email,
                          )}
                        </strong>
                      </div>

                      <div className="customer-mobile-detail">
                        <span>
                          Telefon
                        </span>

                        <strong>
                          {getDisplayValue(
                            customer.phone,
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="customer-mobile-actions">
                      <Link
                        className="customer-icon-button customer-edit-icon-button"
                        to={`/customers/${customer.id}/edit`}
                        aria-label={`${getCustomerName(
                          customer,
                        )} müşterisini düzenle`}
                        title="Düzenle"
                      >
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
                      </Link>

                      <button
                        className="customer-icon-button customer-delete-icon-button"
                        type="button"
                        onClick={() =>
                          handleDeleteClick(
                            customer,
                          )
                        }
                        disabled={
                          deletingId ===
                          customer.id
                        }
                        aria-label={
                          deletingId ===
                          customer.id
                            ? `${getCustomerName(
                                customer,
                              )} müşterisi siliniyor`
                            : `${getCustomerName(
                                customer,
                              )} müşterisini sil`
                        }
                        title="Sil"
                      >
                        {deletingId ===
                        customer.id ? (
                          <span
                            className="customer-icon-spinner"
                            aria-hidden="true"
                          />
                        ) : (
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
                        )}
                      </button>
                    </div>
                  </article>
                ),
              )}
            </div>
          </>
        )}
    </section>
  )
}

export default CustomersPage