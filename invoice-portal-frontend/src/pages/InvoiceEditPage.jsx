import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Link,
  useParams,
} from 'react-router'
import InvoiceItemsSection from '../components/InvoiceItemsSection'
import InvoiceSummarySection from '../components/InvoiceSummarySection'
import Toast from '../components/Toast'
import {
  getCustomers,
} from '../services/customerService'
import {
  createInvoiceItem,
  deleteInvoiceItem,
  getInvoiceById,
  getInvoiceItems,
  updateInvoice,
  updateInvoiceItem,
} from '../services/invoiceService'
import {
  createEmptyInvoiceItem,
} from '../utils/invoiceItemUtils'
import '../layouts/PortalLayout.css'
import './InvoiceCreatePage.css'
import './InvoiceEditPage.css'

const initialInvoiceFormData = {
  scenarioType: 'BASIC_INVOICE',
  invoiceType: 'SALE',
  issueDate: '',
  issueTime: '',
  currency: 'TRY',
  xsltFile: 'GIB_STANDARD',
  isDispatchReplacement: false,
  description: '',
}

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

const convertInvoiceItem = (item) => ({
  id: item.id,
  clientId: `invoice-item-${item.id}`,
  productCode: item.productCode || '',
  productService:
    item.productService || '',
  quantity: String(
    item.quantity ?? '1',
  ),
  unit: item.unit || 'ADET',
  unitPrice: String(
    item.unitPrice ?? '',
  ),
  discountRate: String(
    item.discountRate ?? '0',
  ),
  vatRate: String(
    item.vatRate ?? '0',
  ),
})

