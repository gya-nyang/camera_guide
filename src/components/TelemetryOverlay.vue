<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const beta = ref(0)  // Pitch: front-back tilt (-180 to 180)
const gamma = ref(0) // Roll: left-right tilt (-90 to 90)
const permissionStatus = ref('default') // 'default', 'granted', 'denied', 'unsupported'
const isLevel = ref(false)

const canvasRef = ref(null)
let animationFrameId = null

// Check for permission requirement on load
onMounted(() => {
  checkPermissionRequirement()
})

onUnmounted(() => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  window.removeEventListener('deviceorientation', handleOrientation)
})

const checkPermissionRequirement = () => {
  if (typeof DeviceOrientationEvent !== 'undefined') {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      // iOS 13+ requires explicit permission request
      permissionStatus.value = 'default'
    } else {
      // Android / Older iOS / Desktops do not require permission request
      permissionStatus.value = 'granted'
      window.addEventListener('deviceorientation', handleOrientation)
      startCanvasLoop()
    }
  } else {
    permissionStatus.value = 'unsupported'
  }
}

const requestPermission = async () => {
  if (
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission === 'function'
  ) {
    try {
      const response = await DeviceOrientationEvent.requestPermission()
      if (response === 'granted') {
        permissionStatus.value = 'granted'
        window.addEventListener('deviceorientation', handleOrientation)
        startCanvasLoop()
      } else {
        permissionStatus.value = 'denied'
      }
    } catch (e) {
      console.error('Sensor permission error:', e)
      permissionStatus.value = 'denied'
    }
  } else {
    // Unsupported or already granted implicitly
    permissionStatus.value = 'granted'
    window.addEventListener('deviceorientation', handleOrientation)
    startCanvasLoop()
  }
}

const handleOrientation = (e) => {
  // Extract angles
  beta.value = e.beta || 0
  gamma.value = e.gamma || 0
  
  // A device is level when pitch (beta) and roll (gamma) are near 0 (e.g. within 1.5 degrees)
  isLevel.value = Math.abs(gamma.value) < 1.5 && Math.abs(beta.value) < 1.5
}

const startCanvasLoop = () => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  drawLeveler()
}

const drawLeveler = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  
  ctx.clearRect(0, 0, width, height)
  
  const centerX = width / 2
  const centerY = height / 2
  
  // Level status check
  const levelState = Math.abs(gamma.value) < 1.5 && Math.abs(beta.value) < 1.5
  isLevel.value = levelState
  
  const neonColor = levelState ? '#39ff14' : '#00ffff'
  const glowColor = levelState ? 'rgba(57, 255, 20, 0.4)' : 'rgba(0, 255, 255, 0.3)'
  
  ctx.strokeStyle = neonColor
  ctx.fillStyle = neonColor
  ctx.shadowColor = glowColor
  ctx.shadowBlur = 6
  ctx.lineWidth = 1.5
  
  // 1. Draw outer crosshair ticks
  ctx.beginPath()
  ctx.moveTo(centerX - 80, centerY)
  ctx.lineTo(centerX - 55, centerY)
  ctx.moveTo(centerX + 55, centerY)
  ctx.lineTo(centerX + 80, centerY)
  ctx.moveTo(centerX, centerY - 80)
  ctx.lineTo(centerX, centerY - 55)
  ctx.moveTo(centerX, centerY + 55)
  ctx.lineTo(centerX, centerY + 80)
  ctx.stroke()
  
  // 2. Central stabilizing circle
  ctx.beginPath()
  ctx.arc(centerX, centerY, 35, 0, 2 * Math.PI)
  ctx.stroke()
  
  // 3. Center dot (fixed)
  ctx.beginPath()
  ctx.arc(centerX, centerY, 3, 0, 2 * Math.PI)
  ctx.fill()
  
  // 4. Horizon Stabilizing Line (Roll & Pitch)
  // We rotate it by -roll to keep it parallel to the real horizon
  const rollRad = (gamma.value * Math.PI) / 180
  const pitchOffset = beta.value * 1.5 // map pitch angle to pixels
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.rotate(-rollRad)
  
  // Draw leveler horizon lines
  ctx.beginPath()
  ctx.lineWidth = 2.5
  ctx.moveTo(-110, pitchOffset)
  ctx.lineTo(-45, pitchOffset)
  ctx.moveTo(45, pitchOffset)
  ctx.lineTo(110, pitchOffset)
  ctx.stroke()
  
  // Draw pitch ladder notches on the rotating axis
  ctx.lineWidth = 1
  for (let i = -30; i <= 30; i += 15) {
    if (i === 0) continue
    const y = -i * 1.5 + pitchOffset
    if (Math.abs(y) < 100) {
      ctx.beginPath()
      ctx.moveTo(-15, y)
      ctx.lineTo(15, y)
      ctx.stroke()
      ctx.font = '8px Courier New, monospace'
      ctx.fillText(`${i}°`, 20, y + 3)
    }
  }
  
  ctx.restore()
  
  // 5. Digital Readout (Cockpit Telemetry style)
  ctx.shadowBlur = 2
  ctx.font = '12px Courier New, monospace'
  
  // Left: Pitch
  ctx.fillText(`PITCH [${beta.value.toFixed(1)}°]`, centerX - 150, centerY - 95)
  // Right: Roll
  ctx.fillText(`ROLL  [${gamma.value.toFixed(1)}°]`, centerX + 50, centerY - 95)
  
  // Center HUD Header
  if (levelState) {
    ctx.font = 'bold 9px Courier New, monospace'
    ctx.fillText('HORIZON LOCK', centerX - 32, centerY - 45)
  }
  
  animationFrameId = requestAnimationFrame(drawLeveler)
}
</script>

