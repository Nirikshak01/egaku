import React from 'react';

export type EgakuMarkVariant = 1 | 2 | 3;

export const EgakuMark: React.FC<{
  size?: number;
  variant?: EgakuMarkVariant;
  className?: string;
  title?: string;
}> = ({ size = 20, variant = 1, className, title }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-logo-variant={variant}
    >
      {variant === 1 ? (
        <>
          <path
            d="M26 14.5V25.5C26 26.0523 25.5523 26.5 25 26.5H7C6.44772 26.5 6 26.0523 6 25.5V6.5C6 5.94772 6.44772 5.5 7 5.5H20"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M10.3 21.5C11.6 17.2 14.4 14.3 17.8 12.1C21.1 10 24.3 7.3 28.5 3.2C27.4 7.6 25.2 11.2 21.9 14C18.8 16.7 15 19 10.3 21.5Z"
            fill="currentColor"
          />
        </>
      ) : null}
      {variant === 2 ? (
        <>
          <path
            d="M26 15V24C26 25.1046 25.1046 26 24 26H8C6.89543 26 6 25.1046 6 24V8C6 6.89543 6.89543 6 8 6H19"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M10.5 22C16 19.5 20.5 15 23 9.5C24.4 6.5 25.8 4.2 27.5 2.5C25.6 9 21 15 14 19.5C12.8 20.3 11.6 21.1 10.5 22Z"
            fill="currentColor"
          />
        </>
      ) : null}
      {variant === 3 ? (
        <>
          <path
            d="M17 25H7C6.44772 25 6 24.5523 6 24V8"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M9 21C13 15.5 18.5 10.5 28 4.5C24.5 13 19 19 11.5 22.5C10.6 22.9 9.7 22.5 9 21Z"
            fill="currentColor"
          />
          <path
            d="M21 6H25.5V10.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : null}
    </svg>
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
  size = 20,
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
