'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Play, X } from 'lucide-react';
import { videoPicture } from '@/lib/youtube-image';

/** The newest YouTube upload, or the one picked in the admin panel. Plays in a window on top of the page. */
export function LatestVideo() {
  const [video, setVideo] = useState<{ videoId: string; title: string } | null>(null);
  const [none, setNone] = useState(false);
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    fetch('/api/latest-video').then(r => r.json()).then(d => (d?.videoId ? setVideo(d) : setNone(true))).catch(() => setNone(true));
  }, []);
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);

  if (none) return <a className="btn ghost" style={{ marginTop: 34 }} href="https://www.youtube.com/@flakedevelopment/videos" target="_blank" rel="noopener noreferrer"><Play className="w-4 h-4" fill="currentColor" />Watch our showcases</a>;
  return (
    <>
      <button type="button" className="watch" disabled={!video} onClick={() => setOpen(true)} aria-label={video ? `Play ${video.title}` : 'Loading the newest showcase'}>
        <span className="screen">
          {video && <img src={videoPicture(video.videoId, small ? 'hqdefault' : 'maxresdefault')} alt="" onError={() => setSmall(true)} onLoad={e => { if (e.currentTarget.naturalWidth <= 120) setSmall(true); }} />}
          <span className="tube"><Play fill="currentColor" strokeWidth={0} /></span>
        </span>
        <span className="about">
          <span className="tube"><Play fill="currentColor" strokeWidth={0} /></span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <span style={{ display: 'block', color: '#ff8793', fontWeight: 600, fontSize: 14, lineHeight: 1.3 }}>Newest showcase on YouTube</span>
            <b className="truncate block" translate="no" style={{ fontSize: 17 }}>{video?.title.replace(/^\[fivem\]\s*/i, '') ?? '\u00a0'}</b>
          </span>
        </span>
      </button>
      {video && open && (
        <dialog ref={box} aria-label={video.title} onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <iframe src={`https://www.youtube.com/embed/${video.videoId}?autoplay=1&rel=0`} title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          <div className="row apart" style={{ padding: '14px 18px' }}>
            <b className="line-clamp-1" translate="no">{video.title}</b>
            <span className="row"><Link href="/scripts" className="btn blue">Browse Scripts</Link><button type="button" className="btn ghost" style={{ padding: '0 13px' }} aria-label="Close" onClick={() => box.current?.close()}><X className="w-5 h-5" /></button></span>
          </div>
        </dialog>
      )}
    </>
  );
}
