<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/temp/1

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Start the local database (json-server) on port 3002:
   `npm run server`
   - Data is stored in `server/db.json`. You can pre-populate `users`, `tasks`, or `sharedTasks` there.
   - Update `services/apiConfig.ts` if you want to point to another host/IP.
4. Run the app (in another terminal):
   `npm run dev`

### Register/login flow against the local DB

- Registration hits `POST /users` on the json-server backend. New users are persisted in `server/db.json`, and an initial task is created automatically.
- Login searches `users` by email or username (password match required). Make sure you register with an `@netsupport.cl` email to satisfy the frontend validation.
- If you restart the server, existing data remains in `server/db.json`; delete or edit that file to reset the dataset.
