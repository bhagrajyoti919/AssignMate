// Global variables
let currentAssignmentId = null;
let isEditMode = false;
let handwritingMode = 'normal';
let userHandwritingData = null;
let currentStream = null;
let customFonts = [];
let handwritingFonts = [];
// Dynamic API URL - will be updated when servers start
let API_BASE_URL = 'http://localhost:5000';

// Function to set the backend URL based on current host
function setBackendURL() {
    const currentHost = window.location.hostname;
    if (currentHost !== 'localhost' && currentHost !== '127.0.0.1') {
        API_BASE_URL = `http://${currentHost}:5000`;
    }
    console.log('Backend URL set to:', API_BASE_URL);
}

// Set backend URL when page loads
setBackendURL();

// Authentication functions
function checkAuthToken() {
    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('user');
    const signoutBtn = document.getElementById('signout-btn');
    const mobileSignoutBtn = document.getElementById('mobile-signout-btn');
    
    if (token && user) {
        // User is authenticated, show sign out buttons
        if (signoutBtn) {
            signoutBtn.style.display = 'inline-block';
        }
        if (mobileSignoutBtn) {
            mobileSignoutBtn.style.display = 'block';
        }
        
        // Welcome message for first visit
        if (localStorage.getItem('first_visit') === 'true') {
            const userData = JSON.parse(user);
            showWelcomeMessage(userData.email);
            localStorage.removeItem('first_visit');
        }
        
        return token;
    } else {
        // No valid token, redirect to landing page
        console.log('No valid authentication - redirecting to landing page');
        window.location.href = 'landing.html';
        return null;
    }
}

// Show welcome message for new users
function showWelcomeMessage(email) {
    showToast(`Welcome to AssignMate, ${email}! Start by uploading questions or typing them directly.`, 'success', 5000);
}

// Logout function
function logout() {
    console.log('Logout function called');
    
    // Remove authentication tokens and user data
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('first_visit');
    
    // Clear any user-specific data
    currentAssignmentId = null;
    userHandwritingData = null;
    
    // Show logout message
    showToast('Successfully logged out. Redirecting...', 'success', 2000);
    
    // Redirect to landing page
    setTimeout(() => {
        window.location.href = 'landing.html';
    }, 1500);
}

// DOM Elements
const methodBtns = document.querySelectorAll('.method-btn');
const inputMethods = document.querySelectorAll('.input-method');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const textInput = document.getElementById('text-input');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    checkAuthToken();
    initializeEventListeners();
    initializeAnimations();
});

// Initialize event listeners
function initializeEventListeners() {
    // Method selection buttons
    methodBtns.forEach(btn => {
        btn.addEventListener('click', () => switchInputMethod(btn.dataset.method));
    });

    // File upload functionality
    setupFileUpload();
    
    // Smooth scrolling for navigation
    setupSmoothScrolling();
    
    // Form submissions
    setupFormHandlers();
}

// Switch between input methods (text vs file upload)
function switchInputMethod(method) {
    // Update button states
    methodBtns.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-method="${method}"]`).classList.add('active');
    
    // Show/hide input methods
    inputMethods.forEach(input => input.classList.remove('active'));
    document.getElementById(`${method}-method`).classList.add('active');
}

// Setup file upload functionality
function setupFileUpload() {
    // Click to browse
    dropZone.addEventListener('click', () => fileInput.click());
    
    // Drag and drop
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('drop', handleFileDrop);
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
}

function handleDragOver(e) {
    e.preventDefault();
    dropZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
}

function handleFileDrop(e) {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileUpload(files[0]);
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFileUpload(file);
    }
}

// Handle file upload
async function handleFileUpload(file) {
    const academicLevel = document.getElementById('academic-level-file').value;
    
    showModal('loading-modal');
    updateLoadingText('Uploading and processing your file...');
    
    try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            updateLoadingText('Generating answers...');
            await generateAnswersFromQuestions(result.questions, academicLevel);
        } else {
            throw new Error(result.error || 'Failed to process file');
        }
    } catch (error) {
        console.error('File upload error:', error);
        showError('Error processing file: ' + error.message);
    }
}

// Process text input
async function processText() {
    const text = textInput.value.trim();
    const academicLevel = document.getElementById('academic-level').value;
    
    if (!text) {
        showError('Please enter some text before generating answers.');
        return;
    }
    
    showModal('loading-modal');
    updateLoadingText('Processing your text...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/process_text`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text })
        });
        
        const result = await response.json();
        
        if (result.success) {
            updateLoadingText('Generating answers...');
            await generateAnswersFromQuestions(result.questions, academicLevel);
        } else {
            throw new Error(result.error || 'Failed to process text');
        }
    } catch (error) {
        console.error('Text processing error:', error);
        showError('Error processing text: ' + error.message);
    }
}

// Generate answers from questions
async function generateAnswersFromQuestions(questions, academicLevel) {
    try {
        const response = await fetch(`${API_BASE_URL}/generate_answers`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                questions,
                academic_level: academicLevel
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            currentAssignmentId = result.assignment_id;
            displayResults(result.qa_pairs);
            closeModal('loading-modal');
            showModal('success-modal');
        } else {
            throw new Error(result.error || 'Failed to generate answers');
        }
    } catch (error) {
        console.error('Answer generation error:', error);
        showError('Error generating answers: ' + error.message);
    }
}

// Display results
function displayResults(qaPairs) {
    const qaContainer = document.getElementById('qa-container');
    const resultsSection = document.getElementById('results-section');
    
    qaContainer.innerHTML = '';
    
    qaPairs.forEach(pair => {
        const qaPairElement = createQAPairElement(pair);
        qaContainer.appendChild(qaPairElement);
    });
    
    // Show results section and scroll to it
    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth' });
    
    // Add fade-in animation
    setTimeout(() => {
        qaContainer.classList.add('fade-in');
    }, 100);
}

// Create Q&A pair element
function createQAPairElement(pair) {
    const div = document.createElement('div');
    div.className = 'qa-pair slide-up';
    div.innerHTML = `
        <div class="question">
            <span class="question-number">Q${pair.question_number}.</span>
            ${pair.question}
        </div>
        <div class="answer" data-question-number="${pair.question_number}">
            ${pair.answer}
        </div>
    `;
    return div;
}

// Edit mode functionality
function editMode() {
    isEditMode = !isEditMode;
    const answers = document.querySelectorAll('.answer');
    const editBtn = document.querySelector('.results-actions .btn-secondary');
    
    if (isEditMode) {
        answers.forEach(answer => {
            answer.contentEditable = true;
            answer.classList.add('editable');
        });
        editBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
        editBtn.onclick = saveChanges;
    } else {
        answers.forEach(answer => {
            answer.contentEditable = false;
            answer.classList.remove('editable');
        });
        editBtn.innerHTML = '<i class="fas fa-edit"></i> Edit Answers';
        editBtn.onclick = editMode;
    }
}

