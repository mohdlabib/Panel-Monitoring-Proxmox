const axios = require('axios');
const https = require('https');

class ProxmoxService {
    constructor() {
        this.isConnected = false;
        this.ticket = null;
        this.csrfToken = null;
        this.lastData = null;
        this.config = {
            host: process.env.PROXMOX_HOST,
            port: process.env.PROXMOX_PORT || 8006,
            username: process.env.PROXMOX_USER || 'root@pam',
            password: process.env.PROXMOX_PASSWORD,
            realm: 'pam'
        };

        // Create axios instance with SSL verification disabled for self-signed certs
        this.axiosInstance = axios.create({
            baseURL: `https://${this.config.host}:${this.config.port}/api2/json`,
            httpsAgent: new https.Agent({
                rejectUnauthorized: false
            }),
            timeout: 10000
        });
    }

    async initialize() {
        try {
            await this.authenticate();
            this.isConnected = true;
            console.log('✅ Connected to Proxmox VE');
            return true;
        } catch (error) {
            console.error('❌ Failed to connect to Proxmox:', error.message);
            this.isConnected = false;
            return false;
        }
    }

    async authenticate() {
        try {
            const response = await this.axiosInstance.post('/access/ticket', {
                username: this.config.username,
                password: this.config.password,
                realm: this.config.realm
            });

            if (response.data && response.data.data) {
                this.ticket = response.data.data.ticket;
                this.csrfToken = response.data.data.CSRFPreventionToken;

                // Set default headers for authenticated requests
                this.axiosInstance.defaults.headers.common['Cookie'] = `PVEAuthCookie=${this.ticket}`;
                this.axiosInstance.defaults.headers.common['CSRFPreventionToken'] = this.csrfToken;

                return true;
            }
            throw new Error('Invalid authentication response');
        } catch (error) {
            throw new Error(`Authentication failed: ${error.message}`);
        }
    }

    async getNodes() {
        try {
            if (!this.isConnected) {
                await this.initialize();
            }

            const response = await this.axiosInstance.get('/nodes');
            const nodes = response.data.data;

            return nodes.map(node => ({
                node: node.node,
                status: node.status,
                uptime: node.uptime,
                cpu: Math.round((node.cpu || 0) * 100),
                memory: {
                    used: Math.round(((node.mem || 0) / (node.maxmem || 1)) * 100),
                    total: this.formatBytes(node.maxmem || 0),
                    free: this.formatBytes((node.maxmem || 0) - (node.mem || 0))
                },
                disk: {
                    used: Math.round(((node.disk || 0) / (node.maxdisk || 1)) * 100),
                    total: this.formatBytes(node.maxdisk || 0),
                    free: this.formatBytes((node.maxdisk || 0) - (node.disk || 0))
                },
                load: node.loadavg ? node.loadavg[0] : 0
            }));
        } catch (error) {
            console.error('Error fetching nodes:', error.message);
            return this.getMockNodes();
        }
    }

    async getVMs(node = process.env.PROXMOX_NODE || 'pve') {
        try {
            if (!this.isConnected) {
                await this.initialize();
            }

            const response = await this.axiosInstance.get(`/nodes/${node}/qemu`);
            const vms = response.data.data;

            return vms.map(vm => ({
                vmid: vm.vmid,
                name: vm.name,
                status: vm.status,
                cpu: Math.round((vm.cpu || 0) * 100),
                memory: {
                    used: vm.mem ? Math.round((vm.mem / vm.maxmem) * 100) : 0,
                    total: vm.maxmem ? this.formatBytes(vm.maxmem) : '0 B'
                },
                uptime: vm.uptime || 0,
                disk: vm.disk ? this.formatBytes(vm.disk) : '0 B'
            }));
        } catch (error) {
            console.error('Error fetching VMs:', error.message);
            return this.getMockVMs();
        }
    }

    async getContainers(node = process.env.PROXMOX_NODE || 'pve') {
        try {
            if (!this.isConnected) {
                await this.initialize();
            }

            const response = await this.axiosInstance.get(`/nodes/${node}/lxc`);
            const containers = response.data.data;

            return containers.map(ct => ({
                vmid: ct.vmid,
                name: ct.name,
                status: ct.status,
                cpu: Math.round((ct.cpu || 0) * 100),
                memory: {
                    used: ct.mem ? Math.round((ct.mem / ct.maxmem) * 100) : 0,
                    total: ct.maxmem ? this.formatBytes(ct.maxmem) : '0 B'
                },
                uptime: ct.uptime || 0,
                disk: ct.disk ? this.formatBytes(ct.disk) : '0 B'
            }));
        } catch (error) {
            console.error('Error fetching containers:', error.message);
            return this.getMockContainers();
        }
    }

    async getClusterStatus() {
        try {
            if (!this.isConnected) {
                await this.initialize();
            }

            const response = await this.axiosInstance.get('/cluster/status');
            const status = response.data.data;

            return {
                name: status.find(s => s.type === 'cluster')?.name || 'Standalone',
                nodes: status.filter(s => s.type === 'node').length,
                quorate: status.find(s => s.type === 'cluster')?.quorate || 1
            };
        } catch (error) {
            console.error('Error fetching cluster status:', error.message);
            return { name: 'Standalone', nodes: 1, quorate: 1 };
        }
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Mock data for development/fallback
    getMockNodes() {
        return [{
            node: 'pve',
            status: 'online',
            uptime: 86400,
            cpu: 25,
            memory: { used: 60, total: '8.00 GB', free: '3.20 GB' },
            disk: { used: 45, total: '100 GB', free: '55 GB' },
            load: 0.8
        }];
    }

    getMockVMs() {
        return [
            { vmid: 100, name: 'Web-Server', status: 'running', cpu: 15, memory: { used: 70, total: '2.00 GB' }, uptime: 3600, disk: '20 GB' },
            { vmid: 101, name: 'Database', status: 'running', cpu: 30, memory: { used: 85, total: '4.00 GB' }, uptime: 7200, disk: '50 GB' },
            { vmid: 102, name: 'Backup-VM', status: 'stopped', cpu: 0, memory: { used: 0, total: '1.00 GB' }, uptime: 0, disk: '10 GB' }
        ];
    }

    getMockContainers() {
        return [
            { vmid: 200, name: 'Docker-Host', status: 'running', cpu: 20, memory: { used: 50, total: '1.00 GB' }, uptime: 1800, disk: '15 GB' }
        ];
    }
}

module.exports = new ProxmoxService();
