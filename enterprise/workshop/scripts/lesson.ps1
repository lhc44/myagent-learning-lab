# Run with PowerShell from the workshop folder, after starting the local server.
param([ValidateSet(11,12,13,14,15,16,17,18,19,20,21)][int]$Chapter=11,[string]$Password="local-only-change-me")
$ErrorActionPreference="Stop"
$base="http://127.0.0.1:8080"
function Auth($u){@{Authorization='Basic '+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($u+':'+$Password)))}}
function Req($method,$path,$user='alice',$body=$null){
  $argsMap=@{Method=$method;Uri="$base$path";Headers=(Auth $user)}
  if($null -ne $body){$argsMap.ContentType='application/json; charset=utf-8';$argsMap.Body=[Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 8))}
  Invoke-RestMethod @argsMap
}
function Run($sid,$question,$mode='chat',$publicQuery=$null){
  $r=Req Post "/api/sessions/$sid/runs" alice @{question=$question;mode=$mode;publicQuery=$publicQuery}
  for($i=0;$i -lt 240;$i++){
    $state=Req Get "/api/runs/$($r.id)"
    if($state.state -notin @('QUEUED','RUNNING')){return @{id=$r.id;result=$state;events=(Req Get "/api/runs/$($r.id)/events")}}
    Start-Sleep -Milliseconds 500
  }
  throw "Task did not finish within polling limit"
}
function ExpectStatus($method,$path,$user,$status,$body=$null){
  try { Req $method $path $user $body | Out-Null }
  catch { if([int]$_.Exception.Response.StatusCode -eq $status){Write-Host "PASS HTTP $status";return};throw }
  throw "Expected HTTP $status but got success"
}
$s=(Req Post '/api/sessions').id
switch($Chapter){
  11 { Run $s '你好，说明这个助手可以做什么' | ConvertTo-Json -Depth 10 }
  12 { Run $s '研究规范是什么？' research | ConvertTo-Json -Depth 10 }
  13 {
    Run $s '这个实验的代号是青松' | Out-Null
    $m=(Req Post '/api/memories' alice @{text='合成偏好：回答简洁'}).id
    Run $s '我的实验代号是什么？' | ConvertTo-Json -Depth 10
    Req Get "/api/sessions/$s/context?q=青松" | ConvertTo-Json -Depth 10
    Req Delete "/api/memories/$m"
    Req Get "/api/sessions/$s/context?q=青松" | ConvertTo-Json -Depth 10
    ExpectStatus Get "/api/sessions/$s/history" bob 404
  }
  14 {
    $d=(Req Post '/api/knowledge/docs' alice @{title='合成知识';source='lab://test';text='项目代号雪松石，验收需要双人确认。'}).id
    Req Get '/api/knowledge?q=雪松石' | ConvertTo-Json -Depth 10
    Req Get '/api/knowledge?q=雪松石' bob | ConvertTo-Json -Depth 10
    Run $s '雪松石是什么？' research | ConvertTo-Json -Depth 10
    Req Delete "/api/knowledge/docs/$d"
  }
  15 { Run $s '整理公开搜索候选' web 'Java programming language' | ConvertTo-Json -Depth 10 }
  16 { Run $s '阅读公开研究规范' mcp | ConvertTo-Json -Depth 10 }
  17 { Run $s '研究规范' research | ConvertTo-Json -Depth 10; Run $s '健康记录整理' health | ConvertTo-Json -Depth 10 }
  18 { ExpectStatus Get "/api/sessions/$s/history" bob 404; ExpectStatus Get '/api/approvals' alice 403 }
  19 {
    $run=Run $s ('合成笔记 '+[Guid]::NewGuid()) draft
    $run | ConvertTo-Json -Depth 10
    if($run.result.state -ne 'WAITING_APPROVAL'){throw 'Expected WAITING_APPROVAL; use offline mode for a deterministic proposal.'}
    $pending=@(Req Get '/api/approvals' reviewer)
    $matches=@($pending | Where-Object {$_.draft -eq $run.result.question})
    if($matches.Count -ne 1){throw 'Use offline mode for this deterministic test, or review the live proposal manually.'}
    $p=$matches[0]; $id=$p.id
    ExpectStatus Post "/api/approvals/$id/apply" reviewer 409 @{digest='wrong'}
    Req Post "/api/approvals/$id/apply" reviewer @{digest=$p.digest}
    ExpectStatus Post "/api/approvals/$id/apply" reviewer 409 @{digest=$p.digest}
    $done=Req Get "/api/runs/$($run.id)"
    if($done.state -ne 'SUCCEEDED'){throw 'Expected approval to finish the run'}
    Req Get '/api/notes' | ConvertTo-Json -Depth 10
  }
  20 {
    Req Post '/api/workflow/compare' alice @{queries=@('研究规范','运维变更')} | ConvertTo-Json -Depth 10
    $children=@(Req Post '/api/workflow/delegate' alice @{questions=@('研究规范','运维变更')})
    foreach($child in $children){
      for($i=0;$i -lt 240;$i++){
        $state=Req Get "/api/runs/$($child.runId)"
        if($state.state -notin @('QUEUED','RUNNING')){break}
        Start-Sleep -Milliseconds 500
      }
      $state | ConvertTo-Json -Depth 10
      if($state.state -ne 'SUCCEEDED'){throw 'Child failed or timed out'}
      ExpectStatus Get "/api/runs/$($child.runId)" bob 404
    }
  }
  21 { Req Get '/actuator/metrics' | ConvertTo-Json -Depth 10 }
}
