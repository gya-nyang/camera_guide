<script setup>
import { ref, onMounted } from 'vue'
import { GoogleGenerativeAI } from '@google/generative-ai'
import CameraPreview from './components/CameraPreview.vue'
import TelemetryOverlay from './components/TelemetryOverlay.vue'
import FeedbackPanel from './components/FeedbackPanel.vue'

const cameraPreview = ref(null)
const apiKey = ref('')
const capturedImage = ref('')
const feedback = ref('')
const analyzing = ref(false)

// Load API Key on start
onMounted(() => {
  const envKey = import.meta.env.VITE_GEMINI_API_KEY
  if (envKey && envKey !== 'YOUR_GEMINI_API_KEY_HERE') {
    apiKey.value = envKey
  } else {
    apiKey.value = localStorage.getItem('SNAPSHOT_TUTOR_API_KEY') || ''
  }
})

const updateApiKey = (newKey) => {
  apiKey.value = newKey
  localStorage.setItem('SNAPSHOT_TUTOR_API_KEY', newKey)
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

  try {
    const genAI = new GoogleGenerativeAI(apiKey.value)
    // Initialize gemini-2.5-flash (multimodal vision processing)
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

    <!-- Main Viewfinder Section -->
    <main class="viewfinder-section">
      <CameraPreview ref="cameraPreview" />
      <TelemetryOverlay />
    </main>

    <!-- Interactive Dashboard Footer -->
    <footer class="cockpit-dashboard">
      <!-- Capture and Action controls -->
      <div class="dashboard-controls">
        <button
          class="btn-tactical action-btn"
          :class="{ 'success': !analyzing }"
          :disabled="analyzing || !apiKey"
          @click="analyzeFrame"
        >
          <span class="btn-icon">⊙</span>
          {{ analyzing ? 'ANALYZING...' : 'ANALYZE FRAME' }}
        </button>
      </div>

      <!-- Feedback diagnostic panel -->
      <FeedbackPanel
        :feedback="feedback"
        :analyzing="analyzing"
        :captured-image="capturedImage"
        :api-key="apiKey"
        @update:apiKey="updateApiKey"
      />
    </footer>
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
  flex: 1;
  min-height: 280px;
  border-bottom: 2px solid var(--border-cyan);
}

.cockpit-dashboard {
  background: rgba(5, 8, 17, 0.95);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 18px;
  z-index: 100;
}

.dashboard-controls {
  display: flex;
  justify-content: center;
}

.action-btn {
  width: 100%;
  max-width: 360px;
  font-size: 14px;
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 0 10px rgba(0, 255, 255, 0.1);
  
  .btn-icon {
    font-size: 18px;
    font-weight: bold;
  }
}
</style>
