import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
    ref, 
    set, 
    get, 
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";
import { auth, database } from './firebase-config.js';

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.initAuthListeners();
        this.initEventListeners();
    }

    initAuthListeners() {
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                this.currentUser = user;
                await this.loadUserProfile(user);
                this.showChatScreen();
            } else {
                this.currentUser = null;
                this.showAuthScreen();
            }
        });
    }

    initEventListeners() {
        // Tab switching
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchAuthTab(e.target.dataset.tab);
            });
        });

        // Form submissions
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById('signup-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSignup();
        });

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.handleLogout();
        });
    }

    switchAuthTab(tabName) {
        // Update tabs
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        // Update forms
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.toggle('active', form.id === `${tabName}-form`);
        });

        // Clear errors
        this.clearErrors();
    }

    async handleLogin() {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errorDiv = document.getElementById('login-error');

        try {
            await signInWithEmailAndPassword(auth, email, password);
            errorDiv.textContent = '';
        } catch (error) {
            errorDiv.textContent = this.getErrorMessage(error.code);
        }
    }

    async handleSignup() {
        const username = document.getElementById('signup-username').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const errorDiv = document.getElementById('signup-error');

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            
            // Update profile with username
            await updateProfile(userCredential.user, {
                displayName: username
            });

            // Save user data to database
            await this.saveUserToDatabase(userCredential.user, username);
            
            errorDiv.textContent = '';
        } catch (error) {
            errorDiv.textContent = this.getErrorMessage(error.code);
        }
    }

    async handleLogout() {
        try {
            await signOut(auth);
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    async saveUserToDatabase(user, username) {
        const userRef = ref(database, `users/${user.uid}`);
        
        await set(userRef, {
            username: username,
            email: user.email,
            createdAt: serverTimestamp(),
            lastSeen: serverTimestamp()
        });
    }

    async loadUserProfile(user) {
        try {
            const userRef = ref(database, `users/${user.uid}`);
            const snapshot = await get(userRef);
            
            if (snapshot.exists()) {
                const userData = snapshot.val();
                document.getElementById('current-username').textContent = userData.username;
            } else {
                document.getElementById('current-username').textContent = user.displayName || 'User';
            }
        } catch (error) {
            console.error('Error loading user profile:', error);
        }
    }

    showAuthScreen() {
        document.getElementById('auth-screen').classList.add('active');
        document.getElementById('chat-screen').classList.remove('active');
        
        // Clear forms
        document.getElementById('login-form').reset();
        document.getElementById('signup-form').reset();
        this.clearErrors();
    }

    showChatScreen() {
        document.getElementById('auth-screen').classList.remove('active');
        document.getElementById('chat-screen').classList.add('active');
    }

    clearErrors() {
        document.getElementById('login-error').textContent = '';
        document.getElementById('signup-error').textContent = '';
    }

    getErrorMessage(errorCode) {
        const errorMessages = {
            'auth/email-already-in-use': 'This email is already registered.',
            'auth/invalid-email': 'Please enter a valid email address.',
            'auth/weak-password': 'Password should be at least 6 characters.',
            'auth/user-not-found': 'No account found with this email.',
            'auth/wrong-password': 'Incorrect password.',
            'auth/too-many-requests': 'Too many attempts. Please try again later.'
        };
        
        return errorMessages[errorCode] || 'An error occurred. Please try again.';
    }
}

export default AuthManager;
