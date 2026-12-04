import confetti from 'canvas-confetti';

export function getExpirationStatus(expDate: string) {
  if (!expDate) {
    return { status: 'green' as const, label: '기한 미지정', dday: '-', diffDays: 999 };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(expDate);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return { status: 'red' as const, label: '폐기 필요', dday: `D+${Math.abs(diffDays)}`, diffDays };
  if (diffDays <= 30) return { status: 'amber' as const, label: '만료 임박', dday: diffDays === 0 ? 'D-Day' : `D-${diffDays}`, diffDays };
  return { status: 'green' as const, label: '안전 보관', dday: `D-${diffDays}`, diffDays };
}

export function triggerConfetti() {
  try {
    confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
  } catch {
    // ignore
  }
}