// Save changes
async function saveChanges() {
    const answers = document.querySelectorAll('.answer');
    const promises = [];
    
    showModal('loading-modal');
    updateLoadingText('Saving your changes...');
    
    answers.forEach(answer => {
        const questionNumber = parseInt(answer.dataset.questionNumber);
        const newAnswer = answer.textContent.trim();
        
        const promise = fetch(`${API_BASE_URL}/update_answer`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                assignment_id: currentAssignmentId,
                question_number: questionNumber,
                answer: newAnswer
            })
        });
        
        promises.push(promise);
    });
    
    try {
        await Promise.all(promises);
        editMode(); // Exit edit mode
        closeModal('loading-modal');
        showSuccess('Changes saved successfully!');
    } catch (error) {
        console.error('Save error:', error);
        showError('Error saving changes: ' + error.message);
    }
}

// Generate PDF
async function generatePDF() {
    if (!currentAssignmentId) {
        showError('No assignment to generate PDF for.');
        return;
    }
    
    showModal('loading-modal');
    updateLoadingText('Generating your handwritten-style PDF...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/generate_pdf`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                assignment_id: currentAssignmentId
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            closeModal('loading-modal');
            
            // Trigger download
            const downloadUrl = `${API_BASE_URL}${result.pdf_url}`;
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = `assignment_${currentAssignmentId}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            showSuccess('PDF generated and downloaded successfully!');
        } else {
            throw new Error(result.error || 'Failed to generate PDF');
        }
    } catch (error) {
        console.error('PDF generation error:', error);
        showError('Error generating PDF: ' + error.message);
    }
}

// Start new assignment
function startNew() {
    // Reset form
    textInput.value = '';
    fileInput.value = '';
    currentAssignmentId = null;
    isEditMode = false;
    
    // Hide results section
    document.getElementById('results-section').style.display = 'none';
    
    // Scroll to upload section
    scrollToUpload();
}

// Modal functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
}

function updateLoadingText(text) {
    const loadingText = document.getElementById('loading-text');
    if (loadingText) {
        loadingText.textContent = text;
    }
}

function showError(message) {
    closeModal('loading-modal');
    document.getElementById('error-text').textContent = message;
    showModal('error-modal');
}

function showSuccess(message) {
    closeModal('loading-modal');
    const successModal = document.getElementById('success-modal');
    const successText = successModal.querySelector('p');
    successText.textContent = message;
    showModal('success-modal');
}

// Smooth scrolling functions
function setupSmoothScrolling() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

function scrollToUpload() {
    document.getElementById('upload-section').scrollIntoView({ behavior: 'smooth' });
}

function scrollToFeatures() {
    document.getElementById('features').scrollIntoView({ behavior: 'smooth' });
}

// Form handlers
function setupFormHandlers() {
    // Prevent form submission on enter in textarea
    textInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.ctrlKey) {
            processText();
        }
    });
}

// Initialize animations
function initializeAnimations() {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    const animatedElements = document.querySelectorAll('.feature-card, .step, .qa-pair');
    animatedElements.forEach(el => observer.observe(el));
}

// Utility functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Header scroll effect
window.addEventListener('scroll', debounce(() => {
    const header = document.querySelector('.header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.98)';
        header.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
    } else {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
        header.style.boxShadow = 'none';
    }
}, 10));

// Floating card animation control
document.addEventListener('visibilitychange', () => {
    const floatingCard = document.querySelector('.floating-card');
    if (document.hidden) {
        floatingCard.style.animationPlayState = 'paused';
    } else {
        floatingCard.style.animationPlayState = 'running';
    }
});

// Process demo animation
function animateProcessDemo() {
    const processSteps = document.querySelectorAll('.process-step');
    let currentStep = 0;
    
    setInterval(() => {
        processSteps.forEach(step => step.classList.remove('active'));
        processSteps[currentStep].classList.add('active');
        currentStep = (currentStep + 1) % processSteps.length;
    }, 2000);
}

// Start process demo animation after page load
window.addEventListener('load', () => {
    setTimeout(animateProcessDemo, 1000);
});

// Error handling for fetch requests
function handleFetchError(error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return 'Unable to connect to server. Please check if the backend is running.';
    }
    return error.message || 'An unexpected error occurred.';
}

// Enhanced error display
function showError(message, details = '') {
    closeModal('loading-modal');
    const errorModal = document.getElementById('error-modal');
    const errorText = errorModal.querySelector('#error-text');
    
    errorText.innerHTML = `
        <strong>${message}</strong>
        ${details ? `<br><small style="color: #6b7280; margin-top: 0.5rem; display: block;">${details}</small>` : ''}
    `;
    
    showModal('error-modal');
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to generate answers
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeMethod = document.querySelector('.input-method.active');
        if (activeMethod.id === 'text-method' && textInput.value.trim()) {
            processText();
        }
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
    }
});

// Print functionality (for debugging)
function printDebugInfo() {
    console.log('Current Assignment ID:', currentAssignmentId);
    console.log('Edit Mode:', isEditMode);
    console.log('API Base URL:', API_BASE_URL);
}

// Export functions for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        processText,
        generatePDF,
        editMode,
        startNew,
        handleFileUpload
    };
}

// Service Worker registration for PWA (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

// Analytics tracking (placeholder)
function trackEvent(eventName, properties = {}) {
    // Implement your analytics tracking here
    console.log('Event tracked:', eventName, properties);
}

// Track user interactions
document.addEventListener('click', (e) => {
    if (e.target.matches('.btn')) {
        trackEvent('button_click', {
            button_text: e.target.textContent.trim(),
            button_class: e.target.className
        });
    }
});

// Add loading states to buttons
function setButtonLoading(button, loading = true) {
    if (loading) {
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    } else {
        button.disabled = false;
        // Restore original button content
        // This would need to be customized based on specific button
    }
}

// Toast notifications (alternative to modals)
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        z-index: 1001;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove
    setTimeout(() => {
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, duration);
}

// Performance monitoring
let performanceMetrics = {};

function trackPerformance(label, startTime) {
    const endTime = performance.now();
    performanceMetrics[label] = endTime - startTime;
    console.log(`${label}: ${performanceMetrics[label].toFixed(2)}ms`);
}

// Example usage: trackPerformance('text_processing', startTime);

// ===== HANDWRITING FUNCTIONALITY =====

// Show handwriting mode modal
function showHandwritingModeModal() {
    closeAllModals();
    showModal('handwriting-mode-modal');
    
    // Setup event listeners for handwriting mode buttons
    setupHandwritingModeListeners();
}

// Setup event listeners for handwriting mode selection
function setupHandwritingModeListeners() {
    const normalTextBtn = document.getElementById('normal-text-btn');
    const humanizeTextBtn = document.getElementById('humanize-text-btn');
    
    // Remove existing listeners
    normalTextBtn.replaceWith(normalTextBtn.cloneNode(true));
    humanizeTextBtn.replaceWith(humanizeTextBtn.cloneNode(true));
    
    // Get fresh references
    const newNormalTextBtn = document.getElementById('normal-text-btn');
    const newHumanizeTextBtn = document.getElementById('humanize-text-btn');
    
    newNormalTextBtn.addEventListener('click', () => {
        handwritingMode = 'normal';
        closeModal('handwriting-mode-modal');
        proceedWithAnswerGeneration();
    });
    
    newHumanizeTextBtn.addEventListener('click', () => {
        handwritingMode = 'humanize';
        closeModal('handwriting-mode-modal');
        
        // Check if we already have handwriting data
        if (userHandwritingData) {
            proceedWithAnswerGeneration();
        } else {
            showHandwritingScanModal();
        }
    });
}

// Show handwriting scan modal
function showHandwritingScanModal() {
    showModal('handwriting-scan-modal');
    resetScanModal();
    setupHandwritingScanListeners();
}

// Setup handwriting scan listeners
function setupHandwritingScanListeners() {
    const liveScanBtn = document.getElementById('live-scan-btn');
    const uploadScanBtn = document.getElementById('upload-scan-btn');
    const captureBtn = document.getElementById('capture-btn');
    const cancelScanBtn = document.getElementById('cancel-scan-btn');
    const processUploadBtn = document.getElementById('process-upload-btn');
    const cancelUploadBtn = document.getElementById('cancel-upload-btn');
    const handwritingFileInput = document.getElementById('handwriting-file-input');
    
    // Live scan option
    liveScanBtn.addEventListener('click', async () => {
        await startLiveScan();
    });
    
    // Upload option
    uploadScanBtn.addEventListener('click', () => {
        showUploadInterface();
    });
    
    // Capture button
    captureBtn.addEventListener('click', () => {
        captureHandwriting();
    });
    
    // Cancel scan
    cancelScanBtn.addEventListener('click', () => {
        stopCamera();
        resetScanModal();
    });
    
    // Process upload
    processUploadBtn.addEventListener('click', () => {
        processUploadedHandwriting();
    });
    
    // Cancel upload
    cancelUploadBtn.addEventListener('click', () => {
        resetScanModal();
    });
    
    // File input
    handwritingFileInput.addEventListener('change', (e) => {
        handleHandwritingFileSelect(e);
    });
    
    // Setup drag and drop for handwriting upload
    const handwritingDropZone = document.getElementById('handwriting-drop-zone');
    handwritingDropZone.addEventListener('dragover', handleHandwritingDragOver);
    handwritingDropZone.addEventListener('dragleave', handleHandwritingDragLeave);
    handwritingDropZone.addEventListener('drop', handleHandwritingDrop);
    handwritingDropZone.addEventListener('click', () => {
        handwritingFileInput.click();
    });
}

// Start live camera scan
async function startLiveScan() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });
        
        currentStream = stream;
        const video = document.getElementById('camera-video');
        video.srcObject = stream;
        
        // Hide scan options and show camera interface
        document.querySelector('.scan-options').style.display = 'none';
        document.getElementById('camera-interface').style.display = 'block';
        
    } catch (error) {
        console.error('Error accessing camera:', error);
        showError('Unable to access camera. Please check permissions and try again.');
    }
}

// Stop camera
function stopCamera() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }
}

// Capture handwriting from camera
function captureHandwriting() {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const ctx = canvas.getContext('2d');
    
    // Set canvas dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to blob and process
    canvas.toBlob(async (blob) => {
        stopCamera();
        showProcessingInterface();
        await processHandwritingBlob(blob);
    }, 'image/jpeg', 0.8);
}

// Show upload interface
function showUploadInterface() {
    document.querySelector('.scan-options').style.display = 'none';
    document.getElementById('upload-interface').style.display = 'block';
}

// Handle handwriting file selection
function handleHandwritingFileSelect(e) {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        displayHandwritingPreview(file);
    } else {
        showError('Please select a valid image file.');
    }
}

// Display handwriting preview
function displayHandwritingPreview(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const previewImage = document.getElementById('preview-image');
        previewImage.src = e.target.result;
        
        document.getElementById('handwriting-drop-zone').style.display = 'none';
        document.getElementById('upload-preview').style.display = 'block';
    };
    reader.readAsDataURL(file);
}

// Process uploaded handwriting
async function processUploadedHandwriting() {
    const fileInput = document.getElementById('handwriting-file-input');
    const file = fileInput.files[0];
    
    if (!file) {
        showError('No file selected.');
        return;
    }
    
    showProcessingInterface();
    await processHandwritingBlob(file);
}

// Drag and drop handlers for handwriting
function handleHandwritingDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}

function handleHandwritingDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
}

function handleHandwritingDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('image/')) {
        document.getElementById('handwriting-file-input').files = files;
        displayHandwritingPreview(files[0]);
    }
}

// Show processing interface
function showProcessingInterface() {
    document.getElementById('camera-interface').style.display = 'none';
    document.getElementById('upload-interface').style.display = 'none';
    document.getElementById('processing-interface').style.display = 'block';
    
    // Start progress animation
    animateProgress();
}

// Animate progress bar
function animateProgress() {
    const progressFill = document.getElementById('progress-fill');
    const statusText = document.getElementById('processing-status');
    
    const steps = [
        { width: '20%', text: 'Analyzing handwriting patterns...' },
        { width: '40%', text: 'Extracting character features...' },
        { width: '60%', text: 'Creating font model...' },
        { width: '80%', text: 'Training handwriting style...' },
        { width: '100%', text: 'Finalizing your custom font...' }
    ];
    
    let stepIndex = 0;
    
    const progressInterval = setInterval(() => {
        if (stepIndex < steps.length) {
            const step = steps[stepIndex];
            progressFill.style.width = step.width;
            statusText.textContent = step.text;
            stepIndex++;
        } else {
            clearInterval(progressInterval);
        }
    }, 800);
}

// Process handwriting blob (simulate API call)
async function processHandwritingBlob(blob) {
    try {
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 4000));
        
        // Create a unique font name based on timestamp
        const timestamp = new Date().toISOString();
        const fontName = `MyHandwriting_${timestamp.replace(/[^0-9]/g, '').substring(0, 8)}`;
        
        // For demo purposes, we'll simulate successful handwriting processing
        userHandwritingData = {
            processed: true,
            timestamp: timestamp,
            fontName: fontName,
            features: {
                strokeWidth: 'medium',
                slant: 'slight-right',
                spacing: 'normal',
                style: 'casual'
            }
        };
        
        // Save the custom font and add to dropdown
        await saveCustomHandwritingFont(userHandwritingData);
        
        closeModal('handwriting-scan-modal');
        showToast('Handwriting processed successfully! Custom font added to your collection.', 'success');
        
        // Proceed with answer generation
        proceedWithAnswerGeneration();
        
    } catch (error) {
        console.error('Error processing handwriting:', error);
        showError('Failed to process handwriting. Please try again.');
        resetScanModal();
    }
}

// Proceed with answer generation based on current context
async function proceedWithAnswerGeneration() {
    const activeMethod = document.querySelector('.input-method.active');
    
    if (activeMethod.id === 'text-method') {
        const text = textInput.value.trim();
        if (text) {
            const academicLevel = document.getElementById('academic-level').value;
            
            showModal('loading-modal');
            updateLoadingText('Processing your text...');
            
            try {
                const response = await fetch(`${API_BASE_URL}/process_text`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ 
                        text,
                        handwriting_mode: handwritingMode,
                        handwriting_data: userHandwritingData 
                    })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    updateLoadingText('Generating answers...');
                    await generateAnswersFromQuestions(result.questions, academicLevel);
                } else {
                    throw new Error(result.error || 'Failed to process text');
                }
            } catch (error) {
                console.error('Text processing error:', error);
                showError('Error processing text: ' + error.message);
            }
        }
    } else {
        showError('Please enter some text or upload a file first.');
    }
}

// Reset scan modal to initial state
function resetScanModal() {
    document.querySelector('.scan-options').style.display = 'flex';
    document.getElementById('camera-interface').style.display = 'none';
    document.getElementById('upload-interface').style.display = 'none';
    document.getElementById('processing-interface').style.display = 'none';
    
    // Reset upload interface
    document.getElementById('handwriting-drop-zone').style.display = 'block';
    document.getElementById('upload-preview').style.display = 'none';
    document.getElementById('handwriting-file-input').value = '';
    
    // Reset progress
    document.getElementById('progress-fill').style.width = '0%';
    document.getElementById('processing-status').textContent = 'Analyzing handwriting patterns...';
    
    // Stop camera if active
    stopCamera();
}

// Close all modals
function closeAllModals() {
    document.querySelectorAll('.modal.active').forEach(modal => {
        modal.classList.remove('active');
    });
}

// Rich text editor functions
function applyFormat(command, value = null) {
    // Focus on the currently active editor
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        // Find the first editable answer if no active editor
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    // Apply the formatting command
    document.execCommand(command, false, value);
    
    // Update toolbar button states
    setTimeout(updateToolbarState, 10);
}

function updateToolbarState() {
    const toolbarBtns = document.querySelectorAll('.toolbar-btn');
    
    toolbarBtns.forEach(btn => {
        const onclick = btn.getAttribute('onclick');
        if (onclick) {
            const commandMatch = onclick.match(/applyFormat\('(\w+)'\)/);
            if (commandMatch) {
                const command = commandMatch[1];
                try {
                    if (document.queryCommandState(command)) {
                        btn.classList.add('active');
                    } else {
                        btn.classList.remove('active');
                    }
                } catch (e) {
                    // Some commands might not support queryCommandState
                    btn.classList.remove('active');
                }
            }
        }
    });
    
    // Update font family and font size dropdowns
    updateFontControls();
}

function updateFontControls() {
    try {
        const fontFamily = document.queryCommandValue('fontName');
        const fontSize = document.queryCommandValue('fontSize');
        
        const fontFamilySelect = document.getElementById('font-family');
        const fontSizeSelect = document.getElementById('font-size');
        
        if (fontFamily && fontFamilySelect) {
            // Try to match the font family
            const options = Array.from(fontFamilySelect.options);
            const matchingOption = options.find(option => 
                option.value.toLowerCase().includes(fontFamily.toLowerCase()) ||
                fontFamily.toLowerCase().includes(option.value.toLowerCase())
            );
            if (matchingOption) {
                fontFamilySelect.value = matchingOption.value;
            }
        }
        
        if (fontSize && fontSizeSelect) {
            // Convert font size to pixels if needed
            let pixelSize = fontSize;
            if (!fontSize.includes('px')) {
                // Convert from HTML font size (1-7) to pixels
                const sizeMap = {
                    '1': '10px',
                    '2': '12px',
                    '3': '14px',
                    '4': '16px',
                    '5': '18px',
                    '6': '20px',
                    '7': '24px'
                };
                pixelSize = sizeMap[fontSize] || '14px';
            }
            
            const options = Array.from(fontSizeSelect.options);
            const matchingOption = options.find(option => option.value === pixelSize);
            if (matchingOption) {
                fontSizeSelect.value = matchingOption.value;
            }
        }
    } catch (e) {
        console.log('Error updating font controls:', e);
    }
}

function clearFormatting() {
    // Focus on active editor
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    // Remove all formatting
    document.execCommand('removeFormat', false, null);
    document.execCommand('unlink', false, null);
    
    // Reset font to default
    document.execCommand('fontName', false, 'Arial');
    document.execCommand('fontSize', false, '3'); // HTML size 3 = ~14px
    
    // Reset toolbar states
    document.querySelectorAll('.toolbar-btn.active').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Reset dropdowns
    document.getElementById('font-family').value = 'Arial';
    document.getElementById('font-size').value = '14px';
    document.getElementById('text-color').value = '#000000';
    document.getElementById('bg-color').value = '#ffffff';
}

// Enhanced font family application
function applyFontFamily(fontFamily) {
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    // Apply font family
    document.execCommand('fontName', false, fontFamily);
    updateToolbarState();
}

// Enhanced font size application
function applyFontSize(fontSize) {
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    // Convert pixel size to HTML font size for execCommand
    const pixelToHtmlSize = {
        '10px': '1',
        '12px': '2', 
        '14px': '3',
        '16px': '4',
        '18px': '5',
        '20px': '6',
        '24px': '7',
        '28px': '7',
        '32px': '7'
    };
    
    const htmlSize = pixelToHtmlSize[fontSize] || '3';
    
    // Apply font size
    document.execCommand('fontSize', false, htmlSize);
    
    // For larger sizes, apply CSS styling
    if (fontSize === '28px' || fontSize === '32px') {
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const span = document.createElement('span');
            span.style.fontSize = fontSize;
            
            try {
                range.surroundContents(span);
            } catch (e) {
                span.appendChild(range.extractContents());
                range.insertNode(span);
            }
        }
    }
    
    updateToolbarState();
}

// Color application functions
function applyTextColor(color) {
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        
        if (!range.collapsed) {
            // Apply color to selected text using CSS styling
            const span = document.createElement('span');
            span.style.color = color;
            
            try {
                range.surroundContents(span);
            } catch (e) {
                // If surroundContents fails (e.g., range crosses element boundaries)
                span.appendChild(range.extractContents());
                range.insertNode(span);
            }
        } else {
            // For cursor position (no selection), use execCommand as fallback
            document.execCommand('foreColor', false, color);
        }
    } else {
        // Fallback to execCommand
        document.execCommand('foreColor', false, color);
    }
    
    updateToolbarState();
}

function applyBackgroundColor(color) {
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        
        if (!range.collapsed) {
            // Apply background color to selected text using CSS styling
            const span = document.createElement('span');
            span.style.backgroundColor = color;
            
            try {
                range.surroundContents(span);
            } catch (e) {
                // If surroundContents fails (e.g., range crosses element boundaries)
                span.appendChild(range.extractContents());
                range.insertNode(span);
            }
        } else {
            // For cursor position (no selection), use execCommand as fallback
            document.execCommand('backColor', false, color);
        }
    } else {
        // Fallback to execCommand
        document.execCommand('backColor', false, color);
    }
    
    updateToolbarState();
}

// Initialize rich text editor when edit mode is activated
function initializeRichTextEditor() {
    const answers = document.querySelectorAll('.answer');
    answers.forEach(answer => {
        answer.classList.add('rich-editor');
        answer.contentEditable = true;
        
        // Add event listeners for toolbar updates
        answer.addEventListener('keyup', updateToolbarState);
        answer.addEventListener('mouseup', updateToolbarState);
        answer.addEventListener('focus', updateToolbarState);
        answer.addEventListener('input', updateToolbarState);
        
        // Set default styling
        answer.style.minHeight = '200px';
        answer.style.padding = '1rem';
        answer.style.border = '2px solid #e5e7eb';
        answer.style.borderRadius = '12px';
        answer.style.outline = 'none';
        answer.style.backgroundColor = 'white';
        
        // Focus styling
        answer.addEventListener('focus', function() {
            this.style.borderColor = '#6366f1';
            this.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
        });
        
        answer.addEventListener('blur', function() {
            this.style.borderColor = '#e5e7eb';
            this.style.boxShadow = 'none';
        });
    });
    
    // Show toolbar
    document.getElementById('editor-toolbar').style.display = 'flex';
    
    // Setup toolbar event listeners
    setupToolbarListeners();
}

// Setup toolbar event listeners
function setupToolbarListeners() {
    // Font family dropdown
    const fontFamilySelect = document.getElementById('font-family');
    if (fontFamilySelect) {
        fontFamilySelect.onchange = function() {
            applyFontFamily(this.value);
        };
    }
    
    // Font size dropdown
    const fontSizeSelect = document.getElementById('font-size');
    if (fontSizeSelect) {
        fontSizeSelect.onchange = function() {
            applyFontSize(this.value);
        };
    }
    
    // Text color picker - use both input and change events for better responsiveness
    const textColorInput = document.getElementById('text-color');
    if (textColorInput) {
        // Clear any existing listeners
        textColorInput.onchange = null;
        textColorInput.oninput = null;
        
        // Add multiple event listeners for better compatibility
        const applyTextColorHandler = function() {
            applyTextColor(this.value);
        };
        
        textColorInput.addEventListener('change', applyTextColorHandler);
        textColorInput.addEventListener('input', applyTextColorHandler);
        textColorInput.addEventListener('click', function() {
            // Ensure the editor is focused when color picker is clicked
            const activeEditor = document.querySelector('.answer.rich-editor:focus') || 
                                document.querySelector('.answer.rich-editor');
            if (activeEditor) {
                activeEditor.focus();
            }
        });
    }
    
    // Background color picker - use both input and change events for better responsiveness
    const bgColorInput = document.getElementById('bg-color');
    if (bgColorInput) {
        // Clear any existing listeners
        bgColorInput.onchange = null;
        bgColorInput.oninput = null;
        
        // Add multiple event listeners for better compatibility
        const applyBgColorHandler = function() {
            applyBackgroundColor(this.value);
        };
        
        bgColorInput.addEventListener('change', applyBgColorHandler);
        bgColorInput.addEventListener('input', applyBgColorHandler);
        bgColorInput.addEventListener('click', function() {
            // Ensure the editor is focused when color picker is clicked
            const activeEditor = document.querySelector('.answer.rich-editor:focus') || 
                                document.querySelector('.answer.rich-editor');
            if (activeEditor) {
                activeEditor.focus();
            }
        });
    }
}

// Update the editMode function to use rich text editor
const originalEditMode = editMode;
editMode = function() {
    isEditMode = !isEditMode;
    const answers = document.querySelectorAll('.answer');
    const editBtn = document.querySelector('.results-actions .btn-secondary');
    
    if (isEditMode) {
        editBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
        editBtn.onclick = saveChanges;
        
        // Initialize rich text editor
        initializeRichTextEditor();
    } else {
        answers.forEach(answer => {
            answer.contentEditable = false;
            answer.classList.remove('rich-editor');
            // Reset styling
            answer.style = '';
        });
        editBtn.innerHTML = '<i class="fas fa-edit"></i> Edit Answers';
        editBtn.onclick = editMode;
        
        // Hide toolbar
        document.getElementById('editor-toolbar').style.display = 'none';
    }
};

// Add keyboard shortcuts for rich text editing
document.addEventListener('keydown', (e) => {
    if (isEditMode && document.activeElement.classList.contains('rich-editor')) {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'b':
                    e.preventDefault();
                    applyFormat('bold');
                    break;
                case 'i':
                    e.preventDefault();
                    applyFormat('italic');
                    break;
                case 'u':
                    e.preventDefault();
                    applyFormat('underline');
                    break;
            }
        }
    }
});

// Demo function to simulate handwriting font application
function applyHandwritingStyle(element) {
    if (userHandwritingData && handwritingMode === 'humanize') {
        // Apply custom styles based on handwriting data
        element.style.fontFamily = 'Caveat, cursive'; // Demo handwriting font
        element.style.fontSize = '16px';
        element.style.lineHeight = '1.8';
        element.style.letterSpacing = '0.5px';
        
        // Add subtle variations to make it look more natural
        element.style.transform = 'rotate(-0.5deg)';
        element.style.filter = 'contrast(1.1)';
    }
}

// Apply handwriting styles to generated answers if in humanize mode
const originalDisplayResults = displayResults;
displayResults = function(qaPairs) {
    originalDisplayResults(qaPairs);
    
    if (handwritingMode === 'humanize' && userHandwritingData) {
        // Apply handwriting styles to all answers
        const answers = document.querySelectorAll('.answer');
        answers.forEach(answer => {
            applyHandwritingStyle(answer);
        });
        
        showToast('Answers generated with your handwriting style!', 'success');
    }
};

// ===== CUSTOM FONT MANAGEMENT =====

// Initialize font management on DOM content loaded
document.addEventListener('DOMContentLoaded', function() {
    loadCustomFonts();
    loadHandwritingFonts();
});

// Save custom handwriting font
async function saveCustomHandwritingFont(handwritingData) {
    try {
        // Create font CSS based on handwriting characteristics
        const fontCSS = generateFontCSS(handwritingData);
        
        // Create font object
        const customFont = {
            id: handwritingData.fontName,
            name: `${handwritingData.fontName} (Handwriting)`,
            value: handwritingData.fontName,
            css: fontCSS,
            type: 'handwriting',
            timestamp: handwritingData.timestamp,
            features: handwritingData.features
        };
        
        // Add to handwriting fonts array
        handwritingFonts.push(customFont);
        
        // Save to localStorage for persistence
        localStorage.setItem('handwritingFonts', JSON.stringify(handwritingFonts));
        
        // Add the CSS to document
        injectFontCSS(fontCSS);
        
        // Update font dropdown
        updateFontDropdown();
        
        console.log('Custom handwriting font saved:', customFont.name);
        
    } catch (error) {
        console.error('Error saving custom font:', error);
        throw error;
    }
}

// Generate CSS for custom handwriting font
function generateFontCSS(handwritingData) {
    // For demo purposes, we'll create CSS that applies handwriting-like styles
    // In a real implementation, this would use the actual font file or data
    
    const fontName = handwritingData.fontName;
    const features = handwritingData.features;
    
    // Base handwriting fonts to fallback to
    const handwritingFallbacks = [
        'Caveat',
        'Kalam', 
        'Architects Daughter',
        'Patrick Hand',
        'Shadows Into Light',
        'cursive'
    ];
    
    // Adjust styles based on analyzed features
    let fontSize = '16px';
    let letterSpacing = '0.5px';
    let lineHeight = '1.8';
    let fontWeight = 'normal';
    let fontStyle = 'normal';
    let transform = '';
    
    if (features.strokeWidth === 'thick') {
        fontWeight = 'bold';
    } else if (features.strokeWidth === 'thin') {
        fontWeight = '300';
    }
    
    if (features.slant === 'right') {
        fontStyle = 'italic';
        transform = 'skew(-5deg, 0deg)';
    } else if (features.slant === 'left') {
        transform = 'skew(5deg, 0deg)';
    }
    
    if (features.spacing === 'wide') {
        letterSpacing = '1px';
    } else if (features.spacing === 'narrow') {
        letterSpacing = '0.2px';
    }
    
    if (features.style === 'formal') {
        lineHeight = '1.6';
        letterSpacing = '0.3px';
    } else if (features.style === 'casual') {
        lineHeight = '1.9';
        letterSpacing = '0.7px';
    }
    
    return `
        @font-face {
            font-family: '${fontName}';
            src: local('${handwritingFallbacks[0]}'), local('${handwritingFallbacks[1]}');
            font-display: swap;
        }
        
        .font-${fontName.toLowerCase()} {
            font-family: '${fontName}', ${handwritingFallbacks.join(', ')};
            font-size: ${fontSize};
            font-weight: ${fontWeight};
            font-style: ${fontStyle};
            letter-spacing: ${letterSpacing};
            line-height: ${lineHeight};
            transform: ${transform};
            transition: all 0.2s ease;
        }
        
        .font-${fontName.toLowerCase()}:hover {
            transform: ${transform} scale(1.02);
        }
    `;
}

// Inject font CSS into document
function injectFontCSS(css) {
    const styleElement = document.createElement('style');
    styleElement.type = 'text/css';
    styleElement.innerHTML = css;
    document.head.appendChild(styleElement);
}

// Load handwriting fonts from localStorage
function loadHandwritingFonts() {
    try {
        const saved = localStorage.getItem('handwritingFonts');
        if (saved) {
            handwritingFonts = JSON.parse(saved);
            
            // Inject CSS for all saved fonts
            handwritingFonts.forEach(font => {
                if (font.css) {
                    injectFontCSS(font.css);
                }
            });
            
            // Update font dropdown
            updateFontDropdown();
            
            console.log(`Loaded ${handwritingFonts.length} custom handwriting fonts`);
        }
    } catch (error) {
        console.error('Error loading handwriting fonts:', error);
        handwritingFonts = [];
    }
}

// Load other custom fonts (for future expansion)
function loadCustomFonts() {
    try {
        const saved = localStorage.getItem('customFonts');
        if (saved) {
            customFonts = JSON.parse(saved);
            console.log(`Loaded ${customFonts.length} custom fonts`);
        }
    } catch (error) {
        console.error('Error loading custom fonts:', error);
        customFonts = [];
    }
}

// Update font dropdown with custom fonts
function updateFontDropdown() {
    const fontSelect = document.getElementById('font-family');
    if (!fontSelect) return;
    
    // Remove existing custom font options
    const existingCustomOptions = fontSelect.querySelectorAll('.custom-font-option');
    existingCustomOptions.forEach(option => option.remove());
    
    // Add handwriting fonts
    if (handwritingFonts.length > 0) {
        // Add separator
        const separator = document.createElement('option');
        separator.disabled = true;
        separator.textContent = '── My Handwriting Fonts ──';
        separator.className = 'custom-font-option font-separator';
        fontSelect.appendChild(separator);
        
        // Add handwriting fonts
        handwritingFonts.forEach(font => {
            const option = document.createElement('option');
            option.value = font.value;
            option.textContent = font.name;
            option.className = 'custom-font-option handwriting-font-option';
            option.dataset.fontType = 'handwriting';
            option.dataset.fontId = font.id;
            
            // Apply font preview style
            option.style.fontFamily = `${font.value}, cursive`;
            
            fontSelect.appendChild(option);
        });
    }
    
    // Add other custom fonts if any
    if (customFonts.length > 0) {
        // Add separator
        const separator = document.createElement('option');
        separator.disabled = true;
        separator.textContent = '── Custom Fonts ──';
        separator.className = 'custom-font-option font-separator';
        fontSelect.appendChild(separator);
        
        // Add custom fonts
        customFonts.forEach(font => {
            const option = document.createElement('option');
            option.value = font.value;
            option.textContent = font.name;
            option.className = 'custom-font-option';
            
            fontSelect.appendChild(option);
        });
    }
}

// Enhanced font family application with custom font support
function applyFontFamily(fontFamily) {
    const activeEditor = document.activeElement;
    if (!activeEditor || !activeEditor.classList.contains('rich-editor')) {
        const firstEditor = document.querySelector('.answer.rich-editor');
        if (firstEditor) {
            firstEditor.focus();
        }
    }
    
    // Check if it's a custom handwriting font
    const handwritingFont = handwritingFonts.find(font => font.value === fontFamily);
    
    if (handwritingFont) {
        // Apply handwriting font with special styling
        applyCustomHandwritingFont(handwritingFont);
    } else {
        // Apply regular font
        document.execCommand('fontName', false, fontFamily);
    }
    
    updateToolbarState();
}

// Apply custom handwriting font with styling
function applyCustomHandwritingFont(font) {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        
        // Apply the custom font class
        span.className = `font-${font.id.toLowerCase()}`;
        span.style.fontFamily = `${font.value}, cursive`;
        
        try {
            if (range.collapsed) {
                // If nothing is selected, apply to future typing
                span.textContent = '\u200B'; // Zero-width space
                range.insertNode(span);
                
                // Position cursor after the span
                const newRange = document.createRange();
                newRange.setStartAfter(span);
                newRange.setEndAfter(span);
                selection.removeAllRanges();
                selection.addRange(newRange);
            } else {
                // Apply to selected text
                range.surroundContents(span);
            }
        } catch (e) {
            // Fallback for complex selections
            span.appendChild(range.extractContents());
            range.insertNode(span);
        }
    } else {
        // Fallback to execCommand
        document.execCommand('fontName', false, font.value);
    }
}

// Delete custom handwriting font
function deleteHandwritingFont(fontId) {
    const index = handwritingFonts.findIndex(font => font.id === fontId);
    if (index > -1) {
        handwritingFonts.splice(index, 1);
        
        // Update localStorage
        localStorage.setItem('handwritingFonts', JSON.stringify(handwritingFonts));
        
        // Update dropdown
        updateFontDropdown();
        
        showToast('Custom font deleted successfully', 'success');
    }
}

// Export custom fonts (for backup)
function exportCustomFonts() {
    const exportData = {
        handwritingFonts: handwritingFonts,
        customFonts: customFonts,
        exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `handwriting-fonts-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
    showToast('Custom fonts exported successfully', 'success');
}

// Import custom fonts (from backup)
function importCustomFonts(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importData = JSON.parse(e.target.result);
            
            if (importData.handwritingFonts) {
                // Merge with existing fonts (avoid duplicates)
                importData.handwritingFonts.forEach(importedFont => {
                    const existingIndex = handwritingFonts.findIndex(font => font.id === importedFont.id);
                    if (existingIndex === -1) {
                        handwritingFonts.push(importedFont);
                        // Inject CSS
                        if (importedFont.css) {
                            injectFontCSS(importedFont.css);
                        }
                    }
                });
            }
            
            if (importData.customFonts) {
                importData.customFonts.forEach(importedFont => {
                    const existingIndex = customFonts.findIndex(font => font.id === importedFont.id);
                    if (existingIndex === -1) {
                        customFonts.push(importedFont);
                    }
                });
            }
            
            // Save to localStorage
            localStorage.setItem('handwritingFonts', JSON.stringify(handwritingFonts));
            localStorage.setItem('customFonts', JSON.stringify(customFonts));
            
            // Update dropdown
            updateFontDropdown();
            
            showToast('Custom fonts imported successfully', 'success');
            
        } catch (error) {
            console.error('Error importing fonts:', error);
            showError('Error importing custom fonts. Please check the file format.');
        }
    };
    reader.readAsText(file);
}

