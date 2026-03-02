# Bradathon - Vercel & Redis Ready

This application is now ready for deployment to Vercel and integration with Redis Cloud Storage.

## Redis Persistence
The application now supports state persistence using Redis. To enable it:
1.  Get a Redis URL from a provider like **Redis Cloud** or **Upstash**.
2.  Set the `REDIS_URL` environment variable in your deployment settings.
    *   Example: `redis://default:password@host:port`
3.  The application will automatically load and save the simulation state (teams, companies, logs) to Redis, ensuring it survives server restarts.

## Vercel Deployment
To deploy to Vercel:
1.  **WebSocket Provider**: Since Vercel Functions are serverless, the built-in WebSocket server (`ws`) will not work as a persistent process. For real-time features on Vercel, you should use a service like **Pusher**, **Ably**, or **Supabase Realtime**.
2.  **Vercel AI SDK**: The application includes the Vercel AI SDK (`ai` and `@ai-sdk/google`). You can add AI-powered market analysis or automated news generation by using the Gemini API through the AI SDK.
3.  **Deployment Settings**:
    *   **Build Command**: `npm run build`
    *   **Output Directory**: `dist`
    *   **Environment Variables**:
        *   `GEMINI_API_KEY`: Your Google Gemini API key.
        *   `REDIS_URL`: Your Redis connection string.

## Local Development
1.  Install dependencies: `npm install`
2.  Start the dev server: `npm run dev`
3.  The app will run at `http://localhost:3000`.
