
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required, create_access_token, get_jwt_identity
from flask_bcrypt import Bcrypt
import os
import json
import uuid
from datetime import datetime, timedelta
import base64
import io
from PIL import Image
import pytesseract
import docx
import PyPDF2
from fpdf import FPDF
import ollama
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
import re
import time
import requests
import sqlite3
import random
from pathlib import Path
from email_service import email_service

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# JWT Configuration
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# Initialize extensions
jwt = JWTManager(app)
bcrypt = Bcrypt(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'outputs'
FONTS_FOLDER = 'custom_fonts'
ALLOWED_EXTENSIONS = {'txt', 'pdf', 'docx', 'jpg', 'jpeg', 'png'}

# Create necessary directories
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)
os.makedirs(FONTS_FOLDER, exist_ok=True)

# Initialize Ollama client
try:
    # Test if Ollama is running by trying to list models
    models = ollama.list()
    print("[SUCCESS] Ollama is running and available")
    
    # Extract model names correctly
    model_names = []
    if 'models' in models and models['models']:
        for model in models['models']:
            if isinstance(model, dict) and 'name' in model:
                model_names.append(model['name'])
            elif hasattr(model, 'model'):
                model_names.append(model.model)
            elif hasattr(model, 'name'):
                model_names.append(model.name)
            else:
                # Extract from string representation if needed
                model_str = str(model)
                if "model='" in model_str:
                    start = model_str.find("model='") + 7
                    end = model_str.find("'", start)
                    model_names.append(model_str[start:end])
                else:
                    model_names.append(model_str)
    
    print(f"[MODELS] Available models: {model_names}")
    ollama_available = True if model_names else False
    
except Exception as e:
    print(f"[WARNING] Ollama not available: {e}")
    print("[INFO] Using simple template responses instead")
    ollama_available = False

# Configure Tesseract path (adjust based on your installation)
# pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

