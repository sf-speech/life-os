const TONE_CLASSES = {
  neutral: 'bg-subtle text-muted border-line',
  matcha: 'bg-matcha/12 text-matcha border-matcha/25',
  sage: 'bg-sage/12 text-sage border-sage/25',
  terracotta: 'bg-terracotta/12 text-terracotta border-terracotta/25',
  mist: 'bg-mist/12 text-mist border-mist/25',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight whitespace-nowrap',
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
