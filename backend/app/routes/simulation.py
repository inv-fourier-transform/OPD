"""
Simulation control routes + WebSocket endpoint.
"""

import json
import asyncio
from typing import Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query

from app.simulator import simulator

router = APIRouter(prefix="/api/sim", tags=["Simulation"])

# ─── WebSocket Connection Manager ─────────────────────────────────
_clients: Set[WebSocket] = set()


async def broadcast(data: dict):
    """Broadcast a message to all connected WebSocket clients."""
    if not _clients:
        return
    message = json.dumps(data, default=str)
    dead = set()
    for ws in _clients:
        try:
            await ws.send_text(message)
        except Exception:
            dead.add(ws)
    for ws in dead:
        _clients.discard(ws)


# Wire broadcast into simulator
simulator.set_broadcast(broadcast)


# ─── REST Control Endpoints ───────────────────────────────────────
@router.post("/start")
async def start_simulation():
    """Start or resume the simulation."""
    if simulator.paused:
        await simulator.resume()
        return {"action": "resumed", **simulator.get_status()}
    else:
        await simulator.start()
        return {"action": "started", **simulator.get_status()}


@router.post("/pause")
async def pause_simulation():
    """Pause the simulation."""
    await simulator.pause()
    return {"action": "paused", **simulator.get_status()}


@router.post("/reset")
async def reset_simulation():
    """Reset the simulation to initial state."""
    await simulator.reset()
    return {"action": "reset", **simulator.get_status()}


@router.post("/speed")
async def set_speed(multiplier: float = Query(1.0, ge=0.25, le=10.0)):
    """Set simulation speed multiplier."""
    simulator.set_speed(multiplier)
    return {"action": "speed_changed", "speed": simulator.speed, **simulator.get_status()}


@router.get("/status")
async def sim_status():
    """Get current simulation status."""
    return simulator.get_status()


# ─── WebSocket Endpoint ───────────────────────────────────────────
@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    """
    WebSocket endpoint for real-time simulation events.
    Clients connect here to receive live patient movement updates.
    """
    await ws.accept()
    _clients.add(ws)
    print(f"[WS] Client connected ({len(_clients)} total)")

    try:
        # Send current status on connect
        await ws.send_text(json.dumps({
            "type": "connected",
            **simulator.get_status(),
        }, default=str))

        # Keep connection alive, listen for client messages
        while True:
            data = await ws.receive_text()
            # Handle client commands if needed
            try:
                msg = json.loads(data)
                if msg.get("action") == "ping":
                    await ws.send_text(json.dumps({"type": "pong"}))
            except json.JSONDecodeError:
                pass

    except WebSocketDisconnect:
        pass
    finally:
        _clients.discard(ws)
        print(f"[WS] Client disconnected ({len(_clients)} total)")
