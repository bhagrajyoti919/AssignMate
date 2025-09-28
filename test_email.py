#!/usr/bin/env python3
"""
Test email sending functionality
"""
import sys
from email_service import email_service

def test_email_sending():
    print("Testing email configuration...")
    print(f"SMTP Username: {email_service.smtp_username}")
    print(f"SMTP Server: {email_service.smtp_server}")
    print(f"SMTP Port: {email_service.smtp_port}")
    print(f"TLS Enabled: {email_service.smtp_use_tls}")
    print(f"Is Configured: {email_service.is_configured()}")
    print()
    
    if not email_service.is_configured():
        print("❌ Email service is not properly configured!")
        return False
    
    # Test sending OTP email
    test_email = input("Enter test email address (or press Enter to use swarajkumar984@gmail.com): ").strip()
    if not test_email:
        test_email = "swarajkumar984@gmail.com"
    
    print(f"Sending test OTP email to: {test_email}")
    
    try:
        # Generate a test OTP
        test_otp = email_service.generate_otp()
        print(f"Generated OTP: {test_otp}")
        
        # Send verification email
        result = email_service.send_verification_email(test_email, test_otp, "Test User")
        
        if result:
            print("✅ Email sent successfully!")
            print(f"Check {test_email} for the OTP email")
            return True
        else:
            print("❌ Failed to send email")
            return False
            
    except Exception as e:
        print(f"❌ Error sending email: {str(e)}")
        return False

if __name__ == "__main__":
    test_email_sending()
