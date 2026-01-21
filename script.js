/**
 * Countdown Timer Application
 * A premium countdown timer with multiple timers support
 */

// DOM Elements
const countdownForm = document.getElementById('countdown-form');
const eventNameInput = document.getElementById('event-name');
const targetDateInput = document.getElementById('target-date');
const targetTimeInput = document.getElementById('target-time');
const addBtn = document.getElementById('add-btn');

const countdownsListSection = document.getElementById('countdowns-list-section');
const countdownsList = document.getElementById('countdowns-list');
const countdownCount = document.getElementById('countdown-count');
const emptyState = document.getElementById('empty-state');
const clearAllBtn = document.getElementById('clear-all-btn');

const timerSection = document.getElementById('timer-section');
const backBtn = document.getElementById('back-btn');
const eventTitle = document.getElementById('event-title');
const targetDatetime = document.getElementById('target-datetime');
const daysDisplay = document.getElementById('days');
const hoursDisplay = document.getElementById('hours');
const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const completeMessage = document.getElementById('complete-message');
const timerDisplay = document.getElementById('timer-display');
const deleteCurrentBtn = document.getElementById('delete-current-btn');

// State Variables
let countdowns = [];
let activeCountdownId = null;
let countdownInterval = null;
let listUpdateInterval = null;

/**
 * Generate unique ID
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Initialize the application
 */
function init() {
    // Set minimum date to today
    const today = new Date();
    const todayFormatted = formatDateForInput(today);
    targetDateInput.min = todayFormatted;
    targetDateInput.value = todayFormatted;

    // Event Listeners
    countdownForm.addEventListener('submit', handleAddCountdown);
    backBtn.addEventListener('click', handleBackToList);
    clearAllBtn.addEventListener('click', handleClearAll);
    deleteCurrentBtn.addEventListener('click', handleDeleteCurrent);

    // Load saved countdowns from localStorage
    loadCountdowns();
    renderCountdownsList();
    startListUpdateInterval();
}

/**
 * Format date to YYYY-MM-DD for input element
 */
function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Format date for display
 */
