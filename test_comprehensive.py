#!/usr/bin/env python3
"""
Comprehensive Test Suite for HandWriteAI
Tests all functionality and identifies potential issues
"""

import requests
import json
import time
import os
from pathlib import Path
import tempfile

# Configuration
API_BASE_URL = 'http://localhost:5000'
TEST_QUESTIONS = """
1. What is machine learning?
2. How does neural networks work?
3. Compare supervised vs unsupervised learning
4. Analyze the impact of AI on society
5. Discuss the future of artificial intelligence
"""

class HandWriteAITester:
    def __init__(self):
        self.test_results = []
        self.errors = []
        
    def log_test(self, test_name, success, message=""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        self.test_results.append(f"{status} {test_name}: {message}")
        if not success:
            self.errors.append(f"{test_name}: {message}")
    
    def test_server_connection(self):
        """Test if server is running and responsive"""
        print("🔍 Testing server connection...")
        try:
            response = requests.get(API_BASE_URL, timeout=5)
            success = response.status_code == 200
            self.log_test("Server Connection", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Server Connection", False, str(e))
            return False
    
    def test_text_processing(self):
        """Test text processing endpoint"""
        print("🔍 Testing text processing...")
        try:
            response = requests.post(
                f'{API_BASE_URL}/process_text',
                json={'text': TEST_QUESTIONS},
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get('success') and len(result.get('questions', [])) > 0:
                    self.log_test("Text Processing", True, f"Extracted {len(result['questions'])} questions")
                    return result['questions']
                else:
                    self.log_test("Text Processing", False, "Invalid response format")
            else:
                self.log_test("Text Processing", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Text Processing", False, str(e))
        return None
    
    def test_answer_generation(self, questions):
        """Test answer generation for different academic levels"""
        print("🔍 Testing answer generation...")
        levels = ['high-school', 'undergraduate', 'graduate', 'phd']
        assignment_ids = []
        
        for level in levels:
            try:
                response = requests.post(
                    f'{API_BASE_URL}/generate_answers',
                    json={
                        'questions': questions[:2],  # Test with first 2 questions
                        'academic_level': level
                    },
                    headers={'Content-Type': 'application/json'},
                    timeout=15
                )
                
                if response.status_code == 200:
                    result = response.json()
                    if result.get('success') and result.get('assignment_id'):
                        assignment_ids.append(result['assignment_id'])
                        self.log_test(f"Answer Generation ({level})", True, f"ID: {result['assignment_id']}")
                    else:
                        self.log_test(f"Answer Generation ({level})", False, "Invalid response")
                else:
                    self.log_test(f"Answer Generation ({level})", False, f"HTTP {response.status_code}")
            except Exception as e:
                self.log_test(f"Answer Generation ({level})", False, str(e))
        
        return assignment_ids
    
    def test_pdf_generation(self, assignment_ids):
        """Test PDF generation"""
        print("🔍 Testing PDF generation...")
        pdf_files = []
        
        for assignment_id in assignment_ids:
            try:
                response = requests.post(
                    f'{API_BASE_URL}/generate_pdf',
                    json={'assignment_id': assignment_id},
                    headers={'Content-Type': 'application/json'},
                    timeout=10
                )
                
                if response.status_code == 200:
                    result = response.json()
                    if result.get('success') and result.get('pdf_url'):
                        pdf_files.append(result['pdf_url'])
                        self.log_test("PDF Generation", True, f"URL: {result['pdf_url']}")
                        
                        # Test PDF download
                        pdf_response = requests.get(f"{API_BASE_URL}{result['pdf_url']}")
                        if pdf_response.status_code == 200 and len(pdf_response.content) > 0:
                            self.log_test("PDF Download", True, f"Size: {len(pdf_response.content)} bytes")
                        else:
                            self.log_test("PDF Download", False, "Download failed or empty file")
                    else:
                        self.log_test("PDF Generation", False, "Invalid response")
                else:
                    self.log_test("PDF Generation", False, f"HTTP {response.status_code}")
            except Exception as e:
                self.log_test("PDF Generation", False, str(e))
        
        return pdf_files
    
    def test_file_upload_txt(self):
        """Test TXT file upload"""
        print("🔍 Testing TXT file upload...")
        try:
            # Create temporary TXT file
            with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
                f.write(TEST_QUESTIONS)
                temp_file = f.name
            
            with open(temp_file, 'rb') as f:
                files = {'file': ('test.txt', f, 'text/plain')}
                response = requests.post(f'{API_BASE_URL}/upload', files=files, timeout=10)
            
            os.unlink(temp_file)
            
            if response.status_code == 200:
                result = response.json()
                if result.get('success') and result.get('questions'):
                    self.log_test("TXT File Upload", True, f"Extracted {len(result['questions'])} questions")
                    return True
                else:
                    self.log_test("TXT File Upload", False, "Failed to extract questions")
            else:
                self.log_test("TXT File Upload", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("TXT File Upload", False, str(e))
        return False
    
    def test_file_upload_image(self):
        """Test image file upload (will show OCR status)"""
        print("🔍 Testing image file upload...")
        try:
            # Create a simple test image with PIL
            from PIL import Image, ImageDraw, ImageFont
            
            # Create a simple image with text
            img = Image.new('RGB', (400, 200), color='white')
            draw = ImageDraw.Draw(img)
            
            try:
                # Try to use default font
                font = ImageFont.load_default()
            except:
                font = None
            
            draw.text((10, 10), "1. What is AI?", fill='black', font=font)
            draw.text((10, 40), "2. How does ML work?", fill='black', font=font)
            
            # Save to temporary file
            with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as f:
                img.save(f.name, 'PNG')
                temp_file = f.name
            
            with open(temp_file, 'rb') as f:
                files = {'file': ('test.png', f, 'image/png')}
                response = requests.post(f'{API_BASE_URL}/upload', files=files, timeout=10)
            
            os.unlink(temp_file)
            
            if response.status_code == 200:
                result = response.json()
                if result.get('success'):
                    if "Tesseract OCR is not installed" in result.get('extracted_text', ''):
                        self.log_test("Image File Upload", True, "OCR not available (expected)")
                    else:
                        self.log_test("Image File Upload", True, "OCR processed successfully")
                    return True
                else:
                    self.log_test("Image File Upload", False, "Upload failed")
            else:
                self.log_test("Image File Upload", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Image File Upload", False, str(e))
        return False
    
    def test_answer_editing(self, assignment_id):
        """Test answer editing functionality"""
        print("🔍 Testing answer editing...")
        try:
            new_answer = "This is an edited answer for testing purposes."
            response = requests.post(
                f'{API_BASE_URL}/update_answer',
                json={
                    'assignment_id': assignment_id,
                    'question_number': 1,
                    'answer': new_answer
                },
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get('success'):
                    self.log_test("Answer Editing", True, "Answer updated successfully")
                    return True
                else:
                    self.log_test("Answer Editing", False, "Update failed")
            else:
                self.log_test("Answer Editing", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Answer Editing", False, str(e))
        return False
    
    def test_error_handling(self):
        """Test error handling for invalid inputs"""
        print("🔍 Testing error handling...")
        
        # Test empty text processing
        try:
            response = requests.post(
                f'{API_BASE_URL}/process_text',
                json={'text': ''},
                headers={'Content-Type': 'application/json'},
                timeout=5
            )
            if response.status_code == 400:
                self.log_test("Empty Text Error Handling", True, "Properly handled empty input")
            else:
                self.log_test("Empty Text Error Handling", False, f"Unexpected status: {response.status_code}")
        except Exception as e:
            self.log_test("Empty Text Error Handling", False, str(e))
        
        # Test invalid assignment ID
        try:
            response = requests.post(
                f'{API_BASE_URL}/generate_pdf',
                json={'assignment_id': 'invalid-id'},
                headers={'Content-Type': 'application/json'},
                timeout=5
            )
            if response.status_code == 404:
                self.log_test("Invalid ID Error Handling", True, "Properly handled invalid ID")
            else:
                self.log_test("Invalid ID Error Handling", False, f"Unexpected status: {response.status_code}")
        except Exception as e:
            self.log_test("Invalid ID Error Handling", False, str(e))
    
    def run_all_tests(self):
        """Run all tests and generate report"""
        print("🚀 HandWriteAI Comprehensive Test Suite")
        print("=" * 50)
        
        # Test server connection first
        if not self.test_server_connection():
            print("❌ Server is not running. Please start the Flask server first.")
            return False
        
        # Run all tests
        questions = self.test_text_processing()
        if questions:
            assignment_ids = self.test_answer_generation(questions)
            if assignment_ids:
                self.test_pdf_generation(assignment_ids)
                self.test_answer_editing(assignment_ids[0])
        
        self.test_file_upload_txt()
        self.test_file_upload_image()
        self.test_error_handling()
        
        # Generate report
        print("\n" + "=" * 50)
        print("📊 TEST RESULTS")
        print("=" * 50)
        
        for result in self.test_results:
            print(result)
        
        # Summary
        total_tests = len(self.test_results)
        passed_tests = len([r for r in self.test_results if "✅ PASS" in r])
        failed_tests = total_tests - passed_tests
        
        print(f"\n📈 SUMMARY:")
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Failed: {failed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        if self.errors:
            print(f"\n❌ ERRORS TO ADDRESS:")
            for error in self.errors:
                print(f"  • {error}")
        else:
            print(f"\n🎉 ALL TESTS PASSED! HandWriteAI is working perfectly.")
        
        return failed_tests == 0

def main():
    tester = HandWriteAITester()
    success = tester.run_all_tests()
    
    if success:
        print(f"\n✨ HandWriteAI is ready for use!")
        print(f"🌐 Frontend: Open index.html in your browser")
        print(f"🔗 Backend: {API_BASE_URL}")
    else:
        print(f"\n⚠️  Some issues need to be resolved before full deployment.")

if __name__ == "__main__":
    main()
