<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  analyzing: {
    type: Boolean,
    default: false
  },
  generatingImage: {
    type: Boolean,
    default: false
  },
  capturedImage: {
    type: String,
    default: ''
  },
  masterpieceImage: {
    type: String,
    default: ''
  },
  analysisResult: {
    type: Object,
    default: null
  },
  statusLogs: {
    type: Array,
    default: () => []
  },
  selectedFilter: {
    type: String,
    default: 'none'
  }
})

const emit = defineEmits(['close', 'startTrace', 'updateFilter'])

const filterOptions = [
  { id: 'none', name: 'ORIGINAL' },
  { id: 'cyberpunk', name: 'CYBER' },
  { id: 'blueprint', name: 'BLUEPRINT' },
  { id: 'grayscale', name: 'MONO' },
  { id: 'vintage', name: 'VINTAGE' },
  { id: 'high-contrast', name: 'CONTRAST' }
]

const downloadImage = (imageSrc, filename, filterType) => {
  if (!imageSrc) return
  
  if (filterType === 'none' || !filterType) {
    const link = document.createElement('a')
    link.href = imageSrc
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return
  }
  
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    
    let filterString = ''
    switch (filterType) {
      case 'cyberpunk':
        filterString = 'hue-rotate(30deg) saturate(1.8) contrast(1.2)'
        break
      case 'blueprint':
        filterString = 'invert(1) sepia(1) saturate(8) hue-rotate(190deg) brightness(1.2) contrast(1.5)'
        break
      case 'grayscale':
        filterString = 'grayscale(1) contrast(1.2)'
        break
      case 'vintage':
        filterString = 'sepia(0.6) contrast(0.9) brightness(1.05)'
        break
      case 'high-contrast':
        filterString = 'contrast(1.6) brightness(0.95)'
        break
      default:
        filterString = 'none'
    }
    
    ctx.filter = filterString
    ctx.drawImage(img, 0, 0)
    
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      console.error('Canvas export error:', err)
      // Fallback
      const link = document.createElement('a')
      link.href = imageSrc
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }
  img.src = imageSrc
}

// Parse exactly 2 bullet points from compositionAnalysis for display
const parsedAnalysis = computed(() => {
  if (!props.analysisResult?.compositionAnalysis) return []
  
  return props.analysisResult.compositionAnalysis
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => {
      // Remove leading bullets like *, -, 1., 2., etc.
      return line.replace(/^[\*\-\d\.\s]+/, '')
    })
    .filter(line => line.length > 0)
    .slice(0, 2) // Limit to 2 points, 3rd is guidelines
})

// Before/After comparison sliding code
const clipPercent = ref(50)
const isDragging = ref(false)
const comparisonRef = ref(null)

const startDrag = (event) => {
  isDragging.value = true
  onDrag(event)
}

const stopDrag = () => {
  isDragging.value = false
}

const onDrag = (event) => {
  if (!isDragging.value || !comparisonRef.value) return
  
  const rect = comparisonRef.value.getBoundingClientRect()
  const clientX = event.touches ? event.touches[0].clientX : event.clientX
  const x = clientX - rect.left
  let percent = (x / rect.width) * 100
  if (percent < 0) percent = 0
  if (percent > 100) percent = 100
  clipPercent.value = percent
}

onMounted(() => {
  window.addEventListener('mouseup', stopDrag)
  window.addEventListener('touchend', stopDrag)
})

onUnmounted(() => {
  window.removeEventListener('mouseup', stopDrag)
  window.removeEventListener('touchend', stopDrag)
})
</script>

