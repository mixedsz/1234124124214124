'use client';

import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';

interface Review {
  id: string;
  text: string;
  author: string;
  avatar_url?: string;
  created_at?: string;
}

const AVATAR_COLORS = ['bg-blue-600','bg-purple-600','bg-green-600','bg-rose-600','bg-orange-500','bg-indigo-600','bg-teal-600','bg-pink-600'];
function avatarBg(str: string) {
  const hash = [...str].reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
function fmtDate(s: string) {
  const d = new Date(s);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}
/** Our own lookup first, then the link saved with the review. The letter behind it shows when neither loads. */
function Picture({ review }: { review: Review }) {
  const sources = [`/api/review-avatar?r=${encodeURIComponent(review.id)}`, review.avatar_url].filter((s): s is string => !!s);
  const [at, setAt] = useState(0);
  const img = useRef<HTMLImageElement>(null);
  // A picture can fail before the page is ready to notice
  useEffect(() => { if (img.current?.complete && img.current.naturalWidth === 0) setAt(n => n + 1); }, []);
  if (at >= sources.length) return null;
  return <img key={at} ref={img} src={sources[at]} alt="" width={44} height={44} referrerPolicy="no-referrer" onError={() => setAt(n => n + 1)} />;
}

const PAGE_SIZE = 6;

export function ReviewsPaginated({ reviews }: { reviews: Review[] }) {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(reviews.length / PAGE_SIZE);
  const pageReviews = reviews.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <>
      <div className="three">
        {pageReviews.map((review, i) => {
          const name = review.author.replace(/^@/, '');
          return (
            <div key={review.id} className="box rev">
              <div className="row">
                <span className={`face ${avatarBg(name)}`} style={{ borderRadius: 22 }}>{name.charAt(0).toUpperCase()}<Picture review={review} /></span>
                <span style={{ minWidth: 0 }}>
                  <b className="block truncate" translate="no">{name}</b>
                  <span className="flex gap-0.5 mt-0.5" role="img" aria-label="5 stars">{[1, 2, 3, 4, 5].map(s => <Star key={s} className="w-4 h-4 fill-[#ffc53d] text-[#ffc53d]" />)}</span>
                </span>
              </div>
              <p className="line-clamp-5">{review.text.replace(/\s*<(?:@[!&]?|#)\d+>/g, '')}</p>
              <div className="row apart" style={{ marginTop: 'auto', fontSize: 14 }}><span className="mut">{review.created_at ? fmtDate(review.created_at) : ''}</span><b style={{ color: '#4ade80' }}>Verified purchase</b></div>
            </div>
          );
        })}
      </div>
      {totalPages > 1 && <div className="dots">{Array.from({ length: totalPages }, (_, i) => <button key={i} type="button" onClick={() => setPage(i)} aria-current={i === page} aria-label={`Page ${i + 1}`}><i /></button>)}</div>}
    </>
  );
}
