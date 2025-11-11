import { 
    ref, 
    push, 
    onChildAdded, 
    onValue, 
    set, 
    onDisconnect,
    serverTimestamp,
    query,
    orderByChild,
    limitToLast
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";
import { auth, database } from './firebase-config.js';

class ChatManager {
    constructor() {
        this.currentRoom = 'general';
        this.typingTimer = null;
        this.initEventListeners();
    }

    initEventListeners() {
        // Room switching
        document.querySelectorAll('.room').forEach(room => {
            room.addEventListener('click', (e) => {
                this.switchRoom(e.target.dataset.room);
            });
        });

        // Message input
        const messageInput = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');

        messageInput.addEventListener('input', () => {
            this.handleTyping();
            this.toggleSendButton();
        });

        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        sendBtn.addEventListener('click', () => {
            this.sendMessage();
        });
    }

    async initializeChat(user) {
        this.user = user;
        await this.setupPresence();
        this.loadMessages();
        this.setupOnlineUsers();
        this.setupTypingIndicators();
    }

    async setupPresence() {
        const userStatusRef = ref(database, `onlineUsers/${this.user.uid}`);
        
        // Set user as online
        await set(userStatusRef, {
            username: this.user.displayName,
            room: this.currentRoom,
            lastSeen: serverTimestamp()
        });

        // Remove user when they disconnect
        onDisconnect(userStatusRef).remove();
    }

    switchRoom(roomName) {
        // Update UI
        document.querySelectorAll('.room').forEach(room => {
            room.classList.toggle('active', room.dataset.room === roomName);
        });
        
        document.getElementById('current-room').textContent = roomName.charAt(0).toUpperCase() + roomName.slice(1);

        // Update current room
        this.currentRoom = roomName;

        // Clear messages and load new ones
        document.getElementById('messages-container').innerHTML = '';
        this.loadMessages();

        // Update presence
        if (this.user) {
            const userStatusRef = ref(database, `onlineUsers/${this.user.uid}`);
            set(userStatusRef, {
                username: this.user.displayName,
                room: roomName,
                lastSeen: serverTimestamp()
            });
        }
    }

    loadMessages() {
        const messagesRef = ref(database, `messages/${this.currentRoom}`);
        const messagesQuery = query(messagesRef, orderByChild('timestamp'), limitToLast(100));

        onChildAdded(messagesQuery, (snapshot) => {
            const message = snapshot.val();
            this.displayMessage(message);
        });
    }

    setupOnlineUsers() {
        const onlineUsersRef = ref(database, 'onlineUsers');
        
        onValue(onlineUsersRef, (snapshot) => {
            const users = snapshot.val() || {};
            this.updateUsersList(users);
        });
    }

    setupTypingIndicators() {
        const typingRef = ref(database, `typing/${this.currentRoom}`);
        
        onValue(typingRef, (snapshot) => {
            const typingUsers = snapshot.val() || {};
            this.updateTypingIndicator(typingUsers);
        });
    }

    async sendMessage() {
        const messageInput = document.getElementById('message-input');
        const message = messageInput.value.trim();

        if (!message || !this.user) return;

        const messagesRef = ref(database, `messages/${this.currentRoom}`);
        
        await push(messagesRef, {
            userId: this.user.uid,
            username: this.user.displayName,
            text: message,
            timestamp: serverTimestamp(),
            room: this.currentRoom
        });

        messageInput.value = '';
        this.toggleSendButton();
        
        // Clear typing indicator
        await this.clearTypingIndicator();
    }

    displayMessage(message) {
        const messagesContainer = document.getElementById('messages-container');
        const messageDiv = document.createElement('div');
        
        const isOwnMessage = message.userId === this.user.uid;
        const timestamp = message.timestamp ? this.formatTimestamp(message.timestamp) : 'Just now';
        
        messageDiv.className = `message ${isOwnMessage ? 'own' : 'other'}`;
        messageDiv.innerHTML = `
            <div class="message-header">
                <span>${isOwnMessage ? 'You' : message.username}</span>
                <small>${timestamp}</small>
            </div>
            <div class="message-content">${this.escapeHtml(message.text)}</div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        // Remove welcome message if it exists
        const welcomeMessage = messagesContainer.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }
    }

    updateUsersList(users) {
        const usersList = document.getElementById('users-list');
        const onlineCount = document.getElementById('online-count');
        
        usersList.innerHTML = '';
        
        const currentRoomUsers = Object.entries(users)
            .filter(([userId, userData]) => userData.room === this.currentRoom && userId !== this.user.uid);

        onlineCount.textContent = currentRoomUsers.length;

        currentRoomUsers.forEach(([userId, userData]) => {
            const userDiv = document.createElement('div');
            userDiv.className = 'user-item';
            userDiv.innerHTML = `
                <div class="user-avatar"></div>
                <span>${userData.username}</span>
            `;
            usersList.appendChild(userDiv);
        });
    }

    updateTypingIndicator(typingUsers) {
        const typingIndicator = document.getElementById('typing-indicator');
        const now = Date.now();
        
        const activeTypers = Object.entries(typingUsers)
            .filter(([userId, data]) => userId !== this.user.uid && (now - data.timestamp) < 3000)
            .map(([_, data]) => data.username);

        if (activeTypers.length > 0) {
            const names = activeTypers.join(', ');
            typingIndicator.textContent = `${names} ${activeTypers.length === 1 ? 'is' : 'are'} typing...`;
        } else {
            typingIndicator.textContent = '';
        }
    }

    async handleTyping() {
        if (!this.user) return;

        const typingRef = ref(database, `typing/${this.currentRoom}/${this.user.uid}`);
        
        // Set typing indicator
        await set(typingRef, {
            username: this.user.displayName,
            timestamp: Date.now()
        });

        // Clear previous timer
        clearTimeout(this.typingTimer);
        this.typingTimer = setTimeout(() => {
            this.clearTypingIndicator();
        }, 2000);
    }

    async clearTypingIndicator() {
        if (!this.user) return;

        const typingRef = ref(database, `typing/${this.currentRoom}/${this.user.uid}`);
        await set(typingRef, null);
    }

    toggleSendButton() {
        const messageInput = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');
        
        sendBtn.disabled = messageInput.value.trim() === '';
    }

    formatTimestamp(timestamp) {
        if (!timestamp) return 'Just now';
        
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

export default ChatManager;
