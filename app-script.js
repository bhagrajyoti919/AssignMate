// Configuration
const API_BASE_URL = 'http://192.168.1.113:5000';

// Global variables
let currentUser = null;
let authToken = localStorage.getItem('auth_token');
let currentQuestions = [];
let currentAssignmentId = null;
let currentInputMethod = 'file';

// DOM Elements
const toast = document.getElementById('toast');
const fileUploadSection = document.getElementById('fileUploadSection');
const textInputSection = document.getElementById('textInputSection');
const resultsSection = document.getElementById('resultsSection');
const loadingSection = document.getElementById('loadingSection');
const resultsContainer = document.getElementById('resultsContainer');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!authToken) {
        redirectToLanding();
        return;
    }
    
    // Verify token and get user info
    verifyToken();
    
    // Setup drag and drop
    setupDragAndDrop();
});

// Authentication Functions
async function verifyToken() {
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
            document.getElementById('userEmail').textContent = currentUser.email;
        } else {
            redirectToLanding();
        }
    } catch (error) {
        console.error('Token verification error:', error);
        redirectToLanding();
    }
}

function logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('just_authenticated');
    authToken = null;
    currentUser = null;
    redirectToLanding();
}

function redirectToLanding() {
    window.location.href = 'landing.html';
}

// Input Method Selection
function selectMethod(method) {
    currentInputMethod = method;
    
    // Update button states
    const fileBtn = document.getElementById('fileMethodBtn');
    const textBtn = document.getElementById('textMethodBtn');
    
    if (method === 'file') {
        fileBtn.className = 'btn btn-primary';
        textBtn.className = 'btn btn-secondary';
        fileUploadSection.style.display = 'block';
        textInputSection.style.display = 'none';
    } else {
        fileBtn.className = 'btn btn-secondary';
        textBtn.className = 'btn btn-primary';
        fileUploadSection.style.display = 'none';
        textInputSection.style.display = 'block';
    }
    
    // Reset states
    resetSteps();
    hideResults();
    document.getElementById('generateBtn').disabled = true;
}

// File Upload Functions
function setupDragAndDrop() {
    const uploadArea = document.querySelector('.file-upload-area');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
    });
    
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, unhighlight, false);
    });
    
    uploadArea.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function highlight() {
    document.querySelector('.file-upload-area').classList.add('dragover');
}

function unhighlight() {
    document.querySelector('.file-upload-area').classList.remove('dragover');
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        handleFileUpload({ target: { files } });
    }
}

async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    showLoading();
    updateStep(2, 'active');
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentQuestions = data.questions;
            showToast('File processed successfully!', 'success');
            updateStep(2, 'completed');
            updateStep(3, 'active');
            document.getElementById('generateBtn').disabled = false;
            hideLoading();
        } else {
            showToast(data.error || 'File upload failed', 'error');
            resetSteps();
            hideLoading();
        }
    } catch (error) {
        console.error('Upload error:', error);
        showToast('Network error during upload', 'error');
        resetSteps();
        hideLoading();
    }
}

// Text Input Functions
async function processText() {
    const textInput = document.getElementById('questionText');
    const text = textInput.value.trim();
    
    if (!text) {
        showToast('Please enter some text', 'error');
        return;
    }
    
    showLoading();
    updateStep(2, 'active');
    
    try {
        const response = await fetch(`${API_BASE_URL}/process_text`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: text })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentQuestions = data.questions;
            showToast(`${data.questions.length} questions parsed successfully!`, 'success');
            updateStep(2, 'completed');
            updateStep(3, 'active');
            document.getElementById('generateBtn').disabled = false;
            hideLoading();
        } else {
            showToast(data.error || 'Text processing failed', 'error');
            resetSteps();
            hideLoading();
        }
    } catch (error) {
        console.error('Text processing error:', error);
        showToast('Network error during text processing', 'error');
        resetSteps();
        hideLoading();
    }
}

