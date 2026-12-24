import type { ReactNode } from 'react';
import Link from 'next/link';
import PICTURES from './pictures.json';

export type Section = [title: string, body: ReactNode];
export type Doc = { slug: string; title: string; group: string; about: string; find?: string; intro: ReactNode; sections: Section[] };

export const Steps = ({ children }: { children: ReactNode }) => <ol className="g-steps">{children}</ol>;
export const Note = ({ children, stop }: { children: ReactNode; stop?: boolean }) => <div className={`g-note${stop ? ' g-stop' : ''}`}>{children}</div>;
export const Go = ({ to, children }: { to: string; children: ReactNode }) => <Link href={`/venym/docs/${to}`}>{children}</Link>;
/** A picture of the real panel, for the example server. */
export function Shot({ name, alt }: { name: keyof typeof PICTURES; alt: string }) { const [width, height] = PICTURES[name]; return <a className="g-shot" href={`/venym/pictures/${name}.webp`} target="_blank" rel="noreferrer"><img src={`/venym/pictures/${name}.webp`} alt={alt} width={width} height={height} loading="lazy" /></a>; }
export const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => <div className="g-table"><table><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, n) => <td key={n}>{c}</td>)}</tr>)}</tbody></table></div>;
/** Commands of one feature: command, what it does. */
export const Commands = ({ list }: { list: [string, ReactNode][] }) => <Table head={['Command', 'What it does']} rows={list.map(([c, t]) => [<code key="c">{c}</code>, t])} />;
/** Words the bot fills in. */
export const Fill = ({ list }: { list: [string, ReactNode][] }) => <Table head={['Write', 'It becomes']} rows={list.map(([c, t]) => [<code key="c">{c}</code>, t])} />;