// Add font management UI (could be called from a settings menu)
function showFontManagerModal() {
    // This would show a modal for managing custom fonts
    // For now, we'll use console methods
    console.log('Available handwriting fonts:', handwritingFonts);
    console.log('Use deleteHandwritingFont(id) to remove a font');
    console.log('Use exportCustomFonts() to backup your fonts');
}

// Auto-apply user's handwriting font when in humanize mode
function autoApplyUserHandwritingFont() {
    if (handwritingMode === 'humanize' && userHandwritingData && isEditMode) {
        const userFont = handwritingFonts.find(font => font.id === userHandwritingData.fontName);
        if (userFont) {
            const fontSelect = document.getElementById('font-family');
            if (fontSelect) {
                fontSelect.value = userFont.value;
                applyFontFamily(userFont.value);
            }
        }
    }
}

// Enhanced toolbar setup to handle custom fonts
const originalSetupToolbarListeners = setupToolbarListeners;
setupToolbarListeners = function() {
    originalSetupToolbarListeners();
    
    // Additional setup for custom fonts
    const fontFamilySelect = document.getElementById('font-family');
    if (fontFamilySelect) {
        fontFamilySelect.addEventListener('change', function() {
            applyFontFamily(this.value);
            
            // Auto-apply handwriting font characteristics
            autoApplyUserHandwritingFont();
        });
    }
};

