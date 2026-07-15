<script setup>
import { ref, onMounted } from 'vue'
import CameraPreview from './components/CameraPreview.vue'
import TelemetryOverlay from './components/TelemetryOverlay.vue'
import FeedbackPanel from './components/FeedbackPanel.vue'
import { analyzePhoto, generateImage } from './services/ai'

const cameraPreview = ref(null)
const apiKey = ref('')
const tempApiKey = ref('')
const capturedImage = ref('')
const analyzing = ref(false)

// Pivot states: masterpiece and tracing mode
const generatingImage = ref(false)
const masterpieceImage = ref('')
const analysisResult = ref(null)
const statusLogs = ref([])

const traceModeActive = ref(false)
const traceOpacity = ref(0.35)
const traceBlendMode = ref('normal')
const masterpieceFilter = ref('none')

// Modal display controls
const modalOpen = ref(false)
const showSettings = ref(false)

// Load API Key on start
onMounted(() => {
  const envKey = import.meta.env.VITE_GEMINI_API_KEY
  if (envKey && envKey !== 'YOUR_GEMINI_API_KEY_HERE') {
    apiKey.value = envKey
  } else {
    apiKey.value = localStorage.getItem('SNAPSHOT_TUTOR_API_KEY') || ''
  }
  tempApiKey.value = apiKey.value
})

const saveApiKey = () => {
  apiKey.value = tempApiKey.value
  localStorage.setItem('SNAPSHOT_TUTOR_API_KEY', tempApiKey.value)
  showSettings.value = false
}

const analyzeFrame = async () => {
  if (!apiKey.value) {
    showSettings.value = true
    alert('CALIBRATION REQUIRED: Please enter your Gemini API key in Key Config first.')
    return
  }

  const frameData = cameraPreview.value?.captureFrame()
  if (!frameData) {
    alert('SYS_ERROR: Failed to capture video frame. Make sure camera feed is active.')
    return
  }

  capturedImage.value = frameData
  analyzing.value = true
  generatingImage.value = true
  analysisResult.value = null
  masterpieceImage.value = ''
  
  // Set up loader sequence logs
  statusLogs.value = [
    { text: '> CAPTURED SQUARE FRAME (1:1)...', status: 'done' },
    { text: '> SERIALIZING BITMAP TO BASE64...', status: 'done' },
    { text: '> ANALYZING SCENE COMPOSITION (GEMINI)...', status: 'active' }
  ]
  modalOpen.value = true

  try {
    // 1. Analyze user photo
    const result = await analyzePhoto(frameData, apiKey.value)
    analysisResult.value = result
    
    statusLogs.value[2].status = 'done'
    statusLogs.value.push({ text: '> ANALYSIS LOGGED SUCCESSFULLY.', status: 'done' })
    statusLogs.value.push({ text: '> RE-IMAGINING MASTERPIECE SCENE (IMAGEN)...', status: 'active' })
    
    // Stop gemini analyzing indicator
    analyzing.value = false

    // 2. Generate optimized masterpiece image
    const imageUrl = await generateImage(result.imageGenPrompt)
    masterpieceImage.value = imageUrl
    
    statusLogs.value[4].status = 'done'
    statusLogs.value.push({ text: '> MASTERPIECE COMPILED. CALIBRATION STEPS ACQUIRED.', status: 'done' })
    generatingImage.value = false
  } catch (error) {
    console.error('AI Processing Pipeline failure:', error)
    
    // Update active log to show error
    const activeLog = statusLogs.value.find(log => log.status === 'active')
    if (activeLog) {
      activeLog.status = 'error'
      activeLog.text = `[SYS_ERROR] PIPELINE INTERRUPTED.`
    }
    
    statusLogs.value.push({ 
      text: `> ERROR DETAIL: ${error.message || 'Check connection or key calibration'}`, 
      status: 'error' 
    })
    
    analysisResult.value = {
      compositionAnalysis: `[시스템 오류]: 분석 또는 이미지 생성을 완료하지 못했습니다.\n${error.message || '네트워크 상태와 API 키 유효성을 점검하십시오.'}`,
      imageGenPrompt: '',
      sketchGuidelines: '시스템 오류 발생. 가이드 동기화 실패.'
    }
    analyzing.value = false
    generatingImage.value = false
  }
}

const closeModal = () => {
  modalOpen.value = false
  capturedImage.value = ''
  masterpieceImage.value = ''
  analysisResult.value = null
  statusLogs.value = []
}

