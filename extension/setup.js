document.getElementById('saveBtn').addEventListener('click', async () => {
    const token = document.getElementById('token').value.trim();
    const errorMsg = document.getElementById('errorMsg');

    if (!token) {
        errorMsg.classList.remove('hidden');
        return;
    }

    // Save to storage
    await chrome.storage.local.set({ employeeToken: token });

    // Notify background script
    chrome.runtime.sendMessage({ type: 'TOKEN_UPDATED', token });

    // Success state - update button appearance to a glowing green success state
    const btn = document.getElementById('saveBtn');
    btn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        Activated!
    `;
    btn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
    btn.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.35)';

    setTimeout(() => {
        window.close();
    }, 1200);
});

// Clear error on input
document.getElementById('token').addEventListener('input', () => {
    document.getElementById('errorMsg').classList.add('hidden');
});

// Load existing token if any
async function loadExistingToken() {
    const data = await chrome.storage.local.get('employeeToken');
    if (data.employeeToken) {
        document.getElementById('token').value = data.employeeToken;
    }
}

loadExistingToken();
