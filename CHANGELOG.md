# Change Log

## 0.2.0

- Added `onStartupFinished`, a manual `kernelDebugView.reloadWindow` command and
  a `$(sync) Reload Kernel` status-bar button. Startup activation adds no host
  reads and no adapter calls; reload is an explicit owner action.
- Added nine missing system views to the same all-in-one window: PROCESS /
  TASK (with run queue), CALL STACK, PAGE TABLES / MMU (translation entries and
  TLB), INTERRUPTS / IDT (selected vectors), TIMERS / CLOCK, DEVICES / VIRTIO,
  STORAGE / MOUNTS, NETWORK and SERIAL CONSOLE.
- Snapshot schema gained the optional `process`, `callStack`, `pageTables`,
  `interrupts`, `timers`, `devices`, `storage`, `network` and `console` fields;
  bridges that omit them keep working.
- All added values remain synthetic and are shown under the same amber
  `SAMPLE DATA` banner.

## 0.1.0

- Initial release: one Webview panel with KERNEL DEBUG (QEMU), BREAKPOINTS,
  MEMORY, DISASSEMBLY, CPU / SYSTEM, REGISTERS and a 64-bit CIRCUIT VIEW.
- Deterministic sample snapshot, clearly labelled `SAMPLE DATA`, so the dashboard
  is usable without a debug target.
- Optional loopback-only snapshot adapter, disabled by default, with schema
  validation, timeouts, a size cap and fail-closed error handling.
- Strict webview CSP with per-load nonces; no remote assets, credentials,
  dependencies or background processes.
