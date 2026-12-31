'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Play, Volume2, X } from 'lucide-react';
import { videoPicture } from '@/lib/youtube-image';

interface Player { playVideo(): void; mute(): void; unMute(): void; setVolume(n: number): void; getPlayerState(): number; destroy(): void }
type YouTube = { Player: new (el: HTMLElement, o: object) => Player };
let loading: Promise<YouTube> | undefined;
/** YouTube's own player script */
const youtube = () => loading ??= new Promise((resolve, reject) => {
  const w = window as unknown as { YT?: YouTube; onYouTubeIframeAPIReady?: () => void };
  if (w.YT?.Player) return resolve(w.YT);
  w.onYouTubeIframeAPIReady = () => resolve(w.YT!);
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  tag.onerror = () => { loading = undefined; reject(new Error('blocked')); };
  document.head.append(tag);
});

/**
 * Phones ignore YouTube's normal autoplay, so people had to press play twice. Here the page itself tells the
 * player to start. If the phone only allows silent videos, it starts silent with a button for the sound.
 */
function PhonePlayer({ id, title }: { id: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const [silent, setSilent] = useState(false);
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    let gone = false, timer: ReturnType<typeof setTimeout>;
    const slow = setTimeout(() => { if (!player.current) setPlain(true); }, 6000);
    youtube().then(YT => {
      if (gone || !box.current) return;
      const spot = document.createElement('div');
      box.current.append(spot);
      new YT.Player(spot, {
        videoId: id, width: '100%', height: '100%', playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
        events: { onReady: (e: { target: Player }) => {
          const p = player.current = e.target;
          p.playVideo();
          timer = setTimeout(() => { if (![1, 3].includes(p.getPlayerState())) { p.mute(); p.playVideo(); setSilent(true); } }, 1300);
        } },
      });
    }).catch(() => setPlain(true));
    return () => { gone = true; clearTimeout(timer); clearTimeout(slow); player.current?.destroy(); player.current = null; };
  }, [id]);
  if (plain) return <Frame id={id} title={title} />;
  return (
    <div className="relative">
      <div ref={box} className="tv" />
      {silent && <button type="button" className="btn white" style={{ position: 'absolute', left: 12, top: 12 }} onClick={() => { player.current?.unMute(); player.current?.setVolume(100); player.current?.playVideo(); setSilent(false); }}><Volume2 className="w-5 h-5" />Turn on sound</button>}
    </div>
  );
}

const Frame = ({ id, title }: { id: string; title: string }) => <iframe src={`https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0`} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />;

/** The newest YouTube upload, or the one picked in the admin panel. Plays in a window on top of the page. */
export function LatestVideo() {
  const [video, setVideo] = useState<{ videoId: string; title: string } | null>(null);
  const [none, setNone] = useState(false);
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(false);
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    fetch('/api/latest-video').then(r => r.json()).then(d => (d?.videoId ? setVideo(d) : setNone(true))).catch(() => setNone(true));
  }, []);
  // Phones: get YouTube's player ready before the tap, so the video can start right in it
  useEffect(() => {
    if (!video || !window.matchMedia('(pointer: coarse)').matches) return;
    setPhone(true);
    const timer = setTimeout(() => { youtube().catch(() => {}); }, 1500);
    return () => clearTimeout(timer);
  }, [video]);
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
          {phone ? <PhonePlayer id={video.videoId} title={video.title} /> : <Frame id={video.videoId} title={video.title} />}
          <div className="row apart" style={{ padding: '14px 18px' }}>
            <b className="line-clamp-1" translate="no">{video.title}</b>
            <span className="row"><Link href="/scripts" className="btn blue">Browse Scripts</Link><button type="button" className="btn ghost" style={{ padding: '0 13px' }} aria-label="Close" onClick={() => box.current?.close()}><X className="w-5 h-5" /></button></span>
          </div>
        </dialog>
      )}
    </>
  );
}
