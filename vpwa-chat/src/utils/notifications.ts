import { AppVisibility, Notify } from 'quasar';
import type { Message } from '@/types/message';

export function notifyMessage(
  message: Message,
  activeChannelId: string | null,
  isMention: boolean,
  open: () => void,
) {
  const hidden = !AppVisibility.appVisible;

  if (!hidden && message.channelId === activeChannelId) return;

  const author = message.author?.nickName || 'Someone';
  const title = isMention ? `${author} mentioned you` : author;
  const body = message.text.length > 50 ? `${message.text.slice(0, 50)}...` : message.text;

  if (hidden && 'Notification' in window && Notification.permission === 'granted') {
    const notification = new Notification(title, {
      body,
      icon: '/icons/favicon-128x128.png',
      tag: message.id,
    });
    notification.onclick = () => {
      window.focus();
      open();
      notification.close();
    };
    return;
  }

  Notify.create({
    message: title,
    caption: body,
    icon: isMention ? 'alternate_email' : 'chat_bubble',
    color: 'white',
    textColor: 'dark',
    classes: isMention ? 'chat-toast chat-toast--mention' : 'chat-toast',
    position: 'top-right',
    timeout: 4000,
    progress: true,
    group: false,
    actions: [
      { label: 'Open', color: 'primary', noCaps: true, handler: open },
      { icon: 'close', color: 'grey-7', round: true, dense: true, 'aria-label': 'Close' },
    ],
  });
}