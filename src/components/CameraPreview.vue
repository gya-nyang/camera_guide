<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  traceModeActive: {
    type: Boolean,
    default: false
  },
  masterpieceImage: {
    type: String,
    default: ''
  },
  traceOpacity: {
    type: Number,
    default: 0.35
  },
  traceBlendMode: {
    type: String,
    default: 'normal'
  },
  masterpieceFilter: {
    type: String,
    default: 'none'
  }
})

const videoRef = ref(null)
const loading = ref(true)
const error = ref(null)
let localStream = null

// Zoom state
const zoomVal = ref(1.0)
const zoomMin = ref(1.0)
const zoomMax = ref(4.0)
const hasHardwareZoom = ref(false)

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
  
  // Detect Zoom Capabilities
  const track = stream.getVideoTracks()[0]
  if (track) {
    try {
      if (typeof track.getCapabilities === 'function') {
        const capabilities = track.getCapabilities()
        if (capabilities.zoom) {
          hasHardwareZoom.value = true
          zoomMin.value = capabilities.zoom.min || 1.0
          zoomMax.value = capabilities.zoom.max || 4.0
          zoomVal.value = capabilities.zoom.min || 1.0
          console.log('Hardware zoom supported. Range:', zoomMin.value, 'to', zoomMax.value)
        } else {
          setupDigitalZoom()
        }
      } else {
        setupDigitalZoom()
      }
    } catch (e) {
      console.warn('Could not read camera capabilities, using digital zoom fallback.', e)
      setupDigitalZoom()
    }
  }
  loading.value = false
}

const setupDigitalZoom = () => {
  hasHardwareZoom.value = false
  zoomMin.value = 1.0
  zoomMax.value = 4.0
  zoomVal.value = 1.0
}

const setZoom = async (val) => {
  zoomVal.value = parseFloat(val)
  if (hasHardwareZoom.value && localStream) {
    const track = localStream.getVideoTracks()[0]
    if (track) {
      try {
        await track.applyConstraints({
          advanced: [{ zoom: zoomVal.value }]
        })
      } catch (err) {
        console.error('Failed to apply hardware zoom constraint:', err)
      }
    }
  }
}

const zoomIn = () => {
  const newVal = Math.min(zoomMax.value, zoomVal.value + 0.2)
  setZoom(newVal)
}

const zoomOut = () => {
  const newVal = Math.max(zoomMin.value, zoomVal.value - 0.2)
  setZoom(newVal)
}

const stopCamera = () => {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop())
    localStream = null
  }
}

// Captured image helper - ALWAYS center-cropped to 1:1 Square
const captureFrame = () => {
  const video = videoRef.value
  if (!video || !video.videoWidth || loading.value) return null
  
  // 1:1 Square size based on the smaller video dimension
  const size = Math.min(video.videoWidth, video.videoHeight)
  
  // Calculate center coordinates
  const sx = (video.videoWidth - size) / 2
  const sy = (video.videoHeight - size) / 2
  
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  
  const ctx = canvas.getContext('2d')
  
  if (hasHardwareZoom.value) {
    // Hardware zoom is active: draw center-cropped 1:1 square
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size)
  } else {
    // Digital zoom simulation: crop smaller center 1:1 square and upscale
    const zoom = zoomVal.value
    const sSize = size / zoom
    const zx = sx + (size - sSize) / 2
    const zy = sy + (size - sSize) / 2
    
    ctx.drawImage(video, zx, zy, sSize, sSize, 0, 0, size, size)
  }
  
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

    <!-- Live Stream Video Wrap -->
    <div v-show="!loading && !error" class="video-wrapper">
      <video
        ref="videoRef"
        autoplay
        playsinline
        muted
        class="video-feed"
        :style="!hasHardwareZoom ? { transform: `scale(${zoomVal})`, transformOrigin: 'center center' } : {}"
      ></video>

      <!-- Overlay masterpiece trace reference -->
      <div
        v-if="traceModeActive && masterpieceImage"
        class="trace-overlay"
        :class="['blend-' + traceBlendMode]"
        :style="{ opacity: traceOpacity }"
      >
        <img :src="masterpieceImage" alt="Masterpiece Trace" class="trace-image" :class="'filter-' + masterpieceFilter" />
      </div>
    </div>

    <!-- Zoom HUD Controls (Floating overlays on the right side) -->
    <div v-if="!loading && !error" class="zoom-control-hud">
      <button class="zoom-hud-btn" @click="zoomIn" title="Zoom In">+</button>
      <span class="zoom-readout">{{ zoomVal.toFixed(1) }}x</span>
      <div class="zoom-slider-container">
        <input
          type="range"
          :min="zoomMin"
          :max="zoomMax"
          step="0.1"
          :value="zoomVal"
          @input="e => setZoom(e.target.value)"
          class="zoom-slider"
        />
      </div>
      <button class="zoom-hud-btn" @click="zoomOut" title="Zoom Out">-</button>
      <span class="zoom-type">{{ hasHardwareZoom ? 'HW' : 'DG' }}</span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.camera-preview-container {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1; /* Force perfect 1:1 Square layout */
  background: #000;
  overflow: hidden;
}

