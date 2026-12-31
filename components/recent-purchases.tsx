'use client';

import { useState, useEffect, useCallback } from 'react';

interface Buyer {
  username: string;
  packageName: string;
  avatarUrl: string | null;
}

const AVATAR_COLORS = [
  'bg-blue-600', 'bg-purple-600', 'bg-green-600', 'bg-rose-600',
  'bg-orange-500', 'bg-indigo-600', 'bg-teal-600', 'bg-pink-600',
];
function avatarBg(s: string) {
  const h = [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function RecentPurchases() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadAvatars = useCallback(async (list: { username: string; packageName: string }[]) => {
    const CONCURRENCY = 3;
    let i = 0;
    async function next() {
      if (i >= list.length) return;
      const { username } = list[i++];
      await fetch(`/api/fivem-avatar?username=${encodeURIComponent(username)}`)
        .then(r => r.json())
        .then(({ url }) => {
          if (url) setBuyers(prev => prev.map(b => b.username === username ? { ...b, avatarUrl: url } : b));
        })
        .catch(() => {})
        .finally(() => next());
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, list.length) }, next));
  }, []);

  const load = useCallback(async () => {
    try {
      const list: { username: string; packageName: string }[] = await fetch('/api/recent-purchases').then(r => r.json());
      setBuyers(list.map(({ username, packageName }) => ({ username, packageName, avatarUrl: null })));
      setLoaded(true);
      loadAvatars(list);
    } catch {
      setLoaded(true);
    }
  }, [loadAvatars]);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (!document.hidden) load();
    }, 120_000);
    return () => clearInterval(id);
  }, [load]);

  if (loaded && buyers.length === 0) return null;

  const row = buyers.map((b, i) => (
    <div key={i} className="buyer" translate="no">
      <span className={`face ${avatarBg(b.username)}`}>
        {b.username.charAt(0).toUpperCase()}
        {b.avatarUrl && <img src={b.avatarUrl} alt="" width={44} height={44} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = 'none'; }} />}
      </span>
      <span><b>{b.username}</b>{b.packageName && <span className="mut" style={{ display: 'block', fontSize: 14, maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.packageName}</span>}</span>
    </div>
  ));
  return (
    <section style={{ paddingTop: 44, minHeight: 150 }}>
      <div className="in row apart"><b style={{ fontSize: 20 }}>Recent Purchases</b><span className="live">Live</span></div>
      <div className="strip"><div style={buyers.length < 8 ? { animation: 'none', margin: 'auto' } : undefined}>{row}{buyers.length >= 8 && <div aria-hidden="true" style={{ display: 'contents' }}>{row}</div>}</div></div>
    </section>
  );
}
