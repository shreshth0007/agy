// State Management
let releaseNotes = [];
let filteredNotes = [];
let selectedNoteIds = new Set();
let activeFilter = 'all';
let searchQuery = '';

// DOM Elements
const feedContainer = document.getElementById('feed-container');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');

const btnRefresh = document.getElementById('btn-refresh');
const btnRefreshText = document.getElementById('btn-refresh-text');
const spinnerIcon = document.getElementById('spinner-icon');
const btnRetry = document.getElementById('btn-retry');

const searchInput = document.getElementById('search-input');
const filterChips = document.getElementById('filter-chips');

const statTotal = document.getElementById('stat-total');
const statFeatures = document.getElementById('stat-features');
const statIssues = document.getElementById('stat-issues');
const statOther = document.getElementById('stat-other');
const lastFetchedTime = document.getElementById('last-fetched-time');

const selectionBanner = document.getElementById('selection-banner');
const selectedCountText = document.getElementById('selected-count');
const btnTweetSelected = document.getElementById('btn-tweet-selected');

const tweetModal = document.getElementById('tweet-modal');
const modalClose = document.getElementById('modal-close');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCountText = document.getElementById('char-count');
const charProgressCircle = document.getElementById('char-progress');
const charCounterContainer = document.querySelector('.char-counter');
const btnCopyTweet = document.getElementById('btn-copy-tweet');
const btnPostTweet = document.getElementById('btn-post-tweet');
const toastNotification = document.getElementById('toast');

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes(false);
    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Refresh buttons
    btnRefresh.addEventListener('click', () => fetchReleaseNotes(true));
    btnRetry.addEventListener('click', () => fetchReleaseNotes(true));
    
    // Search filter
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().strip();
        applyFiltersAndSearch();
    });
    
    // Chip filters
    filterChips.addEventListener('click', (e) => {
        if (e.target.classList.contains('chip')) {
            // Update active state in UI
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            e.target.classList.add('active');
            
            activeFilter = e.target.dataset.filter;
            applyFiltersAndSearch();
        }
    });

    // Multi-select Tweet button
    btnTweetSelected.addEventListener('click', openCombinedTweetComposer);

    // Modal Events
    modalClose.addEventListener('click', closeComposerModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeComposerModal();
    });
    
    tweetTextarea.addEventListener('input', updateCharCount);
    
    btnCopyTweet.addEventListener('click', copyTweetToClipboard);
    btnPostTweet.addEventListener('click', postTweetToTwitter);
}

