#!/usr/bin/env python3
"""
Start the frontend server accessible from anywhere
"""
import os
import socket
import http.server
import socketserver

def get_local_ip():
    """Get the local IP address"""
    try:
        # Connect to a remote address to determine local IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        return local_ip
    except Exception:
        return "localhost"

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Add CORS headers to allow frontend to communicate with backend
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        super().end_headers()

if __name__ == '__main__':
    local_ip = get_local_ip()
    port = 8000
    
    print("🌐 AssignMate Frontend Server Starting...")
    print("=" * 50)
    print(f"📁 Serving Files: HTML, CSS, JS")
    print(f"🔗 Backend Connection: http://{local_ip}:5000")
    print(f"🌍 Access URLs:")
    print(f"   Local:    http://localhost:{port}")
    print(f"   Network:  http://{local_ip}:{port}")
    print(f"   External: http://YOUR_PUBLIC_IP:{port}")
    print("=" * 50)
    print("📝 Frontend is ready for user access!")
    print("Press Ctrl+C to stop the server")
    print("=" * 50)
    
    # Change to the correct directory
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    # Start the HTTP server
    with socketserver.TCPServer(("0.0.0.0", port), MyHTTPRequestHandler) as httpd:
        httpd.serve_forever()
