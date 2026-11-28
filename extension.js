'use strict';

const vscode = require('vscode');
const { createSampleSnapshot } = require('./sample-data');
const { fetchSnapshot } = require('./adapter');
const { renderDashboardHtml } = require('./dashboard');

const PANEL_TYPE = 'kernelDebugDashboard';

let currentPanel = null;
let cachedState = null;

function sampleState(error) {
    return {
        source: 'sample',
        data: createSampleSnapshot(),
        error: error || null,
        endpoint: 'not configured',
        updatedAt: new Date().toISOString()
    };
}

async function loadSnapshot() {
    const settings = vscode.workspace.getConfiguration('kernelDebug');
    const enabled = settings.get('adapter.enabled', false);
    if (!enabled) {
        return sampleState(null);
    }

    const host = String(settings.get('adapter.host', '127.0.0.1'));
    const port = Number(settings.get('adapter.port', 1234));
    const endpoint = host + ':' + port;

    try {
        const data = await fetchSnapshot({ host, port, path: '/snapshot' });
        return {
            source: 'adapter',
            data,
            error: null,
            endpoint,
            updatedAt: new Date().toISOString()
        };
    } catch (error) {
        const fallback = sampleState(error.message);
        fallback.endpoint = endpoint;
        return fallback;
    }
}

function postState() {
    if (currentPanel && cachedState) {
        currentPanel.webview.postMessage(Object.assign({ type: 'snapshot' }, cachedState));
    }
}

async function refresh() {
    cachedState = await loadSnapshot();
    postState();
}

function openPanel(context) {
    if (currentPanel) {
        currentPanel.reveal(vscode.ViewColumn.Active);
        return currentPanel;
    }

    if (!cachedState) {
        cachedState = sampleState(null);
    }

    const panel = vscode.window.createWebviewPanel(
        PANEL_TYPE,
        'Kernel Debug (QEMU)',
        vscode.ViewColumn.Active,
        {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: []
        }
    );
    currentPanel = panel;
    panel.webview.html = renderDashboardHtml(cachedState, panel.webview.cspSource);
    panel.onDidDispose(() => {
        if (currentPanel === panel) {
            currentPanel = null;
        }
    });
    panel.webview.onDidReceiveMessage(async (message) => {
        if (message && message.type === 'refresh') {
            await refresh();
        }
    });
    context.subscriptions.push(panel);
    refresh();
    return panel;
}

function activate(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand('kernelDebugView.open', () => openPanel(context)),
        vscode.commands.registerCommand('kernelDebugView.refresh', async () => {
            await refresh();
        }),
        vscode.commands.registerCommand('kernelDebugView.reloadWindow', () =>
            vscode.commands.executeCommand('workbench.action.reloadWindow'))
    );
    const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    status.text = '$(sync) Reload Kernel';
    status.tooltip = 'Reload the VS Code window (kernelDebugView.reloadWindow)';
    status.command = 'kernelDebugView.reloadWindow';
    status.show();
    context.subscriptions.push(status);
}

function deactivate() {
    currentPanel = null;
}

module.exports = {
    activate,
    deactivate,
    loadSnapshot,
    refresh,
    openPanel,
    PANEL_TYPE,
    __reset: () => { currentPanel = null; cachedState = null; }
};
