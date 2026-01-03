/**
 * AgentVoyager - Authentication Session Management
 * Utility functions for managing user authentication state
 */

const STORAGE_KEY = 'agentvoyager_user_session';

/**
 * User session structure:
 * {
 *   id: string,
 *   name: string,
 *   email: string,
 *   authProvider: string,
 *   picture: string (optional),
 *   timestamp: number
 * }
 */

/**
 * Store user session in browser storage
 * @param {Object} userData - User information object
 */
function setUserSession(userData) {
    try {
        const sessionData = {
            id: userData.id || userData.sub || userData.email,
            name: userData.name,
            email: userData.email,
            authProvider: userData.authProvider || userData.provider || 'google',
            picture: userData.picture || null,
            timestamp: Date.now()
        };
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
        return true;
    } catch (error) {
        console.error('Error storing user session:', error);
        return false;
    }
}

/**
 * Get current user session from browser storage
 * @returns {Object|null} User session data or null if not authenticated
 */
function getCurrentUser() {
    try {
        const sessionData = localStorage.getItem(STORAGE_KEY);
        if (!sessionData) {
            return null;
        }
        
        const user = JSON.parse(sessionData);
        return user;
    } catch (error) {
        console.error('Error retrieving user session:', error);
        return null;
    }
}

/**
 * Check if user is currently authenticated
 * @returns {boolean} True if user is authenticated, false otherwise
 */
function isAuthenticated() {
    const user = getCurrentUser();
    return user !== null && user !== undefined;
}

/**
 * Clear user session from browser storage
 */
function logout() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        return true;
    } catch (error) {
        console.error('Error clearing user session:', error);
        return false;
    }
}

/**
 * Clear session and redirect to login page
 */
function logoutAndRedirect() {
    logout();
    window.location.href = 'login.html';
}

/**
 * Redirect to login if user is not authenticated
 * @param {string} redirectTo - Optional redirect URL after login
 */
function requireAuth(redirectTo = null) {
    if (!isAuthenticated()) {
        const redirectParam = redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : '';
        window.location.href = `login.html${redirectParam}`;
        return false;
    }
    return true;
}

