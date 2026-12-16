import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';

export function InlineEditable({
  value,
  onSave,
  placeholder = '點擊編輯...',
  className = '',
  inputClassName = '',
  showIcon = true,
  maxLength = 60,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(value || '');
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed !== (value || '').trim()) {
      onSave(trimmed);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            setDraft(value || '');
            setEditing(false);
          }
        }}
        className={[
          'rounded-lg border border-matcha/60 bg-card px-2 py-0.5 text-ink outline-none ring-2 ring-matcha/15',
          inputClassName,
        ].join(' ')}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      title="點擊即時編輯"
      className={[
        'group inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-left transition-colors hover:bg-subtle focus:outline-none focus:ring-2 focus:ring-matcha/30',
        className,
      ].join(' ')}
    >
      <span className={value ? 'text-ink' : 'text-muted italic'}>
        {value || placeholder}
      </span>
      {showIcon && (
        <Pencil
          size={12}
          strokeWidth={1.75}
          className="shrink-0 text-muted opacity-45 transition-opacity group-hover:opacity-100"
        />
      )}
    </button>
  );
}
