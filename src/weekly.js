export const WEEKLY_POOL = 5_000_000;
export const WEEKLY_TOP = 500;
export const ADMIN_USERNAME = 'basedforce1971';

export function isAdminUsername(username) {
  return String(username || '').trim().toLowerCase() === ADMIN_USERNAME;
}

export function weeklyWeightSum() {
  return (WEEKLY_TOP * (WEEKLY_TOP + 1)) / 2;
}

export function plannedWeeklyShare(rank) {
  const place = Number(rank) || 0;
  if (place < 1 || place > WEEKLY_TOP) return 0;
  const weight = WEEKLY_TOP - place + 1;
  return Number(((WEEKLY_POOL * weight) / weeklyWeightSum()).toFixed(2));
}

export function weeklyPlanNote() {
  return `Planned weekly distribution: ${WEEKLY_POOL.toLocaleString('en-US')} $BLUST to the top ${WEEKLY_TOP} players by points. Rank 1 is planned for ${plannedWeeklyShare(1).toFixed(2)} $BLUST and rank ${WEEKLY_TOP} for ${plannedWeeklyShare(WEEKLY_TOP).toFixed(2)} $BLUST. Unfilled ranks are not assigned. This is a plan only. No $BLUST has been sent.`;
}
