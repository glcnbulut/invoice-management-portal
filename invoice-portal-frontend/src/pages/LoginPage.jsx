import {
  useRef,
  useState,
} from 'react'
import {
  Link,
  useNavigate,
} from 'react-router'
import { login } from '../services/authService'
import '../App.css'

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

const validateLoginForm = (
  username,
  password,
) => {
  const validationErrors = {}

  if (!username.trim()) {
    validationErrors.username =
      'Kullanıcı adı alanı zorunludur.'
  }

  if (!password.trim()) {
    validationErrors.password =
      'Şifre alanı zorunludur.'
  }

  return validationErrors
}

function LoginPage() {
  const [username, setUsername] =
    useState('')

  const [password, setPassword] =
    useState('')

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

  const clearFieldError = (
    fieldName,
  ) => {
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

  const handleUsernameChange = (
    event,
  ) => {
    setUsername(event.target.value)
    clearFieldError('username')

    if (generalError) {
      setGeneralError('')
    }
  }

  const handlePasswordChange = (
    event,
  ) => {
    setPassword(event.target.value)
    clearFieldError('password')

    if (generalError) {
      setGeneralError('')
    }
  }

  const handleSubmit = async (
    event,
  ) => {
    event.preventDefault()

    if (loading) {
      return
    }

    const validationErrors =
      validateLoginForm(
        username,
        password,
      )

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
      const response = await login(
        username.trim(),
        password,
      )

      const elapsedTime =
        performance.now() -
        loadingStartTime

      const remainingTime =
        minimumLoadingDuration -
        elapsedTime

      if (remainingTime > 0) {
        await wait(remainingTime)
      }

      localStorage.setItem(
        'authToken',
        response.token,
      )

      localStorage.setItem(
        'username',
        response.username ||
          username.trim(),
      )

      navigate('/dashboard', {
        replace: true,
      })
    } catch (error) {
      setGeneralError(
        getBackendErrorMessage(
          error,
          'Giriş işlemi başarısız. Kullanıcı bilgilerinizi kontrol edin.',
        ),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Fatura Yönetim Portalı</h1>

        <p className="login-description">
          Hesabınıza giriş yapın.
        </p>

        <form
          ref={formRef}
          className="login-form"
          noValidate
          onSubmit={handleSubmit}
        >
          {generalError && (
            <div
              className="login-error-summary"
              role="alert"
            >
              <div className="login-error-icon">
                !
              </div>

              <div>
                <strong>
                  Giriş yapılamadı
                </strong>

                <p>{generalError}</p>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="username">
              Kullanıcı Adı
            </label>

            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              className={
                fieldErrors.username
                  ? 'login-input-error'
                  : ''
              }
              placeholder="Kullanıcı adınızı girin"
              value={username}
              aria-invalid={
                Boolean(
                  fieldErrors.username,
                )
              }
              aria-describedby={
                fieldErrors.username
                  ? 'username-error'
                  : undefined
              }
              onChange={
                handleUsernameChange
              }
              disabled={loading}
            />

            {fieldErrors.username && (
              <p
                id="username-error"
                className="login-field-error-message"
                role="alert"
              >
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">
              Şifre
            </label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={
                fieldErrors.password
                  ? 'login-input-error'
                  : ''
              }
              placeholder="Şifrenizi girin"
              value={password}
              aria-invalid={
                Boolean(
                  fieldErrors.password,
                )
              }
              aria-describedby={
                fieldErrors.password
                  ? 'password-error'
                  : undefined
              }
              onChange={
                handlePasswordChange
              }
              disabled={loading}
            />

            {fieldErrors.password && (
              <p
                id="password-error"
                className="login-field-error-message"
                role="alert"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            className="login-button"
            type="submit"
            disabled={loading}
            aria-busy={loading}
          >
            {loading && (
              <span
                className="login-button-spinner"
                aria-hidden="true"
              />
            )}

            <span>
              {loading
                ? 'Giriş yapılıyor...'
                : 'Giriş Yap'}
            </span>
          </button>
        </form>

        <p className="register-text">
          Hesabınız yok mu?{' '}

          <Link
            className={
              loading
                ? 'register-link-disabled'
                : ''
            }
            to="/register"
            aria-disabled={loading}
            tabIndex={loading ? -1 : 0}
            onClick={(event) => {
              if (loading) {
                event.preventDefault()
              }
            }}
          >
            Kayıt Ol
          </Link>
        </p>
      </section>
    </main>
  )
}

export default LoginPage