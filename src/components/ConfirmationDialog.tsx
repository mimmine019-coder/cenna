export function ConfirmationDialog({ open, title, onConfirm, onCancel }: { open: boolean; title: string; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={(event) => event.stopPropagation()}>
        <h3 id="dialog-title">{title}</h3>
        <p>Thao tác này không thể hoàn tác.</p>
        <div>
          <button type="button" className="ghost-button" onClick={onCancel}>Hủy</button>
          <button type="button" className="danger-button" onClick={onConfirm}>Xác nhận</button>
        </div>
      </div>
    </div>
  )
}
