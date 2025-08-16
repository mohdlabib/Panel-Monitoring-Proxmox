const express = require('express');
const router = express.Router();
const mqttService = require('../services/mqttService');

// Get current relay states
router.get('/status', (req, res) => {
    try {
        const status = mqttService.getRelayStates();
        res.json({
            success: true,
            data: status,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Control light relay
router.post('/light', (req, res) => {
    try {
        const { state } = req.body;
        
        if (typeof state !== 'boolean') {
            return res.status(400).json({
                success: false,
                error: 'State must be a boolean value',
                timestamp: new Date().toISOString()
            });
        }

        const result = mqttService.controlLight(state);
        
        res.json({
            success: true,
            data: {
                relay: 'light',
                state: state,
                command: result.command,
                topic: result.topic
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Control fan relay
router.post('/fan', (req, res) => {
    try {
        const { state } = req.body;
        
        if (typeof state !== 'boolean') {
            return res.status(400).json({
                success: false,
                error: 'State must be a boolean value',
                timestamp: new Date().toISOString()
            });
        }

        const result = mqttService.controlFan(state);
        
        res.json({
            success: true,
            data: {
                relay: 'fan',
                state: state,
                command: result.command,
                topic: result.topic
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// General relay control
router.post('/control', (req, res) => {
    try {
        const { relay, state } = req.body;
        
        if (!relay || typeof state !== 'boolean') {
            return res.status(400).json({
                success: false,
                error: 'Relay ID and state (boolean) are required',
                timestamp: new Date().toISOString()
            });
        }

        const result = mqttService.sendRelayCommand(relay, state);
        
        res.json({
            success: true,
            data: {
                relay: relay,
                state: state,
                command: result.command
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Request status update from ESP8266
router.post('/refresh', (req, res) => {
    try {
        mqttService.requestStatusUpdate();
        
        res.json({
            success: true,
            message: 'Status update requested',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;
