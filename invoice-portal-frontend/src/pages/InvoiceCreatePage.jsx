import {
  useEffect,
  useState,
} from 'react'
import { useNavigate } from 'react-router'
import InvoiceItemsSection from '../components/InvoiceItemsSection'
import InvoiceSummarySection from '../components/InvoiceSummarySection'
import Toast from '../components/Toast'
import {
  getCustomers,
} from '../services/customerService'
import {
  createInvoice,
  createInvoiceItem,
} from '../services/invoiceService'
import {
  createEmptyInvoiceItem,
} from '../utils/invoiceItemUtils'
import '../layouts/PortalLayout.css'
import './InvoiceCreatePage.css'

const getCurrentDate = () => {
  const currentDate = new Date()

  const year = currentDate.getFullYear()

  const month = String(
    currentDate.getMonth() + 1,
  ).padStart(2, '0')

  const day = String(
    currentDate.getDate(),
  ).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getCurrentTime = () => {
  const currentDate = new Date()

  const hours = String(
    currentDate.getHours(),
  ).padStart(2, '0')

  const minutes = String(
    currentDate.getMinutes(),
  ).padStart(2, '0')

  return `${hours}:${minutes}`
}

const createInitialInvoiceFormData = () => ({
  scenarioType: 'BASIC_INVOICE',
  invoiceType: 'SALE',
  issueDate: getCurrentDate(),
  issueTime: getCurrentTime(),
  currency: 'TRY',
  xsltFile: 'GIB_STANDARD',
  isDispatchReplacement: false,
  description: '',
})

const createEmptyValidationErrors = () => ({
  customer: '',
  invoiceFields: {},
  itemFields: {},
  itemsGeneral: '',
})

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

const normalizeIssueTime = (issueTime) => {
  if (issueTime?.length === 5) {
    return `${issueTime}:00`
  }

  return issueTime
}

function InvoiceCreatePage() {
  const navigate = useNavigate()

  const [customers, setCustomers] =
    useState([])

  const [
    customerSearch,
    setCustomerSearch,
  ] = useState('')

  const [
    selectedCustomer,
    setSelectedCustomer,
  ] = useState(null)

  const [
    invoiceFormData,
    setInvoiceFormData,
  ] = useState(
    createInitialInvoiceFormData,
  )

  const [
    invoiceItems,
    setInvoiceItems,
  ] = useState(() => [
    createEmptyInvoiceItem(),
  ])

  const [
    validationErrors,
    setValidationErrors,
  ] = useState(
    createEmptyValidationErrors,
  )

  const [
    loadingCustomers,
    setLoadingCustomers,
  ] = useState(true)

  const [
    customerError,
    setCustomerError,
  ] = useState('')

  const [saveError, setSaveError] =
    useState('')

  const [saving, setSaving] =
    useState(false)

  const [
    toastMessage,
    setToastMessage,
  ] = useState('')

  useEffect(() => {
    let cancelled = false

    const loadCustomers = async () => {
      try {
        setCustomerError('')

        const response =
          await getCustomers()

        if (cancelled) {
          return
        }

        setCustomers(response)
      } catch (error) {
        if (cancelled) {
          return
        }

        setCustomerError(
          getBackendErrorMessage(
            error,
            'Müşteriler yüklenirken bir hata oluştu.',
          ),
        )
      } finally {
        if (!cancelled) {
          setLoadingCustomers(false)
        }
      }
    }

    loadCustomers()

    return () => {
      cancelled = true
    }
  }, [])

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

  const normalizedSearch = customerSearch
    .trim()
    .toLocaleLowerCase('tr-TR')

  const filteredCustomers =
    customers.filter((customer) => {
      if (!normalizedSearch) {
        return true
      }

      const fullName = [
        customer.firstName,
        customer.lastName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('tr-TR')

      const title = (
        customer.title || ''
      ).toLocaleLowerCase('tr-TR')

      const taxNumber = String(
        customer.taxNumber || '',
      )

      return (
        fullName.includes(
          normalizedSearch,
        ) ||
        title.includes(
          normalizedSearch,
        ) ||
        taxNumber.includes(
          normalizedSearch,
        )
      )
    })

  const getCustomerName = (customer) => {
    if (!customer) {
      return ''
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
      'İsimsiz müşteri'
    )
  }

  const focusInvalidElement = (
    elementId,
  ) => {
    if (!elementId) {
      return
    }

    window.setTimeout(() => {
      const fieldElement =
        document.getElementById(elementId)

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

  const clearCustomerValidationError =
    () => {
      setValidationErrors(
        (previousErrors) => {
          if (!previousErrors.customer) {
            return previousErrors
          }

          return {
            ...previousErrors,
            customer: '',
          }
        },
      )
    }

  const clearInvoiceFieldError = (
    fieldName,
  ) => {
    setValidationErrors(
      (previousErrors) => {
        if (
          !previousErrors
            .invoiceFields[fieldName]
        ) {
          return previousErrors
        }

        const updatedInvoiceFields = {
          ...previousErrors.invoiceFields,
        }

        delete updatedInvoiceFields[
          fieldName
        ]

        return {
          ...previousErrors,
          invoiceFields:
            updatedInvoiceFields,
        }
      },
    )
  }

  const clearItemFieldError = (
    clientId,
    fieldName,
  ) => {
    setValidationErrors(
      (previousErrors) => {
        const currentItemErrors =
          previousErrors.itemFields[
            clientId
          ]

        if (
          !currentItemErrors?.[
            fieldName
          ]
        ) {
          return previousErrors
        }

        const updatedItemErrors = {
          ...currentItemErrors,
        }

        delete updatedItemErrors[
          fieldName
        ]

        const updatedItemFields = {
          ...previousErrors.itemFields,
        }

        if (
          Object.keys(
            updatedItemErrors,
          ).length === 0
        ) {
          delete updatedItemFields[
            clientId
          ]
        } else {
          updatedItemFields[clientId] =
            updatedItemErrors
        }

        return {
          ...previousErrors,
          itemFields:
            updatedItemFields,
        }
      },
    )

    setSaveError('')
  }

  const removeItemValidationErrors = (
    clientId,
  ) => {
    setValidationErrors(
      (previousErrors) => {
        if (
          !previousErrors.itemFields[
            clientId
          ]
        ) {
          return previousErrors
        }

        const updatedItemFields = {
          ...previousErrors.itemFields,
        }

        delete updatedItemFields[
          clientId
        ]

        return {
          ...previousErrors,
          itemFields:
            updatedItemFields,
        }
      },
    )
  }

  const clearItemsGeneralError = () => {
    setValidationErrors(
      (previousErrors) => ({
        ...previousErrors,
        itemsGeneral: '',
      }),
    )
  }

  const handleCustomerSearchChange = (
    event,
  ) => {
    setCustomerSearch(
      event.target.value,
    )

    setSaveError('')
  }

  const handleCustomerSelect = (
    event,
  ) => {
    const selectedId = event.target.value

    const customer = customers.find(
      (currentCustomer) =>
        String(currentCustomer.id) ===
        selectedId,
    )

    setSelectedCustomer(
      customer || null,
    )

    if (customer) {
      clearCustomerValidationError()
    }

    setSaveError('')
  }

  const handleCustomerClear = () => {
    setCustomerSearch('')
    setSelectedCustomer(null)
    setCustomerError('')
    setSaveError('')

    setValidationErrors(
      (previousErrors) => ({
        ...previousErrors,
        customer: '',
      }),
    )
  }

  const handleInvoiceChange = (
    event,
  ) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target

    setInvoiceFormData(
      (previousData) => ({
        ...previousData,
        [name]:
          type === 'checkbox'
            ? checked
            : value,
      }),
    )

    clearInvoiceFieldError(name)
    setSaveError('')
  }

  const resetInvoiceForm = () => {
    setCustomerSearch('')
    setSelectedCustomer(null)

    setInvoiceFormData(
      createInitialInvoiceFormData(),
    )

    setInvoiceItems([
      createEmptyInvoiceItem(),
    ])

    setValidationErrors(
      createEmptyValidationErrors(),
    )

    setSaveError('')
  }

  const validateInvoiceForm = () => {
    const nextErrors =
      createEmptyValidationErrors()

    let firstInvalidElementId = ''

    const setFirstInvalidElement = (
      elementId,
    ) => {
      if (!firstInvalidElementId) {
        firstInvalidElementId =
          elementId
      }
    }

    if (!selectedCustomer) {
      nextErrors.customer =
        'Faturanın kesileceği müşteriyi seçiniz.'

      setFirstInvalidElement(
        'customerSelect',
      )
    }

    const requiredInvoiceFields = [
      {
        name: 'scenarioType',
        message:
          'Senaryo türünü seçiniz.',
      },
      {
        name: 'invoiceType',
        message:
          'Fatura türünü seçiniz.',
      },
      {
        name: 'issueDate',
        message:
          'Düzenlenme tarihini giriniz.',
      },
      {
        name: 'issueTime',
        message:
          'Düzenlenme saatini giriniz.',
      },
      {
        name: 'currency',
        message:
          'Para birimini seçiniz.',
      },
    ]

    requiredInvoiceFields.forEach(
      ({ name, message }) => {
        if (
          !String(
            invoiceFormData[name] || '',
          ).trim()
        ) {
          nextErrors.invoiceFields[
            name
          ] = message

          setFirstInvalidElement(name)
        }
      },
    )

    if (invoiceItems.length === 0) {
      nextErrors.itemsGeneral =
        'Faturaya en az bir ürün veya hizmet satırı ekleyiniz.'

      setFirstInvalidElement(
        'invoiceItemsSection',
      )
    }

    invoiceItems.forEach(
      (item) => {
        const currentItemErrors = {}

        const productCode = String(
          item.productCode || '',
        ).trim()

        const productService = String(
          item.productService || '',
        ).trim()

        if (!productCode) {
          currentItemErrors.productCode =
            'Ürün kodunu giriniz.'

          setFirstInvalidElement(
            `productCode-${item.clientId}`,
          )
        }

        if (!productService) {
          currentItemErrors.productService =
            'Ürün veya hizmet adını giriniz.'

          setFirstInvalidElement(
            `productService-${item.clientId}`,
          )
        }

        const quantity = Number(
          item.quantity,
        )

        if (
          !Number.isFinite(quantity) ||
          quantity <= 0
        ) {
          currentItemErrors.quantity =
            'Miktar sıfırdan büyük olmalıdır.'

          setFirstInvalidElement(
            `quantity-${item.clientId}`,
          )
        }

        if (!item.unit) {
          currentItemErrors.unit =
            'Birim seçiniz.'

          setFirstInvalidElement(
            `unit-${item.clientId}`,
          )
        }

        if (
          item.unitPrice === '' ||
          item.unitPrice === null ||
          item.unitPrice === undefined
        ) {
          currentItemErrors.unitPrice =
            'Birim fiyatı giriniz.'

          setFirstInvalidElement(
            `unitPrice-${item.clientId}`,
          )
        } else {
          const unitPrice = Number(
            item.unitPrice,
          )

          if (
            !Number.isFinite(
              unitPrice,
            ) ||
            unitPrice < 0
          ) {
            currentItemErrors.unitPrice =
              'Birim fiyat negatif olamaz.'

            setFirstInvalidElement(
              `unitPrice-${item.clientId}`,
            )
          }
        }

        const discountRate = Number(
          item.discountRate || 0,
        )

        if (
          !Number.isFinite(
            discountRate,
          ) ||
          discountRate < 0 ||
          discountRate > 100
        ) {
          currentItemErrors.discountRate =
            'İskonto oranı 0 ile 100 arasında olmalıdır.'

          setFirstInvalidElement(
            `discountRate-${item.clientId}`,
          )
        }

        const vatRate = Number(
          item.vatRate || 0,
        )

        if (
          !Number.isFinite(vatRate) ||
          vatRate < 0 ||
          vatRate > 100
        ) {
          currentItemErrors.vatRate =
            'KDV oranı 0 ile 100 arasında olmalıdır.'

          setFirstInvalidElement(
            `vatRate-${item.clientId}`,
          )
        }

        if (
          Object.keys(
            currentItemErrors,
          ).length > 0
        ) {
          nextErrors.itemFields[
            item.clientId
          ] = currentItemErrors
        }
      },
    )

    return {
      nextErrors,
      firstInvalidElementId,
    }
  }

  const handleSubmit = async (
    event,
  ) => {
    event.preventDefault()

    if (saving) {
      return
    }

    const {
      nextErrors,
      firstInvalidElementId,
    } = validateInvoiceForm()

    if (firstInvalidElementId) {
      setValidationErrors(
        nextErrors,
      )

      setSaveError('')

      focusInvalidElement(
        firstInvalidElementId,
      )

      return
    }

    setValidationErrors(
      createEmptyValidationErrors(),
    )

    setSaveError('')
    setSaving(true)

    const savingStartTime =
      performance.now()

    let createdInvoice = null

    try {
      const invoicePayload = {
        customerId:
          selectedCustomer.id,

        scenarioType:
          invoiceFormData.scenarioType,

        invoiceType:
          invoiceFormData.invoiceType,

        issueDate:
          invoiceFormData.issueDate,

        issueTime: normalizeIssueTime(
          invoiceFormData.issueTime,
        ),

        currency:
          invoiceFormData.currency,

        xsltFile:
          invoiceFormData.xsltFile ||
          null,

        isDispatchReplacement:
          invoiceFormData
            .isDispatchReplacement,

        description:
          invoiceFormData.description
            .trim() || null,
      }

      createdInvoice =
        await createInvoice(
          invoicePayload,
        )

      for (const item of invoiceItems) {
        const invoiceItemPayload = {
          productCode:
            item.productCode.trim(),

          productService:
            item.productService.trim(),

          quantity:
            Number(item.quantity),

          unit:
            item.unit,

          unitPrice:
            Number(item.unitPrice),

          discountRate:
            Number(
              item.discountRate || 0,
            ),

          vatRate:
            Number(item.vatRate || 0),
        }

        await createInvoiceItem(
          createdInvoice.id,
          invoiceItemPayload,
        )
      }

      const elapsedTime =
        performance.now() -
        savingStartTime

      const remainingTime =
        minimumSavingDuration -
        elapsedTime

      if (remainingTime > 0) {
        await wait(remainingTime)
      }

      setToastMessage(
        `${createdInvoice.invoiceNumber} numaralı fatura taslak olarak kaydedildi.`,
      )

      resetInvoiceForm()

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })
    } catch (error) {
      if (createdInvoice) {
        setSaveError(
          `${createdInvoice.invoiceNumber} numaralı fatura oluşturuldu ancak ürün satırlarından biri kaydedilemedi. Taslak fatura kayıtlarını kontrol ediniz.`,
        )
      } else {
        setSaveError(
          getBackendErrorMessage(
            error,
            'Fatura taslağı kaydedilirken bir hata oluştu.',
          ),
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const hasInvoiceFieldErrors =
    Object.keys(
      validationErrors.invoiceFields,
    ).length > 0

  return (
    <section className="invoice-create-page">
      <Toast
        message={toastMessage}
        onClose={() =>
          setToastMessage('')
        }
      />

      <div className="page-heading">
        <div>
          <p className="dashboard-label">
            Faturalar
          </p>

          <h1>Fatura Oluştur</h1>
        </div>
      </div>

      <form
        className="invoice-create-form"
        noValidate
        onSubmit={handleSubmit}
      >
        <fieldset
          className="invoice-form-fieldset"
          disabled={saving}
        >
          <div
            className={`invoice-section-card${
              validationErrors.customer
                ? ' invoice-section-card-error'
                : ''
            }`}
          >
            <div className="invoice-section-heading">
              <div className="invoice-section-title">
                <span className="invoice-section-number">
                  1
                </span>

                <div>
                  <h2>
                    Müşteri Bilgileri
                  </h2>

                  <p>
                    Faturanın kesileceği
                    müşteriyi seçiniz.
                  </p>
                </div>
              </div>

              <button
                className="primary-button"
                type="button"
                onClick={() =>
                  navigate(
                    '/customers/new',
                  )
                }
              >
                Alıcı Oluştur
              </button>
            </div>

            <div className="invoice-customer-toolbar">
              <div className="form-group">
                <label htmlFor="customerSearch">
                  Unvan veya VKN / TCKN ile ara
                </label>

                <input
                  id="customerSearch"
                  type="text"
                  placeholder="Müşteri unvanı veya vergi numarası"
                  value={customerSearch}
                  onChange={
                    handleCustomerSearchChange
                  }
                  disabled={
                    loadingCustomers
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="customerSelect">
                  Müşteri seçimi
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <select
                  id="customerSelect"
                  className={
                    validationErrors.customer
                      ? 'invoice-form-control-error'
                      : ''
                  }
                  value={
                    selectedCustomer
                      ? String(
                          selectedCustomer.id,
                        )
                      : ''
                  }
                  aria-invalid={
                    Boolean(
                      validationErrors.customer,
                    )
                  }
                  aria-describedby={
                    validationErrors.customer
                      ? 'customerSelect-error'
                      : undefined
                  }
                  onChange={
                    handleCustomerSelect
                  }
                  disabled={
                    loadingCustomers ||
                    customers.length === 0
                  }
                >
                  <option value="">
                    {loadingCustomers
                      ? 'Müşteriler yükleniyor...'
                      : 'Müşteri seçin'}
                  </option>

                  {filteredCustomers.map(
                    (customer) => (
                      <option
                        key={customer.id}
                        value={customer.id}
                      >
                        {getCustomerName(
                          customer,
                        )}
                        {' - '}
                        {customer.taxNumber ||
                          'VKN yok'}
                      </option>
                    ),
                  )}
                </select>

                {validationErrors.customer && (
                  <p
                    id="customerSelect-error"
                    className="invoice-field-error-message"
                    role="alert"
                  >
                    {
                      validationErrors.customer
                    }
                  </p>
                )}
              </div>

              <button
                className="secondary-button invoice-clear-button"
                type="button"
                onClick={
                  handleCustomerClear
                }
                disabled={
                  !selectedCustomer &&
                  !customerSearch
                }
              >
                Temizle
              </button>
            </div>

            {customerError && (
              <p className="error-message">
                {customerError}
              </p>
            )}

            {!loadingCustomers &&
              !customerError &&
              customers.length === 0 && (
                <div className="invoice-information-message">
                  Sistemde kayıtlı müşteri
                  bulunmuyor. Önce Alıcı
                  Oluştur butonuyla müşteri
                  ekleyiniz.
                </div>
              )}

            {!loadingCustomers &&
              !customerError &&
              customers.length > 0 &&
              !selectedCustomer && (
                <div className="invoice-customer-empty">
                  <div className="invoice-customer-empty-icon">
                    M
                  </div>

                  <div>
                    <h3>
                      Henüz müşteri
                      seçilmedi
                    </h3>

                    <p>
                      Yukarıdaki listeden
                      faturanın kesileceği
                      müşteriyi seçiniz.
                    </p>
                  </div>
                </div>
              )}

            {selectedCustomer && (
              <div className="selected-customer-card">
                <div className="selected-customer-header">
                  <div className="selected-customer-identity">
                    <div className="selected-customer-avatar">
                      {getCustomerName(
                        selectedCustomer,
                      )
                        .charAt(0)
                        .toLocaleUpperCase(
                          'tr-TR',
                        )}
                    </div>

                    <div>
                      <p>
                        Seçilen müşteri
                      </p>

                      <h3>
                        {getCustomerName(
                          selectedCustomer,
                        )}
                      </h3>
                    </div>
                  </div>

                  <span className="selected-customer-badge">
                    Seçildi
                  </span>
                </div>

                <div className="selected-customer-details">
                  <div className="customer-detail-item">
                    <span>
                      VKN / TCKN
                    </span>

                    <strong>
                      {selectedCustomer
                        .taxNumber || '-'}
                    </strong>
                  </div>

                  <div className="customer-detail-item">
                    <span>
                      Vergi Dairesi
                    </span>

                    <strong>
                      {selectedCustomer
                        .taxOffice || '-'}
                    </strong>
                  </div>

                  <div className="customer-detail-item">
                    <span>Telefon</span>

                    <strong>
                      {selectedCustomer
                        .phone || '-'}
                    </strong>
                  </div>

                  <div className="customer-detail-item">
                    <span>E-Posta</span>

                    <strong>
                      {selectedCustomer
                        .email || '-'}
                    </strong>
                  </div>

                  <div className="customer-detail-item">
                    <span>Faks</span>

                    <strong>
                      {selectedCustomer
                        .fax || '-'}
                    </strong>
                  </div>

                  <div className="customer-detail-item">
                    <span>
                      Web Sitesi
                    </span>

                    <strong>
                      {selectedCustomer
                        .website || '-'}
                    </strong>
                  </div>
                </div>

                <div className="selected-customer-address">
                  <span>Adres</span>

                  <p>
                    {selectedCustomer
                      .address ||
                      'Adres bilgisi bulunmuyor.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div
            className={`invoice-section-card${
              hasInvoiceFieldErrors
                ? ' invoice-section-card-error'
                : ''
            }`}
          >
            <div className="invoice-section-heading">
              <div className="invoice-section-title">
                <span className="invoice-section-number">
                  2
                </span>

                <div>
                  <h2>
                    Fatura Bilgileri
                  </h2>

                  <p>
                    Faturanın tür, tarih ve
                    para birimi bilgilerini
                    seçiniz.
                  </p>
                </div>
              </div>
            </div>

            <div className="invoice-details-grid">
              <div className="form-group">
                <label htmlFor="scenarioType">
                  Senaryo Türü
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <select
                  id="scenarioType"
                  name="scenarioType"
                  className={
                    validationErrors
                      .invoiceFields
                      .scenarioType
                      ? 'invoice-form-control-error'
                      : ''
                  }
                  value={
                    invoiceFormData
                      .scenarioType
                  }
                  aria-invalid={
                    Boolean(
                      validationErrors
                        .invoiceFields
                        .scenarioType,
                    )
                  }
                  aria-describedby={
                    validationErrors
                      .invoiceFields
                      .scenarioType
                      ? 'scenarioType-error'
                      : undefined
                  }
                  onChange={
                    handleInvoiceChange
                  }
                >
                  <option value="BASIC_INVOICE">
                    Temel Fatura
                  </option>

                  <option value="COMMERCIAL_INVOICE">
                    Ticari Fatura
                  </option>
                </select>

                {validationErrors
                  .invoiceFields
                  .scenarioType && (
                  <p
                    id="scenarioType-error"
                    className="invoice-field-error-message"
                    role="alert"
                  >
                    {
                      validationErrors
                        .invoiceFields
                        .scenarioType
                    }
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="invoiceType">
                  Fatura Türü
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <select
                  id="invoiceType"
                  name="invoiceType"
                  className={
                    validationErrors
                      .invoiceFields
                      .invoiceType
                      ? 'invoice-form-control-error'
                      : ''
                  }
                  value={
                    invoiceFormData
                      .invoiceType
                  }
                  aria-invalid={
                    Boolean(
                      validationErrors
                        .invoiceFields
                        .invoiceType,
                    )
                  }
                  aria-describedby={
                    validationErrors
                      .invoiceFields
                      .invoiceType
                      ? 'invoiceType-error'
                      : undefined
                  }
                  onChange={
                    handleInvoiceChange
                  }
                >
                  <option value="SALE">
                    Satış
                  </option>

                  <option value="RETURN">
                    İade
                  </option>
                </select>

                {validationErrors
                  .invoiceFields
                  .invoiceType && (
                  <p
                    id="invoiceType-error"
                    className="invoice-field-error-message"
                    role="alert"
                  >
                    {
                      validationErrors
                        .invoiceFields
                        .invoiceType
                    }
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="issueDate">
                  Düzenlenme Tarihi
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <input
                  id="issueDate"
                  name="issueDate"
                  type="date"
                  className={
                    validationErrors
                      .invoiceFields
                      .issueDate
                      ? 'invoice-form-control-error'
                      : ''
                  }
                  value={
                    invoiceFormData
                      .issueDate
                  }
                  aria-invalid={
                    Boolean(
                      validationErrors
                        .invoiceFields
                        .issueDate,
                    )
                  }
                  aria-describedby={
                    validationErrors
                      .invoiceFields
                      .issueDate
                      ? 'issueDate-error'
                      : undefined
                  }
                  onChange={
                    handleInvoiceChange
                  }
                />

                {validationErrors
                  .invoiceFields
                  .issueDate && (
                  <p
                    id="issueDate-error"
                    className="invoice-field-error-message"
                    role="alert"
                  >
                    {
                      validationErrors
                        .invoiceFields
                        .issueDate
                    }
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="issueTime">
                  Düzenlenme Saati
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <input
                  id="issueTime"
                  name="issueTime"
                  type="time"
                  className={
                    validationErrors
                      .invoiceFields
                      .issueTime
                      ? 'invoice-form-control-error'
                      : ''
                  }
                  value={
                    invoiceFormData
                      .issueTime
                  }
                  aria-invalid={
                    Boolean(
                      validationErrors
                        .invoiceFields
                        .issueTime,
                    )
                  }
                  aria-describedby={
                    validationErrors
                      .invoiceFields
                      .issueTime
                      ? 'issueTime-error'
                      : undefined
                  }
                  onChange={
                    handleInvoiceChange
                  }
                />

                {validationErrors
                  .invoiceFields
                  .issueTime && (
                  <p
                    id="issueTime-error"
                    className="invoice-field-error-message"
                    role="alert"
                  >
                    {
                      validationErrors
                        .invoiceFields
                        .issueTime
                    }
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="currency">
                  Para Birimi
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <select
                  id="currency"
                  name="currency"
                  className={
                    validationErrors
                      .invoiceFields
                      .currency
                      ? 'invoice-form-control-error'
                      : ''
                  }
                  value={
                    invoiceFormData
                      .currency
                  }
                  aria-invalid={
                    Boolean(
                      validationErrors
                        .invoiceFields
                        .currency,
                    )
                  }
                  aria-describedby={
                    validationErrors
                      .invoiceFields
                      .currency
                      ? 'currency-error'
                      : undefined
                  }
                  onChange={
                    handleInvoiceChange
                  }
                >
                  <option value="TRY">
                    Türk Lirası
                  </option>

                  <option value="USD">
                    Amerikan Doları
                  </option>

                  <option value="EUR">
                    Euro
                  </option>
                </select>

                {validationErrors
                  .invoiceFields
                  .currency && (
                  <p
                    id="currency-error"
                    className="invoice-field-error-message"
                    role="alert"
                  >
                    {
                      validationErrors
                        .invoiceFields
                        .currency
                    }
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="xsltFile">
                  XSLT Dosyası
                </label>

                <select
                  id="xsltFile"
                  name="xsltFile"
                  value={
                    invoiceFormData
                      .xsltFile
                  }
                  onChange={
                    handleInvoiceChange
                  }
                >
                  <option value="GIB_STANDARD">
                    GİB Standart XSLT
                  </option>

                  <option value="">
                    XSLT kullanma
                  </option>
                </select>
              </div>

              <label className="invoice-checkbox-card invoice-details-full">
                <input
                  name="isDispatchReplacement"
                  type="checkbox"
                  checked={
                    invoiceFormData
                      .isDispatchReplacement
                  }
                  onChange={
                    handleInvoiceChange
                  }
                />

                <span>
                  <strong>
                    İrsaliye yerine geçer
                  </strong>

                  <small>
                    Bu seçenek
                    işaretlenirse fatura,
                    irsaliye yerine geçen
                    belge olarak
                    kaydedilecektir.
                  </small>
                </span>
              </label>
            </div>
          </div>

          <InvoiceItemsSection
            items={invoiceItems}
            setItems={setInvoiceItems}
            currency={
              invoiceFormData.currency
            }
            itemErrors={
              validationErrors.itemFields
            }
            itemsGeneralError={
              validationErrors.itemsGeneral
            }
            onClearItemError={
              clearItemFieldError
            }
            onItemRemoved={
              removeItemValidationErrors
            }
            onItemsGeneralErrorClear={
              clearItemsGeneralError
            }
          />

          <InvoiceSummarySection
            items={invoiceItems}
            currency={
              invoiceFormData.currency
            }
            description={
              invoiceFormData.description
            }
            onDescriptionChange={
              handleInvoiceChange
            }
          />
        </fieldset>

        {saveError && (
          <div
            className="invoice-form-error-summary"
            role="alert"
          >
            <div className="invoice-form-error-icon">
              !
            </div>

            <div>
              <strong>
                Fatura kaydedilemedi
              </strong>

              <p>{saveError}</p>
            </div>
          </div>
        )}

        <div className="invoice-save-actions-card">
          <div className="invoice-save-buttons">
            <button
              className="secondary-button"
              type="button"
              onClick={
                resetInvoiceForm
              }
              disabled={saving}
            >
              Formu Temizle
            </button>

            <button
              className="primary-button invoice-save-button"
              type="submit"
              disabled={saving}
              aria-busy={saving}
            >
              {saving && (
                <span
                  className="invoice-save-spinner"
                  aria-hidden="true"
                />
              )}

              <span>
                {saving
                  ? 'Taslak kaydediliyor...'
                  : 'Taslak Olarak Kaydet'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

export default InvoiceCreatePage