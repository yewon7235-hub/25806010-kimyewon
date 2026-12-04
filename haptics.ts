export function playHapticFeedback(type: 'tap' | 'success' | 'warning' = 'tap') {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      if (type === 'success') navigator.vibrate([20, 30, 20]);
      else if (type === 'warning') navigator.vibrate([40, 20, 40]);
      else navigator.vibrate(12);
    }
  } catch {
    // ignore
  }
}
