let timerInterval;
let currentSeconds = 0;
let isTimerRunning = false;

const TARGET_SHIFT_SECONDS = 8 * 3600; // 8 hours target shift

function formatTime(totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [hrs, mins, secs]
        .map(v => v < 10 ? "0" + v : v)
        .join(":");
}

function updateProgress(seconds) {
    const progressBar = document.getElementById('progressBar');
    const progressPercentage = document.getElementById('progressPercentage');
    
    if (progressBar && progressPercentage) {
        const percent = Math.min(Math.round((seconds / TARGET_SHIFT_SECONDS) * 100), 100);
        progressBar.style.width = percent + '%';
        progressPercentage.textContent = percent + '%';
    }
}

async function updateUI() {
    chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
        if (!response) return;

        const { status, totalWorkSeconds, employeeToken } = response;
        
        // Update Employee ID
        const empIdSpan = document.getElementById('employeeId');
        if (employeeToken) {
            empIdSpan.textContent = employeeToken;
            empIdSpan.style.fontFamily = 'monospace';
        } else {
            empIdSpan.textContent = 'No Token Set';
            empIdSpan.style.fontFamily = 'var(--font-family)';
        }
        
        // Update body state class for layout effects (glow, visualizer)
        document.body.className = `popup-body ${status}`;
        
        // Update Status Badge
        const badge = document.getElementById('statusBadge');
        const statusText = document.getElementById('statusText');
        
        if (badge && statusText) {
            badge.className = `status-badge ${status}`;
            statusText.textContent = status === 'active' ? 'Active' : (status === 'idle' ? 'Idle' : 'Locked');
        }

        // Update Timer & Progress
        currentSeconds = totalWorkSeconds;
        document.getElementById('timer').textContent = formatTime(currentSeconds);
        updateProgress(currentSeconds);

        // Start/Stop local ticking for visual smoothness
        if (status === 'active') {
            if (!isTimerRunning) {
                startLocalTicking();
            }
        } else {
            stopLocalTicking();
        }
    });
}

function startLocalTicking() {
    isTimerRunning = true;
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        currentSeconds++;
        document.getElementById('timer').textContent = formatTime(currentSeconds);
        updateProgress(currentSeconds);
    }, 1000);
}

function stopLocalTicking() {
    isTimerRunning = false;
    clearInterval(timerInterval);
}

// Initial update
updateUI();

// Poll for status changes while popup is open (every 3 seconds for snappier feedback)
const pollInterval = setInterval(updateUI, 3000);

// Open setup page
document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'setup.html' });
});

// Open dashboard page
document.getElementById('dashboardBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'http://localhost:3000/dashboard' });
});

// Copy token feature
document.getElementById('tokenContainer').addEventListener('click', async () => {
    const text = document.getElementById('employeeId').textContent;
    if (text && text !== 'Loading...' && text !== 'No Token Set') {
        try {
            await navigator.clipboard.writeText(text);
            const tooltip = document.getElementById('copyTooltip');
            tooltip.classList.remove('hidden');
            tooltip.classList.add('fade-in');
            setTimeout(() => {
                tooltip.classList.add('hidden');
                tooltip.classList.remove('fade-in');
            }, 1200);
        } catch (err) {
            console.error('Failed to copy token:', err);
        }
    }
});
