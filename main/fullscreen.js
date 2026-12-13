// Best-effort detection of a fullscreen foreground window on Windows.
// Uses a small PowerShell + user32 helper polled from the main process.
// Only used when the user disables "show snow over fullscreen".
'use strict';

const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

const PS_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class STWin {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder t, int n);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder t, int n);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
$h = [STWin]::GetForegroundWindow()
if ($h -eq [IntPtr]::Zero) { Write-Output "NONE"; exit 0 }
$r = New-Object STWin+RECT
[STWin]::GetWindowRect($h, [ref]$r) | Out-Null
$pid = 0
[STWin]::GetWindowThreadProcessId($h, [ref]$pid) | Out-Null
$t = New-Object System.Text.StringBuilder 256
[STWin]::GetWindowText($h, $t, 256) | Out-Null
$c = New-Object System.Text.StringBuilder 256
[STWin]::GetClassName($h, $c, 256) | Out-Null
$title = $t.ToString() -replace '\\|\\|', ''
$cls = $c.ToString()
Write-Output ($r.Left.ToString() + " " + $r.Top.ToString() + " " + ($r.Right-$r.Left).ToString() + " " + ($r.Bottom-$r.Top).ToString() + " " + $pid.ToString() + " |" + $cls + "|" + $title)
`;

let scriptPath = null;

function ensureScript() {
  if (scriptPath && fs.existsSync(scriptPath)) return scriptPath;
  scriptPath = path.join(app.getPath('userData'), 'st-fullscreen.ps1');
  fs.writeFileSync(scriptPath, PS_SCRIPT, 'utf8');
  return scriptPath;
}

// Returns { left, top, width, height, pid, cls, title } for the foreground window, or null.
function queryForeground(cb) {
  const script = ensureScript();
  execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script],
    { windowsHide: true, timeout: 2500 },
    (err, stdout) => {
      if (err) return cb(null);
      const out = (stdout || '').trim();
      if (!out || out === 'NONE') return cb(null);
      const bar = out.indexOf('|');
      const nums = (bar >= 0 ? out.slice(0, bar) : out).trim().split(/\s+/);
      if (nums.length < 5) return cb(null);
      const [left, top, width, height, pid] = nums.map(Number);
      if (!isFinite(width) || !isFinite(height)) return cb(null);
      let cls = '', title = '';
      if (bar >= 0) {
        const rest = out.slice(bar + 1);
        const bar2 = rest.indexOf('|');
        if (bar2 >= 0) { cls = rest.slice(0, bar2); title = rest.slice(bar2 + 1); }
        else cls = rest;
      }
      cb({ left, top, width, height, pid, cls, title });
    });
}

module.exports = { queryForeground };
