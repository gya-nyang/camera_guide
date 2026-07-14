# Snapshot Tutor 📷🤖

**Snapshot Tutor** is a progressive web app (PWA) that helps users take better photos. The application uses a hybrid approach: processing real-time telemetry (3x3 grid, mechanical leveler) locally on the client side using CSS and device sensors, while leveraging the Gemini 2.5 Flash Vision API for asynchronous "snapshot feedback" upon request.

---

## 🚀 Key Features

*   **Real-time Composition Grid**: Persistent 3x3 rule-of-thirds grid line overlay.
*   **Mechanical Horizon Leveler**: Uses the DeviceOrientation API to compute real-time pitch and roll, drawing a stabilized HUD leveler on HTML5 Canvas that turns glowing neon green when the camera is level.
*   **Asynchronous AI Mentorship**: Captures the current frame from the camera, serializes it to a base64 JPEG, and queries Gemini 2.5 Flash for professional feedback (Korean language, exactly 3 points on composition, lighting, and actionable next steps).
*   **Mecha Cockpit UI**: Cybernetic HUD styling with neon cyan/green accent colors, scanline animations, CRT-style glow, and diagnostic panels.
*   **PWA Integration**: Homescreen installation ready with `vite-plugin-pwa` service worker caching.

---

## 🛠️ Tech Stack

*   **Framework**: Vue 3 (Composition API with `<script setup>`)
*   **Build Tool**: Vite
*   **Styling**: Sass / SCSS
*   **PWA Plugin**: `vite-plugin-pwa`
*   **SDK**: `@google/generative-ai`

---

## ⚙️ Installation & Development

1.  **Clone the repository & install dependencies**:
    ```bash
    git clone https://github.com/gya-nyang/camera_guide.git
    cd camera_guide
    npm install
    ```

2.  **Add your Gemini API Key**:
    Create a `.env.local` file in the root directory:
    ```env
    VITE_GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
    ```
    *(Note: You can also configure the API key directly within the app UI using the "KEY CONFIG" toggle.)*

3.  **Start the development server**:
    ```bash
    npm run dev
    ```

4.  **Build for production**:
    ```bash
    npm run build
    ```

> [!IMPORTANT]
> Because browsers require secure origins for camera (`getUserMedia`) and gyroscope (`DeviceOrientationEvent`) APIs, you must access the application via `localhost` or serve it over `https://` on physical mobile devices.
