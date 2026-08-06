function Toast({ message, onClose }) {
  if (!message) {
    return null
  }

  return (
    <div className="toast-message" role="status">
      <span className="toast-icon">✓</span>

      <div className="toast-content">
        <strong>İşlem başarılı</strong>
        <p>{message}</p>
      </div>

      <button
        className="toast-close-button"
        type="button"
        onClick={onClose}
        aria-label="Bildirimi kapat"
      >
        ×
      </button>
    </div>
  )
}

export default Toast