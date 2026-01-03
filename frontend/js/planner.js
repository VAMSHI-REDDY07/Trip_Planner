/**
 * AgentVoyager - Planner Page Logic
 * Handles route protection and user display
 */

// Check authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    // Protect route - redirect to login if not authenticated
    if (!requireAuth()) {
        return; // Redirect is handled by requireAuth
    }
    
    // Load and display user information
    loadUserInfo();
    
    // Setup logout button
    setupLogoutButton();
});

/**
 * Load and display current user information
 */
function loadUserInfo() {
    const user = getCurrentUser();
    
    if (user) {
        // Update user name
        const userNameEl = document.getElementById('userName');
        if (userNameEl) {
            userNameEl.textContent = user.name || 'User';
        }
        
        // Update user email
        const userEmailEl = document.getElementById('userEmail');
        if (userEmailEl) {
            userEmailEl.textContent = user.email || '';
        }
    } else {
        // Fallback if user data is missing (shouldn't happen due to route protection)
        const userNameEl = document.getElementById('userName');
        if (userNameEl) {
            userNameEl.textContent = 'Guest';
        }
        
        const userEmailEl = document.getElementById('userEmail');
        if (userEmailEl) {
            userEmailEl.textContent = '';
        }
    }
}

/**
 * Setup logout button event listener
 */
function setupLogoutButton() {
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(event) {
            event.preventDefault();
            
            // Confirm logout
            if (confirm('Are you sure you want to logout?')) {
                logoutAndRedirect();
            }
        });
    }
}

