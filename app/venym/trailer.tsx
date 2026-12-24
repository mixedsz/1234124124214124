'use client';

import { useRef, useState } from 'react';

/** The video is only downloaded when somebody wants to see it. */
export function Trailer() {
  const [on, setOn] = useState(false), box = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="v-button v-second v-play" onClick={() => { setOn(true); box.current?.showModal(); }}><span aria-hidden="true">▶</span> Watch the trailer</button>
    <dialog ref={box} className="v-film" aria-label="Venym trailer" onClose={() => setOn(false)} onClick={e => { if (e.target === e.currentTarget) box.current?.close(); }}>
      {on && <video src="/venym/trailer.mp4" poster="/venym/trailer.webp" controls autoPlay playsInline />}
      <button type="button" onClick={() => box.current?.close()}>Close</button>
    </dialog>
  </>;
}