// Enhanced display results to show custom font notification
const originalDisplayResults2 = displayResults;
displayResults = function(qaPairs) {
    originalDisplayResults2(qaPairs);
    
    if (handwritingMode === 'humanize' && userHandwritingData) {
        // Apply handwriting styles to all answers
        const answers = document.querySelectorAll('.answer');
        answers.forEach(answer => {
            applyHandwritingStyle(answer);
        });
        
        // Show notification about available custom font
        const userFont = handwritingFonts.find(font => font.id === userHandwritingData.fontName);
        if (userFont) {
            showToast(`Your custom handwriting font "${userFont.name}" is now available in the editor!`, 'success', 5000);
        }
    }
};

console.log('Handwriting functionality and custom font management loaded successfully!');
console.log('Available functions:');
console.log('- showFontManagerModal(): Manage custom fonts');
console.log('- exportCustomFonts(): Export your custom fonts');
console.log('- deleteHandwritingFont(id): Delete a specific font');
console.log(`Current handwriting fonts: ${handwritingFonts.length}`);
console.log(`Current custom fonts: ${customFonts.length}`);

// ========================================
// MOBILE NAVIGATION FUNCTIONALITY
// ========================================

// Mobile navigation elements
let mobileMenuToggle;
let mobileNav;
let mobileNavOverlay;
let mobileNavClose;
let mobileNavLinks;
let mobileSignoutBtn;

