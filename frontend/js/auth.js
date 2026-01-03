/**
 * AgentVoyager - Authentication Logic
 * Form validation and Google OAuth authentication
 */

// Google OAuth Configuration
// IMPORTANT: Replace this with your Google Client ID from Google Cloud Console
// Get your Client ID at: https://console.cloud.google.com/apis/credentials
const GOOGLE_CLIENT_ID = '526079676506-u54ujli6462f1f4imq36g8r45t21u9i4.apps.googleusercontent.com';

// Google Identity Services callback
function handleCredentialResponse(response) {
    // Decode the JWT token to get user information
    const credential = response.credential;
    
    // Decode JWT token (client-side decoding for display purposes)
    // In production, you should verify this token on your backend
    try {
        const base64Url = credential.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const userData = JSON.parse(jsonPayload);
        
        const googleUser = {
            id: userData.sub,
            provider: "google",
            name: userData.name || (userData.given_name + ' ' + userData.family_name).trim(),
            email: userData.email,
            picture: userData.picture,
            sub: userData.sub,
            credential: credential // This should be sent to your backend for verification
        };
        
        console.log("Google Authentication Success:", googleUser);
        
        // Store user session
        const userSession = {
            id: googleUser.id,
            name: googleUser.name,
            email: googleUser.email,
            authProvider: 'google',
            picture: googleUser.picture
        };
        
        if (setUserSession(userSession)) {
            // Redirect to planner page
            window.location.href = 'planner.html';
        } else {
            alert('Error storing session. Please try again.');
        }
        
    } catch (error) {
        console.error('Error decoding Google credential:', error);
        alert('Error processing Google authentication. Please try again.');
    }
}

// Initialize Google Identity Services
function initializeGoogleSignIn() {
    if (typeof google === 'undefined' || !google.accounts) {
        console.error('Google Identity Services not loaded');
        return;
    }
    
    // Check if Client ID is configured
    if (GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com') {
        console.warn('Google Client ID not configured. Please set your Client ID in auth.js');
        return;
    }
    
    google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse
    });
    
    // Render the button
    const buttonContainer = document.getElementById('googleSignInButton');
    if (buttonContainer) {
        // Get the container width for proper button sizing
        const containerWidth = buttonContainer.offsetWidth || 380;
        
        google.accounts.id.renderButton(
            buttonContainer,
            {
                theme: 'outline',
                size: 'large',
                width: containerWidth,
                text: 'signin_with',
                locale: 'en',
                shape: 'rectangular'
            }
        );
    }
    
    // Optional: Enable one-tap sign-in
    google.accounts.id.prompt();
}

// Handle Google Sign-In Button Click (fallback if button rendering fails)
function handleGoogleAuth() {
    if (typeof google === 'undefined' || !google.accounts) {
        alert('Google Identity Services not loaded. Please check your internet connection.');
        return;
    }
    
    if (GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com') {
        alert('Google Client ID not configured.\n\nPlease:\n1. Get a Client ID from Google Cloud Console\n2. Add it to auth.js\n3. Configure authorized JavaScript origins');
        return;
    }
    
    // Trigger Google Sign-In
    google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'email profile',
        callback: (tokenResponse) => {
            // This is for OAuth2 token flow (alternative to Identity Services)
            // For simplicity, we're using Identity Services instead
            console.log('OAuth2 token received:', tokenResponse);
        }
    }).requestAccessToken();
}

// Form Validation
function validateLoginForm() {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    
    let isValid = true;
    
    // Reset error states
    document.getElementById('email').classList.remove('error');
    document.getElementById('password').classList.remove('error');
    document.querySelectorAll('.error-message').forEach(el => {
        el.classList.remove('show');
    });
    
    // Validate email
    if (!email) {
        showError('email', 'Email is required');
        isValid = false;
    } else if (!isValidEmail(email)) {
        showError('email', 'Please enter a valid email address');
        isValid = false;
    }
    
    // Validate password
    if (!password) {
        showError('password', 'Password is required');
        isValid = false;
    }
    
    return isValid;
}

function validateSignupForm() {
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    let isValid = true;
    
    // Reset error states
    document.querySelectorAll('.form-input').forEach(el => {
        el.classList.remove('error');
    });
    document.querySelectorAll('.error-message').forEach(el => {
        el.classList.remove('show');
    });
    
    // Validate name
    if (!name) {
        showError('name', 'Name is required');
        isValid = false;
    } else if (name.length < 2) {
        showError('name', 'Name must be at least 2 characters');
        isValid = false;
    }
    
    // Validate email
    if (!email) {
        showError('email', 'Email is required');
        isValid = false;
    } else if (!isValidEmail(email)) {
        showError('email', 'Please enter a valid email address');
        isValid = false;
    }
    
    // Validate password
    if (!password) {
        showError('password', 'Password is required');
        isValid = false;
    } else if (password.length < 6) {
        showError('password', 'Password must be at least 6 characters');
        isValid = false;
    }
    
    // Validate confirm password
    if (!confirmPassword) {
        showError('confirmPassword', 'Please confirm your password');
        isValid = false;
    } else if (password !== confirmPassword) {
        showError('confirmPassword', 'Passwords do not match');
        isValid = false;
    }
    
    return isValid;
}

function showError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.classList.add('error');
        const errorElement = field.parentElement.querySelector('.error-message');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    }
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Handle Login Form Submission
function handleLoginSubmit(event) {
    event.preventDefault();
    
    if (!validateLoginForm()) {
        return;
    }
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    
    const formData = {
        email: email,
        password: password
    };
    
    console.log("Login Form Data:", JSON.stringify(formData, null, 2));
    
    // In a real application, you would send this data to your backend
    // For frontend-only implementation, create a mock session
    const userSession = {
        id: email, // Use email as ID for demo purposes
        name: email.split('@')[0], // Use email prefix as name
        email: email,
        authProvider: 'email'
    };
    
    if (setUserSession(userSession)) {
        // Redirect to planner page
        window.location.href = 'planner.html';
    } else {
        alert('Error storing session. Please try again.');
    }
}

// Handle Signup Form Submission
function handleSignupSubmit(event) {
    event.preventDefault();
    
    if (!validateSignupForm()) {
        return;
    }
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    
    const formData = {
        name: name,
        email: email,
        password: password
    };
    
    console.log("Signup Form Data:", JSON.stringify(formData, null, 2));
    
    // In a real application, you would send this data to your backend
    // For frontend-only implementation, create a mock session
    const userSession = {
        id: email, // Use email as ID for demo purposes
        name: name,
        email: email,
        authProvider: 'email'
    };
    
    if (setUserSession(userSession)) {
        // Redirect to planner page
        window.location.href = 'planner.html';
    } else {
        alert('Error storing session. Please try again.');
    }
}

// Initialize event listeners when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }
    
    // Signup form
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignupSubmit);
    }
    
    // Initialize Google Sign-In
    // The Google Identity Services script loads asynchronously
    // We'll try to initialize immediately, and if it fails, retry after a delay
    function tryInitializeGoogleSignIn() {
        if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
            initializeGoogleSignIn();
        } else {
            // Retry after a short delay
            setTimeout(tryInitializeGoogleSignIn, 100);
        }
    }
    
    // Start trying to initialize
    tryInitializeGoogleSignIn();
});

