'use client';

import { useEffect, useState } from 'react';

interface CfxData {
  hostname?: string;
  projectName?: string;
  clients?: number;
  sv_maxclients?: number;
  iconVersion?: number;
  vars?: { icon_url?: string; sv_projectName?: string };
}

interface Server {
  id: string;
  name: string;
  players: number;
  maxPlayers: number;
  icons: string[];
}

function stripColors(s: string) {
  return s.replace(/\^[0-9]/g, '').replace(/[^\x20-\x7E]/g, '').trim();
}

function cleanName(name: string): string {
  return name.split('|')[0].trim() || name;
}

async function fetchServer(id: string): Promise<Server | null> {
  try {
    const r = await fetch(`https://frontend.cfx-services.net/api/servers/single/${id}`);
    if (!r.ok) return null;
    const j = await r.json();
    const d: CfxData = j?.Data ?? {};
    const iv = d.iconVersion;
    // FiveM now sends a link to the picture. The numbered addresses are the older way, still used by some servers.
    const icons = [d.vars?.icon_url, iv != null && `https://frontend.cfx-services.net/api/servers/icon/${id}/${iv}.png`, iv != null && `https://servers-live.fivem.net/servers/icon/${id}/${iv}.png`]
      .filter((u): u is string => typeof u === 'string' && u.startsWith('https://'));
    return {
      id,
      name: stripColors(d.projectName || d.hostname || d.vars?.sv_projectName || 'Unknown'),
      players: d.clients ?? 0,
      maxPlayers: d.sv_maxclients ?? 0,
      icons,
    };
  } catch { return null; }
}

/** The server's own picture. Tries the next address when one doesn't load; the letters stay when none does. */
function Icon({ urls }: { urls: string[] }) {
  const [at, setAt] = useState(0);
  return urls[at] ? <img key={at} src={urls[at]} alt="" referrerPolicy="no-referrer" onError={() => setAt(at + 1)} /> : null;
}

export function FeaturedServers({ ids }: { ids: string[] }) {
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all(ids.map(fetchServer))
      .then(results => {
        const live = results.filter((s): s is Server => s !== null);
        setServers(live);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [ids]);

  if (!loading && servers.length === 0) return null;

  return (
    <section className="part" style={{ paddingTop: 0 }}>
      <div className="in">
        <h2 style={{ fontSize: 'clamp(26px,3vw,36px)' }}>Used by top FiveM servers</h2>
        <p className="mut" style={{ fontSize: 17, marginTop: 10 }}>Some of the biggest names in the FiveM community are running our scripts.</p>
        <div className="three">
          {loading ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="box animate-pulse" style={{ height: 96 }} />) : servers.map(s => {
            const name = cleanName(s.name);
            return (
              <a key={s.id} href={`https://cfx.re/join/${s.id}`} target="_blank" rel="noopener noreferrer" className="box srv">
                <span className="face" style={{ width: 56, height: 56, background: 'var(--blue)' }}>{name.slice(0, 2).toUpperCase()}<Icon urls={s.icons} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row apart"><b className="truncate" translate="no">{name}</b><span className="live">Live</span></div>
                  <div className="fill"><i style={{ width: `${Math.min(100, (s.players / Math.max(1, s.maxPlayers)) * 100)}%` }} /></div>
                  <span className="mut" style={{ fontSize: 14 }}>{s.players.toLocaleString()} / {s.maxPlayers.toLocaleString()} players</span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
