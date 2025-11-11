import AuthManager from './auth.js';
import ChatManager from './chat.js';
import { auth } from './firebase-config.js';

class ChatApp {
    constructor() {
        this.authManager = new AuthManager();
        this.chatManager = new ChatManager();
        this.init();
    }

    init() {
        // Wait for auth to be ready, then initialize chat if user is logged in
        auth.authStateReady().then(() => {
            if (auth.currentUser) {
                this.chatManager.initializeChat(auth.currentUser);
            }
        });

        // Listen for auth state changes to initialize chat
        auth.onAuthStateChanged((user) => {
            if (user) {
                this.chatManager.initializeChat(user);
            }
        });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ChatApp();
});
