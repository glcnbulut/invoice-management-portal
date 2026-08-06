import {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  useNavigate,
  useParams,
} from 'react-router'
import {
  getCustomerById,
  updateCustomer,
} from '../services/customerService'
import '../layouts/PortalLayout.css'

const initialFormData = {
  firstName: '',
  lastName: '',
  title: '',
  email: '',
  phone: '',
  taxNumber: '',
  taxOffice: '',
  address: '',
  fax: '',
  website: '',
}

const emailPattern =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const minimumSavingDuration = 600

const wait = (duration) => {
  return new Promise((resolve) => {
    window.setTimeout(resolve, duration)
  })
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

const getBackendFieldErrors = (
  backendError,
) => {
  const validationErrors =
    backendError?.errors ||
    backendError?.fieldErrors ||
    backendError?.validationErrors

  if (!validationErrors) {
    return {}
  }

  if (Array.isArray(validationErrors)) {
    return validationErrors.reduce(
      (fieldErrors, validationError) => {
        const fieldName =
          validationError?.field ||
          validationError?.name

        const errorMessage =
          validationError?.message ||
          validationError?.defaultMessage

        if (
          fieldName &&
          fieldName in initialFormData &&
          errorMessage
        ) {
          fieldErrors[fieldName] =
            errorMessage
        }

        return fieldErrors
      },
      {},
    )
  }

  if (
    typeof validationErrors !== 'object'
  ) {
    return {}
  }

  return Object.entries(
    validationErrors,
  ).reduce(
    (
      fieldErrors,
      [fieldName, errorMessage],
    ) => {
      if (!(fieldName in initialFormData)) {
        return fieldErrors
      }

      if (Array.isArray(errorMessage)) {
        fieldErrors[fieldName] =
          String(
            errorMessage[0] ||
              'Bu alanı kontrol ediniz.',
          )

        return fieldErrors
      }

      if (
        typeof errorMessage === 'string'
      ) {
        fieldErrors[fieldName] =
          errorMessage
      }

      return fieldErrors
    },
    {},
  )
}

const validateForm = (formData) => {
  const validationErrors = {}

  if (!formData.title.trim()) {
    validationErrors.title =
      'Unvan alanı zorunludur.'
  }

  if (!formData.taxNumber.trim()) {
    validationErrors.taxNumber =
      'VKN / TCKN alanı zorunludur.'
  }

  if (
    formData.email.trim() &&
    !emailPattern.test(formData.email.trim())
  ) {
    validationErrors.email =
      'Geçerli bir e-posta adresi giriniz.'
  }

  return validationErrors
}

const prepareCustomerData = (formData) => {
  return Object.entries(formData).reduce(
    (
      preparedData,
      [fieldName, fieldValue],
    ) => {
      preparedData[fieldName] =
        typeof fieldValue === 'string'
          ? fieldValue.trim()
          : fieldValue

      return preparedData
    },
    {},
  )
}

function CustomerEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [formData, setFormData] =
    useState(initialFormData)

  const [
    fieldErrors,
    setFieldErrors,
  ] = useState({})

  const [
    generalError,
    setGeneralError,
  ] = useState('')

  const [
    loadingError,
    setLoadingError,
  ] = useState('')

  const [loading, setLoading] =
    useState(true)

  const [saving, setSaving] =
    useState(false)

  const formRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    const loadCustomer = async () => {
      try {
        setLoadingError('')

        const customer =
          await getCustomerById(id)

        if (cancelled) {
          return
        }

        setFormData({
          firstName:
            customer.firstName || '',
          lastName:
            customer.lastName || '',
          title:
            customer.title || '',
          email:
            customer.email || '',
          phone:
            customer.phone || '',
          taxNumber:
            customer.taxNumber || '',
          taxOffice:
            customer.taxOffice || '',
          address:
            customer.address || '',
          fax:
            customer.fax || '',
          website:
            customer.website || '',
        })
      } catch (error) {
        if (cancelled) {
          return
        }

        setLoadingError(
          getBackendErrorMessage(
            error,
            'Müşteri bilgileri alınırken bir hata oluştu.',
          ),
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadCustomer()

    return () => {
      cancelled = true
    }
  }, [id])

  const focusFirstInvalidField = (
    validationErrors,
  ) => {
    const firstInvalidField =
      Object.keys(validationErrors)[0]

    if (!firstInvalidField) {
      return
    }

    window.setTimeout(() => {
      const fieldElement =
        formRef.current?.querySelector(
          `[name="${firstInvalidField}"]`,
        )

      if (!fieldElement) {
        return
      }

      fieldElement.focus({
        preventScroll: true,
      })

      fieldElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }, 0)
  }

  const clearFieldError = (fieldName) => {
    setFieldErrors(
      (previousFieldErrors) => {
        if (
          !previousFieldErrors[fieldName]
        ) {
          return previousFieldErrors
        }

        const updatedFieldErrors = {
          ...previousFieldErrors,
        }

        delete updatedFieldErrors[
          fieldName
        ]

        return updatedFieldErrors
      },
    )
  }

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }))

    clearFieldError(name)

    if (generalError) {
      setGeneralError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (saving) {
      return
    }

    const validationErrors =
      validateForm(formData)

    if (
      Object.keys(validationErrors)
        .length > 0
    ) {
      setFieldErrors(validationErrors)
      setGeneralError('')

      focusFirstInvalidField(
        validationErrors,
      )

      return
    }

    setFieldErrors({})
    setGeneralError('')
    setSaving(true)

    const savingStartTime =
      performance.now()

    try {
      const customerData =
        prepareCustomerData(formData)

      await updateCustomer(
        id,
        customerData,
      )

      const elapsedTime =
        performance.now() -
        savingStartTime

      const remainingTime =
        minimumSavingDuration -
        elapsedTime

      if (remainingTime > 0) {
        await wait(remainingTime)
      }

      navigate('/customers', {
        replace: true,
        state: {
          toastMessage:
            'Müşteri bilgileri başarıyla güncellendi.',
        },
      })
    } catch (error) {
      const backendError =
        error.response?.data

      const backendFieldErrors =
        getBackendFieldErrors(
          backendError,
        )

      if (
        Object.keys(backendFieldErrors)
          .length > 0
      ) {
        setFieldErrors(
          backendFieldErrors,
        )

        focusFirstInvalidField(
          backendFieldErrors,
        )
      }

      setGeneralError(
        getBackendErrorMessage(
          error,
          'Müşteri bilgileri güncellenirken bir hata oluştu.',
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <section className="customer-edit-page">
        <div className="content-card">
          <p>
            Müşteri bilgileri yükleniyor...
          </p>
        </div>
      </section>
    )
  }

  if (loadingError) {
    return (
      <section className="customer-edit-page">
        <div className="page-heading">
          <div>
            <p className="dashboard-label">
              Müşteriler
            </p>

            <h1>Müşteri Düzenle</h1>
          </div>
        </div>

        <div className="content-card">
          <p className="error-message">
            {loadingError}
          </p>

          <div className="customer-form-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() =>
                navigate('/customers')
              }
            >
              Müşteri Listesine Dön
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="customer-edit-page">
      <div className="page-heading">
        <div>
          <p className="dashboard-label">
            Müşteriler
          </p>

          <h1>Müşteri Düzenle</h1>

          <p>
            Müşteriye ait kayıtlı bilgileri
            güncelleyebilirsiniz.
          </p>
        </div>
      </div>

      <form
        ref={formRef}
        className="customer-form-card"
        noValidate
        onSubmit={handleSubmit}
      >
        {generalError && (
          <div
            className="customer-form-error-summary"
            role="alert"
          >
            <div className="customer-form-error-icon">
              !
            </div>

            <div>
              <strong>
                Müşteri güncellenemedi
              </strong>

              <p>{generalError}</p>
            </div>
          </div>
        )}

        <div className="customer-form-grid">
          <div className="form-group">
            <label htmlFor="edit-firstName">
              Ad
            </label>

            <input
              id="edit-firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              value={formData.firstName}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-lastName">
              Soyad
            </label>

            <input
              id="edit-lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              value={formData.lastName}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-title">
              Unvan
              <span className="required-mark">
                {' '}*
              </span>
            </label>

            <input
              id="edit-title"
              name="title"
              type="text"
              autoComplete="organization"
              className={
                fieldErrors.title
                  ? 'customer-form-control-error'
                  : ''
              }
              value={formData.title}
              aria-invalid={
                Boolean(fieldErrors.title)
              }
              aria-describedby={
                fieldErrors.title
                  ? 'edit-title-error'
                  : undefined
              }
              onChange={handleChange}
              disabled={saving}
            />

            {fieldErrors.title && (
              <p
                id="edit-title-error"
                className="customer-field-error-message"
                role="alert"
              >
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-taxNumber">
              VKN / TCKN
              <span className="required-mark">
                {' '}*
              </span>
            </label>

            <input
              id="edit-taxNumber"
              name="taxNumber"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={
                fieldErrors.taxNumber
                  ? 'customer-form-control-error'
                  : ''
              }
              value={formData.taxNumber}
              aria-invalid={
                Boolean(
                  fieldErrors.taxNumber,
                )
              }
              aria-describedby={
                fieldErrors.taxNumber
                  ? 'edit-taxNumber-error'
                  : undefined
              }
              onChange={handleChange}
              disabled={saving}
            />

            {fieldErrors.taxNumber && (
              <p
                id="edit-taxNumber-error"
                className="customer-field-error-message"
                role="alert"
              >
                {fieldErrors.taxNumber}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-taxOffice">
              Vergi Dairesi
            </label>

            <input
              id="edit-taxOffice"
              name="taxOffice"
              type="text"
              value={formData.taxOffice}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-email">
              E-Posta
            </label>

            <input
              id="edit-email"
              name="email"
              type="email"
              autoComplete="email"
              className={
                fieldErrors.email
                  ? 'customer-form-control-error'
                  : ''
              }
              value={formData.email}
              aria-invalid={
                Boolean(fieldErrors.email)
              }
              aria-describedby={
                fieldErrors.email
                  ? 'edit-email-error'
                  : undefined
              }
              onChange={handleChange}
              disabled={saving}
            />

            {fieldErrors.email && (
              <p
                id="edit-email-error"
                className="customer-field-error-message"
                role="alert"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-phone">
              Telefon
            </label>

            <input
              id="edit-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={formData.phone}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-fax">
              Faks
            </label>

            <input
              id="edit-fax"
              name="fax"
              type="tel"
              inputMode="tel"
              value={formData.fax}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group customer-form-full">
            <label htmlFor="edit-website">
              Web Sitesi
            </label>

            <input
              id="edit-website"
              name="website"
              type="text"
              inputMode="url"
              autoComplete="url"
              value={formData.website}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group customer-form-full">
            <label htmlFor="edit-address">
              Adres
            </label>

            <textarea
              id="edit-address"
              name="address"
              rows="4"
              autoComplete="street-address"
              value={formData.address}
              onChange={handleChange}
              disabled={saving}
            />
          </div>
        </div>

        <div className="customer-form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() =>
              navigate('/customers')
            }
            disabled={saving}
          >
            İptal
          </button>

          <button
            className="primary-button customer-submit-button"
            type="submit"
            disabled={saving}
            aria-busy={saving}
          >
            {saving && (
              <span
                className="customer-submit-spinner"
                aria-hidden="true"
              />
            )}

            <span>
              {saving
                ? 'Değişiklikler kaydediliyor...'
                : 'Değişiklikleri Kaydet'}
            </span>
          </button>
        </div>
      </form>
    </section>
  )
}

export default CustomerEditPage