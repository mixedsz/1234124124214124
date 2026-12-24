'use client';

import { useEffect, useState } from 'react';

const TEXT: Record<string, string> = {
  expired: 'That login took too long or was opened twice. Try again.',
  cancelled: 'The login was cancelled in Discord.',
  failed: 'Discord did not answer. Try again in a minute.',
};

/** The panel sends people back here when a login went wrong. */
export function LoginProblem() {
  const [text, setText] = useState('');
  useEffect(() => { setText(TEXT[new URLSearchParams(window.location.search).get('problem') ?? ''] ?? ''); }, []);
  return text ? <p className="v-problem" role="alert">{text}</p> : null;
}