// Answer Generation
async function generateAnswers() {
    if (!currentQuestions || currentQuestions.length === 0) {
        showToast('No questions to process', 'error');
        return;
    }
    
    showLoading();
    const academicLevel = document.getElementById('academicLevel').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/generate_answers`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                questions: currentQuestions,
                academic_level: academicLevel
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentAssignmentId = data.assignment_id;
            displayResults(data.qa_pairs);
            showToast('Answers generated successfully!', 'success');
            updateStep(3, 'completed');
            updateStep(4, 'active');
            document.getElementById('exportBtn').disabled = false;
            hideLoading();
        } else {
            showToast(data.error || 'Answer generation failed', 'error');
            hideLoading();
        }
    } catch (error) {
        console.error('Answer generation error:', error);
        showToast('Network error during answer generation', 'error');
        hideLoading();
    }
}

// Results Display
function displayResults(qaPairs) {
    resultsContainer.innerHTML = '';
    
    qaPairs.forEach((qa, index) => {
        const questionItem = document.createElement('div');
        questionItem.className = 'question-item';
        questionItem.innerHTML = `
            <div class="question-header">
                <div class="question-text">
                    <strong>Q${qa.question_number}:</strong> ${qa.question}
                </div>
            </div>
            <div class="question-body">
                <div class="answer-text" id="answer-${qa.question_number}">
                    ${qa.answer}
                </div>
                <div class="answer-actions">
                    <button class="btn btn-secondary" onclick="regenerateAnswer(${qa.question_number})">
                        <i class="fas fa-redo"></i>
                        Regenerate
                    </button>
                    <button class="btn btn-secondary" onclick="editAnswer(${qa.question_number})">
                        <i class="fas fa-edit"></i>
                        Edit
                    </button>
                </div>
            </div>
        `;
        resultsContainer.appendChild(questionItem);
    });
    
    showResults();
}

// Answer Actions
async function regenerateAnswer(questionNumber) {
    const question = currentQuestions[questionNumber - 1];
    const academicLevel = document.getElementById('academicLevel').value;
    
    // Show loading for this specific answer
    const answerElement = document.getElementById(`answer-${questionNumber}`);
    answerElement.innerHTML = '<div class="loading"><div class="spinner"></div>Regenerating...</div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/generate_answers`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                questions: [question],
                academic_level: academicLevel
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.qa_pairs && data.qa_pairs.length > 0) {
            const newAnswer = data.qa_pairs[0].answer;
            answerElement.innerHTML = newAnswer;
            
            // Update the stored assignment
            if (currentAssignmentId) {
                await updateAnswer(questionNumber, newAnswer);
            }
            
            showToast('Answer regenerated successfully!', 'success');
        } else {
            answerElement.innerHTML = 'Error regenerating answer. Please try again.';
            showToast('Failed to regenerate answer', 'error');
        }
    } catch (error) {
        console.error('Regeneration error:', error);
        answerElement.innerHTML = 'Error regenerating answer. Please try again.';
        showToast('Network error during regeneration', 'error');
    }
}

function editAnswer(questionNumber) {
    const answerElement = document.getElementById(`answer-${questionNumber}`);
    const currentAnswer = answerElement.textContent;
    
    answerElement.innerHTML = `
        <textarea class="text-input" style="min-height: 100px;">${currentAnswer}</textarea>
        <div style="margin-top: 0.5rem;">
            <button class="btn btn-primary" onclick="saveAnswer(${questionNumber})">
                <i class="fas fa-save"></i>
                Save
            </button>
            <button class="btn btn-secondary" onclick="cancelEdit(${questionNumber}, '${currentAnswer.replace(/'/g, "\\'")}')">
                <i class="fas fa-times"></i>
                Cancel
            </button>
        </div>
    `;
}

async function saveAnswer(questionNumber) {
    const answerElement = document.getElementById(`answer-${questionNumber}`);
    const textarea = answerElement.querySelector('textarea');
    const newAnswer = textarea.value;
    
    answerElement.innerHTML = newAnswer;
    
    // Update the stored assignment
    if (currentAssignmentId) {
        await updateAnswer(questionNumber, newAnswer);
    }
    
    showToast('Answer updated successfully!', 'success');
}

function cancelEdit(questionNumber, originalAnswer) {
    const answerElement = document.getElementById(`answer-${questionNumber}`);
    answerElement.innerHTML = originalAnswer;
}

async function updateAnswer(questionNumber, newAnswer) {
    try {
        await fetch(`${API_BASE_URL}/update_answer`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                assignment_id: currentAssignmentId,
                question_number: questionNumber,
                answer: newAnswer
            })
        });
    } catch (error) {
        console.error('Error updating answer:', error);
    }
}

// PDF Export
async function exportToPDF() {
    if (!currentAssignmentId) {
        showToast('No assignment to export', 'error');
        return;
    }
    
    showToast('Generating PDF...', 'success');
    
    try {
        const response = await fetch(`${API_BASE_URL}/generate_pdf`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                assignment_id: currentAssignmentId
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Download the PDF
            const downloadUrl = `${API_BASE_URL}${data.pdf_url}`;
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = `assignment_${currentAssignmentId}.pdf`;
            link.click();
            
            showToast('PDF generated and downloaded!', 'success');
            updateStep(4, 'completed');
        } else {
            showToast(data.error || 'PDF generation failed', 'error');
        }
    } catch (error) {
        console.error('PDF export error:', error);
        showToast('Network error during PDF export', 'error');
    }
}

// UI Helper Functions
function updateStep(stepNumber, state) {
    const step = document.getElementById(`step${stepNumber}`);
    step.className = `step ${state}`;
}

function resetSteps() {
    for (let i = 1; i <= 4; i++) {
        const step = document.getElementById(`step${i}`);
        step.className = i === 1 ? 'step active' : 'step';
    }
}

function showLoading() {
    loadingSection.style.display = 'block';
    resultsSection.style.display = 'none';
}

function hideLoading() {
    loadingSection.style.display = 'none';
}

function showResults() {
    resultsSection.style.display = 'block';
    loadingSection.style.display = 'none';
}

function hideResults() {
    resultsSection.style.display = 'none';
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

// Auto-dismiss toast on click
toast.addEventListener('click', function() {
    toast.classList.remove('show');
});

// Welcome message for new users
if (localStorage.getItem('first_visit')) {
    localStorage.removeItem('first_visit');
    setTimeout(() => {
        showToast('Welcome to AssignMate! Upload a file or type your questions to get started.', 'success');
    }, 1000);
}
