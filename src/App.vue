<script setup>
import { ref, onMounted } from 'vue'
import { GoogleGenerativeAI } from '@google/generative-ai'
import CameraPreview from './components/CameraPreview.vue'
import TelemetryOverlay from './components/TelemetryOverlay.vue'
import FeedbackPanel from './components/FeedbackPanel.vue'

const cameraPreview = ref(null)
const apiKey = ref('')
const tempApiKey = ref('')
const capturedImage = ref('')
const feedback = ref('')
const analyzing = ref(false)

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

// Convert base64 data to GenAI inline part
const base64ToGenerativePart = (base64Str, mimeType) => {
  const rawBase64 = base64Str.split(',')[1]
  return {
    inlineData: {
      data: rawBase64,
      mimeType
    }
  }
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
  feedback.value = ''
  modalOpen.value = true // Open the modal immediately to show loading scan

  try {
    const genAI = new GoogleGenerativeAI(apiKey.value)
    // Initialize gemini-2.5-flash
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const systemPrompt = `You are an expert professional photographer and composition mentor. 
Analyze the provided image frame taken by the user and give constructive feedback in exactly 3 short bullet points (Korean language).
Focus heavily on:
1. Composition & Framing (Rule of thirds, leading lines, head room)
2. Lighting & Exposure (Backlight issues, harsh shadows, contrast)
3. Actionable Next Step (e.g., "Step 1 meter forward", "Tilt the camera up slightly to catch the horizon")

Keep the tone supportive but sharp, actionable, and concise. Avoid generic fluff.`

    const imagePart = base64ToGenerativePart(frameData, 'image/jpeg')

    const result = await model.generateContent([systemPrompt, imagePart])
    const responseText = result.response.text()

    feedback.value = responseText
  } catch (error) {
    console.error('Gemini API call failed:', error)
    feedback.value = `[SYS_ERROR]: ANALYSIS FAILED.\n${error.message || 'Check network connection or API key validity.'}`
  } finally {
    analyzing.value = false
  }
}

const closeModal = () => {
  modalOpen.value = false
  feedback.value = ''
  capturedImage.value = ''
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
      <CameraPreview ref="cameraPreview" />
      <TelemetryOverlay />
    </main>

    <!-- Interactive Dashboard Footer (Always visible below the square video) -->
    <footer class="cockpit-dashboard">
      <!-- Status Readout Header -->
      <div class="status-panel tactical-panel">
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
      <div v-if="showSettings || !apiKey" class="settings-inline-panel tactical-panel">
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
        <button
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
      :feedback="feedback"
      :analyzing="analyzing"
      :captured-image="capturedImage"
      @close="closeModal"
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
</style>
