// Google SVG Icon (for inline use)
const GOOGLE_ICON_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
</svg>`;

// Store original button HTML
let originalGoogleLoginHTML = null;
let originalGoogleSignupHTML = null;

// Utility Functions
function showError(input, message) {
    const formGroup = input.closest('.form-group');
    const errorElement = formGroup.querySelector('.error-message');
    
    input.classList.add('error');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
    }
}

function clearError(input) {
    const formGroup = input.closest('.form-group');
    const errorElement = formGroup.querySelector('.error-message');
    
    input.classList.remove('error');
    if (errorElement) {
        errorElement.classList.remove('show');
    }
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Mock Google Authentication
function handleGoogleAuth() {
    const mockGoogleUser = {
        provider: "google",
        name: "Demo User",
        email: "demo@gmail.com"
    };
    
    console.log('Google Authentication (Mock):', JSON.stringify(mockGoogleUser, null, 2));
    
    // Simulate authentication delay
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(mockGoogleUser);
        }, 500);
    });
}

// Login Form Handler
function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const googleBtn = document.getElementById('googleLoginBtn');
    
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const emailInput = document.getElementById('email');
            const passwordInput = document.getElementById('password');
            let isValid = true;
            
            // Clear previous errors
            clearError(emailInput);
            clearError(passwordInput);
            
            // Validate email
            if (!emailInput.value.trim()) {
                showError(emailInput, 'Email is required');
                isValid = false;
            } else if (!validateEmail(emailInput.value.trim())) {
                showError(emailInput, 'Please enter a valid email address');
                isValid = false;
            }
            
            // Validate password
            if (!passwordInput.value) {
                showError(passwordInput, 'Password is required');
                isValid = false;
            } else if (passwordInput.value.length < 6) {
                showError(passwordInput, 'Password must be at least 6 characters');
                isValid = false;
            }
            
            if (isValid) {
                const formData = {
                    email: emailInput.value.trim(),
                    password: passwordInput.value
                };
                
                console.log('Login Form Data:', JSON.stringify(formData, null, 2));
                
                // Here you would typically send the data to a backend
                // For now, we just log it
            }
        });
    }
    
    if (googleBtn) {
        // Store original HTML
        if (!originalGoogleLoginHTML) {
            originalGoogleLoginHTML = googleBtn.innerHTML;
        }
        
        googleBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            googleBtn.disabled = true;
            googleBtn.innerHTML = 'Connecting...';
            
            try {
                const user = await handleGoogleAuth();
                console.log('Login successful with Google:', user);
            } catch (error) {
                console.error('Google authentication error:', error);
            } finally {
                googleBtn.disabled = false;
                googleBtn.innerHTML = originalGoogleLoginHTML;
            }
        });
    }
}

// Signup Form Handler
function initSignupForm() {
    const signupForm = document.getElementById('signupForm');
    const googleBtn = document.getElementById('googleSignupBtn');
    
    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const nameInput = document.getElementById('name');
            const emailInput = document.getElementById('signupEmail');
            const passwordInput = document.getElementById('signupPassword');
            const confirmPasswordInput = document.getElementById('confirmPassword');
            let isValid = true;
            
            // Clear previous errors
            clearError(nameInput);
            clearError(emailInput);
            clearError(passwordInput);
            clearError(confirmPasswordInput);
            
            // Validate name
            if (!nameInput.value.trim()) {
                showError(nameInput, 'Name is required');
                isValid = false;
            } else if (nameInput.value.trim().length < 2) {
                showError(nameInput, 'Name must be at least 2 characters');
                isValid = false;
            }
            
            // Validate email
            if (!emailInput.value.trim()) {
                showError(emailInput, 'Email is required');
                isValid = false;
            } else if (!validateEmail(emailInput.value.trim())) {
                showError(emailInput, 'Please enter a valid email address');
                isValid = false;
            }
            
            // Validate password
            if (!passwordInput.value) {
                showError(passwordInput, 'Password is required');
                isValid = false;
            } else if (passwordInput.value.length < 6) {
                showError(passwordInput, 'Password must be at least 6 characters');
                isValid = false;
            }
            
            // Validate confirm password
            if (!confirmPasswordInput.value) {
                showError(confirmPasswordInput, 'Please confirm your password');
                isValid = false;
            } else if (passwordInput.value !== confirmPasswordInput.value) {
                showError(confirmPasswordInput, 'Passwords do not match');
                isValid = false;
            }
            
            if (isValid) {
                const formData = {
                    name: nameInput.value.trim(),
                    email: emailInput.value.trim(),
                    password: passwordInput.value
                };
                
                console.log('Signup Form Data:', JSON.stringify(formData, null, 2));
                
                // Here you would typically send the data to a backend
                // For now, we just log it
            }
        });
    }
    
    if (googleBtn) {
        // Store original HTML
        if (!originalGoogleSignupHTML) {
            originalGoogleSignupHTML = googleBtn.innerHTML;
        }
        
        googleBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            googleBtn.disabled = true;
            googleBtn.innerHTML = 'Connecting...';
            
            try {
                const user = await handleGoogleAuth();
                console.log('Signup successful with Google:', user);
            } catch (error) {
                console.error('Google authentication error:', error);
            } finally {
                googleBtn.disabled = false;
                googleBtn.innerHTML = originalGoogleSignupHTML;
            }
        });
    }
}

// Real-time validation
function initRealTimeValidation() {
    const inputs = document.querySelectorAll('input[type="email"], input[type="password"], input[type="text"]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', () => {
            const value = input.value.trim();
            
            if (input.type === 'email' && value && !validateEmail(value)) {
                showError(input, 'Please enter a valid email address');
            } else if (input.required && !value) {
                // Only show error on blur if field was touched
                if (input.value.length > 0) {
                    showError(input, 'This field is required');
                }
            } else {
                clearError(input);
            }
        });
        
        input.addEventListener('input', () => {
            if (input.classList.contains('error')) {
                clearError(input);
            }
        });
    });
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
    initLoginForm();
    initSignupForm();
    initRealTimeValidation();
});

