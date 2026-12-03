<template>
  <div v-if="users.length" class="q-px-md q-pt-sm">
    <div class="row items-center q-gutter-xs">
      <q-icon name="edit" color="grey-7" />
      <span class="text-caption text-grey-7">Typing:</span>

      <q-chip
        v-for="[id, user] in users"
        :key="id"
        clickable
        dense
        color="primary"
        :outline="selectedId !== id"
        text-color="white"
        :class="{ 'text-primary': selectedId !== id }"
        @click="toggle(id)"
      >
        {{ user.nickName }}
      </q-chip>
    </div>

    <q-card v-if="selected" flat bordered class="q-mt-xs q-pa-sm draft-preview">
      <span class="text-weight-medium">{{ selected.nickName }}:</span>
      <span v-if="selected.draft" class="q-ml-xs">{{ selected.draft }}</span>
      <q-spinner-dots v-else color="primary" class="q-ml-sm" />
    </q-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useChatStore } from '@/stores/chat-store';

const chat = useChatStore();
const selectedId = ref<string | null>(null);

const users = computed(() => Object.entries(chat.typingUsers));
const selected = computed(() =>
  selectedId.value ? chat.typingUsers[selectedId.value] : undefined,
);

function toggle(id: string) {
  selectedId.value = selectedId.value === id ? null : id;
}

watch(
  () => chat.activeChannelId,
  () => (selectedId.value = null),
);
</script>

<style scoped>
.draft-preview {
  max-height: 80px;
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>