// Initialize mobile navigation when DOM is loaded
function initializeMobileNav() {
    // Get mobile navigation elements
    mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    mobileNav = document.getElementById('mobile-nav');
    mobileNavOverlay = document.getElementById('mobile-nav-overlay');
    mobileNavClose = document.getElementById('mobile-nav-close');
    mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
    mobileSignoutBtn = document.getElementById('mobile-signout-btn');

    if (!mobileMenuToggle || !mobileNav || !mobileNavOverlay) {
        console.log('Mobile navigation elements not found');
        return;
    }

    // Set up event listeners
    setupMobileNavEventListeners();
    
    // Initialize mobile auth state
    updateMobileAuthState();
    
    console.log('Mobile navigation initialized successfully');
}

// Setup mobile navigation event listeners
function setupMobileNavEventListeners() {
    // Mobile menu toggle button
    mobileMenuToggle.addEventListener('click', openMobileNav);
    
    // Mobile nav close button
    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', closeMobileNav);
    }
    
    // Mobile nav overlay (close on click)
    mobileNavOverlay.addEventListener('click', closeMobileNav);
    
    // Mobile navigation links
    mobileNavLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            // Handle navigation
            handleMobileNavigation(e, link);
            
            // Close mobile nav after navigation
            setTimeout(closeMobileNav, 100);
        });
    });
    
    // Close mobile nav on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileNav.classList.contains('active')) {
            closeMobileNav();
        }
    });
    
    // Close mobile nav on window resize if desktop size
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768 && mobileNav.classList.contains('active')) {
            closeMobileNav();
        }
    });
}

