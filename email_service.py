import smtplib
import ssl
import os
import random
import string
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class EmailService:
    def __init__(self):
        self.smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
        self.smtp_port = int(os.getenv('SMTP_PORT', '587'))
        self.smtp_use_tls = os.getenv('SMTP_USE_TLS', 'True').lower() == 'true'
        self.smtp_username = os.getenv('SMTP_USERNAME')
        self.smtp_password = os.getenv('SMTP_PASSWORD')
        self.from_email = os.getenv('FROM_EMAIL', self.smtp_username)
        self.from_name = os.getenv('FROM_NAME', 'AssignMate Support')
        self.app_name = os.getenv('APP_NAME', 'AssignMate')
        self.app_url = os.getenv('APP_URL', 'http://localhost:8080')
        
    def generate_otp(self, length=6):
        """Generate a random OTP of specified length"""
        return ''.join(random.choices(string.digits, k=length))
    
    def create_email_message(self, to_email, subject, html_content, text_content=None):
        """Create email message with HTML and optional text content"""
        message = MIMEMultipart("alternative")
        message["Subject"] = subject
        message["From"] = f"{self.from_name} <{self.from_email}>"
        message["To"] = to_email
        
        # Add text content if provided
        if text_content:
            text_part = MIMEText(text_content, "plain")
            message.attach(text_part)
        
        # Add HTML content
        html_part = MIMEText(html_content, "html")
        message.attach(html_part)
        
        return message
    
    def send_email(self, message):
        """Send email using SMTP"""
        try:
            # Create SMTP session
            if self.smtp_use_tls:
                server = smtplib.SMTP(self.smtp_server, self.smtp_port)
                server.starttls()  # Enable TLS
            else:
                server = smtplib.SMTP_SSL(self.smtp_server, self.smtp_port)
            
            # Login and send email
            server.login(self.smtp_username, self.smtp_password)
            server.send_message(message)
            server.quit()
            return True
            
        except Exception as e:
            print(f"Error sending email: {str(e)}")
            return False
    
    def send_verification_email(self, to_email, otp, user_name=None):
        """Send OTP verification email"""
        subject = f"Verify Your {self.app_name} Account"
        
        # HTML email template
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Email Verification</title>
            <style>
                body {{
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    line-height: 1.6;
                    margin: 0;
                    padding: 0;
                    background-color: #f4f4f4;
                }}
                .container {{
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                    background-color: white;
                    border-radius: 10px;
                    box-shadow: 0 0 10px rgba(0,0,0,0.1);
                    margin-top: 20px;
                }}
                .header {{
                    text-align: center;
                    padding: 20px 0;
                    border-bottom: 2px solid #6366f1;
                }}
                .header h1 {{
                    color: #6366f1;
                    margin: 0;
                    font-size: 28px;
                }}
                .content {{
                    padding: 30px 0;
                }}
                .otp-box {{
                    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
                    color: white;
                    padding: 20px;
                    text-align: center;
                    border-radius: 10px;
                    margin: 20px 0;
                }}
                .otp-code {{
                    font-size: 36px;
                    font-weight: bold;
                    letter-spacing: 8px;
                    margin: 10px 0;
                }}
                .footer {{
                    text-align: center;
                    padding: 20px 0;
                    border-top: 1px solid #eee;
                    color: #666;
                    font-size: 14px;
                }}
                .button {{
                    display: inline-block;
                    padding: 12px 24px;
                    background-color: #6366f1;
                    color: white;
                    text-decoration: none;
                    border-radius: 5px;
                    font-weight: bold;
                    margin: 10px 0;
                }}
                .warning {{
                    background-color: #fef3c7;
                    border-left: 4px solid #f59e0b;
                    padding: 15px;
                    margin: 20px 0;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>{self.app_name}</h1>
                </div>
                
                <div class="content">
                    <h2>Welcome to {self.app_name}!</h2>
                    <p>{"Hello " + user_name + "!" if user_name else "Hello!"}</p>
                    <p>Thank you for signing up with {self.app_name}. To complete your registration and verify your email address, please use the verification code below:</p>
                    
                    <div class="otp-box">
                        <p style="margin: 0; font-size: 18px;">Your Verification Code</p>
                        <div class="otp-code">{otp}</div>
                        <p style="margin: 0; font-size: 14px;">Valid for {os.getenv('OTP_EXPIRY_MINUTES', '10')} minutes</p>
                    </div>
                    
                    <p>Enter this code on the verification page to activate your account and start using {self.app_name}.</p>
                    
                    <div class="warning">
                        <strong>Security Note:</strong> If you didn't request this verification code, please ignore this email. Never share your verification code with anyone.
                    </div>
                </div>
                
                <div class="footer">
                    <p>This email was sent by {self.app_name}</p>
                    <p>If you're having trouble, contact our support team.</p>
                    <p style="font-size: 12px; color: #999;">
                        This is an automated email. Please do not reply to this message.
                    </p>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Plain text version
        text_content = f"""
        Welcome to {self.app_name}!
        
        {"Hello " + user_name + "!" if user_name else "Hello!"}
        
        Thank you for signing up with {self.app_name}. To complete your registration, please use this verification code:
        
        {otp}
        
        This code is valid for {os.getenv('OTP_EXPIRY_MINUTES', '10')} minutes.
        
        If you didn't request this verification code, please ignore this email.
        
        ---
        {self.app_name} Team
        """
        
        message = self.create_email_message(to_email, subject, html_content, text_content)
        return self.send_email(message)
    
    def send_welcome_email(self, to_email, user_name=None):
        """Send welcome email after successful verification"""
        subject = f"Welcome to {self.app_name}! 🎉"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Welcome to {self.app_name}</title>
            <style>
                body {{
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    line-height: 1.6;
                    margin: 0;
                    padding: 0;
                    background-color: #f4f4f4;
                }}
                .container {{
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                    background-color: white;
                    border-radius: 10px;
                    box-shadow: 0 0 10px rgba(0,0,0,0.1);
                    margin-top: 20px;
                }}
                .header {{
                    text-align: center;
                    padding: 20px 0;
                    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
                    color: white;
                    border-radius: 10px 10px 0 0;
                }}
                .content {{
                    padding: 30px;
                }}
                .feature {{
                    background: #f8fafc;
                    padding: 15px;
                    margin: 10px 0;
                    border-radius: 5px;
                    border-left: 4px solid #6366f1;
                }}
                .cta {{
                    text-align: center;
                    padding: 20px 0;
                }}
                .button {{
                    display: inline-block;
                    padding: 15px 30px;
                    background-color: #6366f1;
                    color: white;
                    text-decoration: none;
                    border-radius: 5px;
                    font-weight: bold;
                    font-size: 16px;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🎉 Welcome to {self.app_name}!</h1>
                </div>
                
                <div class="content">
                    <h2>{"Hello " + user_name + "!" if user_name else "Hello!"}</h2>
                    <p>Your email has been verified successfully! You're now ready to experience the power of AI-assisted assignment writing.</p>
                    
                    <h3>What you can do with {self.app_name}:</h3>
                    
                    <div class="feature">
                        <strong>📝 Smart Answer Generation</strong><br>
                        Upload your questions or type them directly, and get comprehensive answers instantly.
                    </div>
                    
                    <div class="feature">
                        <strong>🎨 Handwriting Style</strong><br>
                        Generate answers in a natural handwritten style to make your submissions authentic.
                    </div>
                    
                    <div class="feature">
                        <strong>✏️ Rich Text Editor</strong><br>
                        Edit and customize your answers with our powerful formatting tools.
                    </div>
                    
                    <div class="feature">
                        <strong>📄 PDF Export</strong><br>
                        Download your completed assignments as professional PDF documents.
                    </div>
                    
                    <div class="cta">
                        <a href="{self.app_url}" class="button">Start Creating Assignments</a>
                    </div>
                    
                    <p>If you have any questions or need help getting started, don't hesitate to reach out to our support team.</p>
                    
                    <p>Happy learning!</p>
                    <p><strong>The {self.app_name} Team</strong></p>
                </div>
            </div>
        </body>
        </html>
        """
        
        message = self.create_email_message(to_email, subject, html_content)
        return self.send_email(message)
    
    def is_configured(self):
        """Check if email service is properly configured"""
        return bool(self.smtp_username and self.smtp_password)

# Global instance
email_service = EmailService()
