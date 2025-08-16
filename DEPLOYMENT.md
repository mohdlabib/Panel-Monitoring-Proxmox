# Deployment Guide - Smart Dashboard Rengat

Panduan lengkap untuk deploy Smart Dashboard di server production atau development.

## 🚀 Quick Deployment

### 1. Development Mode (Local)

```bash
# Clone dan setup
git clone <repository-url>
cd PanelMonitoring
npm install

# Copy dan edit environment
copy .env.example .env
notepad .env

# Start development server
npm run dev
```

Dashboard akan tersedia di: http://localhost:3000

### 2. Production Mode

```bash
# Install dependencies
npm install --production

# Set environment
set NODE_ENV=production

# Start server
npm start
```

## 🔧 Environment Configuration

### Required Environment Variables

Edit file `.env`:

```env
# Server Configuration
NODE_ENV=production
PORT=3000

# Location Settings (Rengat, Riau)
WEATHER_DEFAULT_CITY=Rengat
WEATHER_DEFAULT_COUNTRY=ID
WEATHER_DEFAULT_LAT=-0.374700
WEATHER_DEFAULT_LON=102.548859

# Weather API (OpenWeatherMap)
WEATHER_API_KEY=c988b0869353af8901e821b5742abe00

# Proxmox Configuration (Optional)
PROXMOX_HOST=192.168.1.100
PROXMOX_USER=root@pam
PROXMOX_PASSWORD=your_password
PROXMOX_PORT=8006
PROXMOX_NODE=pve

# MQTT Configuration (Optional)
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_CLIENT_ID=smart_dashboard
MQTT_USERNAME=
MQTT_PASSWORD=

# MQTT Topics
MQTT_TOPIC_RELAY_COMMAND=home/relay/command
MQTT_TOPIC_RELAY_STATUS=home/relay/status
MQTT_TOPIC_LIGHT=home/light
MQTT_TOPIC_FAN=home/fan
```

### Optional Services

Dashboard akan berfungsi dengan atau tanpa:
- ✅ **Proxmox Server** - Fallback ke mock data
- ✅ **MQTT Broker** - Fallback ke simulation mode
- ✅ **Internet Connection** - Fallback ke mock weather data

## 🖥️ Server Deployment

### Windows Server

1. **Install Node.js 16+**
2. **Setup aplikasi**:
   ```cmd
   cd C:\inetpub\wwwroot\dashboard
   npm install --production
   copy .env.example .env
   notepad .env
   ```

3. **Install PM2 untuk production**:
   ```cmd
   npm install -g pm2
   pm2 start server.js --name "smart-dashboard"
   pm2 startup
   pm2 save
   ```

4. **Setup IIS Reverse Proxy** (Optional):
   - Install URL Rewrite module
   - Configure reverse proxy ke localhost:3000

### Linux Server (Ubuntu/Debian)

1. **Install Node.js**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

2. **Setup aplikasi**:
   ```bash
   cd /var/www/dashboard
   npm install --production
   cp .env.example .env
   nano .env
   ```

3. **Setup systemd service**:
   ```bash
   sudo nano /etc/systemd/system/smart-dashboard.service
   ```

   ```ini
   [Unit]
   Description=Smart Dashboard
   After=network.target

   [Service]
   Type=simple
   User=www-data
   WorkingDirectory=/var/www/dashboard
   ExecStart=/usr/bin/node server.js
   Restart=always
   RestartSec=10
   Environment=NODE_ENV=production

   [Install]
   WantedBy=multi-user.target
   ```

   ```bash
   sudo systemctl enable smart-dashboard
   sudo systemctl start smart-dashboard
   ```

4. **Setup Nginx reverse proxy**:
   ```nginx
   server {
       listen 80;
       server_name dashboard.rengat.local;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 🔌 MQTT Broker Setup

### Install Mosquitto (Optional)

**Windows:**
```cmd
# Download dari https://mosquitto.org/download/
# Install dan start service
net start mosquitto
```

**Linux:**
```bash
sudo apt-get install mosquitto mosquitto-clients
sudo systemctl enable mosquitto
sudo systemctl start mosquitto

# Test MQTT
mosquitto_pub -h localhost -t test -m "Hello World"
mosquitto_sub -h localhost -t test
```

### MQTT Configuration

Edit `/etc/mosquitto/mosquitto.conf`:
```conf
listener 1883
allow_anonymous true
log_type all
log_dest file /var/log/mosquitto/mosquitto.log
```

## 🖥️ Proxmox Integration

### Enable Proxmox API

1. **Login ke Proxmox Web Interface**
2. **Datacenter → Permissions → Users**
3. **Add user untuk API access**
4. **Set permissions untuk monitoring**

### API User Setup

```bash
# Create API user
pveum user add dashboard@pve
pveum passwd dashboard@pve

# Set permissions
pveum aclmod / -user dashboard@pve -role PVEAuditor
```

Update `.env`:
```env
PROXMOX_HOST=your-proxmox-server.local
PROXMOX_USER=dashboard@pve
PROXMOX_PASSWORD=your-password
```

## 📱 Mobile Access

### Local Network Access

1. **Find server IP**: `ipconfig` (Windows) atau `ip addr` (Linux)
2. **Access dari mobile**: `http://192.168.1.100:3000`
3. **Add to home screen** untuk app-like experience

### External Access (Optional)

1. **Setup port forwarding** di router: Port 3000 → Server IP
2. **Use dynamic DNS** service (DuckDNS, No-IP)
3. **Setup SSL certificate** dengan Let's Encrypt

## 🔍 Monitoring & Logs

### Check Service Status

```bash
# PM2 (Windows/Linux)
pm2 status
pm2 logs smart-dashboard

# Systemd (Linux)
sudo systemctl status smart-dashboard
sudo journalctl -u smart-dashboard -f

# Manual check
curl http://localhost:3000/health
```

### Log Files

- **Application logs**: Console output
- **MQTT logs**: `/var/log/mosquitto/mosquitto.log`
- **Nginx logs**: `/var/log/nginx/access.log`

## 🚨 Troubleshooting

### Common Issues

**Port 3000 already in use:**
```bash
# Find process using port
netstat -ano | findstr :3000  # Windows
lsof -i :3000                 # Linux

# Kill process or change PORT in .env
```

**MQTT connection failed:**
- Check if mosquitto service running
- Verify firewall settings
- Test with MQTT client tools

**Proxmox API errors:**
- Verify credentials in .env
- Check network connectivity
- Ensure API user has proper permissions

**Weather API not working:**
- Verify API key in .env
- Check internet connection
- API will fallback to mock data

### Performance Optimization

1. **Enable gzip compression**
2. **Setup CDN for static assets**
3. **Use PM2 cluster mode**:
   ```bash
   pm2 start server.js -i max --name "smart-dashboard"
   ```

## 🔐 Security Considerations

1. **Change default passwords**
2. **Use HTTPS in production**
3. **Restrict API access**
4. **Regular security updates**
5. **Firewall configuration**

---

**Dashboard siap untuk production deployment di Rengat, Riau!** 🇮🇩
