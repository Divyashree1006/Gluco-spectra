document.addEventListener('DOMContentLoaded', () => {
    // 1. Splash Screen Transition
    setTimeout(() => {
        document.getElementById('splash-screen').classList.remove('active');
        // Now transition to Login Screen instead of Dashboard
        document.getElementById('login-screen').classList.add('active');
        // Hidden until login
        // document.getElementById('bottom-nav').classList.remove('hidden');
    }, 2500);

    // 2. Bottom Navigation Logic
    const navItems = document.querySelectorAll('.nav-item');
    const screens = document.querySelectorAll('.screen:not(#splash-screen)');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();

            // Remove active class from all nav items
            navItems.forEach(nav => nav.classList.remove('active'));
            // Hide all screens
            screens.forEach(screen => screen.classList.remove('active'));

            // Set active class to clicked nav item
            item.classList.add('active');

            // Show target screen
            const targetId = item.getAttribute('data-target');
            const targetScreen = document.getElementById(targetId);
            targetScreen.classList.add('active');

            if (targetId === 'alerts-screen') {
                unreadAlerts = 0;
                updateAlertBadge();
            }
        });
    });
});

// 3. Number Animation for Dashboard
function animateGlucoseValue() {
    const valueEl = document.getElementById('glucose-value');
    let currentVal = 60;
    const targetVal = 105;
    const increment = 1;
    const duration = 1000; // 1 second
    const delay = duration / (targetVal - currentVal);

    const interval = setInterval(() => {
        if (currentVal >= targetVal) {
            clearInterval(interval);
            valueEl.innerText = targetVal;
            startDynamicUpdates(targetVal);
        } else {
            currentVal += increment;
            valueEl.innerText = currentVal;
        }
    }, delay);
}

let currentGlucose = 105;
let unreadAlerts = 0;
let glucoChartInstance = null;

function startDynamicUpdates(initialVal) {
    currentGlucose = initialVal;

    // Add initial history item
    addHistoryItem(currentGlucose);
    setupChartToggles();

    setInterval(() => {
        const change = Math.floor(Math.random() * 17) - 8; // -8 to +8
        currentGlucose += change;

        if (currentGlucose < 50) currentGlucose = 50;
        if (currentGlucose > 250) currentGlucose = 250;

        updateDashboardUI(currentGlucose);
        addHistoryItem(currentGlucose);
        checkAlerts(currentGlucose);

        if (glucoChartInstance && document.querySelector('.toggle-btn.active').dataset.range === '24h') {
            const dataArr = glucoChartInstance.data.datasets[0].data;
            dataArr[dataArr.length - 1] = currentGlucose;
            glucoChartInstance.update();
        }
    }, 6000); // 6 seconds for clear demonstration
}

function updateDashboardUI(val) {
    document.getElementById('glucose-value').innerText = val;
    const statusContainer = document.querySelector('.status-container');

    if (val < 70) {
        statusContainer.innerHTML = '<span class="status low">Low</span>';
    } else if (val > 140) {
        statusContainer.innerHTML = '<span class="status high">High</span>';
    } else {
        statusContainer.innerHTML = '<span class="status normal">Normal Range</span>';
    }
}

function checkAlerts(val) {
    if (val < 70) {
        createAlert('critical', 'Low Glucose Alert', `${val} mg/dL. Please check your levels. Action required.`);
    } else if (val > 140) {
        createAlert('warning', 'High Glucose Warning', `${val} mg/dL recorded. Monitor your levels.`);
    }
}

function createAlert(type, title, desc) {
    const list = document.getElementById('alert-list');
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const icon = type === 'critical' ? 'error' : 'warning';

    const alertHTML = `
        <div class="alert-item ${type} interactive" onclick="showToast('Viewing alert detail...')">
            <div class="alert-icon"><span class="material-icons-round">${icon}</span></div>
            <div class="alert-text">
                <h4>${title}</h4>
                <p>${desc}</p><span class="time">Today, ${timeStr}</span>
            </div>
        </div>
    `;

    list.insertAdjacentHTML('afterbegin', alertHTML);
    showToast(`New Alert: ${title}`);

    if (!document.getElementById('alerts-screen').classList.contains('active')) {
        unreadAlerts++;
        updateAlertBadge();
    }
}

function updateAlertBadge() {
    const badge = document.getElementById('nav-alert-badge');
    if (unreadAlerts > 0) {
        badge.innerText = unreadAlerts;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function addHistoryItem(val) {
    const list = document.getElementById('history-list');
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const itemHTML = `
        <div class="history-item">
            <span class="history-time">${timeStr}</span>
            <span class="history-val">${val} <span style="font-size:0.8rem; font-weight:normal; opacity:0.7">mg/dL</span></span>
        </div>
    `;

    list.insertAdjacentHTML('afterbegin', itemHTML);
    if (list.children.length > 10) list.removeChild(list.lastChild);
}

function setupChartToggles() {
    const btns = document.querySelectorAll('.toggle-btn');
    btns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            btns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderChart(e.target.dataset.range);
        });
    });
}

