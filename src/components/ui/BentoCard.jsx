export function BentoCard({
  children,
  className = '',
  onClick = null,
  interactive = false,
  noPad = false,
  as: Component = 'section',
}) {
  const clickable = Boolean(onClick) || interactive;
  return (
    <Component
      onClick={onClick || undefined}
      className={[
        'rounded-2xl bg-card border border-line shadow-card transition-all duration-200',
        noPad ? '' : 'bento-pad',
        clickable
          ? 'cursor-pointer hover:border-matcha/50 hover:shadow-float active:scale-[0.995]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </Component>
  );
}
