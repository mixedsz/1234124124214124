'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** On top of the preview: what to do next, and the button for it. Lights up for a moment when the text changes. */
export function Bar({ children, act }: { children: ReactNode; act?: [label: string, press: () => void, off?: boolean] }) {
  const box = useRef<HTMLDivElement>(null), text = useRef<HTMLParagraphElement>(null), last = useRef<string | null>(null);
  useEffect(() => {
    const now = text.current?.textContent ?? '';
    if (last.current !== null && last.current !== now && !matchMedia('(prefers-reduced-motion: reduce)').matches) box.current?.animate([{ background: '#2f7a18' }, { background: '#17330f' }], { duration: 1100, easing: 'ease-out' });
    last.current = now;
  });
  return <div className="v-bar" ref={box}><p ref={text} role="status">{children}</p>{act && <button type="button" disabled={act[2]} onClick={act[1]}>{act[0]}</button>}</div>;
}