const activateTrace = () => {
  modalOpen.value = false
  traceModeActive.value = true
}

const deactivateTrace = () => {
  traceModeActive.value = false
}
</script>

<template>
  <!-- Cybernetic Overlay scanlines -->
  <div class="crt-overlay"></div>

  <div class="cockpit-container">
    <!-- Outer mecha HUD brackets -->
    <div class="hud-bracket top-left"></div>
    <div class="hud-bracket top-right"></div>
    <div class="hud-bracket bottom-left"></div>
    <div class="hud-bracket bottom-right"></div>

    <!-- Application Top Bar -->
    <header class="cockpit-header">
      <div class="logo-box">
        <h1 class="title-main glitch-text">SNAPSHOT TUTOR</h1>
        <span class="sub-system">A.I. PHOTOGRAPHY COMPOSITION COMPILER</span>
      </div>
      <div class="telemetry-box">
        <div class="telemetry-readout">SYS.VER: 2.5-FLASH</div>
        <div class="telemetry-readout text-green">FEED: STABLE</div>
      </div>
    </header>

    <!-- Main Viewfinder Section (Locked to 1:1 Square aspect ratio) -->
    <main class="viewfinder-section">
      <CameraPreview
        ref="cameraPreview"
        :trace-mode-active="traceModeActive"
        :masterpiece-image="masterpieceImage"
        :trace-opacity="traceOpacity"
        :trace-blend-mode="traceBlendMode"
        :masterpiece-filter="masterpieceFilter"
      />
      <TelemetryOverlay />
      
      <!-- Viewfinder HUD link indicator when trace mode is on -->
      <div v-if="traceModeActive" class="trace-hud-warning-badge">
        <span class="warning-dot"></span>
        TRACING LINK ACTIVE
      </div>
    </main>

    <!-- Interactive Dashboard Footer (Always visible below the square video) -->
    <footer class="cockpit-dashboard">
      <!-- Status Readout Header -->
      <div v-if="!traceModeActive" class="status-panel tactical-panel">
        <div class="readout-group">
          <div class="readout-item">
            <span class="readout-label">SYSTEM_CORE:</span>
            <span class="readout-value text-green">ONLINE</span>
          </div>
          <div class="readout-item">
            <span class="readout-label">API_CALIBRATION:</span>
            <span :class="['readout-value', apiKey ? 'text-green' : 'text-red']">
              {{ apiKey ? 'CONNECTED' : 'MISSING' }}
            </span>
          </div>
        </div>
        
        <button class="settings-toggle-btn" @click="showSettings = !showSettings">
          {{ showSettings ? '[ CLOSE CONFIG ]' : '[ KEY CONFIG ]' }}
        </button>
      </div>

      <!-- Config panel (shown inline if key is missing or key config toggled) -->
      <div v-if="!traceModeActive && (showSettings || !apiKey)" class="settings-inline-panel tactical-panel">
        <div class="settings-title">GEMINI SDK CALIBRATION</div>
        <p class="settings-desc">
          Input your Gemini API key from Google AI Studio. Stored locally in sandbox.
        </p>
        <div class="input-group">
          <input
            v-model="tempApiKey"
            type="password"
            placeholder="AIzaSy..."
            class="input-tactical"
          />
          <button class="btn-tactical success" @click="saveApiKey">CONNECT</button>
        </div>
      </div>

      <!-- Main Action Controls (Always immediately visible) -->
      <div class="dashboard-controls">
        <!-- Trace mode cockpit controller panel -->
        <div v-if="traceModeActive" class="trace-cockpit-panel">
          <div class="trace-info-hud tactical-panel">
            <div class="trace-hud-left">
              <div class="trace-status-title glitch-text">◆ REFERENCE LINK ACTIVE ◆</div>
              <div class="trace-hud-desc">{{ analysisResult?.sketchGuidelines || '구도를 맞춰보세요' }}</div>
            </div>
            <div class="trace-reference-mini" v-if="masterpieceImage">
              <img :src="masterpieceImage" alt="Masterpiece reference" :class="'filter-' + masterpieceFilter" />
              <div class="mini-tag">REF</div>
            </div>
          </div>

          <div class="trace-adjustments tactical-panel">
            <div class="slider-group">
              <label class="slider-label">
                <span>HUD OVERLAY OPACITY:</span>
                <span class="slider-value text-cyan">{{ Math.round(traceOpacity * 100) }}%</span>
              </label>
              <input 
                type="range" 
                min="0.1" 
                max="0.9" 
                step="0.05" 
                v-model.number="traceOpacity" 
                class="tactical-slider" 
              />
            </div>

            <div class="blend-group">
              <span class="blend-label">HUD RENDER MODE:</span>
              <div class="btn-group-tactical">
                <button 
                  v-for="mode in ['normal', 'blueprint', 'difference']" 
                  :key="mode"
                  :class="['btn-tactical-small', { 'active': traceBlendMode === mode }]"
                  @click="traceBlendMode = mode"
                >
                  {{ mode.toUpperCase() }}
                </button>
              </div>
            </div>

            <div class="blend-group filter-select-group">
              <span class="blend-label">HUD FILTER:</span>
              <div class="btn-group-tactical filter-options-grid-mini">
                <button 
                  v-for="filter in [
                    { id: 'none', name: 'ORIG' },
                    { id: 'cyberpunk', name: 'CYBER' },
                    { id: 'blueprint', name: 'PRINT' },
                    { id: 'grayscale', name: 'MONO' },
                    { id: 'vintage', name: 'VINT' }
                  ]" 
                  :key="filter.id"
                  :class="['btn-tactical-small', { 'active': masterpieceFilter === filter.id }]"
                  @click="masterpieceFilter = filter.id"
                >
                  {{ filter.name }}
                </button>
              </div>
            </div>
          </div>

          <button class="btn-tactical danger action-btn exit-trace-btn" @click="deactivateTrace">
            [ EXIT TRACE MODE ]
          </button>
        </div>

        <!-- Normal control button -->
        <button
          v-else
          class="btn-tactical action-btn"
          :class="{ 'success': apiKey && !analyzing }"
          :disabled="analyzing || !apiKey"
          @click="analyzeFrame"
        >
          <span class="btn-icon">⊙</span>
          ANALYZE FRAME (1:1)
        </button>
      </div>
    </footer>

    <!-- Feedback Modal Panel -->
    <FeedbackPanel
      :is-open="modalOpen"
      :analyzing="analyzing"
      :generating-image="generatingImage"
      :captured-image="capturedImage"
      :masterpiece-image="masterpieceImage"
      :analysis-result="analysisResult"
      :status-logs="statusLogs"
      :selected-filter="masterpieceFilter"
      @updateFilter="val => masterpieceFilter = val"
      @close="closeModal"
      @startTrace="activateTrace"
    />
  </div>