.video-wrapper {
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
}

.video-feed {
  width: 100%;
  height: 100%;
  object-fit: cover; /* crop the raw camera output to fill the 1:1 container */
  transition: transform 0.1s ease-out;
}

/* Floating Zoom HUD Controls */
.zoom-control-hud {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 12;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  background: rgba(5, 8, 17, 0.85);
  border: 1px solid var(--border-cyan);
  padding: 16px 8px;
  border-radius: 4px;
  pointer-events: auto;
  box-shadow: 0 0 10px rgba(0, 255, 255, 0.1);
  width: 44px;
  touch-action: none; /* Prevents scroll interference */

  .zoom-readout {
    font-size: 10px;
    font-weight: bold;
    color: var(--neon-cyan);
    text-shadow: 0 0 4px var(--neon-cyan);
  }

  .zoom-slider-container {
    height: 110px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    width: 20px;
  }

  .zoom-slider {
    position: absolute;
    transform: rotate(-90deg);
    width: 100px;
    background: transparent;
    accent-color: var(--neon-cyan);
    cursor: pointer;
    margin: 0;
    
    &::-webkit-slider-runnable-track {
      background: rgba(0, 255, 255, 0.15);
      height: 3px;
      border: 1px solid rgba(0, 255, 255, 0.3);
    }
    
    &::-webkit-slider-thumb {
      background: var(--neon-cyan);
      border: 1px solid #000;
      width: 10px;
      height: 10px;
      border-radius: 0;
      margin-top: -4px;
      box-shadow: 0 0 6px var(--neon-cyan);
    }
  }

  .zoom-hud-btn {
    background: rgba(0, 255, 255, 0.1);
    border: 1px solid var(--border-cyan);
    color: var(--neon-cyan);
    font-family: var(--font-mono);
    font-size: 14px;
    font-weight: bold;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.15s ease;
    user-select: none;
    
    &:hover {
      background: rgba(0, 255, 255, 0.3);
      border-color: var(--neon-cyan);
      box-shadow: 0 0 6px var(--neon-cyan);
    }
    
    &:active {
      transform: scale(0.9);
    }
  }

  .zoom-type {
    font-size: 8px;
    color: var(--text-muted);
    font-weight: bold;
    background: rgba(0, 0, 0, 0.5);
    padding: 1px 3px;
    border-radius: 1px;
    border: 1px solid rgba(125, 165, 201, 0.2);
  }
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

/* Trace Overlay Styling */
.trace-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none; /* Let clicks pass through to zoom slider and canvas */
  z-index: 2;
  transition: opacity 0.2s ease;

  .trace-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &.blend-normal {
    mix-blend-mode: normal;
  }

  &.blend-difference {
    mix-blend-mode: difference;
    filter: brightness(1.5) contrast(1.2);
  }

  &.blend-blueprint {
    mix-blend-mode: screen;
    // Glowing cyan HUD filter
    filter: invert(1) sepia(1) saturate(8) hue-rotate(190deg) brightness(1.2) contrast(1.5);
  }
}
</style>
