/* ==========================================================================
   Yanne Diario — Notificaciones con Personajes Aleatorios de Harry Potter
   ========================================================================== */

const RNNotifications = (() => {
  function init(onActionCb) {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (ev) => {
        if (ev.data && ev.data.type === 'NOTIFICATION_ACTION' && onActionCb) {
          onActionCb(ev.data.action, ev.data.extra || {});
        }
      });
    }
  }

  async function requestPermission() {
    if (!('Notification' in window)) return false;
    try {
      const perm = await Notification.requestPermission();
      return perm === 'granted';
    } catch (_) {
      return false;
    }
  }

  async function showCharacterReminder(reminder, userName = 'campeona') {
    const picked = RNCharacters.buildRandomHPReminder(reminder, userName);
    const title = `${picked.char.emoji} ${picked.char.name} te recuerda:`;
    const body = `${picked.message}${reminder.note ? `\n(${reminder.note})` : ''}`;
    const extra = { kind: 'reminder', id: reminder.id, title: reminder.title, time: reminder.time };

    if ('serviceWorker' in navigator && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: picked.char.img,
            badge: './assets/icons/icon-192.png',
            vibrate: [250, 120, 250],
            requireInteraction: true,
            data: extra,
            actions: [
              { action: 'done', title: '✅ Ya lo hice' },
              { action: 'snooze', title: '⏰ Posponer 5 min' }
            ]
          });
          return picked;
        }
      } catch (_) {}
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: picked.char.img });
      } catch (_) {}
    }
    return picked;
  }

  return { init, requestPermission, showCharacterReminder };
})();
