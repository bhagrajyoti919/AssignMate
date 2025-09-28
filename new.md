# AssignMate - AI-Powered Assignment Writing Assistant

## Project Overview

AssignMate is a comprehensive web application that transforms the assignment writing experience using advanced AI technology. The platform allows students to upload assignment questions in various formats (PDF, DOCX, images, or plain text) and receive well-researched, plagiarism-free answers with beautiful handwritten-style output.

## 🚀 Key Features

### Core Functionality
- **Multi-Format Support**: Upload questions from PDF, DOCX, images (JPG/PNG), or plain text
- **OCR Technology**: Extracts text from images with high accuracy using Tesseract OCR
- **AI-Powered Answers**: Generates well-researched, human-sounding responses using local AI models
- **Academic Level Customization**: Tailored content for high school, undergraduate, graduate, and PhD levels
- **Editable Responses**: Review and modify answers before finalizing
- **Handwritten-Style Output**: Authentic handwritten PDF export with custom fonts
- **Plagiarism-Free Content**: Original content with proper paraphrasing
- **User Authentication**: Secure email-based authentication with OTP verification

### Advanced Features
- **Real-time Processing**: Live feedback during processing stages
- **Beautiful UI**: Modern, responsive design with smooth animations
- **File Management**: Automatic upload and output directory management
- **Email Notifications**: Automated email service for user verification
- **Database Integration**: SQLite databases for user management and font storage

## 🛠 Technology Stack

### Backend Technologies
- **Python 3.8+**: Core programming language
- **Flask 3.0.0**: Web framework for API endpoints
- **Flask-CORS 4.0.0**: Cross-origin resource sharing
- **Flask-JWT-Extended 4.7.1**: JWT token-based authentication
- **Flask-Bcrypt 1.0.1**: Password hashing and security
- **SQLite**: Lightweight database for user data and fonts

### AI and Text Processing
- **Ollama 0.4.3**: Local AI model integration (Llama3, Mistral, etc.)
- **pytesseract 0.3.10**: OCR functionality for image text extraction
- **Pillow 10.1.0**: Image processing and manipulation
- **python-docx 0.8.11**: DOCX file processing
- **PyPDF2 3.0.1**: PDF text extraction
- **fpdf2 2.7.6**: PDF generation with handwriting styles

### Frontend Technologies
- **HTML5**: Semantic markup structure
- **CSS3**: Modern styling with CSS Grid/Flexbox
- **JavaScript ES6+**: Interactive functionality and API integration
- **Font Awesome**: Icon library for UI elements
- **Google Fonts**: Typography (Inter, Caveat fonts)

### Communication and Security
- **email-validator 2.1.0**: Email validation
- **smtplib-ssl 1.0.1**: Secure email transmission
- **python-dotenv 1.0.0**: Environment variable management
- **requests 2.31.0**: HTTP client for external API calls
- **bcrypt 4.3.0**: Advanced password hashing

## 🏗 Architecture Overview

### Application Architecture
```
AssignMate/
├── Backend Layer (Flask)
│   ├── Authentication System (JWT + Bcrypt)
│   ├── File Processing Engine
│   ├── AI Integration Layer (Ollama)
│   ├── Email Service
│   └── Database Management
├── Frontend Layer
│   ├── Landing Page (Marketing)
│   ├── Authentication Pages
│   ├── Main Application Interface
│   ├── Dashboard (Future)
│   └── Responsive Design
├── Data Layer
│   ├── SQLite Databases (users.db, handwriting_fonts.db)
│   ├── File Storage (uploads/, outputs/)
│   └── Custom Fonts (custom_fonts/)
└── Service Layer
    ├── OCR Processing
    ├── AI Answer Generation
    ├── PDF Generation
    └── Email Notifications
```

### Key Components

#### 1. Authentication System
- **Email-based registration** with OTP verification
- **JWT token-based authentication** for secure API access
- **Password hashing** using bcrypt for security
- **Session management** with token expiration

#### 2. File Processing Engine
- **Multi-format support**: PDF, DOCX, TXT, JPG, PNG
- **OCR integration** for image text extraction
- **Text parsing** to identify questions and structure content
- **File validation** and security checks

#### 3. AI Integration Layer
- **Local AI models** via Ollama (Llama3, Mistral, CodeLlama)
- **Fallback mechanisms** for when AI is unavailable
- **Academic level customization** for response complexity
- **Content generation** with plagiarism prevention

#### 4. PDF Generation System
- **Handwriting font simulation** using custom fonts
- **Natural text layout** with proper spacing and formatting
- **PDF export** with professional appearance
- **Custom font management** and storage

#### 5. Email Service
- **SMTP integration** for email notifications
- **OTP generation** and verification
- **HTML email templates** for professional appearance
- **Email validation** and security

## 📁 Project Structure

```
AssignMate/
├── app.py                          # Main Flask application
├── email_service.py               # Email notification system
├── requirements.txt               # Python dependencies
├── .env                          # Environment variables
├── index.html                     # Main application interface
├── landing.html                   # Marketing landing page
├── dashboard.html                 # User dashboard (coming soon)
├── styles.css                     # Main application styles
├── landing-styles.css             # Landing page styles
├── script.js                      # Main application JavaScript
├── landing-script.js              # Landing page JavaScript
├── app-script.js                  # Application-specific scripts
├── users.db                       # SQLite database for users
├── handwriting_fonts.db           # SQLite database for fonts
├── uploads/                       # File upload directory
├── outputs/                       # Generated PDF output directory
├── custom_fonts/                  # Custom handwriting fonts
├── assignmate_env/                # Python virtual environment
├── start_*.py/bat                 # Startup scripts
├── test_*.py                      # Test files
└── demo files                     # Demo and example files
```

