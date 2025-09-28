// Configuration - Dynamic API URL
let API_BASE_URL = 'http://localhost:5000';

// Function to set the backend URL based on current host
function setBackendURL() {
    const currentHost = window.location.hostname;
    if (currentHost !== 'localhost' && currentHost !== '127.0.0.1') {
        API_BASE_URL = `http://${currentHost}:5000`;
    }
    console.log('Backend URL set to:', API_BASE_URL);
}

// Set backend URL when script loads
setBackendURL();

// Debug: Log API configuration
console.log('AssignMate Frontend loaded');
console.log('API Base URL:', API_BASE_URL);

// DOM Elements
let signinModal;
let signinForm;
let signupForm;
let toast;

// Authentication state
let currentUser = null;
let authToken = localStorage.getItem('access_token');

// Initialize DOM elements when DOM is loaded
function initializeDOMElements() {
    signinModal = document.getElementById('signin-modal');
    signinForm = document.getElementById('signin-form');
    signupForm = document.getElementById('signup-form');
    toast = document.getElementById('toast');
}

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Initialize DOM elements first
    initializeDOMElements();
    
    // Check if user is already authenticated
    if (authToken) {
        verifyToken();
    }
    
    // Add smooth scrolling for navigation
    initializeSmoothScrolling();
    
    // Initialize animations
    initializeAnimations();
    
    // Bind form event handlers
    initializeFormHandlers();
    
    // Initialize toast handlers
    initializeToastHandlers();
    
    // Test backend connectivity
    testBackendConnectivity();
});

