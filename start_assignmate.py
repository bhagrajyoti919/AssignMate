#!/usr/bin/env python3
"""
AssignMate Complete Startup Script
Launches both backend and frontend automatically
"""

import os
import sys
import time
import subprocess
import webbrowser
import threading
from pathlib import Path

def print_banner():
    print("""
    ╔══════════════════════════════════════════════════════════════╗
    ║                      🚀 AssignMate                           ║
    ║            Your AI-Powered Assignment Companion              ║
    ║                                                              ║
    ║  Starting backend server and launching frontend...          ║
    ╚══════════════════════════════════════════════════════════════╝
    """)

def start_backend():
    """Start the Flask backend server"""
    print("🔧 Starting backend server...")
    
    # Import and run the Flask app
    try:
        from app import app, assign_mate
        print("✅ Backend modules loaded successfully")
        
        # Run the Flask app
        app.run(debug=False, host='0.0.0.0', port=5000, use_reloader=False)
        
    except ImportError as e:
        print(f"❌ Failed to import backend modules: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Backend server error: {e}")
        sys.exit(1)

def launch_frontend():
    """Launch the frontend in the default browser"""
    print("🌐 Preparing to launch frontend...")
    
    # Wait a moment for the server to start
    time.sleep(3)
    
    # Check if index.html exists
    html_file = Path("index.html")
    if not html_file.exists():
        print("❌ Frontend file 'index.html' not found!")
        return
    
    # Get the absolute path
    html_path = html_file.resolve()
    
    print(f"🚀 Launching frontend: {html_path}")
    
    try:
        # Open in default browser
        webbrowser.open(f"file://{html_path}")
        print("✅ Frontend launched successfully!")
        print("\n" + "="*60)
        print("🎉 AssignMate is now ready!")
        print("="*60)
        print(f"🌐 Frontend: file://{html_path}")
        print("🔗 Backend API: http://localhost:5000")
        print("📊 Backend Status: http://localhost:5000")
        print("="*60)
        print("\n💡 Instructions:")
        print("1. Use the web interface to upload files or type questions")
        print("2. Select your academic level")
        print("3. Click 'Generate Answers' to get AI responses")
        print("4. Edit answers if needed")
        print("5. Download as handwritten-style PDF")
        print("\n🛑 Press Ctrl+C in this terminal to stop the server")
        print("="*60)
        
    except Exception as e:
        print(f"❌ Failed to launch frontend: {e}")
        print("💡 You can manually open 'index.html' in your browser")

def check_requirements():
    """Check if all required dependencies are available"""
    print("🔍 Checking requirements...")
    
    required_packages = ['flask', 'flask_cors', 'ollama', 'pillow', 'python-docx', 'PyPDF2', 'fpdf', 'pytesseract', 'dotenv', 'requests']
    missing_packages = []
    
    for package in required_packages:
        try:
            if package == 'python-docx':
                import docx
            elif package == 'PyPDF2':
                import PyPDF2
            elif package == 'flask_cors':
                import flask_cors
            elif package == 'dotenv':
                from dotenv import load_dotenv
            elif package == 'pillow':
                from PIL import Image
            else:
                __import__(package)
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print(f"❌ Missing packages: {', '.join(missing_packages)}")
        print("🔧 Installing missing packages...")
        try:
            # Map package names to pip install names
            pip_names = []
            for pkg in missing_packages:
                if pkg == 'dotenv':
                    pip_names.append('python-dotenv')
                else:
                    pip_names.append(pkg)
            
            subprocess.check_call([sys.executable, '-m', 'pip', 'install'] + pip_names)
            print("✅ All packages installed successfully!")
        except subprocess.CalledProcessError as e:
            print(f"❌ Failed to install packages: {e}")
            return False
    else:
        print("✅ All required packages are available")
    
    return True

def main():
    """Main startup function"""
    print_banner()
    
    # Check requirements first
    if not check_requirements():
        print("❌ Requirements check failed. Please install missing dependencies.")
        sys.exit(1)
    
    # Start frontend launcher in a separate thread
    frontend_thread = threading.Thread(target=launch_frontend, daemon=True)
    frontend_thread.start()
    
    # Start the backend server (this will block)
    try:
        start_backend()
    except KeyboardInterrupt:
        print("\n\n🛑 Shutting down AssignMate...")
        print("👋 Thanks for using AssignMate!")
        sys.exit(0)

if __name__ == "__main__":
    main()
