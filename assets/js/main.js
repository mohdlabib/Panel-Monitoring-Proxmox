// Dashboard Main Script - Uses CONFIG from config.js

// Slide Management
let currentSlide = 1;
let startX = 0;
let startY = 0;
let isSwipeActive = false;

// Initialize the dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeDateTime();
    initializeWeather();
    initializeSwipeGestures();
    initializeSwitches();

    // Update time every second
    setInterval(updateDateTime, CONFIG.ui.clockUpdateInterval);

    // Update weather based on config
    setInterval(initializeWeather, CONFIG.weather.updateInterval);

    // Add loading class initially
    document.getElementById('weatherLocation').classList.add('loading');
    document.getElementById('mainTemp').classList.add('loading');

    // Initialize Proxmox monitoring
    initializeProxmoxMonitoring();

    // Update Proxmox data based on config
    setInterval(updateProxmoxData, CONFIG.proxmox.updateInterval);
});

// Date and Time Functions
function initializeDateTime() {
    updateDateTime();
}

function updateDateTime() {
    const now = new Date();

    // Format date
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    };
    const dateString = now.toLocaleDateString('en-US', options);

    // Format time with seconds
    const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });

    document.getElementById('currentDate').textContent = dateString;
    document.getElementById('currentTime').textContent = timeString;
}

// Weather Functions
async function initializeWeather() {
    try {
        // Get user's location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                position => {
                    const lat = position.coords.latitude;
                    const lon = position.coords.longitude;
                    fetchWeatherData(lat, lon);
                },
                error => {
                    ConfigHelper.log('warn', 'Geolocation error:', error);
                    // Fallback to default location from config
                    const { lat, lon } = CONFIG.weather.defaultLocation;
                    fetchWeatherData(lat, lon);
                }
            );
        } else {
            // Fallback to default location from config
            const { lat, lon } = CONFIG.weather.defaultLocation;
            fetchWeatherData(lat, lon);
        }
    } catch (error) {
        console.error('Weather initialization error:', error);
    }
}

async function fetchWeatherData(lat, lon) {
    try {
        let response;

        if (lat && lon) {
            // Use coordinates if available
            response = await fetch(`/api/weather/coordinates?lat=${lat}&lon=${lon}`);
        } else {
            // Fallback to Rengat, Riau
            response = await fetch('/api/weather/current?city=Rengat&country=ID');
        }

        if (!response.ok) {
            throw new Error('Weather API request failed');
        }

        const result = await response.json();
        if (result.success) {
            updateWeatherDisplay(result.data);
            if (result.mock) {
                console.log('Using mock weather data for Rengat');
            }
        } else {
            throw new Error(result.error || 'Weather API error');
        }
    } catch (error) {
        console.error('Weather fetch error:', error);
        displayWeatherError();
    }
}

function updateWeatherDisplay(data) {
    const location = `${data.location.city}, ${data.location.country}`;
    const temperature = data.temperature.current;
    const minTemp = data.temperature.min;
    const maxTemp = data.temperature.max;
    const description = data.weather.description;
    const weatherCode = data.weather.id;

    // Remove loading classes
    document.getElementById('weatherLocation').classList.remove('loading');
    document.getElementById('mainTemp').classList.remove('loading');

    document.getElementById('weatherLocation').textContent = location;
    document.getElementById('mainTemp').textContent = `${temperature}°C`;
    document.getElementById('minTemp').textContent = `${minTemp}°`;
    document.getElementById('maxTemp').textContent = `${maxTemp}°`;
    document.getElementById('weatherDescription').textContent =
        description.charAt(0).toUpperCase() + description.slice(1);

    // Update weather icon based on weather code
    updateWeatherIcon(weatherCode, data.weather.icon);
}

function updateWeatherIcon(weatherCode, iconCode) {
    const weatherIcon = document.getElementById('weatherIcon');
    let iconName = 'sunny-outline'; // default
    let weatherType = 'clear';

    // Map weather codes to Ionicons
    if (weatherCode >= 200 && weatherCode < 300) {
        iconName = 'thunderstorm-outline';
        weatherType = 'thunderstorm';
    } else if (weatherCode >= 300 && weatherCode < 400) {
        iconName = 'rainy-outline';
        weatherType = 'rain';
    } else if (weatherCode >= 500 && weatherCode < 600) {
        iconName = 'rainy-outline';
        weatherType = 'rain';
    } else if (weatherCode >= 600 && weatherCode < 700) {
        iconName = 'snow-outline';
        weatherType = 'snow';
    } else if (weatherCode >= 700 && weatherCode < 800) {
        iconName = 'partly-sunny-outline';
        weatherType = 'mist';
    } else if (weatherCode === 800) {
        iconName = 'sunny-outline';
        weatherType = 'clear';
    } else if (weatherCode > 800) {
        iconName = 'cloudy-outline';
        weatherType = 'clouds';
    }

    weatherIcon.innerHTML = `<ion-icon name="${iconName}"></ion-icon>`;
    weatherIcon.setAttribute('data-weather', weatherType);
}