<template>
  <Transition name="fade">
    <div v-if="isOpen" class="modal-backdrop">
      <div class="modal-content-wrap tactical-panel" :class="{ 'level': !analyzing && !generatingImage }">
        <!-- Mecha bracket corners inside the modal -->
        <div class="hud-bracket top-left"></div>
        <div class="hud-bracket top-right"></div>
        <div class="hud-bracket bottom-left"></div>
        <div class="hud-bracket bottom-right"></div>

        <!-- Modal Header -->
        <div class="modal-header">
          <div class="status-indicator">
            <span class="pulse-dot" :class="{ 'cyan': analyzing || generatingImage, 'green': !analyzing && !generatingImage }"></span>
            <span class="status-text">
              {{ (analyzing || generatingImage) ? 'CALCULATING TELEMETRY...' : 'DIAGNOSTIC REPORT' }}
            </span>
          </div>
          <button class="close-top-btn" @click="emit('close')" :disabled="analyzing || generatingImage">✕</button>
        </div>

        <!-- Modal Body -->
        <div class="modal-body">
          
          <!-- Analyzing state (Mechanical tactile loader) -->
          <div v-if="analyzing || generatingImage" class="analyzing-state">
            <div class="radar-box">
              <div class="radar-line"></div>
              <div class="radar-circle circle-1"></div>
              <div class="radar-circle circle-2"></div>
            </div>
            <div class="loading-console">
              <div 
                v-for="(log, index) in statusLogs" 
                :key="index"
                :class="['log-line', { 'blink-line': log.status === 'active', 'text-red': log.status === 'error' }]"
              >
                {{ log.text }}
              </div>
            </div>
          </div>

          <!-- Display results state -->
          <div v-else class="results-state">
            <!-- Sliding Before/After Comparison Card -->
            <div 
              v-if="capturedImage && masterpieceImage" 
              class="comparison-container"
              ref="comparisonRef"
              @mousedown="startDrag"
              @touchstart="startDrag"
              @mousemove="onDrag"
              @touchmove="onDrag"
            >
              <!-- After (Masterpiece) Image -->
              <div class="image-after">
                <img :src="masterpieceImage" alt="Masterpiece" :class="'filter-' + selectedFilter" />
                <span class="image-label label-after">AI MASTERPIECE</span>
              </div>

              <!-- Before (Captured) Image -->
              <div class="image-before" :style="{ clipPath: `polygon(0 0, ${clipPercent}% 0, ${clipPercent}% 100%, 0 100%)` }">
                <img :src="capturedImage" alt="Original" />
                <span class="image-label label-before">ORIGINAL</span>
              </div>

              <!-- Draggable Slider Handle -->
              <div class="slider-divider" :style="{ left: clipPercent + '%' }">
                <div class="slider-handle">
                  <span class="handle-arrow">&#9664;</span>
                  <span class="handle-arrow">&#9654;</span>
                </div>
              </div>
            </div>

            <!-- Fallback if images missing -->
            <div v-else-if="capturedImage" class="thumbnail-wrapper">
              <img :src="capturedImage" alt="Captured Frame" class="captured-thumbnail" />
              <div class="scanner-laser"></div>
              <span class="thumbnail-tag">SQUARE CAPTURE (1:1)</span>
            </div>

            <!-- Filter Selection Controls -->
            <div class="filter-controls-panel tactical-panel" v-if="masterpieceImage">
              <span class="filter-label">MASTERPIECE FILTER:</span>
              <div class="filter-options-grid">
                <button
                  v-for="filter in filterOptions"
                  :key="filter.id"
                  :class="['btn-tactical-small', { 'active': selectedFilter === filter.id }]"
                  @click="emit('updateFilter', filter.id)"
                >
                  {{ filter.name }}
                </button>
              </div>
            </div>

            <!-- Download Button Controls -->
            <div class="download-controls-panel" v-if="capturedImage">
              <button class="btn-tactical download-btn" @click="downloadImage(capturedImage, 'captured-original.jpg', 'none')">
                <span>↓</span> DOWNLOAD ORIGINAL
              </button>
              <button 
                v-if="masterpieceImage"
                class="btn-tactical success download-btn" 
                @click="downloadImage(masterpieceImage, 'nanobanana-masterpiece.jpg', selectedFilter)"
              >
                <span>↓</span> DOWNLOAD MASTERPIECE
              </button>
            </div>

            <!-- Diagnostic Feedback screen -->
            <div class="terminal-feedback">
              <div class="feedback-list" v-if="parsedAnalysis.length > 0">
                <div class="feedback-item composition">
                  <span class="item-tag">[구도 분석]</span>
                  <p class="item-text">{{ parsedAnalysis[0] }}</p>
                </div>
                
                <div class="feedback-item lighting" v-if="parsedAnalysis[1]">
                  <span class="item-tag">[조명 및 피사체]</span>
                  <p class="item-text">{{ parsedAnalysis[1] }}</p>
                </div>
                
                <div class="feedback-item action">
                  <span class="item-tag">[실행 가이드]</span>
                  <p class="item-text text-green">{{ analysisResult?.sketchGuidelines }}</p>
                </div>
              </div>
              
              <!-- Fallback if JSON missing / parsing fails -->
              <div v-else class="raw-feedback">
                {{ analysisResult?.compositionAnalysis || '분석 데이터를 읽을 수 없습니다.' }}
              </div>
            </div>
          </div>

        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <div class="footer-btn-group">
            <button 
              v-if="!analyzing && !generatingImage && masterpieceImage"
              class="btn-tactical success trace-btn"
              @click="emit('startTrace')"
            >
              ⊙ 구도 매칭하기 (TRACE MODE)
            </button>
            <button 
              class="btn-tactical dismiss-btn" 
              :class="{ 'success': !analyzing && !generatingImage && !masterpieceImage }" 
              :disabled="analyzing || generatingImage"
              @click="emit('close')"
            >
              {{ (analyzing || generatingImage) ? 'COMPILING FEED...' : 'DISMISS REPORT' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style lang="scss" scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Modal Overlay */
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(5, 8, 17, 0.85);
  backdrop-filter: blur(8px);
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  pointer-events: auto;
}

.modal-content-wrap {
  width: 90%;
  max-width: 440px;
  background: var(--bg-panel-trans);
  border: 1px solid var(--border-cyan);
  border-radius: 4px;
  position: relative;
  display: flex;
  flex-direction: column;
  box-shadow: 0 0 30px rgba(0, 255, 255, 0.15);
  overflow: hidden;
  
  &.level {
    border-color: rgba(57, 255, 20, 0.4);
    box-shadow: 0 0 30px rgba(57, 255, 20, 0.15);
  }
}

/* Inner mecha HUD brackets */
.hud-bracket {
  position: absolute;
  width: 16px;
  height: 16px;
  border-color: var(--neon-cyan);
  border-style: solid;
  pointer-events: none;
  z-index: 10;

  &.top-left { top: 10px; left: 10px; border-width: 2px 0 0 2px; }
  &.top-right { top: 10px; right: 10px; border-width: 2px 2px 0 0; }
  &.bottom-left { bottom: 10px; left: 10px; border-width: 0 0 2px 2px; }
  &.bottom-right { bottom: 10px; right: 10px; border-width: 0 2px 2px 0; }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(0, 255, 255, 0.15);
  padding: 14px 18px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 1px;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  
  &.green {
    background: var(--neon-green);
    box-shadow: 0 0 8px var(--neon-green);
  }
  &.cyan {
    background: var(--neon-cyan);
    box-shadow: 0 0 8px var(--neon-cyan);
    animation: normalPulse 1s infinite;
  }
}

@keyframes normalPulse {
  0% { opacity: 0.6; }
  50% { opacity: 1; }
  100% { opacity: 0.6; }
}

.close-top-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 14px;
  cursor: pointer;
  
  &:hover {
    color: var(--neon-cyan);
  }
  
  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
}

