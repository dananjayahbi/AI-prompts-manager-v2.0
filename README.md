<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1i_50gYldoih1U-9acTHSZGKrelZJQVro

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up your Gemini API key:
   - Copy `.env.example` to `.env.local`:
     ```bash
     cp .env.example .env.local
     ```
   - Get your API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Replace `your_api_key_here` in `.env.local` with your actual API key

3. Run the app:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:3000`

## Troubleshooting

**"Refine with AI" not working?**
- **Quota exceeded error**: The free tier has limits. Wait a few minutes and try again, or check your [API quotas](https://console.cloud.google.com/apis/api/generativelanguage.googleapis.com/quotas)
- **Invalid API key**: Make sure your `GEMINI_API_KEY` in `.env.local` is correct
- **Network error**: Check your internet connection
