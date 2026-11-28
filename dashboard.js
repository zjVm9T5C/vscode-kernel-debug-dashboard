'use strict';

const crypto = require('crypto');

const STYLE = `
:root { color-scheme: light dark; }
body { margin:0; padding:12px; font-family: var(--vscode-font-family, sans-serif);
  font-size: var(--vscode-font-size, 13px); color: var(--vscode-foreground, #dde7ff);
  background: var(--vscode-editor-background, #0b1020); }
h1 { font-size:18px; margin:0; }
h2 { font-size:12px; letter-spacing:.08em; margin:0 0 8px;
  color: var(--vscode-textLink-foreground, #00e5ff); }
h3 { font-size:11px; letter-spacing:.08em; margin:12px 0 6px;
  color: var(--vscode-descriptionForeground, #93a3cc); }
header { display:flex; align-items:center; gap:12px; flex-wrap:wrap;
  border-bottom:1px solid var(--vscode-panel-border, #2a3a6b); padding-bottom:10px; margin-bottom:10px; }
.badge { font-family: var(--vscode-editor-font-family, monospace); font-size:10px;
  border:1px solid #ffd166; color:#ffd166; padding:3px 6px; border-radius:3px; }
.banner { padding:8px 10px; margin-bottom:12px; border-radius:4px; font-weight:600; }
.warn { background:#5a3b00; color:#ffe9a8; }
.ok { background:#0d5030; color:#b8ffd9; }
main { display:grid; grid-template-columns:repeat(2, minmax(320px, 1fr)); gap:12px; }
section { border:1px solid var(--vscode-panel-border, #2a3a6b); border-radius:6px;
  padding:10px; background: var(--vscode-editorWidget-background, #101730); min-width:0; overflow:hidden; }
section.wide { grid-column:1 / -1; }
table { border-collapse:collapse; width:100%; font-family: var(--vscode-editor-font-family, monospace); font-size:12px; }
th, td { text-align:left; padding:3px 6px; white-space:nowrap;
  border-bottom:1px solid var(--vscode-panel-border, #2a3a6b); }
th { color: var(--vscode-descriptionForeground, #93a3cc); font-weight:600; }
tr.current td { background:#2b3a75; color:#ffffff; }
.kv-row { display:flex; justify-content:space-between; gap:8px; padding:3px 0;
  border-bottom:1px dotted var(--vscode-panel-border, #2a3a6b); }
.kv-row span:first-child { color: var(--vscode-descriptionForeground, #93a3cc); }
.note { color: var(--vscode-descriptionForeground, #93a3cc); font-size:11px; margin-top:6px; }
.console-line { font-family: var(--vscode-editor-font-family, monospace); font-size:12px;
  white-space:pre-wrap; padding:2px 0; }
.reg { margin-bottom:10px; }
.reg-head { display:flex; gap:12px; align-items:baseline; flex-wrap:wrap; }
.flag { color:#ff6b9a; font-size:10px; border:1px solid #ff3dbb; padding:1px 4px; border-radius:3px; }
.bus { display:grid; grid-template-columns:repeat(64, 10px); gap:1px; margin-top:4px; overflow-x:auto; }
.bit { text-align:center; font-family: var(--vscode-editor-font-family, monospace); font-size:9px;
  line-height:16px; height:16px; background:#1a254b; color:#8192bf; border-top:3px solid transparent; }
.bit.one { background:#2b3a75; color:#00e5ff; }
.bit.group { border-top-color:#ff3dbb; }
button { background: var(--vscode-button-background, #2b3a75);
  color: var(--vscode-button-foreground, #ffffff); border:0; border-radius:3px;
  padding:5px 10px; cursor:pointer; font-size:12px; }
@media (max-width: 900px) { main { grid-template-columns:1fr; } section.wide { grid-column:auto; } }
`;

