# ESP8266 Smart Relay Controller

Arduino code untuk ESP8266 yang mengontrol relay melalui MQTT untuk Smart Dashboard di Rengat, Riau.

## Hardware Requirements

### ESP8266 Board
- NodeMCU v1.0 (ESP-12E)
- Wemos D1 Mini
- Atau ESP8266 development board lainnya

### Relay Module
- 2-Channel Relay Module (5V atau 3.3V)
- Active-Low relay (umum digunakan)

### Optional Components
- LED indicators
- Resistors (220Ω untuk LED)
- Breadboard atau PCB
- Jumper wires

## Pin Connections

```
ESP8266 Pin  | Component        | Description
-------------|------------------|------------------
GPIO 12 (D6) | Relay 1 IN1      | Light Control
GPIO 14 (D5) | Relay 2 IN2      | Fan Control
GPIO 2 (D4)  | Status LED       | Built-in LED
GPIO 16 (D0) | WiFi LED         | Optional indicator
VCC          | Relay VCC        | 5V or 3.3V
GND          | Relay GND        | Ground
```

## Software Setup

### 1. Install Arduino IDE
- Download dari https://www.arduino.cc/en/software
- Install ESP8266 board package:
  - File → Preferences
  - Additional Board Manager URLs: `http://arduino.esp8266.com/stable/package_esp8266com_index.json`
  - Tools → Board → Boards Manager → Search "ESP8266" → Install

### 2. Install Required Libraries
Buka Arduino IDE → Tools → Manage Libraries, install:
- **PubSubClient** by Nick O'Leary (untuk MQTT)
- **ArduinoJson** by Benoit Blanchon (untuk JSON parsing)

### 3. Configure WiFi & MQTT
Edit file `smart_relay_controller.ino`:

```cpp
// WiFi Configuration
const char* ssid = "NAMA_WIFI_ANDA";
const char* password = "PASSWORD_WIFI_ANDA";

// MQTT Configuration  
const char* mqtt_server = "192.168.1.100";  // IP server Node.js Anda
```

### 4. Upload Code
1. Connect ESP8266 ke komputer via USB
2. Select Board: Tools → Board → NodeMCU 1.0 (ESP-12E Module)
3. Select Port: Tools → Port → (pilih port yang sesuai)
4. Click Upload

## MQTT Topics

### Command Topics (ESP8266 Subscribe)
- `home/light/command` - Control light (ON/OFF)
- `home/fan/command` - Control fan (ON/OFF)  
- `home/relay/command` - JSON commands

### Status Topics (ESP8266 Publish)
- `home/light/status` - Light status
- `home/fan/status` - Fan status
- `home/relay/status` - Complete status JSON
- `home/heartbeat` - Device heartbeat

### JSON Command Format
```json
{
  "action": "control",
  "relay": "light",
  "state": "ON"
}
```

### Status Response Format
```json
{
  "device_id": "esp8266_relay_01",
  "location": "Rengat, Riau",
  "light": true,
  "fan": false,
  "wifi_rssi": -45,
  "uptime": 123456,
  "timestamp": 123456789
}
```

## Testing

### 1. Serial Monitor
- Open Serial Monitor (115200 baud)
- Check WiFi connection dan MQTT status
- Monitor command execution

### 2. MQTT Client Testing
Gunakan MQTT client seperti MQTT Explorer atau mosquitto:

```bash
# Test light control
mosquitto_pub -h 192.168.1.100 -t home/light/command -m "ON"
mosquitto_pub -h 192.168.1.100 -t home/light/command -m "OFF"

# Test fan control  
mosquitto_pub -h 192.168.1.100 -t home/fan/command -m "ON"
mosquitto_pub -h 192.168.1.100 -t home/fan/command -m "OFF"

# Request status
mosquitto_pub -h 192.168.1.100 -t home/relay/command -m '{"action":"status_request"}'

# Subscribe to status
mosquitto_sub -h 192.168.1.100 -t home/relay/status
```

## Troubleshooting

### WiFi Connection Issues
- Pastikan SSID dan password benar
- Check signal strength (RSSI > -70 dBm)
- Restart ESP8266 jika perlu

### MQTT Connection Issues  
- Pastikan MQTT broker running di Node.js server
- Check IP address server
- Verify firewall settings

### Relay Not Working
- Check wiring connections
- Verify relay module voltage (5V vs 3.3V)
- Test relay dengan manual control

### Power Issues
- Gunakan power supply yang cukup (min 1A)
- Avoid powering relay dari ESP8266 pin
- Consider external 5V supply untuk relay

## LED Indicators

- **Status LED (D4)**: Blinks setiap detik saat normal operation
- **WiFi LED (D0)**: ON saat WiFi connected, blinks saat connecting

## Safety Notes

⚠️ **PERINGATAN KESELAMATAN**
- Jangan hubungkan beban AC langsung ke relay tanpa isolasi
- Gunakan optocoupler untuk isolasi
- Pastikan grounding yang baik
- Test dengan beban kecil dulu (LED, buzzer)
- Untuk beban besar, gunakan kontaktor tambahan

## Integration dengan Dashboard

ESP8266 ini terintegrasi dengan Smart Dashboard Node.js:
1. Dashboard mengirim command via MQTT
2. ESP8266 mengeksekusi dan mengirim status
3. Dashboard menampilkan status real-time
4. Heartbeat monitoring untuk device health

## Customization

### Menambah Relay
1. Define pin baru di code
2. Tambah topic MQTT baru  
3. Update callback function
4. Modify status JSON

### Sensor Integration
- Tambah sensor suhu/kelembaban
- Publish data ke topic terpisah
- Integrate dengan dashboard monitoring

### OTA Updates
- Tambah ArduinoOTA library
- Enable wireless code updates
- Useful untuk deployment di lapangan
