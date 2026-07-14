<script setup>
import { computed } from 'vue'

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  feedback: {
    type: String,
    default: ''
  },
  analyzing: {
    type: Boolean,
    default: false
  },
  capturedImage: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close'])

// Parse exactly 3 bullet points from Gemini response
const parsedFeedback = computed(() => {
  if (!props.feedback) return []
  
  return props.feedback
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => {
      // Remove leading bullets like *, -, 1., 2., etc.
      return line.replace(/^[\*\-\d\.\s]+/, '')
    })
    .filter(line => line.length > 0)
    .slice(0, 3) // Limit to exactly 3 bullet points
})
</script>

<template>
  <Transition name="fade">
    <div v-if="isOpen" class="modal-backdrop">
      <div class="modal-content-wrap tactical-panel" :class="{ 'level': !analyzing }">
        <!-- Mecha bracket corners inside the modal -->
        <div class="hud-bracket top-left"></div>
        <div class="hud-bracket top-right"></div>
        <div class="hud-bracket bottom-left"></div>
        <div class="hud-bracket bottom-right"></div>

        <!-- Modal Header -->
        <div class="modal-header">
          <div class="status-indicator">
            <span class="pulse-dot" :class="{ 'cyan': analyzing, 'green': !analyzing }"></span>
            <span class="status-text">
              {{ analyzing ? 'CALCULATING TELEMETRY...' : 'DIAGNOSTIC REPORT' }}
            </span>
          </div>
          <button class="close-top-btn" @click="emit('close')" :disabled="analyzing">✕</button>
        </div>

        <!-- Modal Body -->
        <div class="modal-body">
          
          <!-- Analyzing state (Mechanical tactile loader) -->
          <div v-if="analyzing" class="analyzing-state">
            <div class="radar-box">
              <div class="radar-line"></div>
              <div class="radar-circle circle-1"></div>
              <div class="radar-circle circle-2"></div>
            </div>
            <div class="loading-console">
              <div class="log-line">> CAPTURED SQUARE FRAME (1:1)...</div>
              <div class="log-line">> SERIALIZING BITMAP TO BASE64...</div>
              <div class="log-line">> UPLOADING TO GEMINI-2.5-FLASH...</div>
              <div class="log-line blink-line">> COMPILING photography GUIDES...</div>
            </div>
          </div>

          <!-- Display results state -->
          <div v-else class="results-state">
            <!-- Captured square preview image thumbnail with scanning line overlay -->
            <div v-if="capturedImage" class="thumbnail-wrapper">
              <img :src="capturedImage" alt="Captured Frame" class="captured-thumbnail" />
              <div class="scanner-laser"></div>
              <span class="thumbnail-tag">SQUARE CAPTURE (1:1)</span>
            </div>

            <!-- Diagnostic Feedback screen -->
            <div class="terminal-feedback">
              <div class="feedback-list" v-if="parsedFeedback.length > 0">
                <div class="feedback-item composition">
                  <span class="item-tag">[구도와 프레이밍]</span>
                  <p class="item-text">{{ parsedFeedback[0] }}</p>
                </div>
                
                <div class="feedback-item lighting" v-if="parsedFeedback[1]">
                  <span class="item-tag">[조명과 노출]</span>
                  <p class="item-text">{{ parsedFeedback[1] }}</p>
                </div>
                
                <div class="feedback-item action" v-if="parsedFeedback[2]">
                  <span class="item-tag">[실행 가이드]</span>
                  <p class="item-text text-green">{{ parsedFeedback[2] }}</p>
                </div>
              </div>
              
              <!-- Fallback if parsing fails to get clean bullets -->
              <div v-else class="raw-feedback">
                {{ feedback }}
              </div>
            </div>
          </div>

        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <button 
            class="btn-tactical action-btn" 
            :class="{ 'success': !analyzing }" 
            :disabled="analyzing"
            @click="emit('close')"
          >
            {{ analyzing ? 'ANALYZING FEED...' : 'DISMISS REPORT' }}
          </button>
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

.action-btn {
  width: 100%;
}
</style>
