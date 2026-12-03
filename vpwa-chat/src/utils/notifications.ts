import { AppVisibility, Notify } from 'quasar';
import type { Message } from '@/types/message';

export function notifyMessage(
  message: Message,
  activeChannelId: string | null,
  isMention: boolean,
  open: () => void,
) {
  const hidden = !AppVisibility.appVisible;

  // Якщо вкладка активна і ми в цьому ж каналі — нічого не робимо
  if (!hidden && message.channelId === activeChannelId) return;

  const author = message.author?.nickName || 'Someone';
  const title = isMention ? `${author} mentioned you` : author;
  const body = message.text.length > 50 ? `${message.text.slice(0, 50)}...` : message.text;

  // 1. Системне сповіщення (якщо вкладка прихована)
  if (hidden && 'Notification' in window && Notification.permission === 'granted') {
    const notification = new Notification(title, {
      body,
      icon: '/icons/favicon-128x128.png',
      tag: message.id, // Запобігає дублюванню сповіщень
    });
    notification.onclick = () => {
      window.focus();
      open();
      notification.close();
    };
    return;
  }

  // 2. Внутрішній тост (якщо вкладка активна, але ми в іншому каналі)
  Notify.create({
    type: isMention ? 'warning' : 'info',
    message: title,
    caption: body,
    position: 'top-right',
    timeout: 4000,
    actions: [{ label: 'Open', color: 'black', handler: open }],
  });
}