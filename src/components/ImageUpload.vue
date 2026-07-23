<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  type: { type: String, default: 'post' }, // 'avatar' | 'post'
  currentImage: { type: String, default: null },
})

const emit = defineEmits(['uploaded', 'removed'])

const isDragging = ref(false)
const preview = ref(props.currentImage || null)
const inputRef = ref(null)
const error = ref('')

// Keep preview in sync when parent changes currentImage (e.g. modal reopens)
watch(() => props.currentImage, (val) => {
  preview.value = val || null
})

function triggerInput() {
  inputRef.value?.click()
}

function handleDrop(e) {
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) processFile(file)
}

function handleFileInput(e) {
  const file = e.target.files?.[0]
  if (file) processFile(file)
  // Reset input so the same file can be re-selected
  e.target.value = ''
}

function processFile(file) {
  error.value = ''
  if (!file.type.startsWith('image/')) {
    error.value = 'Please select an image file (JPG, PNG, GIF, WebP).'
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    error.value = 'Image must be under 10 MB.'
    return
  }
  const objectUrl = URL.createObjectURL(file)
  preview.value = objectUrl
  emit('uploaded', { url: objectUrl, file })
}

function removeImage() {
  preview.value = null
  if (inputRef.value) inputRef.value.value = ''
  emit('removed')
}
</script>

<template>
  <div>
    <!-- ── Avatar type ── -->
    <div v-if="type === 'avatar'" class="relative inline-block">
      <div
        @click="triggerInput"
        @dragover.prevent="isDragging = true"
        @dragleave="isDragging = false"
        @drop.prevent="handleDrop"
        :class="[
          'w-32 h-32 rounded-full overflow-hidden cursor-pointer border-4 border-white shadow-lg transition',
          isDragging ? 'ring-4 ring-[#1877f2]' : '',
          !preview ? 'bg-gray-200 flex items-center justify-center' : '',
        ]"
      >
        <img v-if="preview" :src="preview" class="w-full h-full object-cover" />
        <div v-else class="flex flex-col items-center gap-1 text-gray-400">
          <svg class="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
          </svg>
          <span class="text-xs font-medium">Upload photo</span>
        </div>
      </div>
      <button
        @click="triggerInput"
        class="absolute bottom-1 right-1 w-9 h-9 bg-gray-200 hover:bg-gray-300 rounded-full border-2 border-white flex items-center justify-center shadow transition"
        title="Change photo"
        type="button"
      >
        <svg class="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>
        </svg>
      </button>
    </div>

    <!-- ── Post image type ── -->
    <div v-else>
      <!-- Drop zone -->
      <div
        v-if="!preview"
        @click="triggerInput"
        @dragover.prevent="isDragging = true"
        @dragleave="isDragging = false"
        @drop.prevent="handleDrop"
        :class="[
          'border-2 border-dashed rounded-2xl p-8 flex flex-col items-center gap-3 cursor-pointer transition select-none',
          isDragging
            ? 'border-[#1877f2] bg-blue-50'
            : 'border-gray-300 bg-[#f7f8fa] hover:bg-gray-100 hover:border-gray-400',
        ]"
      >
        <div class="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
          <svg class="w-8 h-8 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
            <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
          </svg>
        </div>
        <div class="text-center">
          <p class="font-bold text-gray-700">Add photos / videos</p>
          <p class="text-sm text-gray-500 mt-0.5">or drag and drop here</p>
        </div>
      </div>

      <!-- Preview -->
      <div v-else class="relative rounded-2xl overflow-hidden">
        <img :src="preview" class="w-full max-h-80 object-cover" />
        <button
          @click="removeImage"
          type="button"
          class="absolute top-2 right-2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition"
          title="Remove image"
        >
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        </button>
        <button
          @click="triggerInput"
          type="button"
          class="absolute bottom-2 right-2 bg-white/90 hover:bg-white text-sm font-bold px-3 py-1 rounded-xl shadow transition"
        >
          Change
        </button>
      </div>
    </div>

    <p v-if="error" class="text-red-500 text-sm mt-2 font-medium">{{ error }}</p>

    <input
      ref="inputRef"
      type="file"
      accept="image/jpeg,image/png,image/gif,image/webp"
      class="hidden"
      @change="handleFileInput"
    />
  </div>
</template>
