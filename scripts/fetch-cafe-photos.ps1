$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$directory = Join-Path $root 'public/cafe-photos'
New-Item -ItemType Directory -Force $directory | Out-Null
$records = Get-Content (Join-Path $root 'src/cafe-records.json') -Raw | ConvertFrom-Json -NoEnumerate
$jobs = for ($i = 0; $i -lt $records.Count; $i++) {
  [pscustomobject]@{ Index = $i; Slug = $records[$i][7]; Name = $records[$i][0] }
}
$results = $jobs | ForEach-Object -Parallel {
  $job = $_
  $folder = $using:directory
  try {
    $page = Invoke-WebRequest -Uri ("https://www.district.in/dining/ncr/" + $job.Slug) -UseBasicParsing -TimeoutSec 45
    $match = [regex]::Match($page.Content, '<link[^>]+as="image"[^>]+href="(https://b\.zmtcdn\.com/data/pictures/[^"]+)"')
    if (!$match.Success) { throw 'No listing cover found' }
    $url = [System.Net.WebUtility]::HtmlDecode($match.Groups[1].Value)
    if ($job.Index -in @(14,29)) {
      $alternates = [regex]::Matches($page.Content, 'https://b\.zmtcdn\.com/data/pictures/[^\s"\\<>?]+') |
        ForEach-Object Value | Select-Object -Unique
      $position = if ($job.Index -eq 14) { 1 } else { 2 }
      if ($alternates.Count -gt $position) { $url = $alternates[$position] }
    }
    $temporary = Join-Path $folder ("cafe-" + $job.Index + ".download")
    Invoke-WebRequest -Uri $url -OutFile $temporary -TimeoutSec 45
    $bytes = [System.IO.File]::ReadAllBytes($temporary)
    $extension = if ($bytes.Length -ge 12 -and [System.Text.Encoding]::ASCII.GetString($bytes,0,4) -eq 'RIFF' -and [System.Text.Encoding]::ASCII.GetString($bytes,8,4) -eq 'WEBP') {
      'webp'
    } elseif ($bytes.Length -ge 3 -and $bytes[0] -eq 255 -and $bytes[1] -eq 216) {
      'jpg'
    } else { throw 'Unsupported image format' }
    $file = "cafe-" + $job.Index + "." + $extension
    Move-Item -LiteralPath $temporary -Destination (Join-Path $folder $file) -Force
    [pscustomobject]@{ Index = $job.Index; Name = $job.Name; Photo = $url; File = $file; Status = 'saved' }
  } catch {
    [pscustomobject]@{ Index = $job.Index; Name = $job.Name; Status = $_.Exception.Message }
  }
} -ThrottleLimit 6 | Sort-Object Index
$results | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $root 'public/cafe-photos/credits.json') -Encoding utf8
if (@($results | Where-Object Status -ne 'saved').Count -eq 0) {
  $files = @($results | ForEach-Object File)
  [System.IO.File]::WriteAllText((Join-Path $root 'src/cafe-photo-files.json'), (ConvertTo-Json -InputObject $files))
} else {
  throw 'Some photos could not be downloaded. The photo manifest was left unchanged.'
}
Get-Content (Join-Path $root 'public/cafe-photos/credits.json')
