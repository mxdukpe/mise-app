import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Reminder } from './schedule';

// Notifications locales (programmées sur le téléphone, sans serveur). Pas de rappels locaux sur le web.
const supported = Platform.OS !== 'web';
const CHANNEL = 'rappels';

if (supported) {
  // Une notification arrivée app ouverte s'affiche quand même, en bannière.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function ensureChannel() {
  if (Platform.OS === 'android') {
    // AndroidImportance est réexporté par un `export *` qu'ESLint ne suit pas ; tsc le vérifie.
    // eslint-disable-next-line import/namespace
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Rappels', importance: Notifications.AndroidImportance.DEFAULT });
  }
}

// Autorisation déjà donnée ? Sans rien demander.
export async function notificationsAllowed() {
  if (!supported) return false;
  return (await Notifications.getPermissionsAsync()).granted;
}

// Demande l'autorisation (une seule fois par iOS ; ensuite, il faut passer par les Réglages de l'iPhone).
export async function askNotifications() {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Remplace tous les rappels programmés par ceux-ci.
export async function reschedule(list: Reminder[]) {
  if (!supported) return;
  await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of list) {
    const trigger: Notifications.NotificationTriggerInput =
      r.trigger.kind === 'weekly'
        ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: r.trigger.weekday, hour: r.trigger.hour, minute: r.trigger.minute, channelId: CHANNEL }
        : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.trigger.date, channelId: CHANNEL };
    await Notifications.scheduleNotificationAsync({ identifier: r.id, content: { title: r.title, body: r.body, data: { url: '/semaine' } }, trigger });
  }
}

// Rappel test, dans 5 secondes : pour vérifier que les rappels sont autorisés (et pour la démo).
export async function sendTestReminder() {
  if (!supported) return;
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Mise', body: 'Les rappels marchent. À dimanche, 18 h !', data: { url: '/semaine' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}

// Toucher une notification ouvre l'écran indiqué (Semaine).
export function onReminderOpened(open: (url: string) => void) {
  if (!supported) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const url = response.notification.request.content.data?.url;
    if (typeof url === 'string') open(url);
  });
  return () => sub.remove();
}