// Authentication Functions
async function handleSignIn(event) {
    event.preventDefault();
    
    const email = document.getElementById('signin-email').value;
    const password = document.getElementById('signin-password').value;
    const submitBtn = document.getElementById('signin-btn');
    
    // Validation
    if (!email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    setButtonLoading(submitBtn, true);
    
    try {
        console.log('Attempting to connect to:', `${API_BASE_URL}/auth/login`);
        
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });
        
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (response.ok) {
            // Success
            authToken = data.access_token;
            currentUser = data.user;
            localStorage.setItem('access_token', authToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            
            hideSignInModal();
            
            // Redirect to dashboard immediately
            redirectToDashboard();
            
        } else {
            // Check if error is due to unverified email
            if (data.error && data.error.includes('verify your email')) {
                showToast('Please verify your email first. Check your inbox for verification code.', 'error');
                showOTPVerificationForm(email);
            } else {
                showToast(data.error || data.message || 'Sign in failed. Please try again.', 'error');
            }
        }
    } catch (error) {
        console.error('Sign in error:', error);
        showToast('Network error. Please check your connection and try again.', 'error');
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

async function handleSignUp(event) {
    event.preventDefault();
    
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    const submitBtn = document.getElementById('signup-btn');
    
    // Validation
    if (!email || !password || !confirmPassword) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 6) {
        showToast('Password must be at least 6 characters long', 'error');
        return;
    }
    
    if (!isValidEmail(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }
    
    setButtonLoading(submitBtn, true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password,
                confirm_password: password
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Success - Show OTP verification form
            showToast('Account created successfully! Please check your email for verification code.', 'success');
            showOTPVerificationForm(email);
            
        } else {
            // Error
            showToast(data.error || data.message || 'Sign up failed. Please try again.', 'error');
        }
    } catch (error) {
        console.error('Sign up error:', error);
        showToast('Network error. Please check your connection and try again.', 'error');
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

async function verifyToken() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/verify`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            
            // User is authenticated, redirect to dashboard
            redirectToDashboard();
        } else {
            // Token is invalid, remove it
            localStorage.removeItem('access_token');
            localStorage.removeItem('user');
            authToken = null;
            currentUser = null;
        }
    } catch (error) {
        console.error('Token verification error:', error);
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        authToken = null;
        currentUser = null;
    }
}

function redirectToDashboard() {
    // Set flag for first visit welcome message
    localStorage.setItem('first_visit', 'true');
    
    // Redirect to main application
    window.location.href = 'index.html';
}

// Modal Functions
function showSignInModal() {
    signinModal.classList.add('active');
    showSignInForm();
    document.body.style.overflow = 'hidden';
}

function hideSignInModal() {
    signinModal.classList.remove('active');
    document.body.style.overflow = '';
    
    // Clear form data
    clearForms();
}

function showSignInForm() {
    signinForm.classList.add('active');
    signupForm.classList.remove('active');
}

function showSignUpForm() {
    signupForm.classList.add('active');
    signinForm.classList.remove('active');
}

function clearForms() {
    // Clear sign in form
    document.getElementById('signin-email').value = '';
    document.getElementById('signin-password').value = '';
    
    // Clear sign up form
    document.getElementById('signup-email').value = '';
    document.getElementById('signup-password').value = '';
    document.getElementById('signup-confirm-password').value = '';
    
    // Reset button states
    setButtonLoading(document.getElementById('signin-btn'), false);
    setButtonLoading(document.getElementById('signup-btn'), false);
}

// Utility Functions
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const button = input.parentElement.querySelector('.toggle-password');
    const icon = button.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function setButtonLoading(button, isLoading) {
    if (isLoading) {
        button.classList.add('loading');
        button.disabled = true;
    } else {
        button.classList.remove('loading');
        button.disabled = false;
    }
}

function showToast(message, type = 'success') {
    const toastIcon = toast.querySelector('.toast-icon i');
    const toastMessage = toast.querySelector('.toast-message');
    
    toastMessage.textContent = message;
    
    // Reset classes
    toast.classList.remove('error');
    toastIcon.classList.remove('fa-check-circle', 'fa-exclamation-circle');
    
    if (type === 'error') {
        toast.classList.add('error');
        toastIcon.classList.add('fa-exclamation-circle');
    } else {
        toastIcon.classList.add('fa-check-circle');
    }
    
    toast.classList.add('show');
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 5000);
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function initializeSmoothScrolling() {
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

function scrollToDemo() {
    const featuresSection = document.getElementById('features');
    if (featuresSection) {
        featuresSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

function initializeAnimations() {
    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // Observe feature cards
    document.querySelectorAll('.feature-card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
    
    // Observe AI models
    document.querySelectorAll('.ai-model').forEach(model => {
        model.style.opacity = '0';
        model.style.transform = 'translateX(-30px)';
        model.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(model);
    });
}

function toggleMobileMenu() {
    const navLinks = document.querySelector('.nav-links');
    const menuToggle = document.querySelector('.mobile-menu-toggle');
    
    navLinks.classList.toggle('mobile-open');
    menuToggle.classList.toggle('active');
}

// Initialize form event handlers
function initializeFormHandlers() {
    // Bind form submit events
    const signinFormElement = document.getElementById('signin-form');
    const signupFormElement = document.getElementById('signup-form');
    
    if (signinFormElement) {
        signinFormElement.addEventListener('submit', handleSignIn);
    }
    
    if (signupFormElement) {
        signupFormElement.addEventListener('submit', handleSignUp);
    }
    
    // Bind button click events as fallback
    const signinBtn = document.getElementById('signin-btn');
    const signupBtn = document.getElementById('signup-btn');
    
    if (signinBtn) {
        signinBtn.addEventListener('click', function(e) {
            e.preventDefault();
            handleSignIn(e);
        });
    }
    
    if (signupBtn) {
        signupBtn.addEventListener('click', function(e) {
            e.preventDefault();
            handleSignUp(e);
        });
    }
}

// Keyboard event handlers
document.addEventListener('keydown', function(e) {
    // Close modal on Escape key
    if (e.key === 'Escape' && signinModal && signinModal.classList.contains('active')) {
        hideSignInModal();
    }
});

// Click outside modal to close
window.addEventListener('click', function(e) {
    if (e.target === signinModal) {
        hideSignInModal();
    }
});

// Add mobile menu styles dynamically
const style = document.createElement('style');
style.textContent = `
    @media (max-width: 768px) {
        .nav-links.mobile-open {
            display: flex;
            flex-direction: column;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            box-shadow: var(--shadow-lg);
            padding: 20px;
            border-top: 1px solid var(--gray-200);
            gap: 20px;
        }
        
        .mobile-menu-toggle.active {
            color: var(--primary-color);
        }
    }
`;
document.head.appendChild(style);

// Form validation helpers
function validateForm(formData) {
    const errors = [];
    
    if (!formData.email || !isValidEmail(formData.email)) {
        errors.push('Please enter a valid email address');
    }
    
    if (!formData.password || formData.password.length < 6) {
        errors.push('Password must be at least 6 characters long');
    }
    
    return errors;
}

// Initialize toast auto-dismiss when DOM is ready
function initializeToastHandlers() {
    if (toast) {
        toast.addEventListener('click', function() {
            toast.classList.remove('show');
        });
    }
}

// Prevent form submission on Enter key in password fields
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && e.target.type === 'password') {
        e.preventDefault();
        if (signinForm.classList.contains('active')) {
            handleSignIn(e);
        } else if (signupForm.classList.contains('active')) {
            handleSignUp(e);
        }
    }
});

// Add loading state to all interactive elements
document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', function() {
        if (!this.disabled) {
            this.style.transform = 'scale(0.98)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        }
    });
});

// Progressive enhancement for better UX
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        // Service worker registration would go here for PWA functionality
        console.log('AssignMate Landing Page loaded successfully');
    });
}

// Analytics and tracking (placeholder)
function trackEvent(eventName, properties = {}) {
    console.log(`Event tracked: ${eventName}`, properties);
    // Implementation would go here for analytics tracking
}

// Track key user interactions
document.addEventListener('click', function(e) {
    if (e.target.matches('.btn-primary') || e.target.closest('.btn-primary')) {
        trackEvent('CTA_Click', {
            element: e.target.textContent || e.target.closest('.btn-primary').textContent
        });
    }
});

// Test backend connectivity
async function testBackendConnectivity() {
    try {
        console.log('Testing backend connectivity...');
        const response = await fetch(`${API_BASE_URL}/`, {
            method: 'GET'
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('Backend connectivity test successful:', data);
        } else {
            console.error('Backend connectivity test failed - Status:', response.status);
        }
    } catch (error) {
        console.error('Backend connectivity test failed - Network error:', error);
        console.warn('Backend appears to be offline. Please ensure the backend server is running on port 5000.');
    }
}

// OTP Verification Functions
function showOTPVerificationForm(email) {
    // Hide existing forms
    signinForm.classList.remove('active');
    signupForm.classList.remove('active');
    
    // Create OTP verification form if it doesn't exist
    let otpForm = document.getElementById('otp-form');
    if (!otpForm) {
        otpForm = createOTPVerificationForm();
        document.querySelector('.auth-container').appendChild(otpForm);
    }
    
    // Set the email in the form
    document.getElementById('otp-email').value = email;
    
    // Show OTP form
    otpForm.classList.add('active');
}

function createOTPVerificationForm() {
    const otpFormHTML = `
        <div id="otp-form" class="auth-form">
            <div class="auth-header">
                <div class="auth-logo">
                    <i class="fas fa-envelope-open-text"></i>
                </div>
                <h2>Verify Your Email</h2>
                <p>We've sent a 6-digit verification code to your email</p>
            </div>
            <form onsubmit="handleOTPVerification(event)">
                <input type="hidden" id="otp-email">
                <div class="form-group">
                    <label for="otp-code">Verification Code</label>
                    <div class="input-group">
                        <i class="fas fa-key"></i>
                        <input type="text" id="otp-code" required placeholder="Enter 6-digit code" maxlength="6" pattern="[0-9]{6}">
                    </div>
                </div>
                <button type="submit" class="btn btn-primary btn-full" id="verify-otp-btn">
                    <span class="btn-text">Verify Email</span>
                    <span class="btn-loading">
                        <i class="fas fa-spinner fa-spin"></i>
                        Verifying...
                    </span>
                </button>
            </form>
            <div class="auth-footer">
                <p>Didn't receive the code? <a href="#" onclick="resendOTP()">Resend Code</a></p>
                <p><a href="#" onclick="goBackToSignIn()">← Back to Sign In</a></p>
            </div>
        </div>
    `;
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = otpFormHTML;
    return tempDiv.firstElementChild;
}

async function handleOTPVerification(event) {
    event.preventDefault();
    
    const email = document.getElementById('otp-email').value;
    const otpCode = document.getElementById('otp-code').value;
    const submitBtn = document.getElementById('verify-otp-btn');
    
    if (!otpCode || otpCode.length !== 6) {
        showToast('Please enter a valid 6-digit verification code', 'error');
        return;
    }
    
    setButtonLoading(submitBtn, true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                otp_code: otpCode
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Success - user is now verified and logged in
            authToken = data.access_token;
            currentUser = data.user;
            localStorage.setItem('access_token', authToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            
            showToast('Email verified successfully! Welcome to AssignMate!', 'success');
            
            setTimeout(() => {
                hideSignInModal();
                redirectToDashboard();
            }, 1500);
            
        } else {
            showToast(data.error || 'Invalid verification code. Please try again.', 'error');
        }
    } catch (error) {
        console.error('OTP verification error:', error);
        showToast('Network error. Please check your connection and try again.', 'error');
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

async function resendOTP() {
    const email = document.getElementById('otp-email').value;
    
    if (!email) {
        showToast('Email not found. Please try signing up again.', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/send-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('New verification code sent to your email!', 'success');
        } else {
            showToast(data.error || 'Failed to resend code. Please try again.', 'error');
        }
    } catch (error) {
        console.error('Resend OTP error:', error);
        showToast('Network error. Please check your connection and try again.', 'error');
    }
}

function goBackToSignIn() {
    const otpForm = document.getElementById('otp-form');
    if (otpForm) {
        otpForm.classList.remove('active');
    }
    showSignInForm();
}

// Export functions for testing
window.AssignMate = {
    showSignInModal,
    hideSignInModal,
    showSignInForm,
    showSignUpForm,
    handleSignIn,
    handleSignUp,
    togglePassword,
    showToast,
    scrollToDemo,
    toggleMobileMenu,
    testBackendConnectivity,
    showOTPVerificationForm,
    handleOTPVerification,
    resendOTP,
    goBackToSignIn
};
