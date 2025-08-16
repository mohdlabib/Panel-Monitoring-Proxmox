const mqtt = require('mqtt');
const EventEmitter = require('events');

class MQTTService extends EventEmitter {
    constructor() {
        super();
        this.client = null;
        this.connected = false;
        this.relayStates = {
            light: false,
            fan: false
        };
        
        this.topics = {
            relayCommand: process.env.MQTT_TOPIC_RELAY_COMMAND || 'home/relay/command',
            relayStatus: process.env.MQTT_TOPIC_RELAY_STATUS || 'home/relay/status',
            light: process.env.MQTT_TOPIC_LIGHT || 'home/light',
            fan: process.env.MQTT_TOPIC_FAN || 'home/fan'
        };
    }

    initialize() {
        try {
            const brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
            const options = {
                clientId: process.env.MQTT_CLIENT_ID || 'smart_dashboard',
                username: process.env.MQTT_USERNAME || undefined,
                password: process.env.MQTT_PASSWORD || undefined,
                reconnectPeriod: 5000,
                connectTimeout: 5000,
                keepalive: 60
            };

            console.log(`🔌 Attempting to connect to MQTT broker: ${brokerUrl}`);

            this.client = mqtt.connect(brokerUrl, options);

            this.client.on('connect', () => {
                console.log('✅ Connected to MQTT broker');
                this.connected = true;
                this.subscribeToTopics();
                this.emit('connected');
            });

            this.client.on('error', (error) => {
                console.warn('⚠️ MQTT connection error (continuing without MQTT):', error.message);
                this.connected = false;
                this.emit('error', error);
                // Don't crash the server, just continue without MQTT
            });

            this.client.on('offline', () => {
                console.log('📡 MQTT client offline');
                this.connected = false;
                this.emit('offline');
            });

            this.client.on('reconnect', () => {
                console.log('🔄 Reconnecting to MQTT broker...');
            });

            this.client.on('message', (topic, message) => {
                this.handleMessage(topic, message);
            });

            // Set timeout to prevent hanging
            setTimeout(() => {
                if (!this.connected) {
                    console.warn('⚠️ MQTT connection timeout - continuing without MQTT broker');
                    if (this.client) {
                        this.client.end(true);
                    }
                }
            }, 10000);

        } catch (error) {
            console.warn('⚠️ MQTT initialization failed (continuing without MQTT):', error.message);
            this.connected = false;
        }
    }

    subscribeToTopics() {
        const topics = [
            this.topics.relayStatus,
            this.topics.light + '/status',
            this.topics.fan + '/status'
        ];

        topics.forEach(topic => {
            this.client.subscribe(topic, (err) => {
                if (err) {
                    console.error(`❌ Failed to subscribe to ${topic}:`, err.message);
                } else {
                    console.log(`📡 Subscribed to topic: ${topic}`);
                }
            });
        });
    }

    handleMessage(topic, message) {
        try {
            const payload = message.toString();
            console.log(`📨 Received message on ${topic}: ${payload}`);

            if (topic === this.topics.relayStatus) {
                const status = JSON.parse(payload);
                this.relayStates = { ...this.relayStates, ...status };
                this.emit('relayStatusUpdate', this.relayStates);
            } else if (topic === this.topics.light + '/status') {
                this.relayStates.light = payload === 'ON';
                this.emit('lightStatusUpdate', this.relayStates.light);
            } else if (topic === this.topics.fan + '/status') {
                this.relayStates.fan = payload === 'ON';
                this.emit('fanStatusUpdate', this.relayStates.fan);
            }
        } catch (error) {
            console.error('Error parsing MQTT message:', error.message);
        }
    }

    // Control light relay
    controlLight(state) {
        if (!this.connected) {
            console.warn('⚠️ MQTT not connected - simulating light control');
            this.relayStates.light = state;
            return { success: false, error: 'MQTT client not connected', simulated: true };
        }

        const command = state ? 'ON' : 'OFF';
        const topic = this.topics.light + '/command';

        this.client.publish(topic, command, { qos: 1 }, (err) => {
            if (err) {
                console.error(`❌ Failed to publish light command: ${err.message}`);
            } else {
                console.log(`💡 Light command sent: ${command}`);
                // Optimistically update state
                this.relayStates.light = state;
            }
        });

        return { success: true, command, topic };
    }

    // Control fan relay
    controlFan(state) {
        if (!this.connected) {
            console.warn('⚠️ MQTT not connected - simulating fan control');
            this.relayStates.fan = state;
            return { success: false, error: 'MQTT client not connected', simulated: true };
        }

        const command = state ? 'ON' : 'OFF';
        const topic = this.topics.fan + '/command';

        this.client.publish(topic, command, { qos: 1 }, (err) => {
            if (err) {
                console.error(`❌ Failed to publish fan command: ${err.message}`);
            } else {
                console.log(`🌀 Fan command sent: ${command}`);
                // Optimistically update state
                this.relayStates.fan = state;
            }
        });

        return { success: true, command, topic };
    }

    // Send general relay command
    sendRelayCommand(relayId, state) {
        if (!this.connected) {
            console.warn('⚠️ MQTT not connected - simulating relay command');
            return { success: false, error: 'MQTT client not connected', simulated: true };
        }

        const command = {
            relay: relayId,
            state: state ? 'ON' : 'OFF',
            timestamp: new Date().toISOString()
        };

        this.client.publish(this.topics.relayCommand, JSON.stringify(command), { qos: 1 }, (err) => {
            if (err) {
                console.error(`❌ Failed to publish relay command: ${err.message}`);
            } else {
                console.log(`🔌 Relay command sent:`, command);
            }
        });

        return { success: true, command };
    }

    // Get current relay states
    getRelayStates() {
        return {
            connected: this.connected,
            states: this.relayStates,
            timestamp: new Date().toISOString()
        };
    }

    // Request status update from ESP8266
    requestStatusUpdate() {
        if (!this.connected) {
            console.warn('⚠️ MQTT not connected - cannot request status update');
            return { success: false, error: 'MQTT client not connected' };
        }

        const command = {
            action: 'status_request',
            timestamp: new Date().toISOString()
        };

        this.client.publish(this.topics.relayCommand, JSON.stringify(command), { qos: 1 });
        console.log('📡 Status update requested from ESP8266');
        return { success: true };
    }

    isConnected() {
        return this.connected;
    }

    disconnect() {
        if (this.client) {
            console.log('🔌 Disconnecting from MQTT broker...');
            this.client.end();
            this.connected = false;
        }
    }
}

module.exports = new MQTTService();
