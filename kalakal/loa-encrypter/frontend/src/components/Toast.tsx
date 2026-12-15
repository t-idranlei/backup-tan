import { useRef,  useEffect, useCallback } from 'react';

export default function Toast(message: string, onClose: () => void, isOpen: boolean, duration: number = 3000) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const handleClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    
    onClose();
  }, [onClose]);

  useEffect(function handleDialog() {
    const dialog = dialogRef.current;
    if (!dialog) { return; }

    if (message) {
      dialog.show();

      const timer = setTimeout(() => {
        handleClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [message, duration, handleClose]);

  if (!isOpen) { return null; }

  return (
    <dialog ref={dialogRef}>
      <div>
        <span> {message} </span>
        <button onClick={handleClose}>
          &times;
        </button>
      </div>
    </dialog>
  )
}