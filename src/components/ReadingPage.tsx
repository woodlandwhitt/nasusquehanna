import type { ReactNode } from 'react';
import { AArrowDown, AArrowUp } from 'lucide-react';
import { updateSettings, useStore } from '../lib/store';

export function ReadingPage({ date, tools, children }: { date: string; tools?: ReactNode; children: ReactNode }) {
  const size = useStore().settings.textSize;
  return (
    <article className={`page size-${size}`}>
      <div className="page-top">
        <p className="page-date">{date}</p>
        {tools}
        <button className="icon-btn" aria-label="Smaller text" disabled={size <= 0} onClick={() => void updateSettings({ textSize: size - 1 })}><AArrowDown size={24} aria-hidden /></button>
        <button className="icon-btn" aria-label="Bigger text" disabled={size >= 3} onClick={() => void updateSettings({ textSize: size + 1 })}><AArrowUp size={24} aria-hidden /></button>
      </div>
      {children}
    </article>
  );
}
