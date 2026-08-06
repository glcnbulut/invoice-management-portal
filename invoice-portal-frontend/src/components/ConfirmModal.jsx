function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Onayla',
  cancelText = 'İptal',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) {
    return null
  }

  return (
    <div
      className="confirm-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onCancel()
        }
      }}
    >
      <div
        className="confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <div className="confirm-modal-icon">
          !
        </div>

        <h2 id="confirm-modal-title">
          {title}
        </h2>

        <p>{message}</p>

        <div className="confirm-modal-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>

          <button
            className="danger-button"
            type="button"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Siliniyor...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal