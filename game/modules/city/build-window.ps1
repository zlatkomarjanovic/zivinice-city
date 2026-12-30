$ErrorActionPreference='Stop'
$sdk=Join-Path $PSScriptRoot '.venv\webview'
$out=Join-Path $PSScriptRoot '..\Deliverables\GameWindow'
New-Item -ItemType Directory -Path $sdk,$out -Force | Out-Null
$package=Join-Path $sdk 'Microsoft.Web.WebView2.1.0.2903.40.zip'
if(!(Test-Path -LiteralPath $package)){
 Invoke-WebRequest -UseBasicParsing -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile $package
}
if((Get-FileHash -LiteralPath $package).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'){throw 'Unexpected WebView2 SDK package'}
Expand-Archive -LiteralPath $package -DestinationPath $sdk -Force
foreach($item in 'lib\net462\Microsoft.Web.WebView2.Core.dll','lib\net462\Microsoft.Web.WebView2.WinForms.dll','runtimes\win-x64\native\WebView2Loader.dll'){
 $file=Join-Path $sdk $item
 $signature=Get-AuthenticodeSignature -LiteralPath $file
 if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Microsoft Corporation'){throw 'Invalid WebView2 assembly signature'}
 Copy-Item -LiteralPath $file -Destination $out -Force
}
Copy-Item -LiteralPath (Join-Path $sdk 'LICENSE.txt'),(Join-Path $sdk 'NOTICE.txt') -Destination $out -Force
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$out\Zivinice-Play.exe" "/reference:$out\Microsoft.Web.WebView2.Core.dll" "/reference:$out\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\CityWindow.cs"
if($LASTEXITCODE){throw 'Game window build failed'}
Get-Item -LiteralPath "$out\Zivinice-Play.exe" | Select-Object FullName,Length
