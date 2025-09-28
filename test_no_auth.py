#!/usr/bin/env python3
"""
Test script to verify AssignMate works without authentication
"""

import requests
import json

# Base URL for the backend
BASE_URL = "http://localhost:5000"

def test_backend_status():
    """Test if backend is running"""
    print("🔍 Testing backend status...")
    try:
        response = requests.get(f"{BASE_URL}/")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Backend is running: {data['message']}")
            print(f"   Version: {data['version']}")
            print(f"   Status: {data['status']}")
            return True
        else:
            print(f"❌ Backend returned status code: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Could not connect to backend: {e}")
        return False

def test_text_processing():
    """Test text processing without authentication"""
    print("\n🔍 Testing text processing...")
    try:
        test_text = """
        1. What is artificial intelligence?
        2. Explain machine learning.
        3. What are neural networks?
        """
        
        response = requests.post(f"{BASE_URL}/process_text", 
                               json={"text": test_text})
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                questions = data.get('questions', [])
                print(f"✅ Text processing successful!")
                print(f"   Extracted {len(questions)} questions")
                for i, q in enumerate(questions, 1):
                    print(f"   Q{i}: {q[:50]}...")
                return True
            else:
                print(f"❌ Text processing failed: {data}")
                return False
        else:
            print(f"❌ Text processing returned status code: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Text processing error: {e}")
        return False

def test_answer_generation():
    """Test answer generation without authentication"""
    print("\n🔍 Testing answer generation...")
    try:
        questions = [
            "What is artificial intelligence?",
            "Explain machine learning."
        ]
        
        response = requests.post(f"{BASE_URL}/generate_answers", 
                               json={
                                   "questions": questions,
                                   "academic_level": "undergraduate"
                               })
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                assignment_id = data.get('assignment_id')
                qa_pairs = data.get('qa_pairs', [])
                print(f"✅ Answer generation successful!")
                print(f"   Assignment ID: {assignment_id}")
                print(f"   Generated {len(qa_pairs)} answers")
                for qa in qa_pairs:
                    print(f"   Q{qa['question_number']}: {qa['answer'][:50]}...")
                return assignment_id
            else:
                print(f"❌ Answer generation failed: {data}")
                return None
        else:
            print(f"❌ Answer generation returned status code: {response.status_code}")
            return None
    except Exception as e:
        print(f"❌ Answer generation error: {e}")
        return None

def test_pdf_generation(assignment_id):
    """Test PDF generation without authentication"""
    if not assignment_id:
        print("⏭️  Skipping PDF generation (no assignment ID)")
        return
    
    print("\n🔍 Testing PDF generation...")
    try:
        response = requests.post(f"{BASE_URL}/generate_pdf", 
                               json={"assignment_id": assignment_id})
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                pdf_url = data.get('pdf_url')
                print(f"✅ PDF generation successful!")
                print(f"   PDF URL: {pdf_url}")
                return True
            else:
                print(f"❌ PDF generation failed: {data}")
                return False
        else:
            print(f"❌ PDF generation returned status code: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ PDF generation error: {e}")
        return False

def main():
    """Run all tests"""
    print("🚀 AssignMate No-Authentication Test Suite")
    print("=" * 50)
    
    # Test backend status
    if not test_backend_status():
        print("\n❌ Backend is not running. Please start the backend first.")
        return
    
    # Test text processing
    if not test_text_processing():
        print("\n❌ Text processing failed")
        return
    
    # Test answer generation
    assignment_id = test_answer_generation()
    if not assignment_id:
        print("\n❌ Answer generation failed")
        return
    
    # Test PDF generation
    test_pdf_generation(assignment_id)
    
    print("\n" + "=" * 50)
    print("🎉 All tests completed!")
    print("✅ AssignMate is running WITHOUT authentication")
    print("✅ Users can access all features directly")
    print("✅ No login or registration required")

if __name__ == "__main__":
    main()
