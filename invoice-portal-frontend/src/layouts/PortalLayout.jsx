import {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  NavLink,
  Outlet,
  useNavigate,
} from 'react-router'
import './PortalLayout.css'
import './PortalLayout.mobile.css'

const getTokenExpirationTime = (token) => {
  try {
    const payloadPart = token.split('.')[1]

    if (!payloadPart) {
      return null
    }

    const normalizedPayload = payloadPart
      .replace(/-/g, '+')
      .replace(/_/g, '/')

    const paddedPayload =
      normalizedPayload.padEnd(
        Math.ceil(
          normalizedPayload.length / 4,
        ) * 4,
        '=',
      )

    const payload = JSON.parse(
      atob(paddedPayload),
    )

    if (typeof payload.exp !== 'number') {
      return null
    }

    return payload.exp * 1000
  } catch {
    return null
  }
}

function PortalLayout() {
  const navigate = useNavigate()

  const [
    sessionExpired,
    setSessionExpired,
  ] = useState(false)

  const [
    mobileMenuOpen,
    setMobileMenuOpen,
  ] = useState(false)

  const expirationTimerRef = useRef(null)
  const redirectTimerRef = useRef(null)

  const sessionRedirectStartedRef =
    useRef(false)

  const username =
    localStorage.getItem('username') ||
    'Kullanıcı'

  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined
    }

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow =
      'hidden'

    const handleEscapeKey = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }

    window.addEventListener(
      'keydown',
      handleEscapeKey,
    )

    return () => {
      document.body.style.overflow =
        previousOverflow

      window.removeEventListener(
        'keydown',
        handleEscapeKey,
      )
    }
  }, [mobileMenuOpen])

  /*
   * Masaüstü görünümüne geçildiğinde
   * açık kalan mobil menüyü kapatır.
   */
  useEffect(() => {
    const handleWindowResize = () => {
      if (window.innerWidth > 768) {
        setMobileMenuOpen(false)
      }
    }

    window.addEventListener(
      'resize',
      handleWindowResize,
    )

    return () => {
      window.removeEventListener(
        'resize',
        handleWindowResize,
      )
    }
  }, [])

  /*
   * JWT süresini kontrol eder.
   *
   * Token süresi dolduğunda uyarı
   * gösterilir ve kullanıcı giriş
   * sayfasına yönlendirilir.
   */
  useEffect(() => {
    const clearExpirationTimer = () => {
      if (expirationTimerRef.current) {
        window.clearTimeout(
          expirationTimerRef.current,
        )

        expirationTimerRef.current = null
      }
    }

    const clearRedirectTimer = () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(
          redirectTimerRef.current,
        )

        redirectTimerRef.current = null
      }
    }

    const handleSessionExpired = () => {
      if (
        sessionRedirectStartedRef.current
      ) {
        return
      }

      sessionRedirectStartedRef.current =
        true

      clearExpirationTimer()
      setMobileMenuOpen(false)
      setSessionExpired(true)

      redirectTimerRef.current =
        window.setTimeout(() => {
          localStorage.removeItem(
            'authToken',
          )

          localStorage.removeItem(
            'username',
          )

          redirectTimerRef.current = null

          navigate('/login', {
            replace: true,
          })
        }, 1500)
    }

    window.addEventListener(
      'session-expired',
      handleSessionExpired,
    )

    const token =
      localStorage.getItem('authToken')

    if (!token) {
      navigate('/login', {
        replace: true,
      })

      return () => {
        window.removeEventListener(
          'session-expired',
          handleSessionExpired,
        )

        clearExpirationTimer()
        clearRedirectTimer()

        sessionRedirectStartedRef.current =
          false
      }
    }

    const expirationTime =
      getTokenExpirationTime(token)

    if (expirationTime === null) {
      handleSessionExpired()
    } else {
      const remainingTime =
        expirationTime - Date.now()

      if (remainingTime <= 0) {
        handleSessionExpired()
      } else {
        expirationTimerRef.current =
          window.setTimeout(
            handleSessionExpired,
            remainingTime,
          )
      }
    }

    return () => {
      window.removeEventListener(
        'session-expired',
        handleSessionExpired,
      )

      clearExpirationTimer()
      clearRedirectTimer()

      sessionRedirectStartedRef.current =
        false
    }
  }, [navigate])

  const handleLogout = () => {
    setMobileMenuOpen(false)

    localStorage.removeItem('authToken')
    localStorage.removeItem('username')

    navigate('/login', {
      replace: true,
    })
  }

  const handleMobileMenuOpen = () => {
    setMobileMenuOpen(true)
  }

  const handleMobileMenuClose = () => {
    setMobileMenuOpen(false)
  }

  const handleSidebarLinkClick = () => {
    setMobileMenuOpen(false)
  }

  const getLinkClass = ({
    isActive,
  }) => {
    if (isActive) {
      return [
        'sidebar-link',
        'sidebar-link-active',
      ].join(' ')
    }

    return 'sidebar-link'
  }

  return (
    <div className="portal-layout">
      <aside
        id="portal-sidebar"
        className={[
          'sidebar',
          mobileMenuOpen
            ? 'sidebar-open'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="Ana menü"
      >
        <div className="sidebar-brand">
          <span className="brand-icon">
            F
          </span>

          <div className="brand-text">
            <strong>
              Fatura Portalı
            </strong>

            <small>
              Yönetim Sistemi
            </small>
          </div>

          <button
            className="sidebar-close-button"
            type="button"
            aria-label="Menüyü kapat"
            onClick={handleMobileMenuClose}
          >
            ×
          </button>
        </div>

        <nav className="sidebar-navigation">
          <NavLink
            to="/dashboard"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
          >
            Ana Sayfa
          </NavLink>

          <p className="sidebar-section-title">
            Müşteriler
          </p>

          <NavLink
            to="/customers"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
            end
          >
            Müşteri Listesi
          </NavLink>

          <NavLink
            to="/customers/new"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
          >
            Yeni Müşteri
          </NavLink>

          <p className="sidebar-section-title">
            Faturalar
          </p>

          <NavLink
            to="/invoices/new"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
          >
            Fatura Oluştur
          </NavLink>

          <NavLink
            to="/invoices/drafts"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
          >
            Taslak Faturalar
          </NavLink>

          <NavLink
            to="/invoices"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
            end
          >
            Tüm Faturalar
          </NavLink>

          <NavLink
            to="/invoices/cancelled"
            className={getLinkClass}
            onClick={handleSidebarLinkClick}
          >
            İptal Edilenler
          </NavLink>
        </nav>

        <button
          className="logout-button"
          type="button"
          onClick={handleLogout}
        >
          Çıkış Yap
        </button>
      </aside>

      {mobileMenuOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Menüyü kapat"
          onClick={handleMobileMenuClose}
        />
      )}

      <div className="portal-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              type="button"
              aria-label="Menüyü aç"
              aria-controls="portal-sidebar"
              aria-expanded={mobileMenuOpen}
              onClick={handleMobileMenuOpen}
            >
              <span aria-hidden="true">
                ☰
              </span>
            </button>

            <strong>
              Fatura Yönetim Portalı
            </strong>
          </div>

          <div className="user-area">
            <span className="user-avatar">
              {username
                .charAt(0)
                .toLocaleUpperCase(
                  'tr-TR',
                )}
            </span>

            <div className="user-details">
              <strong>
                {username}
              </strong>

              <small>
                Kullanıcı
              </small>
            </div>
          </div>
        </header>

        <main className="portal-page-content">
          <Outlet />
        </main>
      </div>

      {sessionExpired && (
        <div
          className="session-expired-overlay"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="session-expired-title"
        >
          <div className="session-expired-modal">
            <span
              className="session-expired-icon"
              aria-hidden="true"
            >
              !
            </span>

            <h2 id="session-expired-title">
              Oturumunuz sonlandırıldı
            </h2>

            <p>
              Oturum süreniz doldu. Lütfen
              tekrar giriş yapın.
            </p>

            <small>
              Giriş sayfasına
              yönlendiriliyorsunuz...
            </small>
          </div>
        </div>
      )}
    </div>
  )
}

export default PortalLayout