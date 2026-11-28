'use strict';

// Deterministic, synthetic snapshot. Every value here is fake and the UI
// labels it as SAMPLE DATA so it can never be mistaken for a live target.

const SCHEMA = 'kernel-debug-snapshot/v1';

function toBits(hex, width) {
    const value = BigInt(hex);
    let result = '';
    for (let index = width - 1; index >= 0; index -= 1) {
        result += ((value >> BigInt(index)) & 1n).toString();
    }
    return result;
}

function register(name, value, note, flags) {
    return {
        name,
        value,
        note,
        bits: toBits(value, 64),
        flags: flags || []
    };
}

function createSampleSnapshot() {
    const snapshot = {
        schema: SCHEMA,
        generatedAt: '2026-11-24T00:00:00Z',
        target: {
            name: 'QEMU x86_64 guest',
            architecture: 'x86_64 (long mode)',
            gdbstub: '127.0.0.1:1234',
            status: 'not connected',
            kernelImage: 'not configured',
            symbols: 'not configured (no vmlinux found)',
            note: 'Synthetic sample data. No live debug target is attached.'
        },
        breakpoints: [
            { address: '0xffffffff81001234', symbol: 'start_kernel+0x14', condition: 'none', enabled: true, hits: 0 },
            { address: '0xffffffff81002000', symbol: 'setup_arch', condition: 'arg0 == 1', enabled: true, hits: 3 },
            { address: '0xffffffff81003010', symbol: 'panic', condition: 'none', enabled: false, hits: 0 }
        ],
        memory: {
            base: '0xffff888000100000',
            rows: [
                { address: '0xffff888000100000', hex: '48 65 6c 6c 6f 20 51 45', ascii: 'Hello QE' },
                { address: '0xffff888000100008', hex: '4d 55 20 6b 65 72 6e 65', ascii: 'MU kerne' },
                { address: '0xffff888000100010', hex: '6c 20 64 65 62 75 67 00', ascii: 'l debug.' },
                { address: '0xffff888000100018', hex: '53 41 4d 50 4c 45 00 00', ascii: 'SAMPLE..' }
            ]
        },
        disassembly: [
            { address: '0xffffffff81001224', bytes: '55', mnemonic: 'push', operands: '%rbp', current: false },
            { address: '0xffffffff81001225', bytes: '48 89 e5', mnemonic: 'mov', operands: '%rsp,%rbp', current: false },
            { address: '0xffffffff81001228', bytes: '48 83 ec 20', mnemonic: 'sub', operands: '$0x20,%rsp', current: false },
            { address: '0xffffffff8100122c', bytes: '48 c7 45 f8 01', mnemonic: 'movq', operands: '$0x1,-0x8(%rbp)', current: false },
            { address: '0xffffffff81001234', bytes: 'e8 47 00 00 00', mnemonic: 'call', operands: '0xffffffff81001280', current: true },
            { address: '0xffffffff81001239', bytes: '85 c0', mnemonic: 'test', operands: '%eax,%eax', current: false },
            { address: '0xffffffff8100123b', bytes: '75 0a', mnemonic: 'jne', operands: '0xffffffff81001247', current: false }
        ],
        cpu: [
            { label: 'Architecture', value: 'x86_64 (long mode)' },
            { label: 'Target', value: 'QEMU guest, gdbstub 127.0.0.1:1234' },
            { label: 'Connection', value: 'not connected (sample data)' },
            { label: 'vCPUs', value: '4' },
            { label: 'Paging', value: 'enabled (CR0.PG = 1)' },
            { label: 'Interrupt state', value: 'IF = 1 (enabled)' },
            { label: 'Kernel image', value: 'not configured' },
            { label: 'Symbols', value: 'not configured (no vmlinux found)' }
        ],
        registers: [
            register('RAX', '0x0000000000000001', 'scratch / return value'),
            register('RBX', '0x0000000080000000', 'callee-saved'),
            register('RCX', '0x0000000000000029', 'argument 4'),
            register('RDX', '0x0000000000000003', 'argument 3'),
            register('RSI', '0x00007fffffffe000', 'argument 2'),
            register('RDI', '0x0000000000000000', 'argument 1'),
            register('RBP', '0x00007fffffffe010', 'frame pointer'),
            register('RSP', '0x00007fffffffdff8', 'stack pointer'),
            register('R8', '0x0000000000000000', 'argument 5'),
            register('R9', '0x0000000000000000', 'argument 6'),
            register('R10', '0x0000000000000000', 'scratch'),
            register('R11', '0x0000000000000000', 'scratch'),
            register('R12', '0x0000000000000000', 'callee-saved'),
            register('R13', '0x0000000000000040', 'callee-saved'),
            register('R14', '0x0000000000000008', 'callee-saved'),
            register('R15', '0x0000000000000010', 'callee-saved'),
            register('RIP', '0xffffffff81001234', 'instruction pointer'),
            register('RFLAGS', '0x0000000000000246', 'processor flags', [
                { name: 'IF', bit: 9, label: 'Interrupts enabled' },
                { name: 'ZF', bit: 6, label: 'Zero flag' },
                { name: 'PF', bit: 2, label: 'Parity flag' }
            ]),
            register('CR0', '0x8000000000050031', 'control register 0', [
                { name: 'PG', bit: 31, label: 'Paging enabled' },
                { name: 'PE', bit: 0, label: 'Protected mode' }
            ]),
            register('CR3', '0x0000000000401000', 'page-table root'),
            register('CR4', '0x00000000000006f0', 'control register 4')
        ],

        // ---- Added system views (all synthetic) ----
        process: {
            fields: [
                { label: 'Current task', value: 'kernel_debug_sample' },
                { label: 'PID', value: '1' },
                { label: 'State', value: 'TASK_RUNNING' },
                { label: 'CPU', value: '0' },
                { label: 'Kernel stack', value: '0xffff888000100000' },
                { label: 'Address space', value: 'swapper / init' }
            ],
            threads: [
                { pid: '1', comm: 'init', state: 'S', cpu: '0', stack: '0xffff888000100000' },
                { pid: '2', comm: 'kthreadd', state: 'S', cpu: '0', stack: '0xffff888000101000' },
                { pid: '17', comm: 'ksoftirqd/0', state: 'S', cpu: '0', stack: '0xffff888000102000' },
                { pid: '42', comm: 'qemu-sim', state: 'R', cpu: '1', stack: '0xffff888000103000' }
            ]
        },
        callStack: [
            { frame: '0', address: '0xffffffff81001234', symbol: 'sample_irq_handler+0x14', module: 'vmlinux' },
            { frame: '1', address: '0xffffffff810011f0', symbol: 'handle_irq', module: 'vmlinux' },
            { frame: '2', address: '0xffffffff81001020', symbol: 'do_IRQ', module: 'vmlinux' },
            { frame: '3', address: '0xffffffff81000f80', symbol: 'common_interrupt', module: 'vmlinux' }
        ],
        pageTables: {
            fields: [
                { label: 'CR3 root', value: '0x0000000000401000' },
                { label: 'Root level', value: 'PML4' },
                { label: 'Sample mapping', value: '0xffffffff81001234 -> 0x0000000001201234' },
                { label: 'Page size', value: '4 KiB' },
                { label: 'PCID / ASID', value: '0' }
            ],
            entries: [
                { level: 'PML4', index: '256', virtual: '0xffff800000000000', physical: '0x0000000000402000', flags: 'P RW' },
                { level: 'PDPTE', index: '510', virtual: '0xffffffff80000000', physical: '0x0000000000403000', flags: 'P RW' },
                { level: 'PDE', index: '16', virtual: '0xffffffff81000000', physical: '0x0000000000404000', flags: 'P RW' },
                { level: 'PTE', index: '18', virtual: '0xffffffff81001234', physical: '0x0000000001201234', flags: 'P RW NX' }
            ],
            tlb: [
                { virtual: '0xffffffff81001234', physical: '0x0000000001201234', flags: 'G A D' },
                { virtual: '0xffff888000100000', physical: '0x0000000000100000', flags: 'A D' }
            ]
        },
        interrupts: {
            fields: [
                { label: 'IDTR base', value: '0xffffffff81800000' },
                { label: 'IDTR limit', value: '0x0000000000000fff' },
                { label: 'Pending', value: 'IRQ 4 (serial)' },
                { label: 'Masked', value: 'none' },
                { label: 'Top-half handler', value: 'do_IRQ' }
            ],
            vectors: [
                { vector: '0x00', name: 'DE', handler: 'divide_error', type: 'fault', pending: 'no' },
                { vector: '0x02', name: 'NMI', handler: 'nmi', type: 'interrupt', pending: 'no' },
                { vector: '0x30', name: 'timer', handler: 'timer_interrupt', type: 'interrupt', pending: 'yes' },
                { vector: '0x31', name: 'keyboard', handler: 'keyboard_interrupt', type: 'interrupt', pending: 'no' },
                { vector: '0x34', name: 'serial', handler: 'serial_interrupt', type: 'interrupt', pending: 'yes' }
            ]
        },
        timers: [
            { label: 'jiffies', value: '4294901760' },
            { label: 'HZ', value: '250' },
            { label: 'Clocksource', value: 'tsc' },
            { label: 'Clockevent', value: 'lapic-timer' },
            { label: 'Next event', value: 'in 3.2 ms' },
            { label: 'Watchdog', value: 'enabled (sample)' }
        ],
        devices: [
            { bus: 'pci', address: '0000:00:01.1', device: 'virtio-net', driver: 'virtio_net' },
            { bus: 'pci', address: '0000:00:02.0', device: 'virtio-blk', driver: 'virtio_blk' },
            { bus: 'pci', address: '0000:00:03.0', device: 'virtio-console', driver: 'virtio_console' },
            { bus: 'isa', address: '0x03f8', device: 'serial 8250', driver: 'serial' },
            { bus: 'platform', address: 'rtc_cmos', device: 'CMOS RTC', driver: 'rtc_cmos' }
        ],
        storage: [
            { device: '/dev/vda1', mount: '/', filesystem: 'ext4', flags: 'rw,relatime' },
            { device: '/dev/vda2', mount: '/boot', filesystem: 'ext2', flags: 'ro' },
            { device: 'tmpfs', mount: '/dev', filesystem: 'tmpfs', flags: 'rw,nosuid' },
            { device: '/dev/sdb', mount: '/mnt/scratch', filesystem: 'xfs', flags: 'rw' }
        ],
        network: [
            { interface: 'lo', address: '127.0.0.1', state: 'up', driver: 'loopback' },
            { interface: 'eth0', address: '10.0.2.15', state: 'up', driver: 'virtio_net' },
            { interface: 'eth1', address: '192.168.122.50', state: 'down', driver: 'virtio_net' }
        ],
        console: [
            '[    0.000000] Linux version 6.8.0-sample (gcc) #1 SMP',
            '[    0.001204] Command line: root=/dev/vda1 console=ttyS0',
            '[    0.015821] Memory: 2039124K/2097152K available',
            '[    0.032114] virtio_net virtio0: eth0: renamed from eth0',
            '[    0.048900] input: ImExPS/2 Generic Explorer Mouse',
            '[    0.051233] SAMPLE DATA - this is not a live console'
        ]
    };

    // Deep clone so callers cannot mutate the template.
    return JSON.parse(JSON.stringify(snapshot));
}

module.exports = { SCHEMA, createSampleSnapshot };