.modal-body {
  padding: 20px 18px;
  max-height: 60vh;
  overflow-y: auto;
}

/* Analyzing State */
.analyzing-state {
  display: flex;
  gap: 15px;
  align-items: center;
  padding: 10px 0;
}

.radar-box {
  position: relative;
  width: 60px;
  height: 60px;
  border: 1px solid rgba(0, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  flex-shrink: 0;
}

.radar-line {
  position: absolute;
  width: 100%;
  height: 1px;
  background: var(--neon-cyan);
  box-shadow: 0 0 4px var(--neon-cyan);
  animation: radarScan 2s linear infinite;
}

@keyframes radarScan {
  0% { transform: translateY(-30px); }
  100% { transform: translateY(30px); }
}

.radar-circle {
  position: absolute;
  border: 1px dashed rgba(0, 255, 255, 0.15);
  border-radius: 50%;
  
  &.circle-1 {
    width: 40px;
    height: 40px;
    animation: rotateCW 10s linear infinite;
  }
  &.circle-2 {
    width: 20px;
    height: 20px;
    animation: rotateCCW 6s linear infinite;
  }
}

@keyframes rotateCW { to { transform: rotate(360deg); } }
@keyframes rotateCCW { to { transform: rotate(-360deg); } }

.loading-console {
  flex: 1;
  font-size: 9px;
  color: var(--text-muted);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log-line {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.blink-line {
  color: var(--neon-cyan);
  animation: txtBlink 1s step-end infinite;
}

@keyframes txtBlink { 50% { opacity: 0.3; } }

/* Results State */
.results-state {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.thumbnail-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border: 1px solid var(--border-cyan);
  border-radius: 2px;
  overflow: hidden;
  background: #000;
}

.captured-thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.85;
}

.scanner-laser {
  position: absolute;
  width: 100%;
  height: 2px;
  background: var(--neon-green);
  box-shadow: 0 0 6px var(--neon-green);
  top: 0;
  left: 0;
  animation: laserScan 3s ease-in-out infinite;
}

@keyframes laserScan {
  0% { top: 0%; }
  50% { top: 100%; }
  100% { top: 0%; }
}

.thumbnail-tag {
  position: absolute;
  bottom: 6px;
  left: 6px;
  background: rgba(5, 8, 17, 0.85);
  font-size: 9px;
  padding: 2px 6px;
  border: 1px solid var(--border-cyan);
  color: var(--neon-cyan);
  letter-spacing: 0.5px;
}

.terminal-feedback {
  display: flex;
  flex-direction: column;
}

.feedback-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feedback-item {
  border-left: 2px solid var(--neon-cyan);
  padding-left: 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  
  &.action {
    border-color: var(--neon-green);
  }
}

.item-tag {
  font-size: 10px;
  color: var(--text-muted);
  font-weight: bold;
}

.item-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-primary);
}