// Open mobile navigation
function openMobileNav() {
    if (!mobileNav || !mobileNavOverlay) return;
    
    // Add active classes
    mobileNav.classList.add('active');
    mobileNavOverlay.classList.add('active');
    
    // Prevent body scrolling
    document.body.style.overflow = 'hidden';
    
    // Update active nav link
    updateActiveMobileNavLink();
    
    // Focus management for accessibility
    if (mobileNavClose) {
        mobileNavClose.focus();
    }
}

// Close mobile navigation
function closeMobileNav() {
    if (!mobileNav || !mobileNavOverlay) return;
    
    // Remove active classes
    mobileNav.classList.remove('active');
    mobileNavOverlay.classList.remove('active');
    
    // Restore body scrolling
    document.body.style.overflow = '';
    
    // Return focus to toggle button
    if (mobileMenuToggle) {
        mobileMenuToggle.focus();
    }
}

// Handle mobile navigation clicks
function handleMobileNavigation(e, link) {
    const href = link.getAttribute('href');
    
    if (!href || href === '#') {
        e.preventDefault();
        return;
    }
    
    // Handle internal navigation (anchors)
    if (href.startsWith('#')) {
        e.preventDefault();
        
        const targetId = href.substring(1);
        const targetElement = document.getElementById(targetId);
        
        if (targetElement) {
            // Smooth scroll to target
            targetElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
            
            // Update active states
            updateMobileNavActiveStates(link);
        }
    }
    // External links will navigate normally
}

