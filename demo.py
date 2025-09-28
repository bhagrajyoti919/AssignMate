#!/usr/bin/env python3
"""
HandWriteAI Demo Script
Demonstrates how to use the HandWriteAI API programmatically
"""

import requests
import json
import time
from pathlib import Path

# Configuration
API_BASE_URL = 'http://localhost:5000'
DEMO_QUESTIONS = """
1. What is artificial intelligence and how does it work?
2. Explain the difference between machine learning and deep learning.
3. Discuss the ethical implications of AI in modern society.
4. How can AI be used to solve climate change challenges?
"""

def test_text_processing():
    """Test text processing endpoint"""
    print("🔍 Testing text processing...")
    
    response = requests.post(
        f'{API_BASE_URL}/process_text',
        json={'text': DEMO_QUESTIONS},
        headers={'Content-Type': 'application/json'}
    )
    
    if response.status_code == 200:
        result = response.json()
        print(f"✅ Successfully extracted {len(result['questions'])} questions")
        return result['questions']
    else:
        print(f"❌ Error: {response.json().get('error', 'Unknown error')}")
        return None

def test_answer_generation(questions, academic_level='undergraduate'):
    """Test answer generation endpoint"""
    print(f"🧠 Generating answers for {academic_level} level...")
    
    response = requests.post(
        f'{API_BASE_URL}/generate_answers',
        json={
            'questions': questions,
            'academic_level': academic_level
        },
        headers={'Content-Type': 'application/json'}
    )
    
    if response.status_code == 200:
        result = response.json()
        print(f"✅ Successfully generated answers")
        print(f"📝 Assignment ID: {result['assignment_id']}")
        return result['assignment_id'], result['qa_pairs']
    else:
        print(f"❌ Error: {response.json().get('error', 'Unknown error')}")
        return None, None

def test_pdf_generation(assignment_id):
    """Test PDF generation endpoint"""
    print("📄 Generating PDF...")
    
    response = requests.post(
        f'{API_BASE_URL}/generate_pdf',
        json={'assignment_id': assignment_id},
        headers={'Content-Type': 'application/json'}
    )
    
    if response.status_code == 200:
        result = response.json()
        print(f"✅ PDF generated: {result['pdf_url']}")
        
        # Download the PDF
        pdf_response = requests.get(f"{API_BASE_URL}{result['pdf_url']}")
        if pdf_response.status_code == 200:
            filename = f"demo_assignment_{assignment_id}.pdf"
            with open(filename, 'wb') as f:
                f.write(pdf_response.content)
            print(f"📥 PDF downloaded as: {filename}")
        
        return result['pdf_url']
    else:
        print(f"❌ Error: {response.json().get('error', 'Unknown error')}")
        return None

def test_file_upload(file_path):
    """Test file upload endpoint"""
    if not Path(file_path).exists():
        print(f"❌ File not found: {file_path}")
        return None
    
    print(f"📤 Uploading file: {file_path}")
    
    with open(file_path, 'rb') as f:
        files = {'file': f}
        response = requests.post(f'{API_BASE_URL}/upload', files=files)
    
    if response.status_code == 200:
        result = response.json()
        print(f"✅ File uploaded and processed")
        print(f"📝 Extracted {len(result['questions'])} questions")
        return result['questions']
    else:
        print(f"❌ Error: {response.json().get('error', 'Unknown error')}")
        return None

def display_qa_pairs(qa_pairs):
    """Display Q&A pairs in a formatted way"""
    print("\n" + "="*80)
    print("🎓 GENERATED ASSIGNMENT")
    print("="*80)
    
    for pair in qa_pairs:
        print(f"\nQ{pair['question_number']}. {pair['question']}")
        print("-" * 40)
        print(f"A{pair['question_number']}. {pair['answer']}")
        print()

def check_server_status():
    """Check if the server is running"""
    try:
        response = requests.get(API_BASE_URL, timeout=5)
        return response.status_code == 200
    except requests.exceptions.RequestException:
        return False

def main():
    """Main demo function"""
    print("🚀 HandWriteAI API Demo")
    print("=" * 50)
    
    # Check server status
    if not check_server_status():
        print("❌ Server is not running!")
        print("Please start the Flask server first:")
        print("python app.py")
        return
    
    print("✅ Server is running")
    
    try:
        # Test text processing
        questions = test_text_processing()
        if not questions:
            return
        
        print(f"\n📋 Extracted questions:")
        for i, q in enumerate(questions, 1):
            print(f"{i}. {q}")
        
        # Test answer generation
        assignment_id, qa_pairs = test_answer_generation(questions)
        if not assignment_id:
            return
        
        # Display results
        display_qa_pairs(qa_pairs)
        
        # Test PDF generation
        pdf_url = test_pdf_generation(assignment_id)
        if pdf_url:
            print(f"\n🎉 Demo completed successfully!")
            print(f"📄 PDF available at: {API_BASE_URL}{pdf_url}")
        
        # Optional: Test different academic levels
        print("\n🎯 Testing different academic levels...")
        for level in ['high-school', 'graduate', 'phd']:
            print(f"\n--- {level.title()} Level ---")
            _, level_qa_pairs = test_answer_generation([questions[0]], level)
            if level_qa_pairs:
                print(f"Sample answer: {level_qa_pairs[0]['answer'][:200]}...")
    
    except KeyboardInterrupt:
        print("\n\n⏹️  Demo interrupted by user")
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")

if __name__ == "__main__":
    main()