.text-green {
  color: var(--neon-green);
}

.raw-feedback {
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.modal-footer {
  border-top: 1px solid rgba(0, 255, 255, 0.15);
  padding: 14px 18px;
  display: flex;
  justify-content: center;
}

.footer-btn-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.trace-btn {
  width: 100%;
  box-shadow: 0 0 10px rgba(57, 255, 20, 0.15);
}

.dismiss-btn {
  width: 100%;
}

/* Before / After Comparison Styles */
.comparison-container {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border: 1px solid var(--border-cyan);
  border-radius: 2px;
  overflow: hidden;
  background: #000;
  cursor: ew-resize;
  user-select: none;
  touch-action: none; /* Prevent scrolling when dragging on mobile */
}

.image-after,
.image-before {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }
}

.image-before {
  z-index: 2;
}

.image-after {
  z-index: 1;
}

.slider-divider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--neon-cyan);
  box-shadow: 0 0 8px var(--neon-cyan);
  transform: translateX(-50%);
  z-index: 10;
  pointer-events: none;
}

.slider-handle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 32px;
  height: 32px;
  background: var(--bg-panel);
  border: 2px solid var(--neon-cyan);
  border-radius: 50%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
  box-shadow: 0 0 10px rgba(0, 255, 255, 0.4);
  padding-bottom: 7px;
  
  .handle-arrow {
    font-size: 8px;
    color: var(--neon-cyan);
    line-height: 1;
  }
}

.image-label {
  position: absolute;
  bottom: 6px;
  background: rgba(5, 8, 17, 0.85);
  font-size: 9px;
  padding: 2px 6px;
  letter-spacing: 0.5px;
  z-index: 12;
  
  &.label-before {
    left: 6px;
    border: 1px solid var(--border-cyan);
    color: var(--text-muted);
  }
  
  &.label-after {
    right: 6px;
    border: 1px solid rgba(57, 255, 20, 0.4);
    color: var(--neon-green);
    text-shadow: 0 0 4px var(--neon-green);
  }
}

/* Filter Selection Controls */
.filter-controls-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 2px;
  border-color: var(--border-cyan);

  .filter-label {
    font-size: 10px;
    font-weight: bold;
    color: var(--text-muted);
  }

  .filter-options-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
}

/* Download buttons panel */
.download-controls-panel {
  display: flex;
  gap: 10px;
  width: 100%;

  .download-btn {
    flex: 1;
    font-size: 11px;
    padding: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
}
</style>