<template>
  <div class="telemetry-overlay-container">
    <!-- Rule of Thirds Grid Lines -->
    <div :class="['grid-overlay', { 'level': isLevel }]">
      <div v-for="n in 9" :key="n" class="grid-cell"></div>
    </div>

    <!-- Real-time Leveler Canvas -->
    <canvas ref="canvasRef" class="leveler-canvas" v-show="permissionStatus === 'granted'"></canvas>

    <!-- Permission / Calibration Overlay (Needed on iOS) -->
    <div v-if="permissionStatus === 'default'" class="sensor-prompt-overlay">
      <div class="tactical-panel sensor-prompt-card">
        <h4 class="prompt-title">TELEMETRY SYSTEM OFFLINE</h4>
        <p class="prompt-desc">
          Composition leveler requires Device Orientation telemetry to calculate real-time alignment.
        </p>
        <button class="btn-tactical" @click="requestPermission">
          CONNECT SENSORS
        </button>
      </div>
    </div>
    
    <!-- Unsupported Message (e.g. Desktops without accelerometer) -->
    <div v-else-if="permissionStatus === 'unsupported'" class="sensor-info-badge">
      <span class="badge-dot text-red"></span>
      SENSORS: OFFLINE (DESKTOP EMULATOR)
    </div>
    <div v-else class="sensor-info-badge">
      <span class="badge-dot" :class="{ 'level': isLevel }"></span>
      TELEMETRY ACTIVE ({{ isLevel ? 'LKD' : 'TRK' }})
    </div>
  </div>
</template>

<style lang="scss" scoped>
.telemetry-overlay-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
  display: flex;
  flex-direction: column;
}

/* Rule of Thirds Grid Lines */
.grid-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  pointer-events: none;
  z-index: 5;
  transition: all 0.3s ease;

  .grid-cell {
    border: 1px dashed rgba(0, 255, 255, 0.15);
    box-shadow: inset 0 0 1px rgba(0, 255, 255, 0.05);
    transition: border-color 0.3s ease;

    // Remove border edges to avoid double outline & keep it minimal
    &:nth-child(1) { border-top: none; border-left: none; }
    &:nth-child(2) { border-top: none; }
    &:nth-child(3) { border-top: none; border-right: none; }
    &:nth-child(4) { border-left: none; }
    &:nth-child(6) { border-right: none; }
    &:nth-child(7) { border-bottom: none; border-left: none; }
    &:nth-child(8) { border-bottom: none; }
    &:nth-child(9) { border-bottom: none; border-right: none; }
  }

  &.level {
    .grid-cell {
      border-color: rgba(57, 255, 20, 0.25);
    }
  }
}

/* Leveler Canvas */
.leveler-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 6;
  pointer-events: none;
}

/* Sensor Onboarding UI */
.sensor-prompt-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(5, 8, 17, 0.6);
  backdrop-filter: blur(4px);
  z-index: 20;
  display: flex;
  justify-content: center;
  align-items: center;
  pointer-events: auto; /* enable clicks inside the overlay */
}

.sensor-prompt-card {
  max-width: 280px;
  width: 90%;
  padding: 20px;
  text-align: center;
  border-radius: 4px;
}

.prompt-title {
  color: var(--neon-cyan);
  font-size: 14px;
  margin-bottom: 10px;
  letter-spacing: 1px;
}

.prompt-desc {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
  margin-bottom: 20px;
}

.sensor-info-badge {
  position: absolute;
  top: 15px;
  left: 45px;
  z-index: 15;
  font-size: 10px;
  letter-spacing: 0.5px;
  color: var(--text-muted);
  background: rgba(5, 8, 17, 0.85);
  border: 1px solid var(--border-cyan);
  padding: 4px 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 2px;
  pointer-events: auto;

  .badge-dot {
    width: 6px;
    height: 6px;
    background: var(--neon-cyan);
    box-shadow: 0 0 4px var(--neon-cyan);
    border-radius: 50%;
    display: inline-block;

    &.level {
      background: var(--neon-green);
      box-shadow: 0 0 6px var(--neon-green);
    }
    
    &.text-red {
      background: var(--neon-red);
      box-shadow: 0 0 6px var(--neon-red);
    }
  }
}
</style>