class AssignMate:
    """AssignMate - Your AI-powered assignment companion for academic success"""
    
    def __init__(self):
        self.assignments = {}
        self.supported_formats = ALLOWED_EXTENSIONS
        
    def allowed_file(self, filename):
        return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS
    
    def extract_text_from_image(self, image_path):
        """Extract text from image using OCR"""
        try:
            # Check if Tesseract is available
            try:
                import pytesseract
                # Check if image file exists
                if not os.path.exists(image_path):
                    return f"Image file not found: {image_path}"
                
                # Open and process image
                image = Image.open(image_path)
                
                # Convert to RGB if necessary
                if image.mode != 'RGB':
                    image = image.convert('RGB')
                
                # Extract text using OCR
                text = pytesseract.image_to_string(image, lang='eng')
                
                if not text.strip():
                    return "No text could be extracted from the image. Please ensure the image contains clear, readable text."
                
                return text.strip()
                
            except ImportError:
                return "Tesseract OCR is not installed. Please install pytesseract: pip install pytesseract"
            except pytesseract.TesseractNotFoundError:
                return "Tesseract OCR executable not found. Please install Tesseract OCR from: https://github.com/UB-Mannheim/tesseract/wiki"
            except Exception as ocr_error:
                return f"OCR processing error: {str(ocr_error)}. Please check if the image is clear and contains readable text."
                
        except Exception as e:
            return f"Error processing image file: {str(e)}"
    
    def extract_text_from_pdf(self, pdf_path):
        """Extract text from PDF"""
        try:
            text = ""
            with open(pdf_path, 'rb') as file:
                reader = PyPDF2.PdfReader(file)
                for page in reader.pages:
                    text += page.extract_text() + "\n"
            return text.strip()
        except Exception as e:
            return f"Error extracting text from PDF: {str(e)}"
    
    def extract_text_from_docx(self, docx_path):
        """Extract text from DOCX"""
        try:
            doc = docx.Document(docx_path)
            text = ""
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
            return text.strip()
        except Exception as e:
            return f"Error extracting text from DOCX: {str(e)}"
    
    def extract_text_from_txt(self, txt_path):
        """Extract text from TXT file"""
        try:
            with open(txt_path, 'r', encoding='utf-8') as file:
                return file.read().strip()
        except Exception as e:
            return f"Error reading text file: {str(e)}"
    
    def parse_questions(self, text):
        """Parse questions from extracted text"""
        # Simple question detection - can be enhanced
        questions = []
        lines = text.split('\n')
        current_question = ""
        
        for line in lines:
            line = line.strip()
            if not line:
                continue
                
            # Check if line looks like a question
            if (line.endswith('?') or 
                re.match(r'^\d+\.', line) or 
                re.match(r'^Q\d+', line, re.IGNORECASE) or
                re.match(r'^\([a-zA-Z0-9]+\)', line)):
                if current_question:
                    questions.append(current_question.strip())
                current_question = line
            else:
                current_question += " " + line
        
        if current_question:
            questions.append(current_question.strip())
        
        return questions if questions else [text]
    
    def generate_answer(self, question, academic_level="undergraduate"):
        """Generate a clean, direct answer using Ollama or fallback to simple responses"""
        global ollama_available
        
        # Clean the question (remove question numbers, etc.)
        clean_question = self.clean_question(question)
        
        if ollama_available:
            try:
                return self.generate_ollama_answer(clean_question, academic_level)
            except Exception as e:
                print(f"Ollama error: {e}")
                # Fall back to simple answer
                return self.generate_simple_answer(clean_question, academic_level)
        else:
            return self.generate_simple_answer(clean_question, academic_level)
    
    def clean_question(self, question):
        """Clean the question by removing numbers and formatting"""
        # Remove question numbers like "1.", "Q1.", "(a)", etc.
        clean = re.sub(r'^\d+\.\s*', '', question)
        clean = re.sub(r'^Q\d+\.?\s*', '', clean, flags=re.IGNORECASE)
        clean = re.sub(r'^\([a-zA-Z0-9]+\)\s*', '', clean)
        return clean.strip()
    
    def generate_ollama_answer(self, question, academic_level="undergraduate"):
        """Generate answer using Ollama"""
        # Map academic levels to word limits and complexity
        level_configs = {
            "high-school": {
                "prompt": "Answer this question clearly and concisely for a high school student. Keep it simple and direct.",
                "max_tokens": 200,
                "words": "50-100 words"
            },
            "undergraduate": {
                "prompt": "Provide a concise but complete answer suitable for an undergraduate student. Include key points only.",
                "max_tokens": 300,
                "words": "80-150 words"
            },
            "graduate": {
                "prompt": "Give a focused, academic-level answer for a graduate student. Be precise and include important details.",
                "max_tokens": 400,
                "words": "100-200 words"
            },
            "phd": {
                "prompt": "Provide a comprehensive but efficient answer with academic rigor for doctoral-level understanding.",
                "max_tokens": 500,
                "words": "150-250 words"
            }
        }
        
        config = level_configs.get(academic_level, level_configs["undergraduate"])
        
        full_prompt = f"""{config['prompt']}
        
Question: {question}

Provide a direct answer in {config['words']}. Be specific, accurate, and avoid unnecessary elaboration. Focus on answering exactly what is asked.

Answer:"""
        
        try:
            # Try to use the best available model
            models = ollama.list()
            
            # Extract model names correctly
            available_models = []
            if 'models' in models and models['models']:
                for model in models['models']:
                    if isinstance(model, dict) and 'name' in model:
                        available_models.append(model['name'])
                    elif hasattr(model, 'model'):
                        available_models.append(model.model)
                    elif hasattr(model, 'name'):
                        available_models.append(model.name)
                    else:
                        # Extract from string representation if needed
                        model_str = str(model)
                        if "model='" in model_str:
                            start = model_str.find("model='") + 7
                            end = model_str.find("'", start)
                            available_models.append(model_str[start:end])
                        else:
                            available_models.append(model_str)
            
            if not available_models:
                raise Exception("No models available")
            
            # Prefer these models in order
            preferred_models = ['llama3', 'mistral', 'phi3', 'tinyllama']
            model_to_use = available_models[0]  # default to first available
            
            for preferred in preferred_models:
                for available in available_models:
                    if preferred in available.lower():
                        model_to_use = available
                        break
                if model_to_use != available_models[0]:
                    break
            
            response = ollama.generate(
                model=model_to_use,
                prompt=full_prompt,
                options={
                    'temperature': 0.3,  # Lower temperature for more focused responses
                    'top_p': 0.8,
                    'max_tokens': config['max_tokens']
                }
            )
            
            answer = response['response'].strip()
            
            # Clean up the response (remove any unwanted formatting)
            answer = self.clean_answer(answer)
            
            # Ensure answer is not too long
            answer = self.truncate_if_needed(answer, config['max_tokens'])
            
            return answer
            
        except Exception as e:
            print(f"Ollama generation failed: {e}")
            raise e
    
    def clean_answer(self, answer):
        """Clean the answer to remove unwanted formatting or prefixes"""
        # Remove common prefixes that AI models add
        prefixes_to_remove = [
            "Answer:", "Response:", "Here's the answer:", "The answer is:",
            "To answer this question:", "In response to your question:"
        ]
        
        for prefix in prefixes_to_remove:
            if answer.lower().startswith(prefix.lower()):
                answer = answer[len(prefix):].strip()
        
        # Remove excessive formatting
        answer = re.sub(r'\*\*(.*?)\*\*', r'\1', answer)  # Remove bold markdown
        answer = re.sub(r'\*(.*?)\*', r'\1', answer)      # Remove italic markdown
        
        return answer.strip()
    
    def generate_simple_answer(self, question, academic_level="undergraduate"):
        """Generate a simple, direct answer when Ollama is not available"""
        # Create concise responses based on question type and academic level
        question_lower = question.lower()
        
        # Define word limits based on academic level
        level_limits = {
            "high-school": 40,
            "undergraduate": 60,
            "graduate": 80,
            "phd": 100
        }
        
        limit = level_limits.get(academic_level, 60)
        
        if any(word in question_lower for word in ['what is', 'define', 'explain']):
            base_answer = "This concept involves key principles and characteristics that are essential for understanding. It has practical applications and theoretical foundations."
        
        elif any(word in question_lower for word in ['how', 'why', 'describe']):
            base_answer = "This process follows specific steps and mechanisms. Key factors include environmental conditions and operational requirements that influence outcomes."
        
        elif any(word in question_lower for word in ['compare', 'difference', 'contrast']):
            base_answer = "When comparing these elements, important distinctions emerge in methodology and application. Each has specific advantages and limitations."
        
        elif any(word in question_lower for word in ['analyze', 'evaluate', 'assess']):
            base_answer = "Analysis reveals key patterns and relationships with important implications. Evidence supports conclusions while highlighting areas for investigation."
        
        else:
            base_answer = "This topic includes important concepts and practical applications. Key considerations involve implementation strategies and expected outcomes."
        
        # Truncate to appropriate length
        words = base_answer.split()
        if len(words) > limit:
            words = words[:limit]
            base_answer = ' '.join(words) + '...'
        
        return base_answer
    
    def truncate_if_needed(self, answer, max_tokens):
        """Truncate answer if it's too long based on token estimation"""
        # Rough estimation: 1 token ≈ 4 characters
        max_chars = max_tokens * 4
        
        if len(answer) <= max_chars:
            return answer
        
        # Find a good place to truncate (end of sentence)
        truncated = answer[:max_chars]
        
        # Look for the last sentence ending
        last_period = truncated.rfind('.')
        last_exclamation = truncated.rfind('!')
        last_question = truncated.rfind('?')
        
        last_sentence_end = max(last_period, last_exclamation, last_question)
        
        if last_sentence_end > max_chars * 0.7:  # If we found a sentence end in the last 30%
            return truncated[:last_sentence_end + 1]
        else:
            # Fall back to word boundary
            last_space = truncated.rfind(' ')
            if last_space > 0:
                return truncated[:last_space] + '...'
            else:
                return truncated + '...'
    
    def generate_openai_answer(self, question, academic_level="undergraduate"):
        """Generate answer using OpenAI GPT API"""
        global openai_client
        
        # Map academic levels to concise instructions and word limits
        level_configs = {
            "high-school": {
                "instruction": "Explain clearly and simply for a high school student. Use direct language and avoid complex jargon.",
                "max_tokens": 200,
                "words": "50-100 words"
            },
            "undergraduate": {
                "instruction": "Provide a concise answer for an undergraduate student. Focus on key concepts and essential information.",
                "max_tokens": 300,
                "words": "80-150 words"
            },
            "graduate": {
                "instruction": "Give a focused, academic-level answer for a graduate student. Be precise and include important details only.",
                "max_tokens": 400,
                "words": "100-200 words"
            },
            "phd": {
                "instruction": "Provide an efficient, research-focused response with academic rigor for doctoral-level understanding.",
                "max_tokens": 500,
                "words": "150-250 words"
            }
        }
        
        config = level_configs.get(academic_level, level_configs["undergraduate"])
        
        # Create a concise prompt
        system_prompt = f"""
You are an academic writing assistant. Provide concise, accurate answers to academic questions.

Guidelines:
- Write in a clear, natural tone
- Be factual and well-structured
- {config['instruction']}
- Keep answers to {config['words']}
- Focus on answering exactly what is asked
- Avoid unnecessary elaboration
- Do not include citations or references
"""
        
        user_prompt = f"Question: {question}\n\nProvide a direct, concise answer."
        
        try:
            response = openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=config['max_tokens'],
                temperature=0.3,  # Lower temperature for more focused responses
                presence_penalty=0.2,
                frequency_penalty=0.2
            )
            
            answer = response.choices[0].message.content.strip()
            
            # Clean and truncate if needed
            answer = self.clean_answer(answer)
            answer = self.truncate_if_needed(answer, config['max_tokens'])
            
            return answer
            
        except Exception as e:
            print(f"OpenAI API call failed: {e}")
            raise e
    
    def create_structured_answer(self, question, academic_level):
        """Create a structured, human-sounding answer"""
        # Analyze question to determine type and structure response accordingly
        question_lower = question.lower()
        
        if any(word in question_lower for word in ['explain', 'describe', 'what is', 'define']):
            return self.generate_explanatory_answer(question, academic_level)
        elif any(word in question_lower for word in ['compare', 'contrast', 'difference']):
            return self.generate_comparative_answer(question, academic_level)
        elif any(word in question_lower for word in ['analyze', 'evaluate', 'assess']):
            return self.generate_analytical_answer(question, academic_level)
        elif any(word in question_lower for word in ['discuss', 'elaborate']):
            return self.generate_discussion_answer(question, academic_level)
        else:
            return self.generate_general_answer(question, academic_level)
    
    def generate_explanatory_answer(self, question, academic_level):
        """Generate explanatory answer"""
        return f"""To understand this concept thoroughly, we need to examine its fundamental principles and applications.

The key aspects include several important elements that work together to form a comprehensive understanding. First, the theoretical foundation provides the necessary framework for analysis. This involves examining the underlying mechanisms and their interactions within the broader context.

Furthermore, practical applications demonstrate how these principles manifest in real-world scenarios. The implementation varies depending on specific circumstances and requirements, but the core concepts remain consistent across different contexts.

It's also important to consider the historical development and evolution of these ideas, as they provide valuable insights into current best practices and future directions. Modern approaches have built upon earlier foundations while incorporating new technologies and methodologies.

In conclusion, a thorough understanding requires both theoretical knowledge and practical application, supported by continuous learning and adaptation to emerging trends and developments."""
    
    def generate_comparative_answer(self, question, academic_level):
        """Generate comparative answer"""
        return f"""When examining these elements comparatively, several key distinctions emerge that are crucial for understanding their respective strengths and applications.

**Primary Differences:**
The fundamental differences lie in their approach, methodology, and intended outcomes. While both share certain characteristics, their implementation strategies vary significantly.

**Similarities:**
Despite their differences, both approaches share common goals and often complement each other in practical applications. They both aim to achieve efficiency and effectiveness within their respective domains.

**Advantages and Disadvantages:**
Each approach offers unique benefits while also presenting certain limitations. The first approach excels in areas requiring precision and control, while the second approach provides greater flexibility and adaptability.

**Contextual Applications:**
The choice between these approaches often depends on specific requirements, available resources, and desired outcomes. Understanding these contextual factors is essential for making informed decisions.

**Future Considerations:**
As technology and methodologies continue to evolve, the distinction between these approaches may become less pronounced, with hybrid solutions emerging to combine the best of both worlds."""
    
    def generate_analytical_answer(self, question, academic_level):
        """Generate analytical answer"""
        return f"""A comprehensive analysis reveals multiple layers of complexity that require systematic examination to fully understand the implications and significance.

**Framework for Analysis:**
The analytical framework consists of several interconnected components that must be evaluated both individually and collectively. This systematic approach ensures thorough coverage of all relevant aspects.

**Key Findings:**
Through careful examination, several critical patterns emerge that provide insights into underlying mechanisms and relationships. These findings suggest important implications for theory and practice.

**Evidence and Support:**
The analysis is supported by substantial evidence from multiple sources, including empirical studies, theoretical frameworks, and practical applications. This multi-faceted approach strengthens the validity of the conclusions.

**Critical Evaluation:**
While the evidence is compelling, it's important to acknowledge limitations and potential alternative interpretations. This critical perspective enhances the robustness of the analysis.

**Implications and Recommendations:**
Based on this analysis, several key recommendations emerge that can guide future research and practical applications. These suggestions are grounded in the evidence and aligned with best practices in the field."""
    
    def generate_discussion_answer(self, question, academic_level):
        """Generate discussion-style answer"""
        return f"""This topic invites extensive discussion due to its multifaceted nature and significant implications across various domains.

**Multiple Perspectives:**
Different stakeholders bring unique viewpoints to this discussion, each contributing valuable insights based on their experience and expertise. Understanding these diverse perspectives is crucial for developing a comprehensive view.

**Current Debates:**
The field continues to evolve with ongoing debates about best practices, methodologies, and future directions. These discussions reflect the dynamic nature of the subject and the continuous quest for improvement.

**Practical Considerations:**
Real-world implementation presents unique challenges that require careful consideration and adaptive strategies. The gap between theory and practice often reveals important insights that inform future developments.

**Future Directions:**
Emerging trends and technological advances are reshaping the landscape, creating new opportunities while also presenting fresh challenges. Staying current with these developments is essential for continued relevance.

**Synthesis and Integration:**
Bringing together various threads of discussion reveals common themes and shared objectives, despite apparent differences in approach or emphasis. This synthesis provides a foundation for moving forward constructively."""
    
    def generate_general_answer(self, question, academic_level):
        """Generate general answer for other question types"""
        return f"""This question requires a comprehensive response that addresses multiple dimensions and considers various factors that influence the outcome.

**Background and Context:**
Understanding the broader context is essential for providing a meaningful response. This includes historical development, current state, and future trajectory of the subject matter.

**Key Components:**
Several important elements contribute to a complete understanding of this topic. Each component plays a specific role while also interacting with others to create a complex but coherent system.

**Implementation and Application:**
Practical application requires careful consideration of available resources, constraints, and objectives. Successful implementation often depends on adapting general principles to specific circumstances.

**Challenges and Opportunities:**
Like most complex topics, this area presents both challenges and opportunities. Recognizing and preparing for these elements is crucial for achieving desired outcomes.

**Conclusion:**
A thorough examination reveals the complexity and importance of this subject. Continued study and practical experience will deepen understanding and improve outcomes over time."""
    
    def create_handwritten_pdf(self, content, filename):
        """Create a PDF with handwritten-style formatting"""
        class HandwrittenPDF(FPDF):
            def header(self):
                pass
            
            def footer(self):
                self.set_y(-15)
                self.set_font('Arial', 'I', 8)
                self.cell(0, 10, f'Page {self.page_no()}', 0, 0, 'C')
        
        pdf = HandwrittenPDF()
        pdf.add_page()
        pdf.set_margins(20, 20, 20)
        
        # Use a font that mimics handwriting
        pdf.set_font('Arial', '', 11)
        
        lines = content.split('\n')
        line_height = 6
        
        for line in lines:
            if line.strip():
                # Add some variation in line spacing to mimic handwriting
                if line.startswith('Q') and line[1:2].isdigit():
                    pdf.ln(8)  # Extra space before questions
                    pdf.set_font('Arial', 'B', 11)
                elif line.startswith('A') and line[1:2].isdigit():
                    pdf.ln(4)
                    pdf.set_font('Arial', '', 11)
                
                # Handle long lines by wrapping
                if pdf.get_string_width(line) > 170:  # Page width minus margins
                    words = line.split(' ')
                    current_line = ""
                    
                    for word in words:
                        if pdf.get_string_width(current_line + " " + word) < 170:
                            current_line += " " + word if current_line else word
                        else:
                            if current_line:
                                pdf.cell(0, line_height, current_line, 0, 1)
                            current_line = word
                    
                    if current_line:
                        pdf.cell(0, line_height, current_line, 0, 1)
                else:
                    pdf.cell(0, line_height, line, 0, 1)
            else:
                pdf.ln(3)  # Small space for empty lines
        
        output_path = os.path.join(OUTPUT_FOLDER, filename)
        pdf.output(output_path)
        return output_path