function InvoiceEditPage() {
  const { id } = useParams()

  const [
    invoiceNumber,
    setInvoiceNumber,
  ] = useState('')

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
  ] = useState(initialInvoiceFormData)

  const [
    invoiceItems,
    setInvoiceItems,
  ] = useState([])

  const [
    originalInvoiceItemIds,
    setOriginalInvoiceItemIds,
  ] = useState([])

  const [
    validationErrors,
    setValidationErrors,
  ] = useState(
    createEmptyValidationErrors,
  )

  const [loading, setLoading] =
    useState(true)

  const [saving, setSaving] =
    useState(false)

  const [
    loadingError,
    setLoadingError,
  ] = useState('')

  const [
    saveError,
    setSaveError,
  ] = useState('')

  const [
    toastMessage,
    setToastMessage,
  ] = useState('')

  useEffect(() => {
    let cancelled = false

    const loadInvoice = async () => {
      try {
        setLoadingError('')

        const [
          invoiceResponse,
          customerResponse,
          invoiceItemsResponse,
        ] = await Promise.all([
          getInvoiceById(id),
          getCustomers(),
          getInvoiceItems(id),
        ])

        if (cancelled) {
          return
        }

        const invoiceCustomer =
          customerResponse.find(
            (customer) =>
              String(customer.id) ===
              String(
                invoiceResponse.customerId,
              ),
          ) || null

        setInvoiceNumber(
          invoiceResponse.invoiceNumber ||
            '',
        )

        setCustomers(customerResponse)

        setSelectedCustomer(
          invoiceCustomer,
        )

        setInvoiceFormData({
          scenarioType:
            invoiceResponse.scenarioType ||
            'BASIC_INVOICE',

          invoiceType:
            invoiceResponse.invoiceType ||
            'SALE',

          issueDate:
            invoiceResponse.issueDate || '',

          issueTime: String(
            invoiceResponse.issueTime || '',
          ).slice(0, 5),

          currency:
            invoiceResponse.currency ||
            'TRY',

          xsltFile:
            invoiceResponse.xsltFile || '',

          isDispatchReplacement:
            Boolean(
              invoiceResponse
                .isDispatchReplacement,
            ),

          description:
            invoiceResponse.description ||
            '',
        })

        if (
          invoiceItemsResponse.length > 0
        ) {
          setInvoiceItems(
            invoiceItemsResponse.map(
              convertInvoiceItem,
            ),
          )
        } else {
          setInvoiceItems([
            createEmptyInvoiceItem(),
          ])
        }

        setOriginalInvoiceItemIds(
          invoiceItemsResponse.map(
            (item) => item.id,
          ),
        )
      } catch (error) {
        if (cancelled) {
          return
        }

        setLoadingError(
          getBackendErrorMessage(
            error,
            'Taslak fatura bilgileri yüklenirken bir hata oluştu.',
          ),
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInvoice()

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!toastMessage) {
      return undefined
    }

    const timer = window.setTimeout(
      () => {
        setToastMessage('')
      },
      4000,
    )

    return () => {
      window.clearTimeout(timer)
    }
  }, [toastMessage])

  const filteredCustomers = useMemo(
    () => {
      const normalizedSearch =
        customerSearch
          .trim()
          .toLocaleLowerCase('tr-TR')

      if (!normalizedSearch) {
        return customers
      }

      return customers.filter(
        (customer) => {
          const fullName = [
            customer.firstName,
            customer.lastName,
          ]
            .filter(Boolean)
            .join(' ')
            .toLocaleLowerCase('tr-TR')

          const title = String(
            customer.title || '',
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
        },
      )
    },
    [
      customerSearch,
      customers,
    ],
  )

  const getCustomerName = (
    customer,
  ) => {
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
      `Müşteri #${customer.id}`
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
        document.getElementById(
          elementId,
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
    const customerId =
      event.target.value

    const customer = customers.find(
      (currentCustomer) =>
        String(currentCustomer.id) ===
        customerId,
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
      (currentData) => ({
        ...currentData,
        [name]:
          type === 'checkbox'
            ? checked
            : value,
      }),
    )

    clearInvoiceFieldError(name)
    setSaveError('')
  }

  const validateForm = () => {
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
        'editCustomerSelect',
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
        'Faturada en az bir ürün veya hizmet satırı bulunmalıdır.'

      setFirstInvalidElement(
        'invoiceItemsSection',
      )
    }

    invoiceItems.forEach((item) => {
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
    })

    return {
      nextErrors,
      firstInvalidElementId,
    }
  }

  const createInvoiceItemPayload = (
    item,
  ) => ({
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
  })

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
    } = validateForm()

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

    try {
      await updateInvoice(id, {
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
      })

      const currentExistingIds =
        invoiceItems
          .filter(
            (item) =>
              item.id !== undefined &&
              item.id !== null,
          )
          .map(
            (item) =>
              Number(item.id),
          )

      const removedItemIds =
        originalInvoiceItemIds.filter(
          (itemId) =>
            !currentExistingIds.includes(
              Number(itemId),
            ),
        )

      for (
        const removedItemId
        of removedItemIds
      ) {
        await deleteInvoiceItem(
          id,
          removedItemId,
        )
      }

      const savedInvoiceItems = []

      for (const item of invoiceItems) {
        const itemPayload =
          createInvoiceItemPayload(item)

        if (
          item.id !== undefined &&
          item.id !== null
        ) {
          const updatedItem =
            await updateInvoiceItem(
              id,
              item.id,
              itemPayload,
            )

          savedInvoiceItems.push(
            updatedItem,
          )
        } else {
          const createdItem =
            await createInvoiceItem(
              id,
              itemPayload,
            )

          savedInvoiceItems.push(
            createdItem,
          )
        }
      }

      setInvoiceItems(
        savedInvoiceItems.map(
          convertInvoiceItem,
        ),
      )

      setOriginalInvoiceItemIds(
        savedInvoiceItems.map(
          (item) => item.id,
        ),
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

      setToastMessage(
        `${invoiceNumber} numaralı taslak fatura başarıyla güncellendi.`,
      )

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })
    } catch (error) {
      setSaveError(
        getBackendErrorMessage(
          error,
          'Taslak fatura güncellenirken bir hata oluştu.',
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  const hasInvoiceFieldErrors =
    Object.keys(
      validationErrors.invoiceFields,
    ).length > 0

  if (loading) {
    return (
      <section className="invoice-create-page">
        <div className="content-card">
          <p>
            Taslak fatura bilgileri
            yükleniyor...
          </p>
        </div>
      </section>
    )
  }

  if (loadingError) {
    return (
      <section className="invoice-create-page">
        <div className="page-heading">
          <div>
            <p className="dashboard-label">
              Faturalar
            </p>

            <h1>
              Taslak Faturayı Düzenle
            </h1>
          </div>
        </div>

        <div className="content-card">
          <p className="error-message">
            {loadingError}
          </p>

          <Link
            className="secondary-button"
            to="/invoices/drafts"
          >
            Taslak Faturalara Dön
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="invoice-create-page">
      <Toast
        message={toastMessage}
        onClose={() =>
          setToastMessage('')
        }
      />

      <div className="page-heading invoice-edit-page-heading">
        <div>
          <p className="dashboard-label">
            Faturalar
          </p>

          <h1>
            Taslak Faturayı Düzenle
          </h1>

          <p>
            {invoiceNumber} numaralı taslak
            faturanın bilgilerini
            güncelleyebilirsiniz.
          </p>
        </div>

        <Link
          className="secondary-button invoice-detail-back-link"
          to={`/invoices/${id}`}
        >
          Fatura Detayına Dön
        </Link>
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
            </div>

            <div className="invoice-customer-toolbar">
              <div className="form-group">
                <label htmlFor="editCustomerSearch">
                  Unvan veya VKN / TCKN ile
                  ara
                </label>

                <input
                  id="editCustomerSearch"
                  type="text"
                  placeholder="Müşteri unvanı veya vergi numarası"
                  value={customerSearch}
                  onChange={
                    handleCustomerSearchChange
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="editCustomerSelect">
                  Müşteri seçimi
                  <span className="required-mark">
                    {' '}*
                  </span>
                </label>

                <select
                  id="editCustomerSelect"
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
                      ? 'editCustomerSelect-error'
                      : undefined
                  }
                  onChange={
                    handleCustomerSelect
                  }
                >
                  <option value="">
                    Müşteri seçin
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
                    id="editCustomerSelect-error"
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

            {!selectedCustomer && (
              <div className="invoice-customer-empty">
                <div className="invoice-customer-empty-icon">
                  M
                </div>

                <div>
                  <h3>
                    Henüz müşteri seçilmedi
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
                    güncelleyiniz.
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
                      ? 'edit-scenarioType-error'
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
                    id="edit-scenarioType-error"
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
                      ? 'edit-invoiceType-error'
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
                    id="edit-invoiceType-error"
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
                      ? 'edit-issueDate-error'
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
                    id="edit-issueDate-error"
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
                      ? 'edit-issueTime-error'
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
                    id="edit-issueTime-error"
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
                      ? 'edit-currency-error'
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
                    id="edit-currency-error"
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
                    belge olarak kaydedilir.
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
                Fatura güncellenemedi
              </strong>

              <p>{saveError}</p>
            </div>
          </div>
        )}

        <div className="invoice-save-actions-card">
          <div className="invoice-save-buttons">
            <Link
              className="secondary-button"
              to={`/invoices/${id}`}
              onClick={(event) => {
                if (saving) {
                  event.preventDefault()
                }
              }}
              aria-disabled={saving}
            >
              İptal
            </Link>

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
                  ? 'Değişiklikler kaydediliyor...'
                  : 'Değişiklikleri Kaydet'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

export default InvoiceEditPage