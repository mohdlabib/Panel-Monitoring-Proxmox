const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const weatherRoutes = require('./routes/weather');
const proxmoxRoutes = require('./routes/proxmox');
const relayRoutes = require('./routes/relay');
const mqttService = require('./services/mqttService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Serve static files (your existing frontend)
app.use(express.static('.'));

// API Routes
app.use('/api/weather', weatherRoutes);
app.use('/api/proxmox', proxmoxRoutes);
app.use('/api/relay', relayRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        services: {
            mqtt: mqttService.isConnected(),
            weather: true,
            proxmox: true
        }
    });
});

// Serve main dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Initialize MQTT service with error handling
try {
    mqttService.initialize();
    mqttService.on('error', (error) => {
        console.warn('⚠️ MQTT service error (continuing without MQTT):', error.message);
    });
} catch (error) {
    console.warn('⚠️ Failed to initialize MQTT service (continuing without MQTT):', error.message);
}

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Smart Dashboard Server running on http://localhost:${PORT}`);
    console.log(`📍 Location: Rengat, Riau`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📡 MQTT Broker: ${process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    mqttService.disconnect();
    process.exit(0);
});

module.exports = app;