// Fetch Release Notes from API
async function fetchReleaseNotes(forceRefresh = false) {
    showState('loading');
    btnRefresh.disabled = true;
    spinnerIcon.classList.add('spinning');
    btnRefreshText.textContent = 'Refreshing...';
    
    try {
        const url = `/api/releases?refresh=${forceRefresh}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.status === 'success') {
            releaseNotes = result.data;
            selectedNoteIds.clear();
            updateSelectionBanner();
            
            // Update Fetch Time Display
            if (result.timestamp) {
                const date = new Date(result.timestamp);
                lastFetchedTime.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString();
            } else {
                lastFetchedTime.textContent = 'Just Now';
            }
            
            updateStatistics();
            applyFiltersAndSearch();
        } else {
            throw new Error(result.message || 'Failed to fetch release notes from server.');
        }
    } catch (err) {
        console.error('Error fetching release notes:', err);
        errorMessage.textContent = err.message || 'Check your network connection and server status.';
        showState('error');
    } finally {
        btnRefresh.disabled = false;
        spinnerIcon.classList.remove('spinning');
        btnRefreshText.textContent = 'Refresh';
    }
}

// Update Stats in Sidebar
function updateStatistics() {
    statTotal.textContent = releaseNotes.length;
    
    const features = releaseNotes.filter(n => n.type.toLowerCase() === 'feature').length;
    const issues = releaseNotes.filter(n => n.type.toLowerCase() === 'issue').length;
    const others = releaseNotes.length - features - issues;
    
    statFeatures.textContent = features;
    statIssues.textContent = issues;
    statOther.textContent = others;
}

// Filter and Search Logic
function applyFiltersAndSearch() {
    filteredNotes = releaseNotes.filter(note => {
        // Apply Type Filter
        const noteType = note.type.toLowerCase();
        let matchesFilter = false;
        
        if (activeFilter === 'all') {
            matchesFilter = true;
        } else if (activeFilter === 'feature') {
            matchesFilter = (noteType === 'feature');
        } else if (activeFilter === 'issue') {
            matchesFilter = (noteType === 'issue');
        } else if (activeFilter === 'deprecation') {
            matchesFilter = (noteType === 'deprecation' || noteType === 'deprecated');
        } else if (activeFilter === 'other') {
            matchesFilter = (noteType !== 'feature' && noteType !== 'issue' && noteType !== 'deprecation' && noteType !== 'deprecated');
        }
        
        // Apply Search Query
        let matchesSearch = true;
        if (searchQuery) {
            const dateStr = note.date.toLowerCase();
            const typeStr = note.type.toLowerCase();
            const textStr = note.textContent.toLowerCase();
            
            matchesSearch = dateStr.includes(searchQuery) || 
                            typeStr.includes(searchQuery) || 
                            textStr.includes(searchQuery);
        }
        
        return matchesFilter && matchesSearch;
    });
    
    renderFeed();
}

// Render the Main Release Feed
function renderFeed() {
    feedContainer.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        showState('empty');
        return;
    }
    
    showState('feed');
    
    filteredNotes.forEach(note => {
        const card = document.createElement('div');
        const lowerType = note.type.toLowerCase();
        
        // Determine type-class for left-border color
        let typeClass = 'type-other';
        let badgeClass = 'other';
        if (lowerType === 'feature') {
            typeClass = 'type-feature';
            badgeClass = 'feature';
        } else if (lowerType === 'issue') {
            typeClass = 'type-issue';
            badgeClass = 'issue';
        } else if (lowerType === 'deprecation' || lowerType === 'deprecated') {
            typeClass = 'type-deprecation';
            badgeClass = 'deprecation';
        }
        
        card.className = `release-card ${typeClass}`;
        if (selectedNoteIds.has(note.id)) {
            card.classList.add('selected');
        }
        card.dataset.id = note.id;
        
        // Compile Card markup safely
        card.innerHTML = `
            <div class="card-header">
                <div class="card-metadata">
                    <span class="badge ${badgeClass}">${note.type}</span>
                    <span class="card-date">${note.date}</span>
                </div>
                <div class="card-select-container">
                    <div class="checkbox-custom" title="Select to combine in tweet"></div>
                </div>
            </div>
            <div class="card-body">
                ${note.htmlContent}
            </div>
            <div class="card-actions">
                <button class="btn btn-card-tweet" title="Tweet this update">
                    <svg viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span>Tweet</span>
                </button>
            </div>
        `;
        
        // Add click events
        // 1. Toggle Selection when clicking the custom checkbox
        const checkbox = card.querySelector('.checkbox-custom');
        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleSelectNote(note.id, card);
        });
        
        // Clicking the card itself toggles selection as well, but lets ignore if clicking links
        card.addEventListener('click', (e) => {
            if (e.target.tagName.toLowerCase() === 'a' || e.target.closest('.btn-card-tweet')) {
                return;
            }
            toggleSelectNote(note.id, card);
        });
        
        // 2. Open Tweet Composer when clicking the individual tweet button
        const btnTweet = card.querySelector('.btn-card-tweet');
        btnTweet.addEventListener('click', (e) => {
            e.stopPropagation();
            openIndividualTweetComposer(note);
        });
        
        feedContainer.appendChild(card);
    });
}

// Toggle selection for combining multiple updates
function toggleSelectNote(noteId, cardElement) {
    if (selectedNoteIds.has(noteId)) {
        selectedNoteIds.delete(noteId);
        cardElement.classList.remove('selected');
    } else {
        selectedNoteIds.add(noteId);
        cardElement.classList.add('selected');
    }
    updateSelectionBanner();
}

// Update the selected items indicator in sidebar
function updateSelectionBanner() {
    const count = selectedNoteIds.size;
    if (count > 0) {
        selectedCountText.textContent = `${count} update${count > 1 ? 's' : ''} selected`;
        selectionBanner.classList.remove('hidden');
    } else {
        selectionBanner.classList.add('hidden');
    }
}

// State display management helper
function showState(state) {
    loadingState.classList.add('hidden');
    errorState.classList.add('hidden');
    feedContainer.classList.add('hidden');
    emptyState.classList.add('hidden');
    
    if (state === 'loading') {
        loadingState.classList.remove('hidden');
    } else if (state === 'error') {
        errorState.classList.remove('hidden');
    } else if (state === 'feed') {
        feedContainer.classList.remove('hidden');
    } else if (state === 'empty') {
        emptyState.classList.remove('hidden');
    }
}

// Open Composer for an individual update
function openIndividualTweetComposer(note) {
    tweetTextarea.value = note.tweetText;
    openComposerModal();
}

// Open Composer combining multiple selected updates
function openCombinedTweetComposer() {
    if (selectedNoteIds.size === 0) return;
    
    // Get all selected note details preserving feed order
    const selectedNotes = releaseNotes.filter(n => selectedNoteIds.has(n.id));
    
    let combinedText = `BigQuery Release Note Summary:\n`;
    
    selectedNotes.forEach(note => {
        // Shorten the descriptions to compile a listing
        let summary = note.textContent;
        // Clean double whitespaces
        summary = join_spaces(summary);
        if (summary.length > 90) {
            summary = summary.substring(0, 87) + '...';
        }
        combinedText += `\n• #${note.type}: ${summary}`;
    });
    
    combinedText += `\n\n#BigQuery #GoogleCloud`;
    
    tweetTextarea.value = combinedText;
    openComposerModal();
}

