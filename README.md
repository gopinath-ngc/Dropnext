# DropNext

DropNext is a peer-to-peer file transfer application with a React/Vite frontend and a Node.js signaling backend.

## Project layout

- `frontend/` - React application
- `backend/` - Express and WebSocket signaling server
- `shared/` - Types, signaling contracts, and validation shared by both apps

## Run locally

Install dependencies in each app:

```powershell
cd .\backend
npm install
cd ..\frontend
npm install
```

Start the backend and frontend in separate terminals:

```powershell
cd B:\Dropnext\backend
npm run dev
```

```powershell
cd B:\Dropnext\frontend
npm run dev
```

The frontend runs at `http://localhost:5173`, and the backend health endpoint is `http://localhost:4000/api/health`.
