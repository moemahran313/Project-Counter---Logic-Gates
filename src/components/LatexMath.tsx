import React, { useLayoutEffect, useRef } from 'react';
import katex from 'katex';

interface LatexMathProps {
  math: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Vector-sharp KaTeX math renderer with strict LTR isolation so subscripts,
 * fractions, and Boolean overbars render cleanly inside English and Arabic RTL prose.
 */
export const LatexMath: React.FC<LatexMathProps> = ({
  math,
  displayMode = false,
  className = '',
}) => {
  const hostRef = useRef<HTMLSpanElement | HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    katex.render(math, el, {
      displayMode,
      throwOnError: false,
      strict: false,
      output: 'html',
    });
  }, [math, displayMode]);

  if (displayMode) {
    return (
      <div
        ref={(node) => {
          hostRef.current = node;
        }}
        dir="ltr"
        className={`katex-ltr katex-display-wrap max-w-full min-w-0 overflow-x-auto text-slate-900 dark:text-slate-100 print-ink ${className}`}
      />
    );
  }

  return (
    <span
      ref={(node) => {
        hostRef.current = node;
      }}
      dir="ltr"
      className={`katex-ltr inline-block align-middle text-slate-900 dark:text-slate-100 print-ink ${className}`}
    />
  );
};
