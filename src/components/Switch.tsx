import { useId } from 'react';

export function SwitchRow({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="set-row" onClick={() => onChange(!on)}>
      <div>
        <div id={id} className="set-label">{label}</div>
        {hint && <div className="set-hint">{hint}</div>}
      </div>
      <button
        role="switch" aria-checked={on} aria-labelledby={id} className="switch"
        onClick={(e) => { e.stopPropagation(); onChange(!on); }}
      ><i /></button>
    </div>
  );
}