// Update active mobile nav link based on current section
function updateActiveMobileNavLink() {
    if (!mobileNavLinks) return;
    
    // Get current section
    const currentSection = getCurrentSection();
    
    // Update active states
    mobileNavLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === `#${currentSection}`) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Update active states when a mobile nav link is clicked
function updateMobileNavActiveStates(clickedLink) {
    mobileNavLinks.forEach(link => {
        link.classList.remove('active');
    });
    clickedLink.classList.add('active');
}

// Get current section based on scroll position
function getCurrentSection() {
    const sections = ['home', 'features', 'upload-section', 'how-it-works', 'results-section'];
    let currentSection = 'home';
    
    for (const sectionId of sections) {
        const section = document.getElementById(sectionId);
        if (section) {
            const rect = section.getBoundingClientRect();
            if (rect.top <= 100 && rect.bottom >= 100) {
                currentSection = sectionId;
                break;
            }
        }
    }
    
    return currentSection;
}

// Update mobile auth state (show/hide sign out button)
function updateMobileAuthState() {
    if (!mobileSignoutBtn) return;
    
    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        mobileSignoutBtn.style.display = 'flex';
        console.log('Mobile sign out button visible');
    } else {
        mobileSignoutBtn.style.display = 'none';
        console.log('Mobile sign out button hidden');
    }
}

