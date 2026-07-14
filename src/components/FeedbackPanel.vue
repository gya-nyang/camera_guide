<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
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
  },
  apiKey: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:apiKey', 'analyze'])

const showSettings = ref(false)
const localKey = ref(props.apiKey)

watch(() => props.apiKey, (newVal) => {
  localKey.value = newVal
})

const saveApiKey = () => {
  emit('update:apiKey', localKey.value)
  showSettings.value = false
}

// Parse exactly 3 bullet points from Gemini response
const parsedFeedback = computed(() => {
  if (!props.feedback) return []
  
  // Clean markdown bolding and bullet markers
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

const hasApiKey = computed(() => {
  return props.apiKey && props.apiKey.trim().length > 0
})
</script>

<template>
  <div class="feedback-panel-container tactical-panel" :class="{ 'level': hasApiKey && !analyzing }">
    <!-- Top Header status bar -->
    <div class="panel-header">
      <div class="status-indicator">
        <span class="pulse-dot" :class="{ 'red': !hasApiKey, 'green': hasApiKey && !analyzing, 'cyan': analyzing }"></span>
        <span class="status-text">
          {{ analyzing ? 'PROCESSING FRAME...' : (hasApiKey ? 'A.I. TUTOR READY' : 'NO API KEY DETECTED') }}
        </span>
      </div>
      <button class="settings-toggle-btn" @click="showSettings = !showSettings">
        {{ showSettings ? '[ CLOSE ]' : '[ KEY CONFIG ]' }}
      </button>
    </div>

    <!-- API Key settings view -->
    <div v-if="showSettings" class="settings-block">
      <div class="settings-title">GEMINI SDK CALIBRATION</div>
      <p class="settings-desc">
        Enter your Gemini API key from Google AI Studio. The key is stored locally in your browser.
      </p>
      <div class="input-group">
        <input
          v-model="localKey"
          type="password"
          placeholder="AIzaSy..."
          class="input-tactical"
        />
        <button class="btn-tactical success" @click="saveApiKey">SAVE</button>
      </div>
    </div>

    <!-- Main Content Area -->
    <div class="panel-body" v-else>
      <!-- Analyzing state (Mechanical tactile loader) -->
      <div v-if="analyzing" class="analyzing-state">
        <div class="radar-box">
          <div class="radar-line"></div>
          <div class="radar-circle circle-1"></div>
          <div class="radar-circle circle-2"></div>
        </div>
        <div class="loading-console">
          <div class="log-line">> EXTRACTING BITMAP FROM FRAME...</div>
          <div class="log-line">> ESTABLISHING CONNECTION TO GEMINI-2.5-FLASH...</div>
          <div class="log-line">> ANALYZING COMPOSITION TELEMETRY...</div>
          <div class="log-line blink-line">> PROCESSING REAL-TIME feedback...</div>
        </div>
      </div>

      <!-- Static state when no analysis yet -->
      <div v-else-if="!feedback" class="empty-state">
        <div class="empty-icon">📷</div>
        <p class="empty-desc">
          Aim at a subject, align the leveler, and tap <strong>ANALYZE FRAME</strong> to receive professional feedback on composition and lighting.
        </p>
        <div v-if="!hasApiKey" class="warning-box">
          [!] SETUP REQUIRED: Click KEY CONFIG above to connect your Gemini API Key before starting analysis.
        </div>
      </div>

      <!-- Display results state -->
      <div v-else class="results-state">
        <!-- Captured preview image thumbnail with scanning line overlay -->
        <div v-if="capturedImage" class="thumbnail-wrapper">
          <img :src="capturedImage" alt="Captured Frame" class="captured-thumbnail" />
          <div class="scanner-laser"></div>
          <span class="thumbnail-tag">LAST CAPTURE</span>
        </div>

        <!-- Diagnostic Feedback screen -->
        <div class="terminal-feedback">
          <div class="terminal-title">DIAGNOSTIC REPORT:</div>
          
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
  </div>
</template>

<style lang="scss" scoped>
.feedback-panel-container {
  padding: 15px;
  border-radius: 4px;
  min-height: 190px;
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(0, 255, 255, 0.15);
  padding-bottom: 8px;
  margin-bottom: 12px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: bold;
  letter-spacing: 0.5px;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  
  &.red {
    background: var(--neon-red);
    box-shadow: 0 0 8px var(--neon-red);
  }
  
  &.green {
    background: var(--neon-green);
    box-shadow: 0 0 8px var(--neon-green);
    animation: normalPulse 2s infinite;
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

.settings-toggle-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 10px;
  cursor: pointer;
  
  &:hover {
    color: var(--neon-cyan);
  }
}

.settings-block {
  padding: 10px 0;
  
  .settings-title {
    font-size: 13px;
    color: var(--neon-cyan);
    margin-bottom: 6px;
    letter-spacing: 1px;
  }
  
  .settings-desc {
    font-size: 11px;
    color: var(--text-muted);
    margin-bottom: 12px;
    line-height: 1.4;
  }
  
  .input-group {
    display: flex;
    gap: 8px;
  }
}

.panel-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 15px 5px;
  text-align: center;
}

.empty-icon {
  font-size: 26px;
  margin-bottom: 10px;
  opacity: 0.65;
}

.empty-desc {
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.6;
}

.warning-box {
  margin-top: 12px;
  padding: 8px;
  background: rgba(255, 51, 102, 0.08);
  border: 1px dashed var(--neon-red);
  color: var(--neon-red);
  font-size: 9px;
  border-radius: 2px;
  line-height: 1.4;
}

/* Analyzing State */
.analyzing-state {
  display: flex;
  gap: 15px;
  align-items: center;
  padding: 10px 5px;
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

@keyframes rotateCW {
  to { transform: rotate(360deg); }
}

@keyframes rotateCCW {
  to { transform: rotate(-360deg); }
}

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

@keyframes txtBlink {
  50% { opacity: 0.3; }
}

/* Results State */
.results-state {
  display: flex;
  gap: 15px;
  
  @media (max-width: 480px) {
    flex-direction: column;
  }
}

.thumbnail-wrapper {
  position: relative;
  width: 110px;
  height: 110px;
  border: 1px solid var(--border-cyan);
  border-radius: 2px;
  overflow: hidden;
  flex-shrink: 0;
  
  @media (max-width: 480px) {
    width: 100%;
    height: 90px;
  }
}

.captured-thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.8;
}

.scanner-laser {
  position: absolute;
  width: 100%;
  height: 2px;
  background: var(--neon-green);
  box-shadow: 0 0 6px var(--neon-green);
  top: 0;
  left: 0;
  animation: laserScan 2.5s ease-in-out infinite;
}

@keyframes laserScan {
  0% { top: 0%; }
  50% { top: 100%; }
  100% { top: 0%; }
}

.thumbnail-tag {
  position: absolute;
  bottom: 2px;
  left: 2px;
  background: rgba(5, 8, 17, 0.85);
  font-size: 8px;
  padding: 1px 4px;
  border: 1px solid var(--border-cyan);
  color: var(--neon-cyan);
}

.terminal-feedback {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.terminal-title {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--neon-cyan);
  margin-bottom: 6px;
  text-transform: uppercase;
}

.feedback-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.feedback-item {
  border-left: 2px solid var(--neon-cyan);
  padding-left: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  
  &.action {
    border-color: var(--neon-green);
  }
}

.item-tag {
  font-size: 9px;
  color: var(--text-muted);
  font-weight: bold;
}

.item-text {
  font-size: 12px;
  line-height: 1.4;
  color: var(--text-primary);
}

.text-green {
  color: var(--neon-green);
}

.raw-feedback {
  font-size: 11px;
  line-height: 1.5;
  white-space: pre-wrap;
}
</style>