function displayWeatherError() {
    document.getElementById('weatherLocation').textContent = 'Location unavailable';
    document.getElementById('mainTemp').textContent = '--°C';
    document.getElementById('minTemp').textContent = '--°';
    document.getElementById('maxTemp').textContent = '--°';
    document.getElementById('weatherDescription').textContent = 'Weather data unavailable';
}

// Swipe Gesture Functions
function initializeSwipeGestures() {
    const container = document.getElementById('slideContainer');
    
    // Touch events
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    // Mouse events for desktop testing
    container.addEventListener('mousedown', handleMouseStart);
    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseup', handleMouseEnd);
    
    // Indicator click events
    const indicators = document.querySelectorAll('.indicator');
    indicators.forEach(indicator => {
        indicator.addEventListener('click', function() {
            const slideNumber = parseInt(this.dataset.slide);
            goToSlide(slideNumber);
        });
    });
}

function handleTouchStart(e) {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    isSwipeActive = true;
}

function handleTouchMove(e) {
    if (!isSwipeActive) return;
    
    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = startX - currentX;
    const diffY = startY - currentY;
    
    // Check if it's a horizontal swipe (not vertical scroll)
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
        e.preventDefault();
    }
}

function handleTouchEnd(e) {
    if (!isSwipeActive) return;
    
    const endX = e.changedTouches[0].clientX;
    const diffX = startX - endX;
    
    if (Math.abs(diffX) > 50) { // Minimum swipe distance
        if (diffX > 0) {
            // Swipe left - go to next slide
            nextSlide();
        } else {
            // Swipe right - go to previous slide
            previousSlide();
        }
    }
    
    isSwipeActive = false;
}

function handleMouseStart(e) {
    startX = e.clientX;
    startY = e.clientY;
    isSwipeActive = true;
}

function handleMouseMove(e) {
    if (!isSwipeActive) return;
    
    const currentX = e.clientX;
    const diffX = startX - currentX;
    
    if (Math.abs(diffX) > 50) {
        e.preventDefault();
    }
}

function handleMouseEnd(e) {
    if (!isSwipeActive) return;
    
    const endX = e.clientX;
    const diffX = startX - endX;
    
    if (Math.abs(diffX) > 50) {
        if (diffX > 0) {
            nextSlide();
        } else {
            previousSlide();
        }
    }
    
    isSwipeActive = false;
}

function nextSlide() {
    if (currentSlide < 2) {
        goToSlide(currentSlide + 1);
    }
}

function previousSlide() {
    if (currentSlide > 1) {
        goToSlide(currentSlide - 1);
    }
}

function goToSlide(slideNumber) {
    // Remove active class from current slide and indicator
    document.querySelector('.slide.active').classList.remove('active');
    document.querySelector('.indicator.active').classList.remove('active');
    
    // Add active class to new slide and indicator
    document.getElementById(`slide${slideNumber}`).classList.add('active');
    document.querySelector(`[data-slide="${slideNumber}"]`).classList.add('active');
    
    currentSlide = slideNumber;
}

// Switch Functions with API integration
function initializeSwitches() {
    // Slide 1 switches
    const lightSwitch = document.getElementById('switchLight');
    const fanSwitch = document.getElementById('switchFan');

    if (lightSwitch) {
        lightSwitch.addEventListener('change', function() {
            handleSwitchChange('light', this.checked, this);
        });
    }

    if (fanSwitch) {
        fanSwitch.addEventListener('change', function() {
            handleSwitchChange('fan', this.checked, this);
        });
    }

    // Load initial relay states
    loadRelayStates();
}

