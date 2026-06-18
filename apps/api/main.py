import os
import json
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv(dotenv_path="../../.env")

app = FastAPI(title="Docendo API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
USE_ECHO_FALLBACK = not GROQ_API_KEY or GROQ_API_KEY == "your_groq_api_key_here"

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "Docendo API"}

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

manager = ConnectionManager()

@app.websocket("/ws/classroom/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await manager.connect(websocket)
    try:
        # Initial greeting when connecting
        await manager.send_personal_message(json.dumps({
            "agent": "System",
            "content": f"Connected to Docendo Session: {session_id}",
            "type": "system"
        }), websocket)

        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                user_text = payload.get("content", "")
                
                if USE_ECHO_FALLBACK:
                    # Echo Fallback Strategy
                    response_payload = {
                        "agent": "Soren",
                        "content": f"I hear you saying: '{user_text}'. As a skeptic, I must ask: are you sure about that?",
                        "trust_delta": 0,
                        "comprehension_delta": 5,
                        "type": "message"
                    }
                else:
                    # TODO: Implement real Groq integration here.
                    response_payload = {
                        "agent": "Soren",
                        "content": f"Groq Integration Pending. You said: {user_text}",
                        "trust_delta": 0,
                        "comprehension_delta": 0,
                        "type": "message"
                    }
                
                await manager.send_personal_message(json.dumps(response_payload), websocket)
            except json.JSONDecodeError:
                await manager.send_personal_message(json.dumps({"error": "Invalid JSON payload format."}), websocket)
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
