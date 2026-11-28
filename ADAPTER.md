# Snapshot adapter contract

This document defines the **only** supported way to feed live-looking data into
the Kernel Debug Dashboard. The adapter is disabled by default and no bridge is
shipped with the extension.

## Endpoint

```
GET http://127.0.0.1:<port>/snapshot
Accept: application/json
```

Rules enforced by `adapter.js`:

- Host must be exactly `127.0.0.1`, `localhost` or `::1` (case-insensitive).
  Any other host, including `0.0.0.0`, `192.168.x.x` or a DNS name, is rejected
  before any socket is opened.
- Port must be an integer from 1 to 65535.
- Path must be a simple absolute path matching `/^[A-Za-z0-9/_-]*$/`.
- Only HTTP status 200 is accepted. Redirects are not followed.
- Response body must be valid JSON, at most 262144 bytes, received within
  3000 ms.
- No authorization header, token, cookie or credential of any kind is sent or
  read. Do not put one in the URL either.
- Any failure returns the sample snapshot with the error text in the dashboard
  banner. It never presents stale adapter data as live.

## Snapshot schema

Top-level object:

```json
{
  "schema": "kernel-debug-snapshot/v1",
  "generatedAt": "2026-11-24T00:00:00Z",
  "target": {
    "name": "QEMU x86_64 guest",
    "architecture": "x86_64",
    "gdbstub": "127.0.0.1:1234",
    "status": "connected",
    "kernelImage": "/path/to/bzImage",
    "symbols": "/path/to/vmlinux",
    "note": "Adapter-provided values"
  },
  "breakpoints": [
    { "address": "0xffffffff81001234", "symbol": "start_kernel+0x14",
      "condition": "none", "enabled": true, "hits": 0 }
  ],
  "memory": {
    "base": "0xffff888000100000",
    "rows": [
      { "address": "0xffff888000100000", "hex": "48 65 6c 6c 6f", "ascii": "Hello" }
    ]
  },
  "disassembly": [
    { "address": "0xffffffff81001234", "bytes": "e8 47 00 00 00",
      "mnemonic": "call", "operands": "0xffffffff81001280", "current": true }
  ],
  "cpu": [
    { "label": "Architecture", "value": "x86_64" },
    { "label": "vCPUs", "value": "4" }
  ],
  "registers": [
    { "name": "RIP", "value": "0xffffffff81001234", "note": "instruction pointer",
      "bits": "1111111111111111...", "flags": [] }
  ]
}
```

`breakpoints`, `disassembly`, `cpu`, `registers` and `memory.rows` must be
arrays. `memory` must be an object with a `rows` array. `schema` must equal
`kernel-debug-snapshot/v1`. Other fields are rendered defensively as text.

The additional system views added in 0.2.0 are **optional**: `process`,
`pageTables` and `interrupts` must be objects when present; `callStack`,
`timers`, `devices`, `storage`, `network` and `console` must be arrays when
present. A bridge that omits them still works — those panels simply render
empty. Suggested shapes:

- `process`: `{ fields: [{label, value}], threads: [{pid, comm, state, cpu, stack}] }`
- `callStack`: `[{frame, address, symbol, module}]`
- `pageTables`: `{ fields: [{label, value}], entries: [{level, index, virtual, physical, flags}], tlb: [{virtual, physical, flags}] }`
- `interrupts`: `{ fields: [{label, value}], vectors: [{vector, name, handler, type, pending}] }`
- `timers`: `[{label, value}]`
- `devices`: `[{bus, address, device, driver}]`
- `storage`: `[{device, mount, filesystem, flags}]`
- `network`: `[{interface, address, state, driver}]`
- `console`: array of log-line strings

For a register, `bits` is a 64-character string, most significant bit first. A
flag entry is `{ "name": "IF", "bit": 9, "label": "Interrupts enabled" }`, where
`bit` is the architectural bit number (0 = least significant).

## What a future bridge would do

A separate, locally-run bridge would translate GDB/MI or GDB remote serial
protocol responses from a QEMU gdbstub into the JSON above and serve it only on
loopback. That bridge is **not included**: GDB is not installed here, no
gdbstub is listening, and no kernel symbols exist. Do not add credentials or
expose the bridge beyond the local machine.

## Non-goals

- No GDB RSP client in this extension.
- No writing breakpoints, stepping or resuming a guest.
- No parsing of ELF, `vmlinux`, `System.map` or kernel images.
- No remote or cloud endpoints.
