import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

let sessionExpirationInProgress = false

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (
      error.response?.status === 401 &&
      !sessionExpirationInProgress
    ) {
      sessionExpirationInProgress = true

      window.dispatchEvent(
        new CustomEvent('session-expired'),
      )

      setTimeout(() => {
        sessionExpirationInProgress = false
      }, 3000)
    }

    return Promise.reject(error)
  },
)

export default api