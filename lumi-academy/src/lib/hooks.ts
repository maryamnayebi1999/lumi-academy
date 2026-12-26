import { useEffect, useState } from 'react';
import { pref } from './util';

export function useHash() {
  const [h, setH] = useState(location.hash.replace(/^#\/?/, ''));
  useEffect(() => { const f = () => setH(location.hash.replace(/^#\/?/, '')); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return h;
}
export const go = (path: string) => { location.hash = '/' + path; };

export function usePref(key: string, def: string): [string, (v: string) => void] {
  const [v, setV] = useState(pref.get(key, def));
  useEffect(() => { const f = () => setV(pref.get(key, def)); window.addEventListener('lumi-pref', f); return () => window.removeEventListener('lumi-pref', f); }, [key, def]);
  return [v, (x) => pref.set(key, x)];
}

export function useReducedMotion() {
  const [mode] = usePref('motion', 'auto');
  const [sys, setSys] = useState(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { const m = window.matchMedia('(prefers-reduced-motion: reduce)'); const f = () => setSys(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return mode === 'on' ? true : mode === 'off' ? false : sys;
}

export function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