// Modal Animation Helpers
function openComposerModal() {
    tweetModal.classList.remove('hidden');
    updateCharCount();
    // Focus and select textarea
    setTimeout(() => {
        tweetTextarea.focus();
        tweetTextarea.setSelectionRange(tweetTextarea.value.length, tweetTextarea.value.length);
    }, 50);
}

function closeComposerModal() {
    tweetModal.classList.add('hidden');
}

// Character counter and Circular Progress bar logic
function updateCharCount() {
    const text = tweetTextarea.value;
    const charLen = text.length;
    const remaining = 280 - charLen;
    
    charCountText.textContent = remaining;
    
    // Circular Progress indicator calculation
    const radius = 10;
    const circumference = 2 * Math.PI * radius; // 62.83
    
    // Fill percent (max out at 100%)
    const percent = Math.min((charLen / 280) * 100, 100);
    const strokeDashoffset = circumference - (percent / 100) * circumference;
    
    charProgressCircle.style.strokeDashoffset = strokeDashoffset;
    
    // Set colors based on remaining count
    charCounterContainer.className = 'char-counter';
    btnPostTweet.disabled = (charLen === 0);
    
    if (remaining < 0) {
        charCounterContainer.classList.add('danger');
        btnPostTweet.disabled = true; // Exceeded limit
    } else if (remaining <= 40) {
        charCounterContainer.classList.add('warning');
    }
}

// Copy Tweet Text to Clipboard
async function copyTweetToClipboard() {
    const text = tweetTextarea.value;
    if (!text) return;
    
    try {
        await navigator.clipboard.writeText(text);
        showToast("Tweet copied to clipboard!");
    } catch (err) {
        console.error('Failed to copy text: ', err);
        // Fallback copy method
        tweetTextarea.select();
        document.execCommand('copy');
        showToast("Tweet copied to clipboard!");
    }
}

// Post Tweet via Twitter Web Intent in new window
function postTweetToTwitter() {
    const text = tweetTextarea.value;
    if (!text || text.length > 280) return;
    
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank', 'width=550,height=420,toolbar=no,menubar=no,scrollbars=yes');
}

// Toast notification helper
function showToast(message) {
    toastNotification.textContent = message;
    toastNotification.classList.add('show');
    
    setTimeout(() => {
        toastNotification.classList.remove('show');
    }, 3000);
}

// JS Helper to mock python split/join split for easier text cleaning
String.prototype.strip = function() {
    return this.trim();
};

// Simple helper to clean and squeeze multiple spaces into a single space, like Python's " ".join(val.split())
function join_spaces(str) {
    return str.replace(/\s+/g, ' ').trim();
}
// Extend string prototype for safety
String.prototype.split = String.prototype.split;