const SCRIPT = `
(function () {
  var vscode = acquireVsCodeApi();
  var initial = __INITIAL_JSON__;
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fill(id, html) { document.getElementById(id).innerHTML = html; }
  function asArray(value) { return Array.isArray(value) ? value : []; }
  function table(headers, rows) {
    var out = '<table><thead><tr>';
    headers.forEach(function (header) { out += '<th>' + esc(header) + '</th>'; });
    out += '</tr></thead><tbody>';
    rows.forEach(function (row) {
      out += '<tr' + (row.current ? ' class="current"' : '') + '>';
      row.cells.forEach(function (value) { out += '<td>' + esc(value) + '</td>'; });
      out += '</tr>';
    });
    return out + '</tbody></table>';
  }
  function kv(pairs) {
    return '<div class="kv">' + asArray(pairs).map(function (pair) {
      return '<div class="kv-row"><span>' + esc(pair.label) + '</span><span>' + esc(pair.value) + '</span></div>';
    }).join('') + '</div>';
  }
  function bits(reg) {
    var text = String(reg.bits || '');
    var out = '';
    for (var i = 0; i < text.length; i += 1) {
      var cls = 'bit ' + (text[i] === '1' ? 'one' : 'zero') + (i % 8 === 0 ? ' group' : '');
      out += '<span class="' + cls + '">' + text[i] + '</span>';
    }
    return out;
  }
  function circuit(regs) {
    return asArray(regs).map(function (reg) {
      var flags = asArray(reg.flags).map(function (flag) {
        return '<span class="flag" title="' + esc(flag.label) + '">' + esc(flag.name) + ':' + esc(flag.bit) + '</span>';
      }).join(' ');
      return '<div class="reg"><div class="reg-head"><code>' + esc(reg.name) + '</code><code>' +
        esc(reg.value) + '</code><span class="note">' + esc(reg.note) + '</span>' + flags +
        '</div><div class="bus">' + bits(reg) + '</div></div>';
    }).join('');
  }
  function render(state) {
    var data = (state && state.data) || {};
    var target = data.target || {};
    var process = data.process || {};
    var pages = data.pageTables || {};
    var irqs = data.interrupts || {};
    var banner = document.getElementById('banner');
    if (state && state.source === 'adapter') {
      banner.className = 'banner ok';
      banner.textContent = 'ADAPTER SNAPSHOT from ' + (state.endpoint || 'loopback bridge') + '.';
    } else {
      banner.className = 'banner warn';
      banner.textContent = 'SAMPLE DATA - NOT CONNECTED TO A LIVE DEBUG TARGET. All values are synthetic.' +
        ((state && state.error) ? ' Adapter error: ' + state.error : '');
    }
    document.getElementById('source-badge').textContent =
      (state && state.source === 'adapter') ? 'SOURCE: ADAPTER' : 'SOURCE: SAMPLE';
    fill('target', kv([
      { label: 'Target', value: target.name },
      { label: 'Architecture', value: target.architecture },
      { label: 'gdbstub', value: target.gdbstub },
      { label: 'Status', value: target.status },
      { label: 'Kernel image', value: target.kernelImage },
      { label: 'Symbols', value: target.symbols },
      { label: 'Generated', value: data.generatedAt },
      { label: 'Note', value: target.note }
    ]));
    fill('breakpoints', table(['Address', 'Symbol', 'Condition', 'Enabled', 'Hits'],
      asArray(data.breakpoints).map(function (bp) {
        return { cells: [bp.address, bp.symbol, bp.condition, bp.enabled ? 'on' : 'off', String(bp.hits)] };
      })) + '<div class="note">Breakpoint toggles are display-only; this extension sends no debug commands.</div>');
    fill('memory', table(['Address', 'Bytes', 'ASCII'],
      asArray(data.memory && data.memory.rows).map(function (row) {
        return { cells: [row.address, row.hex, row.ascii] };
      })));
    fill('disassembly', table(['Address', 'Bytes', 'Instruction', 'Operands'],
      asArray(data.disassembly).map(function (ins) {
        return { cells: [ins.address, ins.bytes, ins.mnemonic, ins.operands], current: !!ins.current };
      })));
    fill('cpu', kv(data.cpu));
    fill('registers', table(['Register', 'Value', 'Meaning'],
      asArray(data.registers).map(function (reg) {
        return { cells: [reg.name, reg.value, reg.note] };
      })));
    fill('circuit', circuit(data.registers));

    fill('process', kv(process.fields));
    fill('runqueue', table(['PID', 'Command', 'State', 'CPU', 'Stack'],
      asArray(process.threads).map(function (thread) {
        return { cells: [thread.pid, thread.comm, thread.state, thread.cpu, thread.stack] };
      })));
    fill('callstack', table(['Frame', 'Address', 'Symbol', 'Module'],
      asArray(data.callStack).map(function (frame) {
        return { cells: [frame.frame, frame.address, frame.symbol, frame.module] };
      })));
    fill('pagetables', kv(pages.fields));
    fill('ptentries', table(['Level', 'Index', 'Virtual', 'Physical', 'Flags'],
      asArray(pages.entries).map(function (entry) {
        return { cells: [entry.level, entry.index, entry.virtual, entry.physical, entry.flags] };
      })));
    fill('tlb', table(['Virtual', 'Physical', 'Flags'],
      asArray(pages.tlb).map(function (entry) {
        return { cells: [entry.virtual, entry.physical, entry.flags] };
      })));
    fill('interrupts', kv(irqs.fields));
    fill('vectors', table(['Vector', 'Name', 'Handler', 'Type', 'Pending'],
      asArray(irqs.vectors).map(function (irq) {
        return { cells: [irq.vector, irq.name, irq.handler, irq.type, irq.pending] };
      })));
    fill('timers', kv(data.timers));
    fill('devices', table(['Bus', 'Address', 'Device', 'Driver'],
      asArray(data.devices).map(function (device) {
        return { cells: [device.bus, device.address, device.device, device.driver] };
      })));
    fill('storage', table(['Device', 'Mount', 'Filesystem', 'Flags'],
      asArray(data.storage).map(function (mount) {
        return { cells: [mount.device, mount.mount, mount.filesystem, mount.flags] };
      })));
    fill('network', table(['Interface', 'Address', 'State', 'Driver'],
      asArray(data.network).map(function (iface) {
        return { cells: [iface.interface, iface.address, iface.state, iface.driver] };
      })));
    fill('console', asArray(data.console).map(function (line) {
      return '<div class="console-line">' + esc(line) + '</div>';
    }).join(''));
  }
  document.getElementById('refresh').addEventListener('click', function () {
    vscode.postMessage({ type: 'refresh' });
  });
  window.addEventListener('message', function (event) {
    if (event.data && event.data.type === 'snapshot') { render(event.data); }
  });
  render(initial);
})();
`;

