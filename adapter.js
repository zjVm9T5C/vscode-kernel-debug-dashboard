'use strict';

// Loopback-only snapshot adapter.
//
// This module does NOT speak GDB remote serial protocol and does NOT connect
// to QEMU directly. It fetches a normalized JSON snapshot from a local bridge
// over plain HTTP on a loopback address. No credentials, tokens or headers
// beyond Accept are ever sent. Any non-loopback host, bad port, bad path,
// oversized body, non-200 status or schema mismatch fails closed.

const http = require('http');
const { SCHEMA } = require('./sample-data');

const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const DEFAULT_TIMEOUT_MS = 3000;
const DEFAULT_MAX_BYTES = 262144;

function isLoopback(host) {
    return typeof host === 'string' && ALLOWED_HOSTS.has(host.trim().toLowerCase());
}

function validateSnapshot(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('snapshot must be a JSON object');
    }
    if (value.schema !== SCHEMA) {
        throw new Error('unexpected snapshot schema: ' + String(value.schema));
    }
    for (const key of ['target', 'breakpoints', 'memory', 'disassembly', 'cpu', 'registers']) {
        if (!(key in value)) {
            throw new Error('snapshot missing field: ' + key);
        }
    }
    for (const key of ['breakpoints', 'disassembly', 'cpu', 'registers']) {
        if (!Array.isArray(value[key])) {
            throw new Error('snapshot field must be an array: ' + key);
        }
    }
    // Additional system views are optional so older bridges keep working.
    for (const key of ['callStack', 'timers', 'devices', 'storage', 'network', 'console']) {
        if (key in value && !Array.isArray(value[key])) {
            throw new Error('snapshot field must be an array: ' + key);
        }
    }
    for (const key of ['process', 'pageTables', 'interrupts']) {
        if (key in value && (!value[key] || typeof value[key] !== 'object' || Array.isArray(value[key]))) {
            throw new Error('snapshot field must be an object: ' + key);
        }
    }
    if (!value.memory || !Array.isArray(value.memory.rows)) {
        throw new Error('snapshot field must contain memory.rows');
    }
    return value;
}

function fetchSnapshot(options) {
    const config = options || {};
    const host = config.host === undefined ? '127.0.0.1' : config.host;
    const port = config.port === undefined ? 1234 : Number(config.port);
    const path = config.path === undefined ? '/snapshot' : config.path;
    const timeoutMs = Number(config.timeoutMs === undefined ? DEFAULT_TIMEOUT_MS : config.timeoutMs);
    const maxBytes = Number(config.maxBytes === undefined ? DEFAULT_MAX_BYTES : config.maxBytes);

    if (!isLoopback(host)) {
        return Promise.reject(new Error('adapter host must be 127.0.0.1, localhost or ::1'));
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        return Promise.reject(new Error('adapter port must be an integer from 1 to 65535'));
    }
    if (typeof path !== 'string' || !/^\/[A-Za-z0-9/_-]*$/.test(path)) {
        return Promise.reject(new Error('adapter path must be a simple absolute path'));
    }
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || !Number.isFinite(maxBytes) || maxBytes <= 0) {
        return Promise.reject(new Error('invalid adapter timeout or size limit'));
    }

    return new Promise((resolve, reject) => {
        let settled = false;
        function fail(message) {
            if (!settled) {
                settled = true;
                reject(new Error(message));
            }
        }

        const request = http.get({
            host: host.trim().toLowerCase(),
            port,
            path,
            timeout: timeoutMs,
            headers: { Accept: 'application/json' }
        }, (response) => {
            if (response.statusCode !== 200) {
                response.resume();
                fail('adapter returned HTTP ' + response.statusCode);
                return;
            }
            const chunks = [];
            let size = 0;
            response.on('data', (chunk) => {
                size += chunk.length;
                if (size > maxBytes) {
                    response.destroy();
                    fail('adapter response exceeded size limit');
                    return;
                }
                chunks.push(chunk);
            });
            response.on('end', () => {
                if (settled) { return; }
                try {
                    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                    const validated = validateSnapshot(parsed);
                    settled = true;
                    resolve(validated);
                } catch (error) {
                    fail('invalid adapter snapshot: ' + error.message);
                }
            });
            response.on('error', (error) => fail('adapter response error: ' + error.message));
        });

        request.on('timeout', () => request.destroy(new Error('adapter timeout')));
        request.on('error', (error) => fail('adapter request error: ' + error.message));
    });
}

module.exports = {
    SCHEMA,
    ALLOWED_HOSTS: Array.from(ALLOWED_HOSTS),
    isLoopback,
    validateSnapshot,
    fetchSnapshot
};
