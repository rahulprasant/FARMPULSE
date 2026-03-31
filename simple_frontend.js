#!/usr/bin/env node
/*
FARM PULSE Support Console - Simple Frontend Only
Run this to start just the React frontend on port 5179
*/

const path = require('path');
const fs = require('fs');

// Change to support-console directory
process.chdir(path.join(__dirname, 'support-console'));

console.log('=' .repeat(60));
console.log('FARM PULSE - Support Console Frontend');
console.log('=' .repeat(60));
console.log('\n[INFO] Backend must be running on http://localhost:5000');
console.log('[INFO] Starting frontend on http://localhost:5179\n');

// Check if node_modules exists
if (!fs.existsSync('node_modules')) {
    console.log('[INFO] Installing dependencies first...\n');
    const { execSync } = require('child_process');
    try {
        execSync('npm install', { stdio: 'inherit' });
    } catch (e) {
        console.error('[ERROR] Failed to install dependencies');
        process.exit(1);
    }
}

// Start Vite dev server
console.log('[INFO] Starting Vite development server...\n');

const { spawn } = require('child_process');
const server = spawn('npm', ['run', 'dev'], { stdio: 'inherit' });

server.on('error', (err) => {
    console.error('[ERROR]', err.message);
    process.exit(1);
});

server.on('close', (code) => {
    if (code !== 0) {
        console.error(`[ERROR] Server exited with code ${code}`);
    }
    process.exit(code);
});

// Handle Ctrl+C
process.on('SIGINT', () => {
    console.log('\n\n[SHUTDOWN] Frontend stopped');
    process.exit(0);
});
