<template>
  <div
    ref="scrollContainer"
    class="messages-container q-mt-md"
    role="log"
    aria-label="Channel messages"
    aria-live="polite"
    tabindex="0"
    @scroll="onScroll"
  >
    <div
      v-if="isLoadingOlder"
      class="older-messages-loader"
      role="status"
      aria-label="Loading older messages"
    >
      <q-spinner class="q-mt-sm" color="primary" size="2em" />
    </div>
    <p v-if="messages.length === 0" class="text-grey-7">No messages yet. Start the conversation!</p>
    <q-chat-message
      v-for="message in messages"
      :key="message.id"
      :name="message.author.nickName"
      :text="[message.text]"
      :stamp="formatTime(message.createdAt)"
      :sent="message.authorId === auth.currentUser?.id"
      :bg-color="bgColor(message)"
      class="message"
    />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';
import { useChatStore } from '@/stores/chat-store';
import type { Message } from '@/types/message';
import { useAuthStore } from '@/stores/auth-store';

const props = defineProps<{ messages: Message[] }>();
const auth = useAuthStore();
const chat = useChatStore();
const scrollContainer = ref<HTMLElement | null>(null);
const isLoadingOlder = ref(false);

async function onScroll() {
  const el = scrollContainer.value;
  const channelId = chat.activeChannelId;
  const cursor = chat.nextMessagesCursor;
  if (!el || !channelId || isLoadingOlder.value || el.scrollTop > 50) return;
  if (chat.messagesRequestId || !chat.hasMoreMessages || !cursor) return;

  const first = el.querySelector<HTMLElement>('.message');
  const firstOffset = first ? messageOffset(first, el) : null;
  isLoadingOlder.value = true;
  try {
    await chat.fetchMessages(channelId, cursor);
  } finally {
    // Finish message watchers while automatic scrolling is still suppressed.
    await nextTick();
    if (scrollContainer.value === el && el.isConnected && chat.activeChannelId === channelId) {
      if (first && firstOffset !== null) {
        el.scrollTop += messageOffset(first, el) - firstOffset;
      }
    }
    isLoadingOlder.value = false;
  }
}

function messageOffset(message: HTMLElement, container: HTMLElement) {
  // Measure inside the scrollable content so scrolling during the request is preserved.
  return (
    message.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop
  );
}

function isNearBottom(threshold = 150): boolean {
  const el = scrollContainer.value;
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
}

async function scrollToBottom() {
  const el = scrollContainer.value;
  await nextTick();
  if (el && scrollContainer.value === el && el.isConnected && !isLoadingOlder.value) {
    el.scrollTop = el.scrollHeight;
  }
}

// Prepending history changes the first message, but must never trigger a jump down.
watch(
  () => props.messages[props.messages.length - 1]?.id,
  (_lastId, previousLastId) => {
    if (isLoadingOlder.value) return;
    const lastMessage = props.messages[props.messages.length - 1];
    if (!previousLastId || lastMessage?.authorId === auth.currentUser?.id || isNearBottom()) {
      void scrollToBottom();
    }
  },
);

// IndexPage remounts this component when switching channels.
onMounted(() => void scrollToBottom());

function formatTime(createdAt: string): string {
  return new Date(createdAt).toLocaleString();
}

// UC6: highlight messages that mention the current user.
function bgColor(message: Message): string {
  const me = auth.currentUser?.id;
  if (!me) return 'grey-3';
  if (message.mentions.some((mention) => mention.userId === me)) return 'amber-3';
  if (message.authorId === me) return 'blue-1';
  return 'grey-3';
}
</script>

<style scoped>
.messages-container {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-anchor: none;
  overscroll-behavior-y: contain;
  user-select: none;
}

.older-messages-loader {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 0;
  text-align: center;
  pointer-events: none;
}

.message {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  user-select: text;
}
</style>
