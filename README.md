# Kernel Debug Dashboard (QEMU)

A standalone VS Code extension that opens **one window containing every kernel
debug and system view**: KERNEL DEBUG (QEMU), BREAKPOINTS, MEMORY, DISASSEMBLY,
CPU / SYSTEM, REGISTERS, a bit-level CIRCUIT VIEW, plus process, call stack,
MMU, interrupts, timers, devices, storage, network and serial console panels.

It ships with a deterministic, clearly-labelled **SAMPLE DATA** snapshot so the
whole dashboard is usable immediately. An optional, disabled-by-default adapter
can read a normalized JSON snapshot from a **loopback-only** local bridge later.

## Read this first: what it is not

This is a **dashboard, not a debugger**. Be precise about the boundaries:

- It does **not** speak GDB remote serial protocol and does **not** attach to
  QEMU. No `gdb` is installed on this host, no gdbstub port is listening, and no
  kernel image or `vmlinux` symbol file is present.
- Breakpoint rows are **display-only**. Ticking one does not set a breakpoint
  in a guest.
- It does not read `/proc`, guest memory, CPU state, PCI config space, page
  tables or a serial device. Every default value is synthetic and the banner
  says `SAMPLE DATA` in amber.
- No debugger, language server, driver, kernel module or background daemon is
  installed or started by this extension.

If you later want live data, you must supply a local bridge that produces the
snapshot described in [ADAPTER.md](ADAPTER.md). Until then, treat the numbers as
a visual demonstration of the layout.

## The sixteen views

### Core debug views (v0.1.0)

| View | Contents |
| --- | --- |
| KERNEL DEBUG (QEMU) | Target, architecture, gdbstub address, connection state, kernel image, symbols, generation time |
| BREAKPOINTS | Address, symbol, condition, enabled state, hit count (read-only) |
| MEMORY | Address, hex bytes and ASCII columns |
| DISASSEMBLY | Address, bytes, mnemonic and operands, with the current instruction highlighted |
| CPU / SYSTEM | Architecture, vCPU count, paging, interrupt state, image and symbol status |
| REGISTERS | Numeric table of x86_64 general-purpose, instruction and control registers |
| CIRCUIT VIEW | Each register drawn as a 64-bit grid with grouped bits and labelled flags |

### Added system views (v0.2.0)

| View | Contents |
| --- | --- |
| PROCESS / TASK | Current task, PID, state, CPU, kernel stack, address space; run queue of sample threads |
| CALL STACK | Frame number, address, symbol and owning module |
| PAGE TABLES / MMU | CR3 root, sample virtual-to-physical mapping, PML4/PDPTE/PDE/PTE entries and TLB rows |
| INTERRUPTS / IDT | IDTR base and limit, pending IRQ, top-half handler and selected vectors |
| TIMERS / CLOCK | jiffies, HZ, clocksource, clockevent, next event, watchdog |
| DEVICES / VIRTIO | PCI/ISA/platform devices and their sample drivers |
| STORAGE / MOUNTS | Block devices, tmpfs, mount points, filesystems and flags |
| NETWORK | Interfaces, addresses, link state and drivers |
| SERIAL CONSOLE | Sample dmesg-style boot lines in a monospace log area |

All nine added views are synthetic and use the same adapter contract. A bridge
may omit any of them; the panels then render empty rather than guessing values.

## Reload

`kernelDebugView.reloadWindow` reloads the VS Code window after a tools restart.
The extension also activates on startup (`onStartupFinished`) and shows a
`$(sync) Reload Kernel` status-bar button. Startup activation adds no host
reads and no adapter calls; the adapter remains opt-in and loopback-only.

## Install from a local VSIX

```bash
cd /home/marootiyiy/vscode-kernel-debug-dashboard
./build-vsix.sh
sha256sum -c local.kernel-debug-dashboard-0.2.0.vsix.sha256
```

There is no `code` CLI on this host, so installation is a manual extract and
registration, the same method used for the other local extensions. After
installing, **reload the VS Code window**, then:

`Ctrl+Shift+P` → **Kernel Debug: Open All-in-One View**

Use **Kernel Debug: Refresh Snapshot** or the *Refresh snapshot* button in the
panel to reload data. The second call to *Open All-in-One View* reveals the
existing panel rather than creating a duplicate.

## Settings

| Setting | Default | Meaning |
| --- | ---: | --- |
| `kernelDebug.adapter.enabled` | `false` | Use a local snapshot bridge. Off means sample data. |
| `kernelDebug.adapter.host` | `127.0.0.1` | Loopback only: `127.0.0.1`, `localhost` or `::1`. Others are rejected. |
| `kernelDebug.adapter.port` | `1234` | Port of a local snapshot bridge. |

A non-loopback host, invalid port, non-200 response, malformed JSON, schema
mismatch, timeout or oversized body all fail closed: the dashboard keeps the
sample snapshot and prints the adapter error in its banner.

## Security properties

- No credential, token, password or authorization header is used or stored.
- No network access is attempted by default. When enabled, connections are
  restricted to loopback hosts only; redirects are not followed.
- Webview CSP is `default-src 'none'` with per-load nonces for style and
  script. No remote CSS, JavaScript, image or font is loaded.
- No file is written outside the extension folder; nothing is added to
  `~/ai-notes` or to any backup job.
- No `/etc` or `/usr` change, so no AIDE re-baseline is required.
- Publisher is `local`; this is a local identifier, not a Marketplace account.
  No GitHub or Marketplace action was taken.

## Build and verify from source

No `npm install` is needed — only Node built-ins and the VS Code API.

```bash
node --check extension.js
node --check adapter.js
node --check dashboard.js
node --check sample-data.js
python3 -m json.tool package.json >/dev/null
bash -n build-vsix.sh
./build-vsix.sh
sha256sum -c local.kernel-debug-dashboard-0.2.0.vsix.sha256
```

The build script stages an explicit allow-list and writes a matching `.sha256`
sidecar. It never reads local state or credentials.

## Rollback

Uninstall `local.kernel-debug-dashboard` and install the retained
`local.kernel-debug-dashboard-0.1.0.vsix` if the core seven views are preferred.
No state is written elsewhere, so rollback is complete.
