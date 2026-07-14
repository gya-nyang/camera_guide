<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const videoRef = ref(null)
const loading = ref(true)
const error = ref(null)
let localStream = null

onMounted(() => {
  startCamera()
})

onUnmounted(() => {
  stopCamera()
})

const startCamera = async () => {
  loading.value = true
  error.value = null
  
  const constraints = {
    audio: false,
    video: {
      facingMode: { ideal: 'environment' }, // request rear camera
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    }
  }
  
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints)
    bindStream(stream)
  } catch (err) {
    console.warn('Rear camera not available or blocked. Falling back to default video input.', err)
    
    // Fallback: request any camera
    try {
      const fallbackStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: true
      })
      bindStream(fallbackStream)
    } catch (fallbackErr) {
      console.error('Failed to get any video stream:', fallbackErr)
      error.value = 'SYS_ERROR: CAMERA ACCESS DENIED. CHECK PERMISSIONS.'
      loading.value = false
    }
  }
}

const bindStream = (stream) => {
  localStream = stream
  if (videoRef.value) {
    videoRef.value.srcObject = stream
  }
  loading.value = false
}

const stopCamera = () => {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop())
    localStream = null
  }
}

// Captured image helper
const captureFrame = () => {
  const video = videoRef.value
  if (!video || !video.videoWidth || loading.value) return null
  
  const canvas = document.createElement('canvas')
  // Match current video feed aspect ratio
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  
  const ctx = canvas.getContext('2d')
  // Draw the video frame to canvas
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  
  // Convert to Base64 JPEG string
  return canvas.toDataURL('image/jpeg', 0.85)
}

// Reset camera stream
const reloadCamera = () => {
  stopCamera()
  startCamera()
}

defineExpose({
  captureFrame,
  reloadCamera
})
</script>

<template>
  <div class="camera-preview-container">
    <div v-if="loading" class="camera-loading">
      <div class="hud-spinner"></div>
      <div class="loading-label glitch-text">BOOTING CAM FEED...</div>
    </div>
    
    <div v-else-if="error" class="camera-error tactical-panel">
      <div class="error-icon">▲</div>
      <div class="error-msg">{{ error }}</div>
      <button class="btn-tactical danger" @click="reloadCamera">RETRY INITIALIZATION</button>
    </div>

    <!-- Live Stream Video -->
    <video
      v-show="!loading && !error"
      ref="videoRef"
      autoplay
      playsinline
      muted
      class="video-feed"
    ></video>
  </div>
</template>

<style lang="scss" scoped>
.camera-preview-container {
  position: relative;
  width: 100%;
  height: 100%;
  background: #000;
  overflow: hidden;
}

.video-feed {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Loading & Error States */
.camera-loading {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 15px;
  background: var(--bg-dark);
  color: var(--neon-cyan);
}

.hud-spinner {
  width: 50px;
  height: 50px;
  border: 2px solid rgba(0, 255, 255, 0.1);
  border-top-color: var(--neon-cyan);
  border-bottom-color: var(--neon-cyan);
  border-radius: 50%;
  animation: spin 1.2s cubic-bezier(0.68, -0.55, 0.27, 1.55) infinite;
  box-shadow: 0 0 15px rgba(0, 255, 255, 0.2);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-label {
  font-size: 12px;
  letter-spacing: 2px;
  text-shadow: 0 0 5px var(--neon-cyan);
}

.camera-error {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 85%;
  max-width: 320px;
  padding: 25px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  text-align: center;
}

.error-icon {
  font-size: 28px;
  color: var(--neon-red);
  text-shadow: 0 0 10px rgba(255, 51, 102, 0.5);
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  50% { opacity: 0.3; }
}

.error-msg {
  color: var(--text-primary);
  font-size: 12px;
  letter-spacing: 0.5px;
  line-height: 1.6;
}
</style>
