// Dashboard Configuration
const CONFIG = {
    // Weather API Configuration
    weather: {
        apiKey: 'c988b0869353af8901e821b5742abe00',
        apiUrl: 'https://api.openweathermap.org/data/2.5/weather',
        updateInterval: 600000, // 10 minutes
        defaultLocation: {
            lat: -0.374700,
            lon: 102.548859,
            name: 'Rengat, ID'
        }
    },
    
    // Proxmox Configuration
    proxmox: {
        // For development/demo - using mock data
        useMockData: true,
        
        // For production - configure these
        host: 'your-proxmox-server.com',
        port: 8006,
        protocol: 'https',
        
        // Authentication
        auth: {
            username: 'monitoring@pve',
            password: 'your-password',
            // Or use API token (recommended)
            tokenId: 'monitoring@pve!monitoring',
            tokenSecret: 'your-token-secret'
        },
        
        // API endpoints
        endpoints: {
            ticket: '/api2/json/access/ticket',
            nodes: '/api2/json/nodes',
            vms: '/api2/json/cluster/resources?type=vm',
            storage: '/api2/json/nodes/{node}/storage'
        },
        
        // Update intervals
        updateInterval: 15000, // 15 seconds
        
        // Mock data for development
        mockData: {
            nodes: [
                { 
                    name: 'pve-node1', 
                    status: 'online', 
                    uptime: '15d 4h 23m',
                    cpu: 0.35,
                    memory: 0.45,
                    maxmem: 16 * 1024 * 1024 * 1024 // 16GB
                },
                { 
                    name: 'pve-node2', 
                    status: 'online', 
                    uptime: '12d 8h 45m',
                    cpu: 0.28,
                    memory: 0.38,
                    maxmem: 32 * 1024 * 1024 * 1024 // 32GB
                }
            ],
            vms: [
                { 
                    vmid: 100, 
                    name: 'web-server', 
                    status: 'running', 
                    cpu: 0.15,
                    mem: 4 * 1024 * 1024 * 1024, // 4GB
                    maxmem: 8 * 1024 * 1024 * 1024 // 8GB max
                },
                { 
                    vmid: 101, 
                    name: 'database', 
                    status: 'running', 
                    cpu: 0.45,
                    mem: 6 * 1024 * 1024 * 1024, // 6GB
                    maxmem: 16 * 1024 * 1024 * 1024 // 16GB max
                },
                { 
                    vmid: 102, 
                    name: 'backup-vm', 
                    status: 'stopped', 
                    cpu: 0,
                    mem: 0,
                    maxmem: 4 * 1024 * 1024 * 1024 // 4GB max
                },
                { 
                    vmid: 103, 
                    name: 'test-env', 
                    status: 'running', 
                    cpu: 0.08,
                    mem: 2 * 1024 * 1024 * 1024, // 2GB
                    maxmem: 4 * 1024 * 1024 * 1024 // 4GB max
                },
                { 
                    vmid: 104, 
                    name: 'monitoring', 
                    status: 'paused', 
                    cpu: 0,
                    mem: 1 * 1024 * 1024 * 1024, // 1GB
                    maxmem: 2 * 1024 * 1024 * 1024 // 2GB max
                }
            ]
        }
    },
    
    // UI Configuration
    ui: {
        // Animation settings
        slideTransitionDuration: 400,
        slideTransitionEasing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        
        // Update intervals
        clockUpdateInterval: 1000, // 1 second
        
        // Swipe sensitivity
        swipeThreshold: 50, // pixels
        
        // Colors
        colors: {
            primary: '#667eea',
            secondary: '#764ba2',
            success: '#28a745',
            warning: '#ffc107',
            danger: '#dc3545',
            info: '#17a2b8'
        },
        
        // Mobile optimization
        mobile: {
            forcePortraitWarning: true,
            optimizeForLandscape: true,
            preventZoom: true
        }
    },
    
    // Device Controls Configuration
    devices: {
        // Enable/disable device controls
        enabled: true,
        
        // Mock mode for development
        useMockControls: true,
        
        // API endpoints for real device control
        endpoints: {
            light: '/api/devices/light',
            fan: '/api/devices/fan'
        },
        
        // Default states
        defaultStates: {
            light: true,
            fan: true
        }
    },
    
    // Debug Configuration
    debug: {
        enabled: false, // Set to true for development
        logLevel: 'info', // 'debug', 'info', 'warn', 'error'
        showMockDataWarning: true
    }
};

// Helper functions
const ConfigHelper = {
    // Get full Proxmox API URL
    getProxmoxUrl: (endpoint) => {
        const { protocol, host, port } = CONFIG.proxmox;
        return `${protocol}://${host}:${port}${endpoint}`;
    },
    
    // Check if running in development mode
    isDevelopment: () => {
        return CONFIG.proxmox.useMockData || CONFIG.debug.enabled;
    },
    
    // Get weather API URL with parameters
    getWeatherUrl: (lat, lon) => {
        const { apiUrl, apiKey } = CONFIG.weather;
        return `${apiUrl}?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    },
    
    // Format bytes to human readable
    formatBytes: (bytes, decimals = 2) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    },
    
    // Format uptime
    formatUptime: (seconds) => {
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        
        if (days > 0) {
            return `${days}d ${hours}h ${minutes}m`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}m`;
        } else {
            return `${minutes}m`;
        }
    },
    
    // Log with level checking
    log: (level, message, data = null) => {
        if (!CONFIG.debug.enabled) return;
        
        const levels = ['debug', 'info', 'warn', 'error'];
        const currentLevelIndex = levels.indexOf(CONFIG.debug.logLevel);
        const messageLevelIndex = levels.indexOf(level);
        
        if (messageLevelIndex >= currentLevelIndex) {
            const timestamp = new Date().toISOString();
            console[level](`[${timestamp}] ${message}`, data || '');
        }
    }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, ConfigHelper };
}