// Enhanced logout function to handle mobile UI
const originalLogout = logout;
logout = function() {
    // Close mobile nav if open
    if (mobileNav && mobileNav.classList.contains('active')) {
        closeMobileNav();
    }
    
    // Call original logout
    originalLogout();
};

// Enhanced auth check to update mobile UI
const originalCheckAuthToken = checkAuthToken;
checkAuthToken = function() {
    const token = originalCheckAuthToken();
    
    // Update mobile auth state
    updateMobileAuthState();
    
    return token;
};

// Update active nav link on scroll (for both desktop and mobile)
let scrollTimeout;
window.addEventListener('scroll', () => {
    // Throttle scroll events
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
        if (window.innerWidth <= 768) {
            updateActiveMobileNavLink();
        }
        updateActiveDesktopNavLink();
    }, 100);
});

// Update active desktop nav link
function updateActiveDesktopNavLink() {
    const desktopNavLinks = document.querySelectorAll('.nav-link:not(.signout-btn)');
    if (!desktopNavLinks.length) return;
    
    const currentSection = getCurrentSection();
    
    desktopNavLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === `#${currentSection}`) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Touch event handling for better mobile experience
function setupMobileTouchHandling() {
    // Add touch event listeners for better mobile interaction
    const interactiveElements = document.querySelectorAll('.btn, .method-btn, .toolbar-btn, .nav-link, .mobile-nav-link');
    
    interactiveElements.forEach(element => {
        // Add active state on touch start
        element.addEventListener('touchstart', function() {
            this.classList.add('touch-active');
        }, { passive: true });
        
        // Remove active state on touch end
        element.addEventListener('touchend', function() {
            setTimeout(() => {
                this.classList.remove('touch-active');
            }, 150);
        }, { passive: true });
    });
}

// Initialize mobile features
function initializeMobileFeatures() {
    initializeMobileNav();
    setupMobileTouchHandling();
    
    // Add mobile-specific CSS class to body
    if (window.innerWidth <= 768) {
        document.body.classList.add('mobile-device');
    }
    
    // Handle viewport changes
    window.addEventListener('resize', () => {
        if (window.innerWidth <= 768) {
            document.body.classList.add('mobile-device');
        } else {
            document.body.classList.remove('mobile-device');
            // Close mobile nav if window becomes desktop size
            if (mobileNav && mobileNav.classList.contains('active')) {
                closeMobileNav();
            }
        }
    });
}

// Enhanced DOMContentLoaded to include mobile features
const originalDOMContentLoaded = document.addEventListener;
document.addEventListener('DOMContentLoaded', function() {
    // Initialize mobile features
    initializeMobileFeatures();
});

console.log('Mobile navigation functionality loaded successfully!');
