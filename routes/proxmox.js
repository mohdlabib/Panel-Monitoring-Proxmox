const express = require('express');
const router = express.Router();
const proxmoxService = require('../services/proxmoxService');

// Get all nodes
router.get('/nodes', async (req, res) => {
    try {
        const nodes = await proxmoxService.getNodes();
        res.json({
            success: true,
            data: nodes,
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

// Get VMs for a specific node
router.get('/vms/:node?', async (req, res) => {
    try {
        const node = req.params.node || process.env.PROXMOX_NODE || 'pve';
        const vms = await proxmoxService.getVMs(node);
        res.json({
            success: true,
            data: vms,
            node: node,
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

// Get containers for a specific node
router.get('/containers/:node?', async (req, res) => {
    try {
        const node = req.params.node || process.env.PROXMOX_NODE || 'pve';
        const containers = await proxmoxService.getContainers(node);
        res.json({
            success: true,
            data: containers,
            node: node,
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

// Get cluster status
router.get('/cluster', async (req, res) => {
    try {
        const cluster = await proxmoxService.getClusterStatus();
        res.json({
            success: true,
            data: cluster,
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

// Get comprehensive dashboard data
router.get('/dashboard', async (req, res) => {
    try {
        const [nodes, vms, containers, cluster] = await Promise.all([
            proxmoxService.getNodes(),
            proxmoxService.getVMs(),
            proxmoxService.getContainers(),
            proxmoxService.getClusterStatus()
        ]);

        res.json({
            success: true,
            data: {
                cluster,
                nodes,
                vms,
                containers,
                summary: {
                    totalVMs: vms.length,
                    runningVMs: vms.filter(vm => vm.status === 'running').length,
                    totalContainers: containers.length,
                    runningContainers: containers.filter(ct => ct.status === 'running').length,
                    totalNodes: nodes.length,
                    onlineNodes: nodes.filter(node => node.status === 'online').length
                }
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

module.exports = router;
