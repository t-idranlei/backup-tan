import { useId, useState } from 'react';
import { FileText, Upload } from 'lucide-react';

interface FileDropProps {
  label: string;
  /** Allowed extensions, lowercase with the dot, e.g. ['.pdf', '.docx'] */
  extensions: string[];
  maxBytes: number;
  /** Shown under the prompt, e.g. "PDF or Word, up to 10 MB" */
  hint: string;
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Click-or-drop file picker. The real <input type="file"> stays inside the
 * label (visually hidden), so keyboard, screen readers and the native picker
 * all keep working, and the label shows the focus ring via :focus-within.
 */
export function FileDrop({ label, extensions, maxBytes, hint, file, onChange, disabled }: FileDropProps) {
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = (picked: File | undefined) => {
    if (!picked) return;
    const dot = picked.name.lastIndexOf('.');
    const ext = dot >= 0 ? picked.name.slice(dot).toLowerCase() : '';
    if (!extensions.includes(ext)) {
      setError(`"${picked.name}" isn't an allowed file type. Use ${extensions.join(', ')}.`);
      return;
    }
    if (picked.size > maxBytes) {
      setError(`"${picked.name}" is ${formatSize(picked.size)}. The limit is ${formatSize(maxBytes)}.`);
      return;
    }
    setError(null);
    onChange(picked);
  };

  return (
    <div className="form-group">
      <span className="form-label" id={`${id}-label`}>
        {label}
      </span>

      {file ? (
        <div className="file-drop-selected">
          <FileText size={20} className="file-drop-icon" aria-hidden="true" />
          <div className="file-drop-info">
            <span className="file-drop-name">{file.name}</span>
            <span className="file-drop-meta">{formatSize(file.size)}</span>
          </div>
          <button
            type="button"
            className="btn-outline btn-xs"
            onClick={() => onChange(null)}
            disabled={disabled}
            aria-label={`Remove ${file.name}`}
          >
            Remove
          </button>
        </div>
      ) : (
        <label
          className={`file-drop${dragging ? ' is-dragging' : ''}${disabled ? ' is-disabled' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!disabled) accept(e.dataTransfer.files[0]);
          }}
        >
          <input
            type="file"
            className="visually-hidden"
            accept={extensions.join(',')}
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-hint`}
            disabled={disabled}
            onChange={(e) => accept(e.target.files?.[0])}
          />
          <Upload size={20} className="file-drop-icon" aria-hidden="true" />
          <span className="file-drop-prompt">
            <strong>Choose a file</strong> or drag it here
          </span>
          <span className="file-drop-meta" id={`${id}-hint`}>
            {hint}
          </span>
        </label>
      )}

      {error && (
        <div className="error-msg" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
