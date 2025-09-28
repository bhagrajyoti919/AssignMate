# HandWriteAI - Intelligent Assignment Writing Assistant

![HandWriteAI Logo](https://img.shields.io/badge/HandWriteAI-v1.0.0-blue)
![Python](https://img.shields.io/badge/Python-3.8+-green)
![Flask](https://img.shields.io/badge/Flask-3.0.0-red)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 🚀 Overview

HandWriteAI is a comprehensive web application that transforms the assignment writing experience using advanced AI technology. Upload your questions in any format (PDF, DOCX, images, or plain text), and receive well-researched, plagiarism-free answers with beautiful handwritten-style output.

### ✨ Key Features

- **Multi-Format Support**: Upload questions from PDF, DOCX, images (JPG/PNG), or plain text
- **OCR Technology**: Extracts text from images with high accuracy
- **AI-Powered Answers**: Generates well-researched, human-sounding responses
- **Academic Level Customization**: Tailored content for high school, undergraduate, graduate, and PhD levels
- **Editable Responses**: Review and modify answers before finalizing
- **Handwritten-Style Output**: Authentic handwritten PDF export
- **Plagiarism-Free Content**: Original content with proper paraphrasing
- **Beautiful UI**: Modern, responsive design with smooth animations
- **Real-time Processing**: Live feedback during processing stages

## 🛠 Technology Stack

### Backend
- **Python 3.8+**
- **Flask 3.0.0** - Web framework
- **Flask-CORS** - Cross-origin resource sharing
- **Pillow** - Image processing
- **pytesseract** - OCR functionality
- **python-docx** - DOCX file processing
- **PyPDF2** - PDF text extraction
- **fpdf2** - PDF generation
- **OpenAI API** - AI content generation (optional)

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with CSS Grid/Flexbox
- **JavaScript ES6+** - Interactive functionality
- **Font Awesome** - Icons
- **Google Fonts** - Typography

## 📦 Installation & Setup

### Prerequisites

1. **Python 3.8 or higher**
2. **Tesseract OCR** (for image text extraction)
   - Windows: Download from [UB Mannheim](https://github.com/UB-Mannheim/tesseract/wiki)
   - macOS: `brew install tesseract`
   - Linux: `sudo apt-get install tesseract-ocr`

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/HandWriteAI.git
   cd HandWriteAI
   ```

2. **Create a virtual environment**
   ```bash
   python -m venv handwrite_ai_env
   
   # On Windows
   handwrite_ai_env\Scripts\activate
   
   # On macOS/Linux
   source handwrite_ai_env/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Tesseract path** (if needed)
   - Open `app.py`
   - Uncomment and update the Tesseract path:
     ```python
     pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
     ```

5. **Create necessary directories**
   ```bash
   mkdir uploads outputs
   ```

6. **Run the application**
   ```bash
   python app.py
   ```

7. **Open your browser**
   - Navigate to `http://localhost:5000`
   - Open `index.html` in your browser

## 🚀 Usage Guide

### Method 1: Text Input
1. Click on the "Type Text" tab
2. Paste your assignment questions in the textarea
3. Select your academic level
4. Click "Generate Answers"

### Method 2: File Upload
1. Click on the "Upload File" tab
2. Drag and drop your file or click to browse
3. Supported formats: PDF, DOCX, JPG, PNG, TXT
4. Select your academic level
5. The system will automatically process your file

### Editing Answers
1. After generation, click "Edit Answers"
2. Click on any answer to modify it
3. Click "Save Changes" when done

### Downloading PDF
1. Click "Download PDF" to get your handwritten-style assignment
2. The PDF will be automatically downloaded to your computer

## 🏗 Project Structure

```
HandWriteAI/
├── app.py                 # Flask backend application
├── index.html            # Main frontend interface
├── styles.css            # CSS styles and animations
├── script.js             # JavaScript functionality
├── requirements.txt      # Python dependencies
├── README.md             # This file
├── uploads/              # Temporary file uploads (auto-created)
├── outputs/              # Generated PDF files (auto-created)
└── static/               # Static assets (optional)
```

## 🔧 Configuration

### Environment Variables (Optional)
Create a `.env` file for configuration:

```env
# Flask Configuration
FLASK_ENV=development
FLASK_DEBUG=True

# OpenAI Configuration (if using OpenAI API)
OPENAI_API_KEY=your_api_key_here

# File Upload Settings
MAX_CONTENT_LENGTH=16777216  # 16MB
UPLOAD_FOLDER=uploads
OUTPUT_FOLDER=outputs
```

### Academic Levels
The system supports four academic levels:
- **High School**: Simpler explanations, basic concepts
- **Undergraduate**: Moderate complexity, detailed explanations
- **Graduate**: Advanced concepts, research-oriented
- **PhD**: Highly technical, research-focused content

## 🎨 UI/UX Features

### Modern Design Elements
- **Gradient backgrounds** and hover effects
- **Smooth animations** and transitions
- **Responsive design** for all devices
- **Dark/light mode** considerations
- **Floating cards** and modern shadows

### Interactive Features
- **Drag-and-drop** file upload
- **Real-time loading** indicators
- **Progressive disclosure** of information
- **Keyboard shortcuts** (Ctrl+Enter to generate)
- **Smooth scrolling** navigation

## 📱 Responsive Design

The application is fully responsive and works seamlessly on:
- **Desktop computers** (1200px+)
- **Tablets** (768px - 1024px)
- **Mobile phones** (320px - 768px)

## 🔒 Security Features

- **File type validation**
- **File size limits**
- **Secure file handling**
- **CORS protection**
- **Input sanitization**
- **XSS prevention**

## 🚧 API Documentation

### Endpoints

#### Upload File
```
POST /upload
Content-Type: multipart/form-data
Body: file (PDF, DOCX, JPG, PNG, TXT)
Response: { success: true, extracted_text: "...", questions: [...] }
```

#### Process Text
```
POST /process_text
Content-Type: application/json
Body: { text: "questions...", academic_level: "undergraduate" }
Response: { success: true, questions: [...] }
```

#### Generate Answers
```
POST /generate_answers
Content-Type: application/json
Body: { questions: [...], academic_level: "undergraduate" }
Response: { success: true, assignment_id: "uuid", qa_pairs: [...] }
```

#### Generate PDF
```
POST /generate_pdf
Content-Type: application/json
Body: { assignment_id: "uuid" }
Response: { success: true, pdf_url: "/download/filename.pdf" }
```

## 🧪 Testing

### Manual Testing
1. Test text input with various question formats
2. Upload different file types (PDF, DOCX, images)
3. Test edit functionality
4. Verify PDF generation and download
5. Test responsive design on different devices

### Automated Testing (Future Enhancement)
```bash
# Install testing dependencies
pip install pytest pytest-flask

# Run tests
pytest tests/
```

## 🎯 Future Enhancements

### Planned Features
- [ ] **Multiple languages** support
- [ ] **Citation generation** for sources
- [ ] **Collaborative editing** features
- [ ] **Integration** with learning management systems
- [ ] **Advanced AI models** integration
- [ ] **Voice input** functionality
- [ ] **Mobile app** development
- [ ] **Cloud storage** integration

### Technical Improvements
- [ ] **Database integration** for user accounts
- [ ] **Caching system** for faster responses
- [ ] **Rate limiting** for API protection
- [ ] **Advanced OCR** with multiple engines
- [ ] **Real-time collaboration** features
- [ ] **Progressive Web App** (PWA) features

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature-name`
3. **Commit changes**: `git commit -am 'Add feature'`
4. **Push to branch**: `git push origin feature-name`
5. **Submit a Pull Request**

### Development Guidelines
- Follow PEP 8 for Python code
- Use meaningful commit messages
- Add comments for complex logic
- Test thoroughly before submitting
- Update documentation as needed

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Troubleshooting

### Common Issues

**1. Tesseract not found**
```
Solution: Install Tesseract OCR and update the path in app.py
```

**2. File upload fails**
```
Solution: Check file size (max 16MB) and supported formats
```

**3. CORS errors**
```
Solution: Ensure Flask-CORS is installed and configured
```

**4. PDF generation fails**
```
Solution: Check write permissions for outputs folder
```

### Error Codes
- **400**: Bad Request - Invalid input data
- **404**: Not Found - Resource not found
- **500**: Internal Server Error - Server-side issue

## 📞 Support

For support and questions:
- **Email**: support@handwriteai.com
- **GitHub Issues**: [Create an issue](https://github.com/yourusername/HandWriteAI/issues)
- **Documentation**: [Wiki](https://github.com/yourusername/HandWriteAI/wiki)

## 🎉 Acknowledgments

- **Font Awesome** for beautiful icons
- **Google Fonts** for typography
- **Tesseract OCR** for text extraction
- **Flask community** for excellent documentation
- **Open source contributors** for inspiration

---

**HandWriteAI** - Transforming assignment writing with AI intelligence. 
Made with ❤️ by the HandWriteAI team.

*Last updated: January 2025*
