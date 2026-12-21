$b='D:/FrontToBack/stages/02_review/output/variations/sabr-rings'; $e='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
foreach($f in 'hero','rules','crates','foot'){ & $e --headless=new --disable-gpu --hide-scrollbars --window-size=1440,900 --virtual-time-budget=8000 "--screenshot=$b/shots/$f.png" "file:///$b/index.html?f=$f" 2>$null | Out-Null }
& $e --headless=new --disable-gpu --hide-scrollbars --window-size=1440,900 --virtual-time-budget=8000 "--screenshot=$b/shots/player.png" "file:///$b/player.html" 2>$null | Out-Null