# Initialize AssignMate instance
assign_mate = AssignMate()

@app.route('/')
def index():
    return {
        "message": "AssignMate Backend is running!",
        "version": "2.0.0",
        "description": "Your AI-powered assignment companion for academic success",
        "status": "online"
    }

@app.route('/upload', methods=['POST'])
def upload_file():
    """Handle file upload and text extraction"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if file and assign_mate.allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file_path = os.path.join(UPLOAD_FOLDER, filename)
            file.save(file_path)
            
            # Extract text based on file type
            file_ext = filename.rsplit('.', 1)[1].lower()
            if file_ext in ['jpg', 'jpeg', 'png']:
                extracted_text = assign_mate.extract_text_from_image(file_path)
            elif file_ext == 'pdf':
                extracted_text = assign_mate.extract_text_from_pdf(file_path)
            elif file_ext == 'docx':
                extracted_text = assign_mate.extract_text_from_docx(file_path)
            elif file_ext == 'txt':
                extracted_text = assign_mate.extract_text_from_txt(file_path)
            
            # Parse questions
            questions = assign_mate.parse_questions(extracted_text)
            
            # Clean up uploaded file
            os.remove(file_path)
            
            return jsonify({
                'success': True,
                'extracted_text': extracted_text,
                'questions': questions
            })
        
        return jsonify({'error': 'Invalid file type'}), 400
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/process_text', methods=['POST'])
def process_text():
    """Process plain text input to extract questions"""
    try:
        data = request.get_json()
        text = data.get('text', '')
        
        if not text.strip():
            return jsonify({'error': 'No text provided'}), 400
        
        questions = assign_mate.parse_questions(text)
        
        return jsonify({
            'success': True,
            'questions': questions
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/generate_answers', methods=['POST'])
def generate_answers():
    """Generate answers for provided questions"""
    try:
        data = request.get_json()
        questions = data.get('questions', [])
        academic_level = data.get('academic_level', 'undergraduate')
        
        if not questions:
            return jsonify({'error': 'No questions provided'}), 400
        
        # Generate assignment ID
        assignment_id = str(uuid.uuid4())
        
        # Generate answers
        qa_pairs = []
        for i, question in enumerate(questions, 1):
            answer = assign_mate.generate_answer(question, academic_level)
            qa_pairs.append({
                'question_number': i,
                'question': question,
                'answer': answer
            })
        
        # Store assignment
        assign_mate.assignments[assignment_id] = {
            'id': assignment_id,
            'created_at': datetime.now().isoformat(),
            'academic_level': academic_level,
            'qa_pairs': qa_pairs
        }
        
        return jsonify({
            'success': True,
            'assignment_id': assignment_id,
            'qa_pairs': qa_pairs
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/update_answer', methods=['POST'])
def update_answer():
    """Update a specific answer"""
    try:
        data = request.get_json()
        assignment_id = data.get('assignment_id')
        question_number = data.get('question_number')
        new_answer = data.get('answer')
        
        if assignment_id not in assign_mate.assignments:
            return jsonify({'error': 'Assignment not found'}), 404
        
        # Update the answer
        assignment = assign_mate.assignments[assignment_id]
        for qa_pair in assignment['qa_pairs']:
            if qa_pair['question_number'] == question_number:
                qa_pair['answer'] = new_answer
                break
        
        return jsonify({'success': True})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/generate_pdf', methods=['POST'])
def generate_pdf():
    """Generate handwritten-style PDF"""
    try:
        data = request.get_json()
        assignment_id = data.get('assignment_id')
        
        if assignment_id not in assign_mate.assignments:
            return jsonify({'error': 'Assignment not found'}), 404
        
        assignment = assign_mate.assignments[assignment_id]
        
        # Create content for PDF
        content = ""
        for qa_pair in assignment['qa_pairs']:
            content += f"Q{qa_pair['question_number']}. {qa_pair['question']}\n\n"
            content += f"A{qa_pair['question_number']}. {qa_pair['answer']}\n\n"
        
        # Generate PDF
        pdf_filename = f"assignment_{assignment_id}.pdf"
        pdf_path = assign_mate.create_handwritten_pdf(content, pdf_filename)
        
        return jsonify({
            'success': True,
            'pdf_url': f'/download/{pdf_filename}'
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/download/<filename>')
def download_file(filename):
    """Download generated files"""
    try:
        file_path = os.path.join(OUTPUT_FOLDER, filename)
        if os.path.exists(file_path):
            return send_file(file_path, as_attachment=True)
        else:
            return jsonify({'error': 'File not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/get_assignment/<assignment_id>')
def get_assignment(assignment_id):
    """Get assignment details"""
    try:
        if assignment_id in assign_mate.assignments:
            return jsonify(assign_mate.assignments[assignment_id])
        else:
            return jsonify({'error': 'Assignment not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ===== CUSTOM FONT MANAGEMENT ENDPOINTS =====

def init_fonts_db():
    """Initialize the fonts database"""
    conn = sqlite3.connect('handwriting_fonts.db')
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS handwriting_fonts (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            value TEXT NOT NULL,
            css TEXT NOT NULL,
            type TEXT DEFAULT 'handwriting',
            timestamp TEXT NOT NULL,
            features TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    conn.commit()
    conn.close()

# Initialize database on startup
init_fonts_db()

def init_users_db():
    """Initialize the users database"""
    conn = sqlite3.connect('users.db')
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            is_verified INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_login DATETIME
        )
    ''')
    
    conn.commit()
    conn.close()

def init_otp_db():
    """Initialize the OTP verification database"""
    conn = sqlite3.connect('users.db')
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS email_verifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            otp_code TEXT NOT NULL,
            expires_at DATETIME NOT NULL,
            is_used INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    conn.commit()
    conn.close()

# Initialize users database and OTP database
init_users_db()
init_otp_db()

# ===== AUTHENTICATION ENDPOINTS =====

@app.route('/auth/signup', methods=['POST'])
def signup():
    """User registration endpoint"""
    try:
        data = request.get_json()
        email = data.get('email', '').lower().strip()
        password = data.get('password', '')
        confirm_password = data.get('confirm_password', password)

        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400

        if confirm_password and password != confirm_password:
            return jsonify({'error': 'Passwords do not match'}), 400

        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters long'}), 400

        import re
        email_regex = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_regex, email):
            return jsonify({'error': 'Please enter a valid email address'}), 400

        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()

        cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
        if cursor.fetchone():
            conn.close()
            return jsonify({'error': 'An account with this email already exists'}), 409

        password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

        cursor.execute('''
            INSERT INTO users (email, password_hash, created_at)
            VALUES (?, ?, ?)
        ''', (email, password_hash, datetime.now().isoformat()))

        user_id = cursor.lastrowid
        conn.commit()

        otp_code = f"{random.randint(100000, 999999)}"
        expires_at = datetime.now() + timedelta(minutes=10)

        cursor.execute('''
            INSERT INTO email_verifications (email, otp_code, expires_at)
            VALUES (?, ?, ?)
        ''', (email, otp_code, expires_at.isoformat()))
        
        conn.commit()
        conn.close()

        # Try to send verification email
        print(f"[EMAIL] Attempting to send OTP {otp_code} to {email}")
        print(f"[EMAIL] Email service configured: {email_service.is_configured()}")
        
        try:
            email_sent = email_service.send_verification_email(email, otp_code)
            print(f"[EMAIL] Email send result: {email_sent}")
            
            if email_sent:
                print(f"[EMAIL] ✅ OTP email sent successfully to {email}")
                message = 'Account created successfully. An OTP has been sent to your email.'
            else:
                print(f"[EMAIL] ❌ Failed to send OTP email to {email}")
                message = 'Account created successfully, but there was an issue sending the OTP email. Please contact support.'
                
        except Exception as email_error:
            print(f"[EMAIL] ❌ Exception sending email: {str(email_error)}")
            message = 'Account created successfully, but there was an issue sending the OTP email. Please contact support.'

        return jsonify({
            'success': True,
            'message': message,
            'user': {
                'id': user_id,
                'email': email
            }
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/auth/login', methods=['POST'])
def login():
    """User login endpoint"""
    try:
        data = request.get_json()
        email = data.get('email', '').lower().strip()
        password = data.get('password', '')

        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400

        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()

        cursor.execute('''
            SELECT id, email, password_hash, is_verified FROM users
            WHERE email = ?
        ''', (email,))

        user = cursor.fetchone()

        if not user or not bcrypt.check_password_hash(user[2], password):
            conn.close()
            return jsonify({'error': 'Invalid email or password'}), 401

        if user[3] == 0:
            conn.close()
            return jsonify({'error': 'Please verify your email before logging in.'}), 401

        cursor.execute('''
            UPDATE users SET last_login = ? WHERE id = ?
        ''', (datetime.now().isoformat(), user[0]))

        conn.commit()
        conn.close()

        access_token = create_access_token(
            identity=str(user[0]),
            additional_claims={'email': user[1]}
        )

        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user': {
                'id': user[0],
                'email': user[1]
            },
            'access_token': access_token
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/auth/verify', methods=['GET'])
@jwt_required()
def verify_token():
    """Verify JWT token and return user info"""
    try:
        current_user_id = get_jwt_identity()
        
        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, email, created_at, last_login FROM users 
            WHERE id = ?
        ''', (current_user_id,))
        
        user = cursor.fetchone()
        conn.close()
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({
            'success': True,
            'user': {
                'id': user[0],
                'email': user[1],
                'created_at': user[2],
                'last_login': user[3]
            }
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/auth/verify-otp', methods=['POST'])
def verify_otp():
    """Verify OTP submitted by user"""
    try:
        data = request.get_json()
        email = data.get('email', '').lower().strip()
        otp_code = data.get('otp_code', '')

        if not email or not otp_code:
            return jsonify({'error': 'Email and OTP are required'}), 400

        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()

        cursor.execute('''
            SELECT id, otp_code, expires_at, is_used FROM email_verifications
            WHERE email = ? AND otp_code = ? AND is_used = 0
            ORDER BY created_at DESC
            LIMIT 1
        ''', (email, otp_code))

        otp_data = cursor.fetchone()

        if not otp_data:
            conn.close()
            return jsonify({'error': 'Invalid or expired OTP'}), 400

        expires_at = datetime.fromisoformat(otp_data[2])
        if expires_at < datetime.now():
            conn.close()
            return jsonify({'error': 'OTP has expired'}), 400

        # Mark OTP as used and verify the user
        cursor.execute('UPDATE email_verifications SET is_used = 1 WHERE id = ?', (otp_data[0],))
        cursor.execute('UPDATE users SET is_verified = 1 WHERE email = ?', (email,))

        # Get the user data for response
        cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
        user = cursor.fetchone()

        conn.commit()
        conn.close()
        
        # Send welcome email
        email_service.send_welcome_email(email)

        # Create access token for immediate login after verification
        access_token = create_access_token(
            identity=str(user[0]),
            additional_claims={'email': email}
        )

        return jsonify({
            'success': True, 
            'message': 'Email verified successfully',
            'user': {
                'id': user[0],
                'email': email
            },
            'access_token': access_token
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/auth/send-otp', methods=['POST'])
def send_otp():
    """Send OTP to user's email"""
    try:
        data = request.get_json()
        email = data.get('email', '').lower().strip()

        if not email:
            return jsonify({'error': 'Email is required'}), 400

        # Check if user exists
        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        
        cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
        if not cursor.fetchone():
            conn.close()
            return jsonify({'error': 'No account found with this email address'}), 404

        # Generate new OTP
        otp_code = f"{random.randint(100000, 999999)}"
        expires_at = datetime.now() + timedelta(minutes=10)

        cursor.execute('''
            INSERT INTO email_verifications (email, otp_code, expires_at)
            VALUES (?, ?, ?)
        ''', (email, otp_code, expires_at.isoformat()))

        conn.commit()
        conn.close()

        # Send OTP email
        email_service.send_verification_email(email, otp_code)

        return jsonify({'success': True, 'message': 'OTP sent successfully'})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/save_handwriting_font', methods=['POST'])
