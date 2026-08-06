import {
  useRef,
  useState,
} from 'react'
import { useNavigate } from 'react-router'
import {
  createCustomer,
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

const minimumLoadingDuration = 600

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

function CustomerCreatePage() {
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

  const [loading, setLoading] =
    useState(false)

  const formRef = useRef(null)

  const navigate = useNavigate()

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

  const handleClear = () => {
    setFormData(initialFormData)
    setFieldErrors({})
    setGeneralError('')

    window.setTimeout(() => {
      const firstField =
        formRef.current?.querySelector(
          '[name="firstName"]',
        )

      firstField?.focus()
    }, 0)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (loading) {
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
    setLoading(true)

    const loadingStartTime =
      performance.now()

    try {
      const customerData =
        prepareCustomerData(formData)

      await createCustomer(customerData)

      const elapsedTime =
        performance.now() -
        loadingStartTime

      const remainingTime =
        minimumLoadingDuration -
        elapsedTime

      if (remainingTime > 0) {
        await wait(remainingTime)
      }

      navigate('/customers', {
        replace: true,
        state: {
          toastMessage:
            'Müşteri başarıyla oluşturuldu.',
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
          'Müşteri oluşturulurken bir hata oluştu.',
        ),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="customer-create-page">
      <div className="page-heading">
        <div>
          <p className="dashboard-label">
            Müşteriler
          </p>

          <h1>Yeni Müşteri</h1>

          <p>
            Fatura kesilecek müşteriye ait
            bilgileri giriniz.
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
                Müşteri oluşturulamadı
              </strong>

              <p>{generalError}</p>
            </div>
          </div>
        )}

        <div className="customer-form-grid">
          <div className="form-group">
            <label htmlFor="firstName">
              Ad
            </label>

            <input
              id="firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder="Müşteri adını girin"
              value={formData.firstName}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="lastName">
              Soyad
            </label>

            <input
              id="lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder="Müşteri soyadını girin"
              value={formData.lastName}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="title">
              Unvan
              <span className="required-mark">
                {' '}*
              </span>
            </label>

            <input
              id="title"
              name="title"
              type="text"
              autoComplete="organization"
              className={
                fieldErrors.title
                  ? 'customer-form-control-error'
                  : ''
              }
              placeholder="Firma veya müşteri unvanı"
              value={formData.title}
              aria-invalid={
                Boolean(fieldErrors.title)
              }
              aria-describedby={
                fieldErrors.title
                  ? 'title-error'
                  : undefined
              }
              onChange={handleChange}
              disabled={loading}
            />

            {fieldErrors.title && (
              <p
                id="title-error"
                className="customer-field-error-message"
                role="alert"
              >
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="taxNumber">
              VKN / TCKN
              <span className="required-mark">
                {' '}*
              </span>
            </label>

            <input
              id="taxNumber"
              name="taxNumber"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={
                fieldErrors.taxNumber
                  ? 'customer-form-control-error'
                  : ''
              }
              placeholder="Vergi veya kimlik numarası"
              value={formData.taxNumber}
              aria-invalid={
                Boolean(
                  fieldErrors.taxNumber,
                )
              }
              aria-describedby={
                fieldErrors.taxNumber
                  ? 'taxNumber-error'
                  : undefined
              }
              onChange={handleChange}
              disabled={loading}
            />

            {fieldErrors.taxNumber && (
              <p
                id="taxNumber-error"
                className="customer-field-error-message"
                role="alert"
              >
                {fieldErrors.taxNumber}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="taxOffice">
              Vergi Dairesi
            </label>

            <input
              id="taxOffice"
              name="taxOffice"
              type="text"
              placeholder="Vergi dairesini girin"
              value={formData.taxOffice}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">
              E-Posta
            </label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={
                fieldErrors.email
                  ? 'customer-form-control-error'
                  : ''
              }
              placeholder="ornek@firma.com"
              value={formData.email}
              aria-invalid={
                Boolean(fieldErrors.email)
              }
              aria-describedby={
                fieldErrors.email
                  ? 'email-error'
                  : undefined
              }
              onChange={handleChange}
              disabled={loading}
            />

            {fieldErrors.email && (
              <p
                id="email-error"
                className="customer-field-error-message"
                role="alert"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="phone">
              Telefon
            </label>

            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Telefon numarası"
              value={formData.phone}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="fax">
              Faks
            </label>

            <input
              id="fax"
              name="fax"
              type="tel"
              inputMode="tel"
              placeholder="Faks numarası"
              value={formData.fax}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group customer-form-full">
            <label htmlFor="website">
              Web Sitesi
            </label>

            <input
              id="website"
              name="website"
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="https://www.ornek.com"
              value={formData.website}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group customer-form-full">
            <label htmlFor="address">
              Adres
            </label>

            <textarea
              id="address"
              name="address"
              rows="4"
              autoComplete="street-address"
              placeholder="Müşteri adresini girin"
              value={formData.address}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
        </div>

        <div className="customer-form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={handleClear}
            disabled={loading}
          >
            Temizle
          </button>

          <button
            className="primary-button customer-submit-button"
            type="submit"
            disabled={loading}
            aria-busy={loading}
          >
            {loading && (
              <span
                className="customer-submit-spinner"
                aria-hidden="true"
              />
            )}

            <span>
              {loading
                ? 'Müşteri oluşturuluyor...'
                : 'Müşteri Oluştur'}
            </span>
          </button>
        </div>
      </form>
    </section>
  )
}

export default CustomerCreatePage