</template>

<style lang="scss">
.cockpit-header {
  background: var(--bg-panel);
  border-bottom: 2px solid var(--border-cyan);
  padding: 12px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 100;
  
  .logo-box {
    display: flex;
    flex-direction: column;
  }
  
  .title-main {
    font-size: 18px;
    font-weight: 900;
    color: var(--neon-cyan);
    letter-spacing: 1.5px;
    text-shadow: 0 0 8px rgba(0, 255, 255, 0.4);
  }
  
  .sub-system {
    font-size: 8px;
    color: var(--text-muted);
    letter-spacing: 1px;
    margin-top: 2px;
  }
  
  .telemetry-box {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
  }
  
  .telemetry-readout {
    font-size: 9px;
    letter-spacing: 0.5px;
    color: var(--text-muted);
    
    &.text-green {
      color: var(--neon-green);
    }
  }
}

.viewfinder-section {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1; /* Keep viewfinder square on all devices */
  overflow: hidden;
  border-bottom: 2px solid var(--border-cyan);
  flex-shrink: 0;
}

.cockpit-dashboard {
  background: rgba(5, 8, 17, 0.95);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 18px;
  z-index: 100;
  flex: 1;
  justify-content: center;
}

/* Status Dashboard Grid */
.status-panel {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 2px;
  border: 1px solid rgba(0, 255, 255, 0.15);
}

.readout-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.readout-item {
  display: flex;
  gap: 8px;
  font-size: 10px;
}

.readout-label {
  color: var(--text-muted);
}

.readout-value {
  font-weight: bold;
  
  &.text-green {
    color: var(--neon-green);
    text-shadow: 0 0 4px var(--neon-green);
  }
  
  &.text-red {
    color: var(--neon-red);
    text-shadow: 0 0 4px var(--neon-red);
  }
}

.settings-toggle-btn {
  background: none;
  border: none;
  color: var(--neon-cyan);
  font-family: var(--font-mono);
  font-size: 9px;
  cursor: pointer;
  
  &:hover {
    text-shadow: 0 0 4px var(--neon-cyan);
  }
}

