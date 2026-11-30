package lab.agent;
import java.util.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
@RestController
@RequestMapping("/api")
public class Api {
    final Store store;final Runs runs;final Knowledge knowledge;final ContextBuilder context;final Workflow workflow;
    Api(Store store,Runs runs,Knowledge knowledge,ContextBuilder context,Workflow workflow){this.store=store;this.runs=runs;this.knowledge=knowledge;this.context=context;this.workflow=workflow;}
    record Ask(String question,String mode,String publicQuery){}
    record MemoryInput(String text){}
    record Decision(String digest){}
    record DocInput(String title,String source,String text){}
    record CompareInput(List<String> queries){}
    @PostMapping("/sessions") Map<String,String> session(Authentication a){return Map.of("id",store.session(Identity.from(a)));}
    @GetMapping("/sessions/{sid}/history") Object history(Authentication a,@PathVariable String sid){return store.history(Identity.from(a),sid);}
    @PostMapping("/sessions/{sid}/runs") Map<String,String> run(Authentication a,@PathVariable String sid,@RequestBody Ask ask){
        return Map.of("id",runs.submit(Identity.from(a),sid,ask.question(),ask.mode()==null?"chat":ask.mode(),ask.publicQuery()));
    }
    @GetMapping("/runs/{id}") Object run(Authentication a,@PathVariable String id){return store.run(Identity.from(a),id);}
    @GetMapping("/runs/{id}/events") Object events(Authentication a,@PathVariable String id,@RequestParam(defaultValue="0") long after){return store.events(Identity.from(a),id,after);}
    // Finite replay batch over SSE. Reconnect using after; this is NOT token streaming.
    @GetMapping(value="/runs/{id}/stream",produces=MediaType.TEXT_EVENT_STREAM_VALUE)
    SseEmitter stream(Authentication a,@PathVariable String id,@RequestParam(defaultValue="0")long after) throws Exception {
        var rows=store.events(Identity.from(a),id,after);var emitter=new SseEmitter(5000L);
        for(var row:rows)emitter.send(SseEmitter.event().name("run.event").data(row));
        emitter.complete();return emitter;
    }
    @PostMapping("/runs/{id}/cancel") void cancel(Authentication a,@PathVariable String id){store.cancel(Identity.from(a),id);}
    @PostMapping("/memories") Map<String,String> memory(Authentication a,@RequestBody MemoryInput input){return Map.of("id",store.memory(Identity.from(a),input.text()));}
    @GetMapping("/memories") Object memories(Authentication a){return store.memories(Identity.from(a));}
    @DeleteMapping("/memories/{id}") void forget(Authentication a,@PathVariable String id){store.forget(Identity.from(a),id);}
    @GetMapping("/knowledge") Object knowledge(Authentication a,@RequestParam String q){return knowledge.search(Identity.from(a),q);}
    @GetMapping("/sessions/{sid}/context") Object view(Authentication a,@PathVariable String sid,@RequestParam String q){return context.build(Identity.from(a),sid,q);}
    @PostMapping("/knowledge/docs") Map<String,String> ingest(Authentication a,@RequestBody DocInput d){return Map.of("id",knowledge.ingest(Identity.from(a),d.title(),d.source(),d.text()));}
    @DeleteMapping("/knowledge/docs/{id}") void remove(Authentication a,@PathVariable String id){knowledge.delete(Identity.from(a),id);}
    @PostMapping("/workflow/compare") Object compare(Authentication a,@RequestBody CompareInput c){return workflow.compare(Identity.from(a),c.queries());}
    @GetMapping("/approvals") Object approvals(Authentication a){return store.approvals(Identity.from(a));}
    @PostMapping("/approvals/{id}/apply") void apply(Authentication a,@PathVariable String id,@RequestBody Decision decision){store.approve(Identity.from(a),id,decision.digest());}
    @GetMapping("/notes") Object notes(Authentication a){return store.notes(Identity.from(a));}
    @ExceptionHandler(IllegalArgumentException.class) ResponseEntity<Map<String,String>> invalid(){return ResponseEntity.badRequest().body(Map.of("error","invalid request"));}
}
