export const BLUE = '#2F5CFF', SKY = '#7FA0FF', AQUA = '#4DE3C1', GOLD = '#FFD23F', ROSE = '#FF7AD9', INK = '#0D1012', LINE = '#2B3136', OFF = '#262C30', WHITE = '#F1F4F3', ALERT = '#FF8A70', MUTE = '#A9B3B8', CARD = '#161A1D', EDGE = '#6B757B';
export const TONE = { gold: [GOLD, INK], aqua: [AQUA, INK], blue: [BLUE, '#FFFFFF'], rose: [ROSE, INK], white: [WHITE, INK], alert: [ALERT, INK] };
export const LOOK = { class: [BLUE, '#FFFFFF'], study: [AQUA, INK], exam: [WHITE, INK], event: ['#3A4248', WHITE], bill: [GOLD, INK], income: [GOLD, INK], task: ['#1E2327', WHITE], gym: [ROSE, INK] };
export const RING = 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', TICK = RING + 'M8 12.300l2.800 2.800L16 9.500', CHEV = 'M10 6l6 6-6 6', UP = 'M6 15l6-6 6 6', DOWN = 'M6 9l6 6 6-6';
export const on = (v) => ({ bg: v ? WHITE : OFF, fg: v ? INK : WHITE, on: !!v });
export const box = (v, c) => ({ bg: v ? c : 'transparent', bd: v ? c : EDGE, on: !!v });
export const pick = (list, cur, set) => list.map(([v, t]) => ({ t, ...on(v === cur), tap: () => set(v) }));
export const vibe = (n) => { try { navigator.vibrate && navigator.vibrate(n || 8); } catch { /* iPhone não vibra por aqui */ } };
