export interface AIDockRequest {
  prompt?: string;
  context?: string;
  contextTitle?: string;
  system?: string;
  useWebSearch?: boolean;
  autoSend?: boolean;
}

const EVENT_NAME = 'lumi-ai-dock';
const XP_EVENT = 'lumi-xp-change';

export function openAIDock(req: AIDockRequest = {}) {
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: req }));
}

export function onAIDockOpen(cb: (req: AIDockRequest) => void) {
  const handler = (e: Event) => cb((e as CustomEvent<AIDockRequest>).detail || {});
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

export function getXP(): number {
  try {
    return Math.max(0, Number(localStorage.getItem('lumi.xp') || '0') || 0);
  } catch {
    return 0;
  }
}

export function setXP(val: number): number {
  const next = Math.max(0, Math.round(val));
  try {
    localStorage.setItem('lumi.xp', String(next));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(XP_EVENT, { detail: next }));
  return next;
}

export function addXP(delta: number): number {
  const next = Math.max(0, getXP() + Math.round(delta));
  try {
    localStorage.setItem('lumi.xp', String(next));
    localStorage.setItem('lumi.accountDirtyAt.v1', new Date().toISOString());
    const prevDelta = Number(localStorage.getItem('lumi.offlineXpDelta.v1') || '0') || 0;
    localStorage.setItem('lumi.offlineXpDelta.v1', String(Math.max(0, prevDelta + Math.round(delta))));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(XP_EVENT, { detail: next }));
  window.dispatchEvent(new Event('lumi-sync-needed'));
  return next;
}

export function onXPChange(cb: (xp: number) => void) {
  const handler = (e: Event) => cb((e as CustomEvent<number>).detail ?? getXP());
  window.addEventListener(XP_EVENT, handler);
  return () => window.removeEventListener(XP_EVENT, handler);
}
