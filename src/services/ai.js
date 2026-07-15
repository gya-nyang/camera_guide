import { GoogleGenerativeAI } from '@google/generative-ai'

/**
 * Converts a base64 image string into the structure expected by the Gemini API.
 */
const base64ToGenerativePart = (base64Str) => {
  const parts = base64Str.split(',')
  const mimeType = parts[0].split(';')[0].split(':')[1]
  const rawBase64 = parts[1]
  return {
    inlineData: {
      data: rawBase64,
      mimeType
    }
  }
}

/**
 * Analyzes the user's captured photo using Gemini 2.5 Flash.
 * Returns a structured JSON containing composition analysis, masterpiece prompt, and positioning guidelines.
 */
export const analyzePhoto = async (base64Image, apiKey) => {
  if (!apiKey) {
    throw new Error('API key is missing. Please configure it in KEY CONFIG.')
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          compositionAnalysis: {
            type: 'STRING',
            description: 'Brief, constructive analysis of the composition and lighting of the shot in Korean. Format as 2-3 short bullet points separated by newlines.'
          },
          imageGenPrompt: {
            type: 'STRING',
            description: 'A highly detailed, professional English prompt to generate a stunning, award-winning version of this exact composition. The prompt MUST describe the original scene\'s subjects, colors, clothing, objects, and background elements in detail to ensure the generated image matches the original scene as closely as possible, while upgrading the lighting, camera details, focus, and composition quality.'
          },
          sketchGuidelines: {
            type: 'STRING',
            description: 'Simple, tactical physical positioning instructions in Korean (1 short sentence) on how the user should adjust their camera or physical position to match the masterpiece.'
          }
        },
        required: ['compositionAnalysis', 'imageGenPrompt', 'sketchGuidelines']
      }
    }
  })

  const systemPrompt = `You are an expert professional photographer and composition mentor.
Analyze the provided image and output a JSON object containing:
1. "compositionAnalysis": 2-3 bullet points in Korean evaluating the composition, framing, and lighting of the current shot.
2. "imageGenPrompt": A detailed, high-quality, professional English prompt to generate a stunning, award-winning version of this exact composition (optimized for image generation models like Imagen 3/Gemini 2.5 Flash Image, focusing on lighting, atmosphere, and professional camera gear). It is CRITICAL to preserve all main elements, subjects, background, colors, clothing, and overall layout of the original image as closely as possible. Describe the original scene's contents in detail to guide the generator.
3. "sketchGuidelines": A simple Korean instruction on how to adjust physical positioning or camera angles to match this masterpiece.

Be specific and constructive.`

  const imagePart = base64ToGenerativePart(base64Image)
  const result = await model.generateContent([systemPrompt, imagePart])
  const text = result.response.text()

  try {
    return JSON.parse(text)
  } catch (err) {
    console.error('Failed to parse Gemini JSON response:', text)
    throw new Error('Failed to parse structured analysis report.')
  }
}

/**
 * Generates a masterpiece reference image based on the generated prompt.
 * If VITE_IMAGE_GEN_API is set to 'pollinations' (or undefined), it uses the Pollinations AI client-side API.
 * This is free and requires no API key, making it ideal for standard client-side operation.
 */
export const generateImage = async (prompt) => {
  const apiType = import.meta.env.VITE_IMAGE_GEN_API || 'pollinations'

  if (apiType === 'pollinations') {
    const encodedPrompt = encodeURIComponent(prompt)
    const seed = Math.floor(Math.random() * 1000000)
    const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true&seed=${seed}`

    // Fetch the image as a blob to ensure we load it completely before rendering it.
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Image generation server returned an error.')
    }
    const blob = await response.blob()
    return URL.createObjectURL(blob)
  } else {
    // Custom/Configured endpoint hook
    const endpoint = import.meta.env.VITE_IMAGE_GEN_ENDPOINT
    if (endpoint) {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_IMAGE_GEN_API_KEY || ''}`
        },
        body: JSON.stringify({ prompt })
      })
      if (!response.ok) {
        throw new Error('Configured Image Gen Endpoint returned an error.')
      }
      const data = await response.json()
      return data.imageUrl || data.url
    }

    // Default Mock fallback in case fetch is blocked or no endpoints
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1024&auto=format&fit=crop&q=80')
      }, 2000)
    })
  }
}
