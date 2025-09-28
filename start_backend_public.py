#!/usr/bin/env python3
"""
Start the backend server accessible from anywhere
"""
import os
import socket
from app import app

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

if __name__ == '__main__':
    local_ip = get_local_ip()
    
    print("🚀 AssignMate Backend Server Starting...")
    print("=" * 50)
    print(f"📧 Email Service: Gmail SMTP Configured")
    print(f"🔐 OTP Verification: Enabled")
    print(f"🌍 Access URLs:")
    print(f"   Local:    http://localhost:5000")
    print(f"   Network:  http://{local_ip}:5000")
    print(f"   External: http://YOUR_PUBLIC_IP:5000")
    print("=" * 50)
    print("📝 Watch for [EMAIL] debug messages below...")
    print("Press Ctrl+C to stop the server")
    print("=" * 50)
    
    # Run the Flask app accessible from any IP
    app.run(
        debug=True,
        host='0.0.0.0',  # Accept connections from any IP
        port=5000,
        threaded=True
    )
