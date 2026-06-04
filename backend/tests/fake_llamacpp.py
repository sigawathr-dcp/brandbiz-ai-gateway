"""Minimal fake llama.cpp SSE server for local verification."""
import json
from http.server import BaseHTTPRequestHandler, HTTPServer


FAKE_CHUNKS = ["Hello", " from", " the", " fake", " LLM", "!"]


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass  # silence access log

    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"ok")
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        self.rfile.read(length)

        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()

        for i, text in enumerate(FAKE_CHUNKS):
            is_last = i == len(FAKE_CHUNKS) - 1
            chunk = {
                "id": f"c{i}",
                "object": "chat.completion.chunk",
                "model": "qwen2.5-14b-local",
                "choices": [{"index": 0, "delta": {"content": text}, "finish_reason": "stop" if is_last else None}],
            }
            if is_last:
                chunk["usage"] = {"prompt_tokens": 12, "completion_tokens": len(FAKE_CHUNKS)}
            line = f"data: {json.dumps(chunk)}\n".encode()
            self.wfile.write(line)
            self.wfile.flush()

        self.wfile.write(b"data: [DONE]\n\n")
        self.wfile.flush()


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", 8088), Handler)
    print("fake llamacpp listening on :8088")
    server.serve_forever()
