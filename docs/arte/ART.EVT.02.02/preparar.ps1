param([Parameter(Mandatory=$true)][string]$Originales)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$files=Get-ChildItem -LiteralPath $Originales -File -Filter '*.jpg'
$rows=Import-Csv -LiteralPath (Join-Path $PSScriptRoot 'correspondencias.tsv') -Delimiter "`t"
if($files.Count -ne 55 -or $rows.Count -ne 55 -or ($rows.id | Sort-Object -Unique).Count -ne 55){throw 'Inventario inesperado'}
$entries=@()
foreach($row in ($rows | Sort-Object id)){
  $matches=@($files | Where-Object {$_.Name.EndsWith("_$($row.hash).jpg")})
  if($matches.Count -ne 1){throw "Original no identificado: $($row.id)"}
  $file=$matches[0]
  $id=$row.id
  $eventId=$id -replace '\.B$',''
  $animated=$id -eq 'EVC.001'
  $path=if($animated){'eventos/evc001/EVC.001-fondo.png'}else{"eventos/catacumbas/$id.png"}
  $out=Join-Path (Join-Path $root 'public') $path
  $img=[Drawing.Image]::FromFile($file.FullName)
  try{
    if($img.Width -ne 1376 -or $img.Height -ne 768){throw "Dimensiones imprevistas: $id"}
    if(!$animated){
      New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null
      $bmp=[Drawing.Bitmap]::new(640,360,[Drawing.Imaging.PixelFormat]::Format24bppRgb)
      $g=[Drawing.Graphics]::FromImage($bmp)
      try{
        $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
        $g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
        $g.DrawImage($img,[Drawing.Rectangle]::new(0,0,640,360),[Drawing.Rectangle]::new(8,1,1360,765),[Drawing.GraphicsUnit]::Pixel)
        $bmp.Save($out,[Drawing.Imaging.ImageFormat]::Png)
      }finally{$g.Dispose();$bmp.Dispose()}
    }
  }finally{$img.Dispose()}
  $rarity=switch($id.Substring(0,3)){'EVC'{'comun'} 'EVR'{'rara'} 'EVL'{'legendaria'}}
  $entries+= [ordered]@{
    id=$id; eventId=$eventId; title=$row.título; zone='catacumbas'; rarity=$rarity
    resource=$path; width=640; height=360; mode=if($animated){'animated'}else{'static'}
    continuationOf=if($id -ne $eventId){$eventId}else{$null}
    original=$file.Name; visual=$row.'motivo visual'; originalBytes=$file.Length
    originalSha256=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    resourceBytes=(Get-Item -LiteralPath $out).Length
  }
}
$entries | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'manifiesto.json')
$table=@('| Original | ID | Título | Ruta definitiva | Motivo visual |','| --- | --- | --- | --- | --- |')
$table+= $entries | ForEach-Object {"| $($_.original) | $($_.id) | $($_.title) | public/$($_.resource) | $($_.visual) |"}
$table | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'inventario.md')
$entries | Measure-Object originalBytes,resourceBytes -Sum