/* Inline Config Panel */
.settings-inline-panel {
  padding: 12px;
  border-radius: 2px;
  border: 1px solid var(--border-cyan);
  display: flex;
  flex-direction: column;
  gap: 8px;
  animation: slideDown 0.25s ease-out;

  .settings-title {
    font-size: 11px;
    color: var(--neon-cyan);
    font-weight: bold;
    letter-spacing: 0.5px;
  }
  
  .settings-desc {
    font-size: 9px;
    color: var(--text-muted);
    line-height: 1.3;
  }
  
  .input-group {
    display: flex;
    gap: 8px;
  }
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.dashboard-controls {
  display: flex;
  justify-content: center;
  width: 100%;
}

.action-btn {
  width: 100%;
  max-width: 360px;
  font-size: 13px;
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 0 10px rgba(0, 255, 255, 0.1);
  
  .btn-icon {
    font-size: 16px;
    font-weight: bold;
  }
}

/* Trace Mode Cockpit Dashboard Styles */
.trace-hud-warning-badge {
  position: absolute;
  top: 15px;
  right: 15px;
  z-index: 15;
  font-size: 10px;
  letter-spacing: 0.5px;
  color: var(--neon-cyan);
  background: rgba(5, 8, 17, 0.85);
  border: 1px solid var(--border-cyan);
  padding: 4px 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 2px;
  box-shadow: 0 0 8px rgba(0, 255, 255, 0.2);
  animation: traceBlink 1.5s step-end infinite;

  .warning-dot {
    width: 6px;
    height: 6px;
    background: var(--neon-cyan);
    box-shadow: 0 0 6px var(--neon-cyan);
    border-radius: 50%;
    display: inline-block;
  }
}

@keyframes traceBlink {
  50% { opacity: 0.4; }
}

.trace-cockpit-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  max-width: 360px;
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.trace-info-hud {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 2px;
  border-color: var(--border-cyan);
  
  .trace-hud-left {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 1;
    text-align: left;
    padding-right: 10px;
  }
  
  .trace-status-title {
    font-size: 11px;
    color: var(--neon-cyan);
    font-weight: bold;
    letter-spacing: 0.5px;
    text-shadow: 0 0 4px var(--neon-cyan);
  }
  
  .trace-hud-desc {
    font-size: 10px;
    color: var(--text-primary);
    line-height: 1.3;
  }
  
  .trace-reference-mini {
    position: relative;
    width: 42px;
    height: 42px;
    border: 1px solid var(--border-cyan);
    border-radius: 2px;
    overflow: hidden;
    flex-shrink: 0;
    
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .mini-tag {
      position: absolute;
      bottom: 0;
      right: 0;
      font-size: 7px;
      font-weight: bold;
      background: rgba(0, 0, 0, 0.85);
      color: var(--neon-cyan);
      padding: 0 2px;
      border-top-left-radius: 2px;
      border-left: 1px solid var(--border-cyan);
      border-top: 1px solid var(--border-cyan);
    }
  }
}

.trace-adjustments {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 2px;
  border-color: var(--border-cyan);
  
  .slider-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  
  .slider-label {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: var(--text-muted);
    font-weight: bold;
  }
  
  .tactical-slider {
    width: 100%;
    accent-color: var(--neon-cyan);
    height: 4px;
    background: rgba(0, 255, 255, 0.15);
    border: 1px solid rgba(0, 255, 255, 0.3);
    outline: none;
    cursor: pointer;
  }
  
  .blend-group {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
    color: var(--text-muted);
    font-weight: bold;
    
    &.filter-select-group {
      margin-top: 4px;
    }
  }
  
  .btn-group-tactical {
    display: flex;
    gap: 4px;
  }
  
  .filter-options-grid-mini {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    justify-content: flex-end;
    max-width: 220px;
  }
  
  .btn-tactical-small {
    font-size: 8px;
    padding: 3px 6px;
    background: rgba(0, 255, 255, 0.05);
    border: 1px solid var(--border-cyan);
    color: var(--text-muted);
    cursor: pointer;
    font-family: var(--font-mono);
    text-transform: uppercase;
    transition: all 0.15s ease;
    
    &.active {
      background: rgba(0, 255, 255, 0.2);
      border-color: var(--neon-cyan);
      color: var(--neon-cyan);
      text-shadow: 0 0 4px var(--neon-cyan);
    }
    
    &:hover {
      color: var(--neon-cyan);
      border-color: var(--neon-cyan);
    }
  }
}

.exit-trace-btn {
  box-shadow: 0 0 10px rgba(255, 51, 102, 0.15);
}
</style>
