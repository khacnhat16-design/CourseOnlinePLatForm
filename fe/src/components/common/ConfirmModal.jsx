export default function ConfirmModal({
  isOpen,
  title = 'Xác nhận hành động',
  message,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy bỏ',
  isDanger = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-navy/40 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="bg-surface rounded-2xl border border-border shadow-xl max-w-md w-full p-6 flex flex-col gap-4 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isDanger
                ? 'bg-error-container text-error-text'
                : 'bg-primary-container text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">
              {isDanger ? 'warning' : 'help'}
            </span>
          </div>
          <div className="flex-1">
            <h3 className="font-headline text-headline-sm text-navy font-bold leading-tight">
              {title}
            </h3>
            <p className="text-body-md text-secondary-text leading-relaxed mt-2">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-border bg-surface text-secondary-text hover:bg-surface-subtle hover:text-navy text-body-md font-semibold cursor-pointer transition-colors"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-body-md font-semibold cursor-pointer transition-colors shadow-xs ${
              isDanger
                ? 'bg-error text-on-error hover:bg-error/90'
                : 'bg-primary text-on-primary hover:bg-primary-hover'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
