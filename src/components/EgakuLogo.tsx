import React from 'react';

export type EgakuMarkVariant = 1 | 2 | 3;

export const EgakuMark: React.FC<{
  size?: number;
  variant?: EgakuMarkVariant;
  className?: string;
  title?: string;
}> = ({ size = 26, variant = 1, className, title }) => {
  return (
    <img
      src="/favicon.svg"
      width={size}
      height={size}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      draggable={false}
      data-logo-variant={variant}
      className={`block shrink-0 object-contain select-none ${className ?? ''}`}
      style={{ width: size, height: size }}
    />
  );
};

export const EgakuWordmark: React.FC<{ className?: string }> = ({ className }) => (
  <span
    className={className}
    style={{ letterSpacing: '-0.025em' }}
  >
    egaku
  </span>
);

export const EgakuLogo: React.FC<{
  size?: number;
  variant?: EgakuMarkVariant;
  className?: string;
  wordmarkClassName?: string;
  showWordmark?: boolean;
}> = ({
  size = 26,
  variant = 1,
  className,
  wordmarkClassName,
  showWordmark = true,
}) => (
  <span className={`inline-flex items-center gap-2 ${className ?? ''}`}>
    <EgakuMark size={size} variant={variant} />
    {showWordmark ? (
      <EgakuWordmark
        className={
          wordmarkClassName ??
          'font-semibold text-[17px] leading-none tracking-tight'
        }
      />
    ) : null}
  </span>
);
