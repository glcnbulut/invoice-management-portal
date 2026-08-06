import {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  Link,
  useNavigate,
} from 'react-router'
import {
  register,
} from '../services/authService'
import '../App.css'

const minimumLoadingDuration = 600
const redirectDelay = 1500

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

const validateRegisterForm = (
  username,
  password,
  confirmPassword,
) => {
  const validationErrors = {}

  if (!username.trim()) {
    validationErrors.username =
      'Kullanıcı adı alanı zorunludur.'
  }

  if (!password) {
    validationErrors.password =
      'Şifre alanı zorunludur.'
  }

  if (!confirmPassword) {
    validationErrors.confirmPassword =
      'Şifre tekrarı alanı zorunludur.'
  } else if (
    password &&
    password !== confirmPassword
  ) {
    validationErrors.confirmPassword =
      'Girilen şifreler birbiriyle uyuşmuyor.'
  }

  return validationErrors
}

function RegisterPage() {
  const [username, setUsername] =
    useState('')

  const [password, setPassword] =
    useState('')

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState('')

  const [
    fieldErrors,
    setFieldErrors,
  ] = useState({})

  const [
    generalError,
    setGeneralError,
  ] = useState('')

  const [success, setSuccess] =
    useState('')

  const [loading, setLoading] =
    useState(false)

  const [
    redirecting,
    setRedirecting,
  ] = useState(false)

  const formRef = useRef(null)
  const redirectTimerRef = useRef(null)

  const navigate = useNavigate()

  const formDisabled =
    loading || redirecting

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(
          redirectTimerRef.current,
        )
      }
    }
  }, [])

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

  const clearMessages = () => {
    if (generalError) {
      setGeneralError('')
    }

    if (success) {
      setSuccess('')
    }
  }

  const handleUsernameChange = (
    event,
  ) => {
    setUsername(event.target.value)
    clearFieldError('username')
    clearMessages()
  }

  const handlePasswordChange = (
    event,
  ) => {
    const newPassword =
      event.target.value

    setPassword(newPassword)
    clearFieldError('password')

    setFieldErrors(
      (previousFieldErrors) => {
        if (
          !previousFieldErrors
            .confirmPassword
        ) {
          return previousFieldErrors
        }

        const updatedFieldErrors = {
          ...previousFieldErrors,
        }

        delete updatedFieldErrors
          .confirmPassword

        return updatedFieldErrors
      },
    )

    clearMessages()
  }

  const handleConfirmPasswordChange = (
    event,
  ) => {
    setConfirmPassword(
      event.target.value,
    )

    clearFieldError(
      'confirmPassword',
    )

    clearMessages()
  }

  const handleSubmit = async (
    event,
  ) => {
    event.preventDefault()

    if (formDisabled) {
      return
    }

    const validationErrors =
      validateRegisterForm(
        username,
        password,
        confirmPassword,
      )

    if (
      Object.keys(validationErrors)
        .length > 0
    ) {
      setFieldErrors(validationErrors)
      setGeneralError('')
      setSuccess('')

      focusFirstInvalidField(
        validationErrors,
      )

      return
    }

    setFieldErrors({})
    setGeneralError('')
    setSuccess('')
    setLoading(true)

    const loadingStartTime =
      performance.now()

    try {
      const response = await register(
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

      setUsername('')
      setPassword('')
      setConfirmPassword('')

      setSuccess(
        response?.message ||
          'Kullanıcı başarıyla kaydedildi.',
      )

      setLoading(false)
      setRedirecting(true)   

      redirectTimerRef.current =
        window.setTimeout(() => {
          navigate('/login', {
            replace: true,
          })
        }, redirectDelay)
    } catch (error) {
      setGeneralError(
        getBackendErrorMessage(
          error,
          'Kayıt işlemi başarısız. Bilgilerinizi kontrol edin.',
        ),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Kayıt Ol</h1>

        <p className="login-description">
          Yeni hesabınızı oluşturun.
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
                  Kayıt oluşturulamadı
                </strong>

                <p>{generalError}</p>
              </div>
            </div>
          )}

          {success && (
            <p
              className="success-message"
              role="status"
            >
              {success}
              {' '}
              Giriş sayfasına
              yönlendiriliyorsunuz...
            </p>
          )}

          <div className="form-group">
            <label htmlFor="register-username">
              Kullanıcı Adı
            </label>

            <input
              id="register-username"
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
                  ? 'register-username-error'
                  : undefined
              }
              onChange={
                handleUsernameChange
              }
              disabled={formDisabled}
            />

            {fieldErrors.username && (
              <p
                id="register-username-error"
                className="login-field-error-message"
                role="alert"
              >
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-password">
              Şifre
            </label>

            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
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
                  ? 'register-password-error'
                  : undefined
              }
              onChange={
                handlePasswordChange
              }
              disabled={formDisabled}
            />

            {fieldErrors.password && (
              <p
                id="register-password-error"
                className="login-field-error-message"
                role="alert"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">
              Şifre Tekrarı
            </label>

            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              className={
                fieldErrors.confirmPassword
                  ? 'login-input-error'
                  : ''
              }
              placeholder="Şifrenizi tekrar girin"
              value={confirmPassword}
              aria-invalid={
                Boolean(
                  fieldErrors
                    .confirmPassword,
                )
              }
              aria-describedby={
                fieldErrors.confirmPassword
                  ? 'confirm-password-error'
                  : undefined
              }
              onChange={
                handleConfirmPasswordChange
              }
              disabled={formDisabled}
            />

            {fieldErrors
              .confirmPassword && (
              <p
                id="confirm-password-error"
                className="login-field-error-message"
                role="alert"
              >
                {
                  fieldErrors
                    .confirmPassword
                }
              </p>
            )}
          </div>

          <button
            className="login-button"
            type="submit"
            disabled={formDisabled}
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
                ? 'Kayıt yapılıyor...'
                : redirecting
                  ? 'Giriş sayfasına yönlendiriliyor...'
                  : 'Kayıt Ol'}
            </span>
          </button>
        </form>

        <p className="register-text">
          Zaten hesabınız var mı?{' '}

          <Link
            className={
              formDisabled
                ? 'register-link-disabled'
                : ''
            }
            to="/login"
            aria-disabled={formDisabled}
            tabIndex={
              formDisabled ? -1 : 0
            }
            onClick={(event) => {
              if (formDisabled) {
                event.preventDefault()
              }
            }}
          >
            Giriş Yap
          </Link>
        </p>
      </section>
    </main>
  )
}

export default RegisterPage