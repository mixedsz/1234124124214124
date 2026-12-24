import { Foot, Top } from '../frame';
import { DocsMenu } from './menu';
import { MENU } from './content';
import './docs.css';

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <><Top wide /><div className="v-wrap v-wide g"><DocsMenu menu={MENU} />{children}</div><Foot wide /></>;
}
