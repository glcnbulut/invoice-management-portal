import api from '../api/axiosInstance'

export const createInvoice = async (
  invoiceData,
) => {
  const response = await api.post(
    '/invoices',
    invoiceData,
  )

  return response.data
}

export const getInvoices = async () => {
  const response = await api.get('/invoices')

  return response.data
}

export const getCancelledInvoices =
  async () => {
    const response = await api.get(
      '/invoices/cancelled',
    )

    return response.data
  }

export const getInvoiceById = async (
  invoiceId,
) => {
  const response = await api.get(
    `/invoices/${invoiceId}`,
  )

  return response.data
}

export const updateInvoice = async (
  invoiceId,
  invoiceData,
) => {
  const response = await api.put(
    `/invoices/${invoiceId}`,
    invoiceData,
  )

  return response.data
}

export const sendInvoice = async (
  invoiceId,
) => {
  const response = await api.patch(
    `/invoices/${invoiceId}/send`,
  )

  return response.data
}

export const cancelInvoice = async (
  invoiceId,
) => {
  const response = await api.delete(
    `/invoices/${invoiceId}`,
  )

  return response.data
}

export const restoreInvoice = async (
  invoiceId,
) => {
  const response = await api.patch(
    `/invoices/${invoiceId}/restore`,
  )

  return response.data
}

export const createInvoiceItem = async (
  invoiceId,
  invoiceItemData,
) => {
  const response = await api.post(
    `/invoices/${invoiceId}/items`,
    invoiceItemData,
  )

  return response.data
}

export const getInvoiceItems = async (
  invoiceId,
) => {
  const response = await api.get(
    `/invoices/${invoiceId}/items`,
  )

  return response.data
}

export const getInvoiceItemById = async (
  invoiceId,
  invoiceItemId,
) => {
  const response = await api.get(
    `/invoices/${invoiceId}/items/${invoiceItemId}`,
  )

  return response.data
}

export const updateInvoiceItem = async (
  invoiceId,
  invoiceItemId,
  invoiceItemData,
) => {
  const response = await api.put(
    `/invoices/${invoiceId}/items/${invoiceItemId}`,
    invoiceItemData,
  )

  return response.data
}

export const deleteInvoiceItem = async (
  invoiceId,
  invoiceItemId,
) => {
  const response = await api.delete(
    `/invoices/${invoiceId}/items/${invoiceItemId}`,
  )

  return response.data
}