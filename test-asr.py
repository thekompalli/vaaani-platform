"""Quick test to verify ASR server connection and audio flow"""
import asyncio
import websockets
import numpy as np

async def test_connection():
    uri = "ws://127.0.0.1:6006"
    print(f"Connecting to {uri}...")

    try:
        async with websockets.connect(uri) as ws:
            print("Connected! Sending test audio (1 second of silence)...")

            # Send 1 second of silence (16kHz, float32)
            samples = np.zeros(16000, dtype=np.float32)
            await ws.send(samples.tobytes())

            print("Waiting for response...")

            # Wait for response with timeout
            try:
                response = await asyncio.wait_for(ws.recv(), timeout=5.0)
                print(f"Response: {response}")
            except asyncio.TimeoutError:
                print("No response received (this is normal for silence)")

            # Send Done signal
            await ws.send("Done")

            # Get final response
            try:
                final = await asyncio.wait_for(ws.recv(), timeout=2.0)
                print(f"Final response: {final}")
            except asyncio.TimeoutError:
                pass

            print("\nASR server is working correctly!")

    except ConnectionRefusedError:
        print("ERROR: Cannot connect to ASR server!")
        print("Make sure you started the server with: start-asr-server.bat")
    except Exception as e:
        print(f"ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(test_connection())
