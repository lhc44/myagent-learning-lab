# Start the corresponding stage first, then run from repository root.
param([ValidateSet(11,12,13,14,15,16,17,18)][int]$Chapter=11,[string]$Password="local-only-change-me")
$ErrorActionPreference="Stop"
$base="http://127.0.0.1:8080"
function Req($method,$path,$body=$null,$user='alice'){
  $h=@{}
  if($Chapter -eq 18){$h.Authorization='Basic '+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($user+':'+$Password)))}
  $p=@{Method=$method;Uri="$base$path";Headers=$h}
  if($null -ne $body){$p.ContentType='application/json; charset=utf-8';$p.Body=[Text.Encoding]::UTF8.GetBytes(($body|ConvertTo-Json -Depth 8))}
  Invoke-RestMethod @p
}
function Chat($q,$mode='chat',$publicQuery=$null){
  $path=if($Chapter -lt 13){'/api/chat'}else{"/api/sessions/$sid/chat"}
  Req Post $path @{question=$q;mode=$mode;publicQuery=$publicQuery}
}
if($Chapter -ge 13){$sid=(Req Post '/api/sessions').id}
switch($Chapter){
  11 {Chat 'Hello' | ConvertTo-Json -Depth 8}
  12 {Chat 'Read research guide' 'guide' | ConvertTo-Json -Depth 8}
  13 {
    Chat '青松' | Out-Null
    $mid=(Req Post '/api/memories' @{text='合成偏好：回答简洁'}).id
    Chat '青松' | ConvertTo-Json -Depth 8
    Req Get "/api/sessions/$sid/context?q=青松" | ConvertTo-Json -Depth 8
    Req Delete "/api/memories/$mid"
    Req Get '/api/memories' | ConvertTo-Json -Depth 8
  }
  14 {
    $doc=(Req Post '/api/knowledge/docs' @{title='验收规范';source='lab://guide';text='雪松石需要两人确认。'}).id
    Req Get '/api/knowledge?q=雪松石' | ConvertTo-Json -Depth 8
    Chat '雪松石' 'research' | ConvertTo-Json -Depth 8
    Req Delete "/api/knowledge/docs/$doc"
    Req Get '/api/knowledge?q=雪松石' | ConvertTo-Json -Depth 8
  }
  15 {Chat '整理公开搜索候选' 'web' 'Java programming language' | ConvertTo-Json -Depth 8}
  16 {Chat '读取 MCP 研究规范' 'mcp' | ConvertTo-Json -Depth 8}
  17 {Chat '整理健康资料（合成示例）' 'health' | ConvertTo-Json -Depth 8; Chat '研究资料' 'research' | ConvertTo-Json -Depth 8}
  18 {
    Chat 'hello' | ConvertTo-Json -Depth 8
    try{Req Get "/api/sessions/$sid/context?q=x" $null bob | Out-Null}
    catch{if([int]$_.Exception.Response.StatusCode -eq 404){Write-Host 'PASS: cross-user session rejected';return};throw}
    throw 'Expected cross-user rejection'
  }
}