function jsonForScript(value) {
    return JSON.stringify(value)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function renderDashboardHtml(state, cspSource) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const source = typeof cspSource === 'string' && cspSource
        ? cspSource
        : 'vscode-webview-resource:';
    const csp = "default-src 'none'; img-src " + source + " data:; style-src 'nonce-" + nonce +
        "'; script-src 'nonce-" + nonce + "';";
    const script = SCRIPT.replace('__INITIAL_JSON__', jsonForScript(state));
    return [
        '<!DOCTYPE html>',
        '<html lang="en">',
        '<head>',
        '<meta charset="UTF-8">',
        '<meta http-equiv="Content-Security-Policy" content="' + csp + '">',
        '<title>Kernel Debug Dashboard (QEMU)</title>',
        '<style nonce="' + nonce + '">' + STYLE + '</style>',
        '</head>',
        '<body>',
        '<header><h1>Kernel Debug (QEMU)</h1>',
        '<span id="source-badge" class="badge"></span>',
        '<button id="refresh" type="button">Refresh snapshot</button></header>',
        '<div id="banner" class="banner warn"></div>',
        '<main>',
        '<section><h2>KERNEL DEBUG (QEMU)</h2><div id="target"></div></section>',
        '<section><h2>BREAKPOINTS</h2><div id="breakpoints"></div></section>',
        '<section><h2>MEMORY</h2><div id="memory"></div></section>',
        '<section><h2>DISASSEMBLY</h2><div id="disassembly"></div></section>',
        '<section><h2>CPU / SYSTEM</h2><div id="cpu"></div></section>',
        '<section class="wide"><h2>REGISTERS</h2><div id="registers"></div>',
        '<h3>CIRCUIT VIEW</h3><div id="circuit"></div></section>',
        '<section><h2>PROCESS / TASK</h2><div id="process"></div>',
        '<h3>RUN QUEUE</h3><div id="runqueue"></div></section>',
        '<section><h2>CALL STACK</h2><div id="callstack"></div></section>',
        '<section><h2>PAGE TABLES / MMU</h2><div id="pagetables"></div>',
        '<h3>TRANSLATION ENTRIES</h3><div id="ptentries"></div>',
        '<h3>TLB</h3><div id="tlb"></div></section>',
        '<section><h2>INTERRUPTS / IDT</h2><div id="interrupts"></div>',
        '<h3>SELECTED VECTORS</h3><div id="vectors"></div></section>',
        '<section><h2>TIMERS / CLOCK</h2><div id="timers"></div></section>',
        '<section><h2>DEVICES / VIRTIO</h2><div id="devices"></div></section>',
        '<section><h2>STORAGE / MOUNTS</h2><div id="storage"></div></section>',
        '<section><h2>NETWORK</h2><div id="network"></div></section>',
        '<section class="wide"><h2>SERIAL CONSOLE</h2><div id="console"></div></section>',
        '</main>',
        '<script nonce="' + nonce + '">' + script + '</script>',
        '</body>',
        '</html>'
    ].join('\n');
}

module.exports = { renderDashboardHtml, jsonForScript };
