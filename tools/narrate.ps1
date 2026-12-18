param([switch]$DefinitionsOnly)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$source = Join-Path $PSScriptRoot '../dist/words.js'
$entries = Get-Content -LiteralPath $source -Encoding UTF8 -Raw
$output = Join-Path $PSScriptRoot '../dist/audio'
New-Item -ItemType Directory -Force -Path $output | Out-Null
$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
$speaker.SelectVoice('Microsoft Zira Desktop')
$speaker.Rate = -1
$kinds = if ($DefinitionsOnly) { 2 } else { 0,1,2 }
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
try {
  foreach ($level in 'intermediate','advanced') {
    $pattern = 'const ' + $level + ' = `([^`]+)`'
    $lines = [regex]::Match($entries,$pattern).Groups[1].Value.Trim() -split '\r?\n'
    if ($lines.Count -ne 150) { throw "Unexpected list length for $level" }
    for ($i=0; $i -lt $lines.Count; $i++) {
      $pair = $lines[$i].Split('|')
      if ($pair.Count -ne 3) { throw "Missing text for $level entry $i" }
      foreach ($kind in $kinds) {
        $suffix = @('', '-example', '-definition')[$kind]
        $path = Join-Path $output ("$level-" + ($i+1) + $suffix + '.wav')
        $speaker.SetOutputToWaveFile($path,$format)
        $speaker.Speak($pair[$kind])
        $speaker.SetOutputToNull()
      }
    }
    Write-Output "Finished recording $level audio."
  }
} finally { $speaker.Dispose() }