function formatDateForDisplay(date) {
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Format short date for card display
 */
function formatShortDate(date) {
    const options = {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Handle form submission - Add new countdown
 */
function handleAddCountdown(e) {
    e.preventDefault();

    // Get input values
    const dateValue = targetDateInput.value;
    const timeValue = targetTimeInput.value;
    const eventName = eventNameInput.value.trim();

    if (!eventName) {
        showNotification('Please enter an event name!', 'error');
        eventNameInput.focus();
        return;
    }

    if (!dateValue || !timeValue) {
        showNotification('Please select both date and time!', 'error');
        return;
    }

    // Create target date object
    const targetDate = new Date(`${dateValue}T${timeValue}`);
    const now = new Date();

    // Validate target date is in the future
    if (targetDate <= now) {
        showNotification('Please select a future date and time!', 'error');
        return;
    }

    // Create new countdown object
    const newCountdown = {
        id: generateId(),
        eventName: eventName,
        targetDate: targetDate.toISOString(),
        createdAt: now.toISOString()
    };

    // Add to countdowns array
    countdowns.unshift(newCountdown);
    saveCountdowns();
    renderCountdownsList();

    // Reset form
    eventNameInput.value = '';
    const today = new Date();
    targetDateInput.value = formatDateForInput(today);
    targetTimeInput.value = '00:00';

    showNotification('Countdown added successfully! 🎉', 'success');
}

/**
 * Save countdowns to localStorage
 */
function saveCountdowns() {
    localStorage.setItem('countdownTimers', JSON.stringify(countdowns));
}

/**
 * Load countdowns from localStorage
 */
function loadCountdowns() {
    const saved = localStorage.getItem('countdownTimers');
    if (saved) {
        try {
            countdowns = JSON.parse(saved);
        } catch (e) {
            console.error('Error loading countdowns:', e);
            countdowns = [];
        }
    }
}

/**
 * Render the countdowns list
 */
function renderCountdownsList() {
    // Update count
    countdownCount.textContent = countdowns.length;

    // Clear list
    countdownsList.innerHTML = '';

    if (countdowns.length === 0) {
        countdownsList.innerHTML = `
            <div class="empty-state" id="empty-state">
                <span class="empty-icon">📭</span>
                <p>No countdowns yet. Create your first one above!</p>
            </div>
        `;
        return;
    }

    // Render each countdown
    countdowns.forEach(countdown => {
        const card = createCountdownCard(countdown);
        countdownsList.appendChild(card);
    });
}

/**
 * Create a countdown card element
 */
function createCountdownCard(countdown) {
    const targetDate = new Date(countdown.targetDate);
    const now = new Date();
    const isExpired = targetDate <= now;
    const timeRemaining = getTimeRemaining(targetDate);

    const card = document.createElement('div');
    card.className = `countdown-card ${isExpired ? 'expired' : ''}`;
    card.dataset.id = countdown.id;

    const icon = getEventIcon(countdown.eventName);

    card.innerHTML = `
        <div class="card-icon">${icon}</div>
        <div class="card-content">
            <div class="card-title">${escapeHtml(countdown.eventName)}</div>
            <div class="card-date">${formatShortDate(targetDate)}</div>
        </div>
        <div class="card-time-remaining">
            <div class="card-status">${isExpired ? 'Completed' : 'Active'}</div>
            <div class="card-countdown">${isExpired ? 'Time\'s up!' : timeRemaining}</div>
        </div>
        <button class="card-delete-btn" title="Delete countdown">🗑️</button>
    `;

    // Click on card to view
    card.addEventListener('click', (e) => {
        if (!e.target.classList.contains('card-delete-btn')) {
            viewCountdown(countdown.id);
        }
    });

    // Delete button
    const deleteBtn = card.querySelector('.card-delete-btn');
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteCountdown(countdown.id);
    });

    return card;
}

/**
 * Get event icon based on event name keywords
 */
function getEventIcon(eventName) {
    const name = eventName.toLowerCase();
    if (name.includes('birthday')) return '🎂';
    if (name.includes('wedding') || name.includes('anniversary')) return '💒';
    if (name.includes('new year')) return '🎆';
    if (name.includes('christmas')) return '🎄';
    if (name.includes('holiday') || name.includes('vacation')) return '✈️';
    if (name.includes('meeting') || name.includes('work')) return '💼';
    if (name.includes('exam') || name.includes('test') || name.includes('study')) return '📚';
    if (name.includes('party')) return '🎉';
    if (name.includes('concert') || name.includes('music')) return '🎵';
    if (name.includes('game') || name.includes('sport')) return '⚽';
    if (name.includes('movie') || name.includes('film')) return '🎬';
    if (name.includes('date') || name.includes('love')) return '❤️';
    return '⏰';
}

/**
 * Get time remaining as a short string
 */
function getTimeRemaining(targetDate) {
    const now = new Date();
    const diff = targetDate - now;

    if (diff <= 0) return "Time's up!";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
        return `${days}d ${hours}h remaining`;
    } else if (hours > 0) {
        return `${hours}h ${minutes}m remaining`;
    } else {
        return `${minutes}m remaining`;
    }
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * View a specific countdown
 */
function viewCountdown(id) {
    const countdown = countdowns.find(c => c.id === id);
    if (!countdown) return;

    activeCountdownId = id;

    // Update display
    const targetDate = new Date(countdown.targetDate);
    eventTitle.textContent = countdown.eventName;
    targetDatetime.textContent = formatDateForDisplay(targetDate);

    // Hide list, show timer
    countdownsListSection.classList.add('hidden');
    document.querySelector('.input-section').classList.add('hidden');
    timerSection.classList.add('active');

    // Reset complete message
    completeMessage.classList.remove('show');
    timerDisplay.style.display = 'flex';
    document.querySelector('.progress-section').style.display = 'block';
    document.querySelector('.timer-actions').style.display = 'block';

    // Start countdown
    startActiveCountdown();
}

/**
 * Start the active countdown timer
 */
function startActiveCountdown() {
    // Clear any existing interval
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }

    // Add running animation class
    timerSection.classList.add('timer-running');

    // Update immediately, then every second
    updateActiveCountdown();
    countdownInterval = setInterval(updateActiveCountdown, 1000);
}

/**
 * Update the active countdown display
 */
function updateActiveCountdown() {
    const countdown = countdowns.find(c => c.id === activeCountdownId);
    if (!countdown) return;

    const targetDate = new Date(countdown.targetDate);
    const now = new Date();
    const timeRemaining = targetDate - now;

    if (timeRemaining <= 0) {
        // Countdown complete
        completeActiveCountdown();
        return;
    }

    // Calculate time units
    const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

    // Update display with animation
    animateValue(daysDisplay, days);
    animateValue(hoursDisplay, hours);
    animateValue(minutesDisplay, minutes);
    animateValue(secondsDisplay, seconds);

    // Update progress bar
    const createdAt = new Date(countdown.createdAt);
    const totalDuration = targetDate - createdAt;
    const elapsed = now - createdAt;
    const progress = Math.min((elapsed / totalDuration) * 100, 100);

    progressFill.style.width = `${progress}%`;
    progressText.textContent = `${progress.toFixed(1)}% complete`;
}

/**
 * Animate value change
 */
function animateValue(element, newValue) {
    const formattedValue = String(newValue).padStart(2, '0');

    if (element.textContent !== formattedValue) {
        element.style.transform = 'scale(1.1)';
        element.textContent = formattedValue;

        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 100);
    }
}

/**
 * Complete the active countdown
 */
