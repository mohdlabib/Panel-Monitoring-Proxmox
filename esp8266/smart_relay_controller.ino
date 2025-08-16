/*
 * Smart Relay Controller for ESP8266
 * Controls relays via MQTT for Smart Dashboard
 * Location: Rengat, Riau
 * 
 * Hardware:
 * - ESP8266 (NodeMCU/Wemos D1 Mini)
 * - 2-Channel Relay Module
 * - LED indicators (optional)
 * 
 * Connections:
 * - Relay 1 (Light): GPIO 12 (D6)
 * - Relay 2 (Fan): GPIO 14 (D5)
 * - Status LED: GPIO 2 (D4) - Built-in LED
 * - WiFi LED: GPIO 16 (D0) - Optional
 */

#include <ESP8266WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// WiFi Configuration
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// MQTT Configuration
const char* mqtt_server = "192.168.1.100";  // Your Node.js server IP
const int mqtt_port = 1883;
const char* mqtt_user = "";  // Leave empty if no auth
const char* mqtt_password = "";
const char* client_id = "esp8266_relay_01";

// MQTT Topics
const char* topic_light_command = "home/light/command";
const char* topic_light_status = "home/light/status";
const char* topic_fan_command = "home/fan/command";
const char* topic_fan_status = "home/fan/status";
const char* topic_relay_command = "home/relay/command";
const char* topic_relay_status = "home/relay/status";

// GPIO Pins
const int RELAY_LIGHT = 12;  // D6
const int RELAY_FAN = 14;    // D5
const int STATUS_LED = 2;    // D4 (Built-in LED)
const int WIFI_LED = 16;     // D0 (Optional)

// Relay States
bool lightState = false;
bool fanState = false;

// WiFi and MQTT clients
WiFiClient espClient;
PubSubClient client(espClient);

// Timing
unsigned long lastHeartbeat = 0;
const unsigned long heartbeatInterval = 30000; // 30 seconds

void setup() {
  Serial.begin(115200);
  Serial.println();
  Serial.println("=== Smart Relay Controller ===");
  Serial.println("Location: Rengat, Riau");
  
  // Initialize GPIO pins
  pinMode(RELAY_LIGHT, OUTPUT);
  pinMode(RELAY_FAN, OUTPUT);
  pinMode(STATUS_LED, OUTPUT);
  pinMode(WIFI_LED, OUTPUT);
  
  // Initialize relays to OFF (HIGH for active-low relays)
  digitalWrite(RELAY_LIGHT, HIGH);
  digitalWrite(RELAY_FAN, HIGH);
  digitalWrite(STATUS_LED, HIGH);  // LED OFF
  digitalWrite(WIFI_LED, HIGH);    // LED OFF
  
  // Connect to WiFi
  setupWiFi();
  
  // Setup MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(mqttCallback);
  
  Serial.println("Setup complete!");
}

void loop() {
  // Maintain MQTT connection
  if (!client.connected()) {
    reconnectMQTT();
  }
  client.loop();
  
  // Send heartbeat
  if (millis() - lastHeartbeat > heartbeatInterval) {
    sendHeartbeat();
    lastHeartbeat = millis();
  }
  
  // Blink status LED to show activity
  blinkStatusLED();
  
  delay(100);
}

void setupWiFi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to WiFi: ");
  Serial.println(ssid);
  
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    // Blink WiFi LED while connecting
    digitalWrite(WIFI_LED, !digitalRead(WIFI_LED));
  }
  
  digitalWrite(WIFI_LED, LOW); // WiFi LED ON when connected
  
  Serial.println();
  Serial.println("WiFi connected!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
  Serial.print("Signal strength: ");
  Serial.print(WiFi.RSSI());
  Serial.println(" dBm");
}

void reconnectMQTT() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    
    if (client.connect(client_id, mqtt_user, mqtt_password)) {
      Serial.println(" connected!");
      
      // Subscribe to command topics
      client.subscribe(topic_light_command);
      client.subscribe(topic_fan_command);
      client.subscribe(topic_relay_command);
      
      Serial.println("Subscribed to command topics");
      
      // Send initial status
      sendStatusUpdate();
      
    } else {
      Serial.print(" failed, rc=");
      Serial.print(client.state());
      Serial.println(" retrying in 5 seconds");
      delay(5000);
    }
  }
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  // Convert payload to string
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  Serial.print("Message received [");
  Serial.print(topic);
  Serial.print("]: ");
  Serial.println(message);
  
  // Handle light commands
  if (String(topic) == topic_light_command) {
    if (message == "ON") {
      controlLight(true);
    } else if (message == "OFF") {
      controlLight(false);
    }
  }
  
  // Handle fan commands
  else if (String(topic) == topic_fan_command) {
    if (message == "ON") {
      controlFan(true);
    } else if (message == "OFF") {
      controlFan(false);
    }
  }
  
  // Handle general relay commands (JSON format)
  else if (String(topic) == topic_relay_command) {
    handleRelayCommand(message);
  }
}

void handleRelayCommand(String jsonMessage) {
  DynamicJsonDocument doc(1024);
  DeserializationError error = deserializeJson(doc, jsonMessage);
  
  if (error) {
    Serial.print("JSON parsing failed: ");
    Serial.println(error.c_str());
    return;
  }
  
  String action = doc["action"];
  String relay = doc["relay"];
  String state = doc["state"];
  
  if (action == "status_request") {
    sendStatusUpdate();
    return;
  }
  
  if (relay == "light") {
    controlLight(state == "ON");
  } else if (relay == "fan") {
    controlFan(state == "ON");
  }
}

void controlLight(bool state) {
  lightState = state;
  digitalWrite(RELAY_LIGHT, !state); // Active-low relay
  
  Serial.print("Light: ");
  Serial.println(state ? "ON" : "OFF");
  
  // Send status update
  client.publish(topic_light_status, state ? "ON" : "OFF", true);
  sendStatusUpdate();
}

void controlFan(bool state) {
  fanState = state;
  digitalWrite(RELAY_FAN, !state); // Active-low relay
  
  Serial.print("Fan: ");
  Serial.println(state ? "ON" : "OFF");
  
  // Send status update
  client.publish(topic_fan_status, state ? "ON" : "OFF", true);
  sendStatusUpdate();
}

void sendStatusUpdate() {
  DynamicJsonDocument doc(1024);
  doc["device_id"] = client_id;
  doc["location"] = "Rengat, Riau";
  doc["light"] = lightState;
  doc["fan"] = fanState;
  doc["wifi_rssi"] = WiFi.RSSI();
  doc["uptime"] = millis();
  doc["timestamp"] = millis();
  
  String statusJson;
  serializeJson(doc, statusJson);
  
  client.publish(topic_relay_status, statusJson.c_str(), true);
  Serial.println("Status update sent");
}

void sendHeartbeat() {
  DynamicJsonDocument doc(512);
  doc["device_id"] = client_id;
  doc["status"] = "online";
  doc["wifi_rssi"] = WiFi.RSSI();
  doc["free_heap"] = ESP.getFreeHeap();
  doc["uptime"] = millis();
  
  String heartbeatJson;
  serializeJson(doc, heartbeatJson);
  
  client.publish("home/heartbeat", heartbeatJson.c_str());
}

void blinkStatusLED() {
  static unsigned long lastBlink = 0;
  static bool ledState = false;
  
  if (millis() - lastBlink > 1000) { // Blink every second
    ledState = !ledState;
    digitalWrite(STATUS_LED, ledState);
    lastBlink = millis();
  }
}
