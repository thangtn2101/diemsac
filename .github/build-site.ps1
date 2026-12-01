param(
    [Parameter(Mandatory)]
    [string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$siteKey = [string]$env:RECAPTCHA_SITE_KEY
if ($siteKey -and $siteKey -notmatch '^[A-Za-z0-9_-]+$') {
    throw 'RECAPTCHA_SITE_KEY must be a public reCAPTCHA site key.'
}

$null = New-Item -ItemType Directory -Path $OutputDirectory -Force
$output = (Resolve-Path -LiteralPath $OutputDirectory).Path
Copy-Item -LiteralPath (Join-Path $root 'assets') -Destination $output -Recurse -Force
foreach ($file in 'robots.txt', 'sitemap.xml') {
    Copy-Item -LiteralPath (Join-Path $root $file) -Destination $output -Force
}

$paintings = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'assets/json/paintings.json') |
    ConvertFrom-Json
$utf8 = New-Object System.Text.UTF8Encoding($false)

foreach ($page in 'index.html', 'artist.html', 'gallery.html', 'contact.html', 'policypage.html') {
    $html = [IO.File]::ReadAllText((Join-Path $root $page))
    if ($page -in 'index.html', 'gallery.html') {
        $items = if ($page -eq 'index.html') { $paintings | Select-Object -First 12 } else { $paintings }
        $cards = foreach ($painting in $items) {
            $title = [System.Net.WebUtility]::HtmlEncode($painting.title)
            $image = [System.Net.WebUtility]::HtmlEncode($painting.filename)
            $details = [System.Net.WebUtility]::HtmlEncode("$($painting.material) | $($painting.size)")
            @"
        <a class="gallery-item" href="$image" data-painting-id="$($painting.id)">
          <img src="$image" alt="$title" loading="lazy" decoding="async">
          <div class="gallery-item__overlay">
            <h3 class="gallery-item__title">$title</h3>
            <span class="gallery-item__subtitle">$details</span>
          </div>
        </a>
"@
        }
        $html = $html.Replace('<!-- gallery-items -->', "`n" + ($cards -join "`n") + "`n")
    }
    if ($page -in 'index.html', 'contact.html') {
        $html = $html.Replace('data-sitekey=""', "data-sitekey=`"$siteKey`"")
    }
    [IO.File]::WriteAllText((Join-Path $output $page), $html, $utf8)
}