function completeActiveCountdown() {
    // Stop the interval
    clearInterval(countdownInterval);
    countdownInterval = null;

    // Update display to zeros
    daysDisplay.textContent = '00';
    hoursDisplay.textContent = '00';
    minutesDisplay.textContent = '00';
    secondsDisplay.textContent = '00';

    // Show complete message
    timerDisplay.style.display = 'none';
    document.querySelector('.progress-section').style.display = 'none';
    completeMessage.classList.add('show');

    // Remove running animation
    timerSection.classList.remove('timer-running');

    // Play celebration effect
    createConfetti();
}

/**
 * Handle back button - return to list
 */
function handleBackToList() {
    // Stop countdown
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }

    activeCountdownId = null;

    // Remove running animation
    timerSection.classList.remove('timer-running');

    // Hide timer, show list
    timerSection.classList.remove('active');
    countdownsListSection.classList.remove('hidden');
    document.querySelector('.input-section').classList.remove('hidden');

    // Refresh list
    renderCountdownsList();
}

/**
 * Delete a countdown
 */
function deleteCountdown(id) {
    const countdown = countdowns.find(c => c.id === id);
    if (!countdown) return;

    if (confirm(`Are you sure you want to delete "${countdown.eventName}"?`)) {
        countdowns = countdowns.filter(c => c.id !== id);
        saveCountdowns();
        renderCountdownsList();
        showNotification('Countdown deleted!', 'info');
    }
}

/**
 * Handle delete current countdown
 */
function handleDeleteCurrent() {
    if (activeCountdownId) {
        const countdown = countdowns.find(c => c.id === activeCountdownId);
        if (countdown && confirm(`Are you sure you want to delete "${countdown.eventName}"?`)) {
            countdowns = countdowns.filter(c => c.id !== activeCountdownId);
            saveCountdowns();
            showNotification('Countdown deleted!', 'info');
            handleBackToList();
        }
    }
}

/**
 * Handle clear all countdowns
 */
function handleClearAll() {
    if (countdowns.length === 0) {
        showNotification('No countdowns to clear!', 'info');
        return;
    }

    if (confirm('Are you sure you want to delete ALL countdowns? This cannot be undone.')) {
        countdowns = [];
        saveCountdowns();
        renderCountdownsList();
        showNotification('All countdowns cleared!', 'info');
    }
}

/**
 * Start interval to update list cards
 */
function startListUpdateInterval() {
    listUpdateInterval = setInterval(() => {
        // Only update if we're viewing the list
        if (!timerSection.classList.contains('active')) {
            renderCountdownsList();
        }
    }, 60000); // Update every minute
}

/**
 * Show notification message
 */
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;

    let icon = 'ℹ️';
    if (type === 'error') icon = '⚠️';
    if (type === 'success') icon = '✅';

    notification.innerHTML = `
        <span class="notification-icon">${icon}</span>
        <span class="notification-message">${message}</span>
    `;

    // Add styles dynamically if not present
    if (!document.querySelector('#notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 1rem 1.5rem;
                background: rgba(255, 255, 255, 0.1);
                backdrop-filter: blur(20px);
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.2);
                display: flex;
                align-items: center;
                gap: 0.75rem;
                font-family: 'Outfit', sans-serif;
                color: white;
                z-index: 1000;
                animation: slideIn 0.3s ease, slideOut 0.3s ease 2.7s forwards;
                box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
            }
            .notification-error {
                border-color: rgba(245, 87, 108, 0.5);
                background: rgba(245, 87, 108, 0.2);
            }
            .notification-success {
                border-color: rgba(56, 239, 125, 0.5);
                background: rgba(56, 239, 125, 0.2);
            }
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(styles);
    }

    document.body.appendChild(notification);

    // Remove after animation
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

/**
 * Create confetti celebration effect
 */
function createConfetti() {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe', '#38ef7d'];

    for (let i = 0; i < 50; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.cssText = `
                position: fixed;
                width: ${Math.random() * 10 + 5}px;
                height: ${Math.random() * 10 + 5}px;
                background: ${colors[Math.floor(Math.random() * colors.length)]};
                left: ${Math.random() * 100}vw;
                top: -20px;
                border-radius: ${Math.random() > 0.5 ? '50%' : '0'};
                animation: confettiFall ${Math.random() * 2 + 2}s linear forwards;
                z-index: 1000;
                pointer-events: none;
            `;

            document.body.appendChild(confetti);

            setTimeout(() => confetti.remove(), 4000);
        }, i * 50);
    }

    // Add confetti animation if not present
    if (!document.querySelector('#confetti-styles')) {
        const styles = document.createElement('style');
        styles.id = 'confetti-styles';
        styles.textContent = `
            @keyframes confettiFall {
                0% {
                    transform: translateY(0) rotate(0deg);
                    opacity: 1;
                }
                100% {
                    transform: translateY(100vh) rotate(720deg);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(styles);
    }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', init);
