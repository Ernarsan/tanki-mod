# PowerShell 5.1 / Windows / Tanki Online mod — packaging + runtime inject helpers
# Produces:
#   dist/tanki_mod.user.js   -> desktop (Tampermonkey) full harness
#   dist/inject.txt          -> raw WKUserScript payload (for an Xcode wrapper build)
#   dist/frida_inject.js     -> runtime injection into the shipped app (jailbroken device)
#
# NOTE ON SCOPE (honest): the shipped iOS app is a signed Swift binary. On Windows
# you cannot recompile that binary, so "rebuild the .ipa with our script" needs a
# Mac + the app's source (or a resign toolchain). The paths that actually run:
#   1) Desktop userscript  -> immediate, fully testable (this machine).
#   2) Frida runtime hook  -> on a JAILBROKEN device, injects the payload into the
#                             live WKWebView WKUserContentController at launch.
#   3) Xcode wrapper       -> on a Mac, compile ios/ViewController.swift with the
#                             embedded payload into a new, resigned .ipa.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $dist | Out-Null

Write-Host '[1/3] building JS bundle...'
Push-Location $root
try { node build.js } finally { Pop-Location }

Write-Host '[3/3] frida injector written by build.js (dist/frida_inject.js)'
# Also emit a Swift-escaped copy so ModInjection.swift can be regenerated on a Mac.
$swiftEsc = node -e "const fs=require('fs');const s=fs.readFileSync(process.argv[1],'utf8');process.stdout.write(JSON.stringify(s));" (Join-Path $dist 'inject.txt')
$swift = @"
// Swift / iOS — generated from dist/inject.txt by build_ipa.ps1
import Foundation
enum ModInjection {
    static let source: String = $swiftEsc
}
"@
Set-Content -LiteralPath (Join-Path $root 'ios/ModInjection.generated.swift') -Value $swift -Encoding UTF8

Write-Host ''
Write-Host 'DONE. Artifacts in dist/:'
Write-Host '  tanki_mod.user.js   -> desktop test (Tampermonkey)'
Write-Host '  inject.txt          -> WebView payload'
Write-Host '  frida_inject.js     -> runtime inject on jailbroken device'
Write-Host '  ../ios/ModInjection.generated.swift -> for a Mac Xcode wrapper build'