def save_handwriting_font():
    """Save a custom handwriting font to the database"""
    try:
        data = request.get_json()
        font_data = data.get('font_data')
        
        if not font_data:
            return jsonify({'error': 'No font data provided'}), 400
        
        # Generate font CSS and metadata
        font_id = font_data.get('fontName')
        font_name = f"{font_id} (Handwriting)"
        features = font_data.get('features', {})
        timestamp = font_data.get('timestamp')
        
        # Generate CSS for the font
        font_css = generate_handwriting_font_css(font_data)
        
        # Save to database
        conn = sqlite3.connect('handwriting_fonts.db')
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT OR REPLACE INTO handwriting_fonts 
            (id, name, value, css, type, timestamp, features)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            font_id,
            font_name,
            font_id,
            font_css,
            'handwriting',
            timestamp,
            json.dumps(features)
        ))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'font': {
                'id': font_id,
                'name': font_name,
                'value': font_id,
                'css': font_css,
                'type': 'handwriting',
                'timestamp': timestamp,
                'features': features
            }
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/get_handwriting_fonts', methods=['GET'])
def get_handwriting_fonts():
    """Get all saved handwriting fonts"""
    try:
        conn = sqlite3.connect('handwriting_fonts.db')
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, name, value, css, type, timestamp, features, created_at
            FROM handwriting_fonts
            ORDER BY created_at DESC
        ''')
        
        fonts = []
        for row in cursor.fetchall():
            fonts.append({
                'id': row[0],
                'name': row[1],
                'value': row[2],
                'css': row[3],
                'type': row[4],
                'timestamp': row[5],
                'features': json.loads(row[6]) if row[6] else {},
                'created_at': row[7]
            })
        
        conn.close()
        
        return jsonify({
            'success': True,
            'fonts': fonts
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/delete_handwriting_font/<font_id>', methods=['DELETE'])
def delete_handwriting_font(font_id):
    """Delete a handwriting font"""
    try:
        conn = sqlite3.connect('handwriting_fonts.db')
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM handwriting_fonts WHERE id = ?', (font_id,))
        
        if cursor.rowcount == 0:
            conn.close()
            return jsonify({'error': 'Font not found'}), 404
        
        conn.commit()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Font deleted successfully'})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/process_handwriting', methods=['POST'])
def process_handwriting():
    """Process uploaded handwriting image and create custom font"""
    try:
        if 'handwriting_image' not in request.files:
            return jsonify({'error': 'No handwriting image provided'}), 400
        
        file = request.files['handwriting_image']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if file:
            # Save the uploaded handwriting sample
            filename = secure_filename(file.filename)
            timestamp = datetime.now().isoformat()
            safe_timestamp = timestamp.replace(':', '-').replace('.', '-')
            filename = f"handwriting_{safe_timestamp}_{filename}"
            file_path = os.path.join(FONTS_FOLDER, filename)
            file.save(file_path)
            
            # Process the handwriting (simulate analysis)
            # In a real implementation, this would use ML/AI to analyze the handwriting
            font_name = f"MyHandwriting_{safe_timestamp[:8]}"
            
            # Simulate handwriting analysis results
            handwriting_data = {
                'fontName': font_name,
                'timestamp': timestamp,
                'features': {
                    'strokeWidth': 'medium',
                    'slant': 'slight-right',
                    'spacing': 'normal',
                    'style': 'casual'
                },
                'image_path': file_path
            }
            
            # Generate font CSS
            font_css = generate_handwriting_font_css(handwriting_data)
            font_display_name = f"{font_name} (Handwriting)"
            
            # Save to database
            conn = sqlite3.connect('handwriting_fonts.db')
            cursor = conn.cursor()
            
            cursor.execute('''
                INSERT INTO handwriting_fonts 
                (id, name, value, css, type, timestamp, features)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                font_name,
                font_display_name,
                font_name,
                font_css,
                'handwriting',
                timestamp,
                json.dumps(handwriting_data['features'])
            ))
            
            conn.commit()
            conn.close()
            
            return jsonify({
                'success': True,
                'font': {
                    'id': font_name,
                    'name': font_display_name,
                    'value': font_name,
                    'css': font_css,
                    'type': 'handwriting',
                    'timestamp': timestamp,
                    'features': handwriting_data['features']
                },
                'handwriting_data': handwriting_data
            })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def generate_handwriting_font_css(handwriting_data):
    """Generate CSS for a custom handwriting font"""
    font_name = handwriting_data.get('fontName')
    features = handwriting_data.get('features', {})
    
    # Base handwriting fonts to fallback to
    handwriting_fallbacks = [
        'Caveat',
        'Kalam', 
        'Architects Daughter',
        'Patrick Hand',
        'Shadows Into Light',
        'cursive'
    ]
    
    # Adjust styles based on analyzed features
    font_size = '16px'
    letter_spacing = '0.5px'
    line_height = '1.8'
    font_weight = 'normal'
    font_style = 'normal'
    transform = ''
    
    if features.get('strokeWidth') == 'thick':
        font_weight = 'bold'
    elif features.get('strokeWidth') == 'thin':
        font_weight = '300'
    
    if features.get('slant') == 'right':
        font_style = 'italic'
        transform = 'skew(-5deg, 0deg)'
    elif features.get('slant') == 'left':
        transform = 'skew(5deg, 0deg)'
    
    if features.get('spacing') == 'wide':
        letter_spacing = '1px'
    elif features.get('spacing') == 'narrow':
        letter_spacing = '0.2px'
    
    if features.get('style') == 'formal':
        line_height = '1.6'
        letter_spacing = '0.3px'
    elif features.get('style') == 'casual':
        line_height = '1.9'
        letter_spacing = '0.7px'
    
    return f"""
        @font-face {{
            font-family: '{font_name}';
            src: local('{handwriting_fallbacks[0]}'), local('{handwriting_fallbacks[1]}');
            font-display: swap;
        }}
        
        .font-{font_name.lower()} {{
            font-family: '{font_name}', {', '.join(handwriting_fallbacks)};
            font-size: {font_size};
            font-weight: {font_weight};
            font-style: {font_style};
            letter-spacing: {letter_spacing};
            line-height: {line_height};
            transform: {transform};
            transition: all 0.2s ease;
        }}
        
        .font-{font_name.lower()}:hover {{
            transform: {transform} scale(1.02);
        }}
    """

