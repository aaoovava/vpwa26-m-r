<template>
  <div>
    <!-- Reserved height prevents layout shift when the indicator appears -->
    <div class="typing-indicator text-caption text-grey-7 q-px-sm" aria-live="polite">
      <div v-for="(user, id) in chat.typingUsers" :key="id">
        <strong>{{ user.nickName }}</strong> is typing...
        <span v-if="user.draft" class="text-italic q-ml-sm">"{{ user.draft }}"</span>
      </div>
    </div>

    <form class="row items-start q-gutter-sm q-pa-sm" @submit.prevent="submit">
      <q-input
        v-model="text"
        @update:model-value="onType"
        class="col"
        :disable="loading"
        outlined
        dense
        label="Message or command"
        :placeholder="placeholder"
        :error="!!error"
        :error-message="error"
        hide-bottom-space
      />
      <q-btn
        class="send-button"
        type="submit"
        color="primary"
        icon="send"
        aria-label="Send"
        :disable="!text.trim() || loading"
        :loading="loading"
      />
    </form>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import { getSocket } from '@/boot/socket';
import { useChatStore } from '@/stores/chat-store';

const props = defineProps<{ error?: string; placeholder: string; loading?: boolean }>();
const text = defineModel<string>({ default: '' });
const emit = defineEmits<{ submit: [text: string] }>();

const chat = useChatStore();
let typingTimeout: ReturnType<typeof setTimeout> | undefined;

function stopTyping(channelId: string | null) {
  clearTimeout(typingTimeout);
  if (channelId) getSocket()?.emit('typing:stop', channelId);
}

function onType(value: string | number | null) {
  const socket = getSocket();
  const channelId = chat.activeChannelId;
  if (!socket || !channelId) return;
  const draft = String(value ?? '');
  if (!draft) {
    stopTyping(channelId);
    return;
  }
  socket.emit('typing:start', channelId);
  socket.emit('typing:draft', { channelId, text: draft });
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => socket.emit('typing:stop', channelId), 2000);
}

watch(() => chat.activeChannelId, (_newId, oldId) => stopTyping(oldId));
onBeforeUnmount(() => stopTyping(chat.activeChannelId));

function submit() {
  const value = text.value.trim();
  if (!value || props.loading) return;

  stopTyping(chat.activeChannelId);
  emit('submit', value);
}
</script>

<style scoped>
.send-button {
  height: 40px;
}

.typing-indicator {
  min-height: 20px;
}
</style>
