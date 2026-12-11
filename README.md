# DropNext — Share Big Files. Instantly.

DropNext is a peer-to-peer large file transfer application organized into **two standalone, independently deployable apps** inside the same repository (`B:\Dropnext`):

- `frontend/` — Standalone React + TypeScript + Vite + Tailwind CSS app (includes its own `src/shared/` contracts, `vercel.json`, `netlify.toml`, and `public/_redirects`).
- `backend/` — Standalone Node.js + Express + WebSocket (`ws`) signaling server (includes its own `src/shared/` contracts, proxy-ready `trust proxy` configuration, and `dist/server.js` build output).

## Run Locally

Start the **backend** in terminal 1:

```powershell
cd B:\Dropnext\backend
npm.cmd install
npm.cmd run dev
```

Start the **frontend** in terminal 2:

```powershell
cd B:\Dropnext\frontend
npm.cmd install
npm.cmd run dev
```

- Frontend URL: `http://localhost:5173`
- Backend Health Check: `http://localhost:4000/api/health`
- WebSocket Signaling: `ws://localhost:4000/ws`

## Deploy Separately

### 1. Deploy Backend (`backend/`) on Render / Railway
- **Root Directory:** `backend`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start` (`node dist/server.js`)
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `CORS_ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app` *(comma-separated, no trailing slash)*

### 2. Deploy Frontend (`frontend/`) on Vercel / Netlify / Render Static Site
- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_BASE_URL=https://your-backend.onrender.com`
  - `VITE_SIGNALING_WS_URL=wss://your-backend.onrender.com/ws`

*(A root `render.yaml` Blueprint is also included if you want to deploy both services together on Render.)*
