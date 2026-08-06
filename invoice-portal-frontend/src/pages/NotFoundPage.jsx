import { Link } from 'react-router'
import './NotFoundPage.css'

function NotFoundPage() {
  const isAuthenticated = Boolean(
    localStorage.getItem('authToken'),
  )

  const returnPath = isAuthenticated
    ? '/dashboard'
    : '/login'

  const returnButtonText = isAuthenticated
    ? 'Ana Sayfaya Dön'
    : 'Giriş Sayfasına Dön'

  return (
    <main className="not-found-page">
      <section className="not-found-card">
        <div
          className="not-found-number"
          aria-hidden="true"
        >
          404
        </div>

        <div className="not-found-icon">
          <span aria-hidden="true">?</span>
        </div>

        <p className="not-found-label">
          Sayfa bulunamadı
        </p>

        <h1>
          Aradığınız sayfaya ulaşamadık
        </h1>

        <p className="not-found-description">
          Açmaya çalıştığınız sayfa kaldırılmış,
          taşınmış veya adresi yanlış yazılmış
          olabilir.
        </p>

        <Link
          className="not-found-return-button"
          to={returnPath}
          replace
        >
          {returnButtonText}
        </Link>
      </section>
    </main>
  )
}

export default NotFoundPage