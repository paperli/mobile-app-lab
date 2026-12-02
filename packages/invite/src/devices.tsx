// Device frames: an iPhone (390×844 points) and a MacBook screen (1280×800).
// Each renders its children at native size; the stage scales the whole frame.
import { useEffect, useState, type ReactNode } from 'react';

export const PHONE = { w: 390, h: 844, bezel: 12 };
export const MAC = { w: 1280, h: 800, bezel: 18, chin: 26, overhang: 30 };

export function useClock() {
  const fmt = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '');
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setT(fmt()), 15000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

export function IPhone({ children, dark = true, label, landscape = false }: { children: ReactNode; dark?: boolean; label: string; landscape?: boolean }) {
  const clock = useClock();
  return (
    <div className={`iphone ${landscape ? 'is-land' : ''}`} role="region" aria-label={label}>
      <div className={`iphone-screen ${dark ? 'is-dark' : 'is-light'}`}>
        {landscape && <span className="ios-island is-side" aria-hidden="true" />}
        <div className="ios-status" aria-hidden="true" hidden={landscape}>
          <span className="ios-time">{clock}</span>
          <span className="ios-island" />
          <span className="ios-icons">
            <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
            <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.5c2.3 0 4.4.9 6 2.4l1.1-1.2A10.2 10.2 0 0 0 8 .8 10.2 10.2 0 0 0 .9 3.7L2 4.9a8.5 8.5 0 0 1 6-2.4Zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.1-1.2A7 7 0 0 0 8 4.2a7 7 0 0 0-4.7 1.9l1.1 1.2c1-.9 2.2-1.4 3.6-1.4Zm0 3.3c-.6 0-1.1.2-1.5.6L8 11.4l1.5-1.6c-.4-.4-.9-.6-1.5-.6Z" /></svg>
            <span className="ios-batt"><i /></span>
          </span>
        </div>
        <div className="iphone-content">{children}</div>
        <div className="ios-home" aria-hidden="true" />
      </div>
    </div>
  );
}

export function MacBook({ children, label, app }: { children: ReactNode; label: string; app: string }) {
  const clock = useClock();
  const day = new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <div className="macbook" role="region" aria-label={label}>
      <div className="mac-screen">
        <div className="mac-menubar" aria-hidden="true">
          <svg className="mac-apple" width="13" height="16" viewBox="0 0 13 16"><path d="M10.8 8.5c0-2 1.6-2.9 1.7-3a3.7 3.7 0 0 0-2.9-1.6c-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7A3.9 3.9 0 0 0 .7 5.9c-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2s1.4-.6 2.6-.6c1.2 0 1.5.6 2.6.6 1 0 1.7-1 2.4-2a8 8 0 0 0 1-2.2 3.5 3.5 0 0 1-2-3.2ZM8.8 2.6A3.4 3.4 0 0 0 9.6 0a3.6 3.6 0 0 0-2.3 1.2 3.3 3.3 0 0 0-.8 2.4c.9.1 1.8-.4 2.3-1Z" /></svg>
          <b>{app}</b>
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
          <span>Window</span>
          <span>Help</span>
          <span className="mac-menubar-right">
            {day}&nbsp;&nbsp;{clock}
          </span>
        </div>
        <div className="mac-desktop">{children}</div>
      </div>
      <div className="mac-chin" aria-hidden="true" />
    </div>
  );
}
