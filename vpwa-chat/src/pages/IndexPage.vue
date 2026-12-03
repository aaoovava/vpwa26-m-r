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
        <q-btn
          outline
          color="warning"
          text-color="dark"
          icon="history"
          label="Demo: simulate 30 days of inactivity"
          class="q-mb-md"
          @click="openSimulation"
        />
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
    <q-dialog v-model="simulationOpen" :persistent="simulating">
      <q-card style="width: 400px; max-width: calc(100vw - 32px)">
        <q-card-section>
          <h2 class="text-h6 q-ma-none">Simulate inactivity</h2>
        </q-card-section>
        <q-card-section class="q-pt-none">
          This demo simulates more than 30 days without a new message in the selected channel. The
          channel, its messages and invitations will be removed.
          <p v-if="simulationError" role="alert" class="text-negative q-mt-sm">
            {{ simulationError }}
          </p>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat label="Cancel" :disable="simulating" />
          <q-btn
            color="negative"
            label="Simulate expiration"
            :loading="simulating"
            :disable="simulating"
            @click="simulateInactivity"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useChatStore } from '@/stores/chat-store';
import MessageList from '@/components/chat/MessageList.vue';

const chat = useChatStore();
const simulationOpen = ref(false);
const simulationChannelId = ref<string | null>(null);
const simulationError = ref('');

function chatPageStyle(offset: number, height: number) {
  // Quasar supplies the combined height of the app header and footer.
  return { height: height ? `${height - offset}px` : `calc(100dvh - ${offset}px)` };
}
const simulating = ref(false);

function openSimulation() {
  simulationChannelId.value = chat.activeChannel?.id ?? null;
  simulationError.value = '';
  simulationOpen.value = true;
}

async function simulateInactivity() {
  if (!simulationChannelId.value || simulating.value) return;
  simulating.value = true;
  simulationError.value = '';
  try {
    await chat.simulateChannelInactivity(simulationChannelId.value);
    simulationOpen.value = false;
  } catch (error) {
    simulationError.value =
      error instanceof Error ? error.message : 'Unable to simulate inactivity.';
  } finally {
    simulating.value = false;
  }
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