## 🔧 Configuration

### Environment Variables
```env
# Flask Configuration
FLASK_ENV=development
FLASK_DEBUG=True
JWT_SECRET_KEY=your-secret-key

# Email Configuration
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
FROM_EMAIL=noreply@assignmate.com
FROM_NAME=AssignMate Support

# Application Settings
APP_NAME=AssignMate
APP_URL=http://localhost:8080
MAX_CONTENT_LENGTH=16777216
OTP_EXPIRY_MINUTES=10
```

### Database Schema

#### Users Database (users.db)
- **user_id**: Unique identifier
- **email**: User email address
- **password_hash**: Hashed password
- **created_at**: Account creation timestamp
- **is_verified**: Email verification status
- **otp**: One-time password for verification
- **otp_expiry**: OTP expiration timestamp

#### Fonts Database (handwriting_fonts.db)
- **font_id**: Unique font identifier
- **font_name**: Font name
- **font_data**: Binary font data
- **created_at**: Font upload timestamp
- **user_id**: Associated user

## 🚀 API Endpoints

### Authentication Endpoints
- `POST /api/register` - User registration
- `POST /api/login` - User login
- `POST /api/verify-email` - Email verification with OTP
- `POST /api/resend-otp` - Resend verification email
- `POST /api/logout` - User logout

### Assignment Processing Endpoints
- `POST /api/upload` - Upload assignment files
- `POST /api/process-text` - Process text input
- `GET /api/assignments` - Get user assignments
- `GET /api/download/<assignment_id>` - Download generated PDF

### File Management Endpoints
- `GET /api/files/<filename>` - Retrieve uploaded files
- `DELETE /api/files/<filename>` - Delete uploaded files

## 📱 User Interface

### Landing Page
- **Hero section** with feature highlights
- **Feature showcase** with interactive cards
- **Authentication modal** for sign-in/sign-up
- **Responsive design** for all devices

### Main Application
- **Drag-and-drop file upload** interface
- **Text input area** for direct question entry
- **Academic level selection** dropdown
- **Real-time processing** status indicators
- **Answer editing** interface
- **PDF download** functionality

### Dashboard (Coming Soon)
- **Assignment history** and management
- **User profile** management
- **Font customization** tools
- **Usage statistics** and analytics

## 🔒 Security Features

### Authentication Security
- **JWT token-based** authentication
- **Password hashing** with bcrypt
- **Email verification** with OTP
- **Session management** with expiration

### File Security
- **File type validation** and restrictions
- **File size limits** (16MB maximum)
- **Secure file handling** and storage
- **Input sanitization** for XSS prevention

### API Security
- **CORS protection** for cross-origin requests
- **Input validation** on all endpoints
- **Error handling** without information leakage
- **Rate limiting** capabilities

## 🎨 Design System

### Color Palette
- **Primary**: #6366f1 (Indigo)
- **Secondary**: #8b5cf6 (Purple)
- **Accent**: #f59e0b (Amber)
- **Success**: #48bb78 (Green)
- **Error**: #e53e3e (Red)

### Typography
- **Primary Font**: Inter (Sans-serif)
- **Handwriting Font**: Caveat (Cursive)
- **Font Weights**: 300, 400, 500, 600, 700, 800

### UI Components
- **Modern cards** with shadow effects
- **Gradient backgrounds** and hover effects
- **Smooth animations** and transitions
- **Floating elements** for visual interest
- **Responsive grid** layouts

## 📊 Performance Optimization

### Frontend Optimization
- **Minified CSS** and JavaScript files
- **Optimized images** and assets
- **Lazy loading** for heavy components
- **Caching strategies** for static assets

### Backend Optimization
- **Efficient database queries** with indexing
- **File processing optimization** with streaming
- **Memory management** for large files
- **Error handling** and recovery mechanisms

## 🔧 Development Workflow

### Setup Process
1. **Environment setup** with virtual environment
2. **Dependency installation** from requirements.txt
3. **Database initialization** with schema creation
4. **Environment configuration** with .env file
5. **Service startup** with provided scripts

### Testing Strategy
- **Unit tests** for individual components
- **Integration tests** for API endpoints
- **Frontend testing** for UI components
- **Email service testing** for notifications

### Deployment Options
- **Local development** with Flask development server
- **Production deployment** with Gunicorn WSGI server
- **Docker containerization** support
- **Cloud deployment** ready architecture

## 🌟 Future Enhancements

### Planned Features
- **Advanced dashboard** with analytics
- **Custom handwriting font creation**
- **Collaborative assignment editing**
- **AI model fine-tuning** for specific subjects
- **Mobile application** development
- **Advanced plagiarism detection**
- **Citation and reference management**

### Scalability Improvements
- **Database optimization** for large datasets
- **Caching mechanisms** for frequent operations
- **Load balancing** for high traffic
- **CDN integration** for static assets

## 📞 Support and Maintenance

### Monitoring
- **Application logging** with detailed error tracking
- **Performance monitoring** for system health
- **User activity tracking** for analytics
- **Email delivery monitoring** for notifications

### Maintenance
- **Regular dependency updates** for security
- **Database backups** for data protection
- **File cleanup** for storage management
- **Security audits** for vulnerability assessment

---

**AssignMate** represents a modern, AI-powered solution for academic assignment writing, combining cutting-edge technology with user-friendly design to deliver an exceptional educational tool.