// 4. Glucose History Chart (Chart.js)
function renderChart(range = '24h') {
    const canvas = document.getElementById('glucoseChart');
    if (!canvas) return;

    if (glucoChartInstance) {
        glucoChartInstance.destroy();
    }

    const ctx = canvas.getContext('2d');

    // Create a beautiful gradient fill for the area under the line
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(0, 86, 210, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 86, 210, 0.0)');

    let labels, data;
    if (range === '24h') {
        labels = ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM', 'Now'];
        data = [95, 82, 115, 130, 110, 98, currentGlucose];
    } else {
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        data = [105, 112, 98, 120, 115, 108, currentGlucose];
    }

    glucoChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Glucose Level',
                data: data,
                borderColor: '#0056D2',
                backgroundColor: gradient,
                borderWidth: 3,
                pointBackgroundColor: '#FFFFFF',
                pointBorderColor: '#0056D2',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                fill: true,
                tension: 0.4 // Smooth curves
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false // Hide legend for cleaner look
                },
                tooltip: {
                    backgroundColor: '#1C2B38',
                    padding: 12,
                    titleFont: { family: 'Inter', size: 13 },
                    bodyFont: { family: 'Inter', size: 14, weight: 'bold' },
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            return context.parsed.y + ' mg/dL';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    min: 50,
                    max: 250,
                    grid: {
                        color: '#E2E8F0',
                        drawBorder: false,
                        borderDash: [5, 5]
                    },
                    ticks: {
                        font: { family: 'Inter', size: 11 },
                        color: '#64748B',
                        stepSize: 50
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false,
                    },
                    ticks: {
                        font: { family: 'Inter', size: 11 },
                        color: '#64748B'
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index',
            },
        }
    });
}

// 5. Bluetooth Simulate Pairing/Unpairing
function simulatePairing(btn) {
    const statusText = document.querySelector('.device-info .status-indicator');

    if (btn.innerText === "Unpair") {
        // Unpairing action
        btn.innerText = "Pair Band";
        btn.classList.add('pairing'); // Dim button slightly

        statusText.innerText = "Disconnected";
        statusText.style.color = "#EF4444"; // Red Critical Color
        statusText.className = "status-indicator disconnected";

        // Remove pairing class after unpairing logic finishes
        setTimeout(() => {
            btn.classList.remove('pairing');
        }, 300);

    } else {
        // Pairing action
        btn.innerText = "Pairing...";
        btn.classList.add('pairing');

        // Simulate network/bluetooth delay
        setTimeout(() => {
            btn.innerText = "Unpair";
            btn.classList.remove('pairing');

            statusText.innerText = "Connected";
            statusText.style.color = "#10B981"; // Green Success Color
            statusText.className = "status-indicator connected";

            showToast('Device connection verified ✅');
        }, 1800);
    }
}

// 6. Toast Notification System
let toastTimeout;
function showToast(message) {
    let toast = document.getElementById('toast-container');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast-container';
        toast.className = 'toast-container';
        document.querySelector('.app-container').appendChild(toast);
    }

    toast.innerText = message;

    // Reset animation
    toast.classList.remove('visible');
    void toast.offsetWidth; // trigger reflow

    toast.classList.add('visible');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('visible');
    }, 2500);
}

// 7. Sub-Screen and Modal Navigation
function openSubScreen(screenId) {
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
    }
}

function closeSubScreen(screenId) {
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.remove('active');
    }
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
}

// 8. Auth Logic
function switchAuthScreen(fromId, toId) {
    document.getElementById(fromId).classList.remove('active');
    document.getElementById(toId).classList.add('active');
}

function loginUser() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('dashboard-screen').classList.add('active');
    document.getElementById('bottom-nav').classList.remove('hidden');

    // Start standard app flow after login
    animateGlucoseValue();
    renderChart();
    showToast('Logged in successfully');
}

function signupUser() {
    const nameInput = document.getElementById('signup-name');
    const profileName = document.getElementById('profile-user-name');

    if (nameInput && nameInput.value.trim() !== '') {
        profileName.innerText = nameInput.value.trim();
    }

    document.getElementById('signup-screen').classList.remove('active');
    document.getElementById('dashboard-screen').classList.add('active');
    document.getElementById('bottom-nav').classList.remove('hidden');

    // Start standard app flow after signup
    animateGlucoseValue();
    renderChart();
    showToast('Account created successfully');
}

function logoutUser() {
    // Hide all sub-screens
    document.querySelectorAll('.sub-screen.active').forEach(scr => scr.classList.remove('active'));
    // Hide dashboard
    document.getElementById('dashboard-screen').classList.remove('active');
    // Hide nav nav
    document.getElementById('bottom-nav').classList.add('hidden');

    // Show login screen
    document.getElementById('login-screen').classList.add('active');
    showToast('Signed out successfully');
}

// 9. Interactive Settings (Radio Buttons)
function selectRadio(element, value) {
    // Reset all others in the same list
    const list = element.closest('.settings-list');
    const items = list.querySelectorAll('.radio-item');

    items.forEach(item => {
        const icon = item.querySelector('.selection-icon');
        icon.innerText = 'radio_button_unchecked';
        icon.style.color = 'var(--border-color)';
        icon.classList.remove('text-blue');
    });

    // Set active
    const activeIcon = element.querySelector('.selection-icon');
    activeIcon.innerText = 'radio_button_checked';
    activeIcon.style.color = ''; // Remove inline color to use class
    activeIcon.classList.add('text-blue');

    showToast(`Sync set to: ${value}`);
}

// 10. Dark Mode Toggle
function toggleDarkMode(checkbox) {
    if (checkbox.checked) {
        document.body.classList.add('dark-mode');
        showToast('Dark mode enabled');
    } else {
        document.body.classList.remove('dark-mode');
        showToast('Light mode enabled');
    }
}
