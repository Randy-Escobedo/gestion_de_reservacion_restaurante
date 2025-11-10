import { addMinutes, isWithinInterval } from 'date-fns';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function parseBusinessHours(env: string | undefined) {
  // Format examples:
  //  - mon-fri:12:00-22:00;sat-sun:10:00-23:00
  //  - mon-sun:00:00-23:59
  const config = (env && env.trim()) || 'mon-sun:00:00-23:59';
  const rules: Record<string, { start: string; end: string }> = {};
  for (const raw of config.split(';')) {
    const part = raw.trim();
    if (!part) continue;
    const [days, hours] = part.split(':');
    if (!days || !hours) continue;
    const [hStart, hEnd] = hours.split('-');
    if (!hStart || !hEnd) continue;
    const [from, to] = days.split('-');
    const startIdx = DAYS.indexOf((from as any) || '');
    const endIdx = DAYS.indexOf(((to || from) as any) || '');
    if (startIdx < 0 || endIdx < 0) continue;
    const span = startIdx <= endIdx
      ? DAYS.slice(startIdx, endIdx + 1)
      : [...DAYS.slice(startIdx), ...DAYS.slice(0, endIdx + 1)];
    for (const d of span) rules[d] = { start: hStart, end: hEnd } as any;
  }
  // Fallback: if nothing parsed, try to apply the hours to all days
  if (Object.keys(rules).length === 0) {
    const m = config.match(/(\d{2}:\d{2})-(\d{2}:\d{2})/);
    const start = m?.[1] ?? '00:00';
    const end = m?.[2] ?? '23:59';
    for (const d of DAYS) rules[d] = { start, end } as any;
  }
  return rules;
}

export function isWithinBusinessHours(start: Date | string, end: Date | string) {
  const rules = parseBusinessHours(process.env.BUSINESS_HOURS);
  const toHM = (t: string) => {
    const [hh, mm] = t.split(':');
    return { hh: Number(hh ?? 0), mm: Number(mm ?? 0) };
  };
  const mins = (h: number, m: number) => h * 60 + m;

  if (typeof start === 'string' && typeof end === 'string') {
    const [sd, st] = start.split('T');
    const [ed, et] = end.split('T');
    if (!sd || !st || !ed || !et) return false;
    // Use midday to avoid TZ edge cases when computing weekday
    const dayIdx = new Date(`${sd}T12:00:00`).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
    const r = rules[DAYS[dayIdx]];
    if (!r) return false;
    const sHM = toHM(st.slice(0,5));
    const eHM = toHM(et.slice(0,5));
    const bS = toHM(r.start);
    const bE = toHM(r.end);
    const sM = mins(sHM.hh, sHM.mm);
    const eM = mins(eHM.hh, eHM.mm);
    const bSM = mins(bS.hh, bS.mm);
    const bEM = mins(bE.hh, bE.mm);
    return sM >= bSM && eM <= bEM + 1; // permitir fin exacto
  }

  // Fallback para Date objects
  const sDate = start as Date;
  const eDate = end as Date;
  if (!(sDate instanceof Date) || isNaN(sDate.getTime())) return false;
  if (!(eDate instanceof Date) || isNaN(eDate.getTime())) return false;
  const day = DAYS[sDate.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6];
  const r = rules[day];
  if (!r || !r.start || !r.end) return false;
  const [sh, sm] = r.start.split(':').map((n) => Number(n ?? 0));
  const [eh, em] = r.end.split(':').map((n) => Number(n ?? 0));
  const s = new Date(sDate);
  s.setHours(sh || 0, sm || 0, 0, 0);
  const e = new Date(sDate);
  e.setHours(eh || 23, em || 59, 0, 0);
  return isWithinInterval(sDate, { start: s, end: e }) && isWithinInterval(eDate, { start: s, end: addMinutes(e, 1) });
}

export function businessWindowFor(dateStr: string) {
  const rules = parseBusinessHours(process.env.BUSINESS_HOURS);
  const [d] = dateStr.split('T');
  const dayIdx = new Date(`${d}T12:00:00`).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const r = rules[DAYS[dayIdx]];
  return r ?? { start: '00:00', end: '23:59' };
}

export function overlapWhere(start: Date, end: Date) {
  // overlap if: existing.startAt < newEnd AND existing.endAt > newStart
  return {
    startAt: { lt: end },
    endAt: { gt: start },
  } as const;
}
