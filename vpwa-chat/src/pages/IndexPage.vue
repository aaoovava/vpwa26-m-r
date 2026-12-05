<template>
  <q-page class="chat-page q-pa-md" :style-fn="chatPageStyle">
    <q-banner
      v-if="chat.messagesError"
      class="bg-red-1 text-negative q-mb-md col-auto"
      role="alert"
    >
      {{ chat.messagesError }}
      <template v-if="chat.activeChannel" #action>
        <q-btn
          flat
          label="Try again"
          :disable="chat.messagesLoading"
          @click="chat.fetchMessages(chat.activeChannel.id)"
        />
      </template>
    </q-banner>
    <div v-if="chat.activeChannel" class="channel-content">
      <div class="col-auto">
        <h1 class="text-h6 q-mt-none q-mb-sm channel-name">
          <q-icon :name="chat.activeChannel.isPrivate ? 'lock' : 'tag'" class="q-mr-xs" />
          {{ chat.activeChannel.name }}
        </h1>
        <p class="text-grey-7">
          {{ chat.activeChannel.isPrivate ? 'Private channel' : 'Public channel' }}
        </p>
        <q-separator />
      </div>
      <div v-if="chat.messagesLoading" class="q-mt-md" role="status">
        <q-spinner color="primary" class="q-mr-sm" />Loading messages...
      </div>
      <MessageList
        v-else-if="!chat.messagesError || chat.activeMessages.length"
        :key="chat.activeChannel.id"
        :messages="chat.activeMessages"
      />
    </div>
    <div v-else>
      <h1 class="text-h6 q-mt-none">Select a channel</h1>
      <p class="text-grey-7">
        Choose a channel from the sidebar. On mobile, open it using the menu button.
      </p>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { useChatStore } from '@/stores/chat-store';
import MessageList from '@/components/chat/MessageList.vue';

const chat = useChatStore();

function chatPageStyle(offset: number, height: number) {
  // Quasar supplies the combined height of the app header and footer.
  return { height: height ? `${height - offset}px` : `calc(100dvh - ${offset}px)` };
}
</script>

<style scoped>
.chat-page,
.channel-content {
  display: flex;
  flex-direction: column;
}

.channel-content {
  flex: 1;
  min-height: 0;
}

.channel-name {
  overflow-wrap: anywhere;
}
</style>