@app.route('/export_fonts', methods=['GET'])
def export_fonts():
    """Export all custom fonts as JSON"""
    try:
        conn = sqlite3.connect('handwriting_fonts.db')
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, name, value, css, type, timestamp, features, created_at
            FROM handwriting_fonts
            ORDER BY created_at DESC
        ''')
        
        fonts = []
        for row in cursor.fetchall():
            fonts.append({
                'id': row[0],
                'name': row[1],
                'value': row[2],
                'css': row[3],
                'type': row[4],
                'timestamp': row[5],
                'features': json.loads(row[6]) if row[6] else {},
                'created_at': row[7]
            })
        
        conn.close()
        
        export_data = {
            'handwriting_fonts': fonts,
            'export_date': datetime.now().isoformat(),
            'version': '1.0'
        }
        
        # Create export file
        export_filename = f"handwriting_fonts_export_{int(time.time())}.json"
        export_path = os.path.join(OUTPUT_FOLDER, export_filename)
        
        with open(export_path, 'w', encoding='utf-8') as f:
            json.dump(export_data, f, indent=2, ensure_ascii=False)
        
        return send_file(export_path, as_attachment=True, download_name=export_filename)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/import_fonts', methods=['POST'])
def import_fonts():
    """Import custom fonts from JSON file"""
    try:
        if 'import_file' not in request.files:
            return jsonify({'error': 'No import file provided'}), 400
        
        file = request.files['import_file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Read and parse the JSON file
        import_data = json.loads(file.read().decode('utf-8'))
        
        if 'handwriting_fonts' not in import_data:
            return jsonify({'error': 'Invalid import file format'}), 400
        
        # Import fonts to database
        conn = sqlite3.connect('handwriting_fonts.db')
        cursor = conn.cursor()
        
        imported_count = 0
        for font_data in import_data['handwriting_fonts']:
            try:
                cursor.execute('''
                    INSERT OR IGNORE INTO handwriting_fonts 
                    (id, name, value, css, type, timestamp, features)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (
                    font_data['id'],
                    font_data['name'],
                    font_data['value'],
                    font_data['css'],
                    font_data['type'],
                    font_data['timestamp'],
                    json.dumps(font_data['features'])
                ))
                
                if cursor.rowcount > 0:
                    imported_count += 1
                    
            except Exception as font_error:
                print(f"Error importing font {font_data.get('id', 'unknown')}: {font_error}")
                continue
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': f'Successfully imported {imported_count} fonts',
            'imported_count': imported_count
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