async function handleSwitchChange(device, isOn, switchElement) {
    console.log(`${device} switched ${isOn ? 'ON' : 'OFF'}`);

    // Add visual feedback
    addSwitchFeedback(switchElement);

    try {
        // Send command to Node.js API
        const response = await fetch(`/api/relay/${device}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ state: isOn })
        });

        const result = await response.json();
        if (result.success) {
            console.log(`✅ ${device} command sent successfully:`, result.data);
        } else {
            console.error(`❌ Failed to control ${device}:`, result.error);
            // Revert switch state on error
            switchElement.checked = !isOn;
        }
    } catch (error) {
        console.error(`❌ Error controlling ${device}:`, error);
        // Revert switch state on error
        switchElement.checked = !isOn;
    }
}

async function loadRelayStates() {
    try {
        const response = await fetch('/api/relay/status');
        const result = await response.json();

        if (result.success && result.data.states) {
            const states = result.data.states;

            // Update switch states
            const lightSwitch = document.getElementById('switchLight');
            const fanSwitch = document.getElementById('switchFan');

            if (lightSwitch) lightSwitch.checked = states.light || false;
            if (fanSwitch) fanSwitch.checked = states.fan || false;

            console.log('✅ Relay states loaded:', states);
        }
    } catch (error) {
        console.error('❌ Error loading relay states:', error);
    }
}

// Proxmox Monitoring Functions
function initializeProxmoxMonitoring() {
    updateProxmoxData();
}

async function updateProxmoxData() {
    try {
        // Fetch comprehensive dashboard data from API
        const response = await fetch('/api/proxmox/dashboard');
        const result = await response.json();

        if (result.success) {
            const data = result.data;
            updateNodeStatusAPI(data.nodes[0] || {});
            updateVMStatusAPI(data.vms || []);
            updateResourceUsageAPI(data.nodes[0] || {});
            updateSummaryAPI(data.summary || {});
            console.log('✅ Proxmox data updated from API');
        } else {
            console.error('❌ Failed to fetch Proxmox data:', result.error);
            // Fallback to mock data
            updateProxmoxDataMock();
        }
    } catch (error) {
        console.error('❌ Error fetching Proxmox data:', error);
        // Fallback to mock data
        updateProxmoxDataMock();
    }
}

function updateProxmoxDataMock() {
    // Fallback to existing mock data functions
    updateNodeStatus();
    updateResourceUsage();
    updateVMStatus();
}

// API-based update functions
function updateNodeStatusAPI(nodeData) {
    const nodesList = document.getElementById('nodesList');
    const nodeStatus = document.getElementById('nodeStatus');

    if (nodeStatus) {
        const status = nodeData.status || 'unknown';
        nodeStatus.textContent = status.charAt(0).toUpperCase() + status.slice(1);
    }

    if (nodesList && nodeData.node) {
        nodesList.innerHTML = `
            <div class="node-item">
                <div class="node-info">
                    <div class="node-name">${nodeData.node}</div>
                    <div class="node-status">CPU: ${nodeData.cpu || 0}% • RAM: ${nodeData.memory?.used || 0}%</div>
                </div>
                <div class="node-indicator ${nodeData.status === 'online' ? '' : 'offline'}"></div>
            </div>
        `;
    }
}

function updateVMStatusAPI(vmsData) {
    const vmsList = document.getElementById('vmsList');
    if (!vmsList) return;

    vmsList.innerHTML = vmsData.map(vm => `
        <div class="vm-item">
            <div class="vm-info">
                <span class="vm-name">${vm.name}</span>
                <span class="vm-id">ID: ${vm.vmid}</span>
            </div>
            <div class="vm-status ${vm.status.toLowerCase()}">${vm.status}</div>
            <div class="vm-resources">
                <small>CPU: ${vm.cpu}% | RAM: ${vm.memory.used}%</small>
            </div>
        </div>
    `).join('');
}

function updateResourceUsageAPI(nodeData) {
    const cpuFill = document.getElementById('cpuUsage');
    const cpuValue = document.getElementById('cpuValue');
    const ramFill = document.getElementById('ramUsage');
    const ramValue = document.getElementById('ramValue');

    if (cpuFill && cpuValue && nodeData.cpu !== undefined) {
        cpuFill.style.width = `${nodeData.cpu}%`;
        cpuValue.textContent = `${nodeData.cpu}%`;

        // Update color based on usage
        cpuFill.className = 'resource-fill';
        if (nodeData.cpu > 80) cpuFill.classList.add('high');
        else if (nodeData.cpu > 60) cpuFill.classList.add('medium');
        else cpuFill.classList.add('low');
    }

    if (ramFill && ramValue && nodeData.memory) {
        ramFill.style.width = `${nodeData.memory.used}%`;
        ramValue.textContent = `${nodeData.memory.used}%`;

        // Update color based on usage
        ramFill.className = 'resource-fill';
        if (nodeData.memory.used > 80) ramFill.classList.add('high');
        else if (nodeData.memory.used > 60) ramFill.classList.add('medium');
        else ramFill.classList.add('low');
    }
}

function updateSummaryAPI(summaryData) {
    // Update summary counters if elements exist
    const totalVMs = document.getElementById('totalVMs');
    const runningVMs = document.getElementById('runningVMs');
    const totalCTs = document.getElementById('totalContainers');
    const runningCTs = document.getElementById('runningContainers');

    if (totalVMs) totalVMs.textContent = summaryData.totalVMs || 0;
    if (runningVMs) runningVMs.textContent = summaryData.runningVMs || 0;
    if (totalCTs) totalCTs.textContent = summaryData.totalContainers || 0;
    if (runningCTs) runningCTs.textContent = summaryData.runningContainers || 0;
}

function updateNodeStatus() {
    // Use mock data from config or real API
    const mockNodes = CONFIG.proxmox.mockData.nodes;

    const nodesList = document.getElementById('nodesList');
    const nodeStatus = document.getElementById('nodeStatus');

    if (nodesList && nodeStatus) {
        const onlineNodes = mockNodes.filter(node => node.status === 'online').length;
        nodeStatus.textContent = `${onlineNodes}/${mockNodes.length} Online`;

        nodesList.innerHTML = mockNodes.map(node => `
            <div class="node-item">
                <div class="node-info">
                    <div class="node-name">${node.name}</div>
                    <div class="node-status">CPU: ${Math.round(node.cpu * 100)}% • RAM: ${Math.round(node.memory * 100)}%</div>
                </div>
                <div class="node-indicator ${node.status === 'online' ? '' : 'offline'}"></div>
            </div>
        `).join('');
    }
}

function updateResourceUsage() {
    // Calculate average resource usage from nodes
    const nodes = CONFIG.proxmox.mockData.nodes;
    const avgCpu = Math.round(nodes.reduce((sum, node) => sum + node.cpu, 0) / nodes.length * 100);
    const avgRam = Math.round(nodes.reduce((sum, node) => sum + node.memory, 0) / nodes.length * 100);

    const cpuUsage = avgCpu;
    const ramUsage = avgRam;

    const cpuFill = document.getElementById('cpuUsage');
    const cpuValue = document.getElementById('cpuValue');
    const ramFill = document.getElementById('ramUsage');
    const ramValue = document.getElementById('ramValue');

    if (cpuFill && cpuValue) {
        cpuFill.style.width = `${cpuUsage}%`;
        cpuValue.textContent = `${cpuUsage}%`;

        // Update color based on usage
        cpuFill.className = 'resource-fill';
        if (cpuUsage > 80) cpuFill.classList.add('critical');
        else if (cpuUsage > 60) cpuFill.classList.add('high');
    }

    if (ramFill && ramValue) {
        ramFill.style.width = `${ramUsage}%`;
        ramValue.textContent = `${ramUsage}%`;

        // Update color based on usage
        ramFill.className = 'resource-fill';
        if (ramUsage > 80) ramFill.classList.add('critical');
        else if (ramUsage > 60) ramFill.classList.add('high');
    }
}

function updateVMStatus() {
    // Use mock VM data from config
    const mockVMs = CONFIG.proxmox.mockData.vms;

    const vmsList = document.getElementById('vmsList');
    const vmRunning = document.getElementById('vmRunning');
    const vmTotal = document.getElementById('vmTotal');

    if (vmsList && vmRunning && vmTotal) {
        const runningVMs = mockVMs.filter(vm => vm.status === 'running').length;
        vmRunning.textContent = runningVMs;
        vmTotal.textContent = mockVMs.length;

        vmsList.innerHTML = mockVMs.map(vm => `
            <div class="vm-item">
                <div class="vm-info">
                    <div class="vm-name">${vm.name} (${vm.vmid})</div>
                    <div class="vm-details">CPU: ${Math.round(vm.cpu * 100)}% • RAM: ${ConfigHelper.formatBytes(vm.mem)}</div>
                </div>
                <div class="vm-status ${vm.status}">
                    <span class="status-dot ${vm.status === 'running' ? '' : vm.status}"></span>
                    ${vm.status}
                </div>
            </div>
        `).join('');
    }
}

function showProxmoxError() {
    const nodeStatus = document.getElementById('nodeStatus');
    const nodesList = document.getElementById('nodesList');

    if (nodeStatus) nodeStatus.textContent = 'Connection Error';
    if (nodesList) {
        nodesList.innerHTML = '<div class="node-item"><div class="node-info"><div class="node-name">Unable to connect to Proxmox</div></div></div>';
    }
}

// Keyboard Navigation
document.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowLeft') {
        previousSlide();
    } else if (e.key === 'ArrowRight') {
        nextSlide();
    } else if (e.key >= '1' && e.key <= '2') {
        goToSlide(parseInt(e.key));
    }
});

// Add visual feedback for switch changes
function addSwitchFeedback(switchElement) {
    const switchItem = switchElement.closest('.switch-item');
    if (switchItem) {
        switchItem.style.backgroundColor = 'rgba(40, 167, 69, 0.1)';
        setTimeout(() => {
            switchItem.style.backgroundColor = '';
        }, 300);
    }
}
