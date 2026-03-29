@echo off
echo Starting Sherpa-ONNX Streaming ASR Server...
echo.

cd /d "%~dp0sherpa-onnx"

python python-api-examples/streaming_server.py ^
  --encoder=sherpa-onnx-streaming-zipformer-en-20M-2023-02-17/encoder-epoch-99-avg-1.int8.onnx ^
  --decoder=sherpa-onnx-streaming-zipformer-en-20M-2023-02-17/decoder-epoch-99-avg-1.int8.onnx ^
  --joiner=sherpa-onnx-streaming-zipformer-en-20M-2023-02-17/joiner-epoch-99-avg-1.int8.onnx ^
  --tokens=sherpa-onnx-streaming-zipformer-en-20M-2023-02-17/tokens.txt ^
  --port=6006 ^
  --num-threads=4 ^
  --rule1-min-trailing-silence=0.1 ^
  --rule2-min-trailing-silence=0.1 ^
  --rule3-min-utterance-length=5

pause
