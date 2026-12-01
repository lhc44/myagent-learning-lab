package lab.build;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api")
class StageApi {
    final StageRuntime runtime;
    final ContextState state;
    final Knowledge knowledge;
    StageApi(StageRuntime runtime,ContextState state,Knowledge knowledge){
        this.runtime=runtime;this.state=state;this.knowledge=knowledge;
    }
    record Ask(String question,String mode,String publicQuery){}
    record MemoryInput(String text){}
    record DocInput(String title,String source,String text){}
    static String limit(String s,int n){return s.length()<=n?s:s.substring(0,n);}

    String validate(Ask ask){
        if(ask==null||ask.question()==null||ask.question().isBlank()||ask.question().length()>2000)
            throw new IllegalArgumentException("question length");
        String mode=ask.mode()==null?"chat":ask.mode();
        if(!Set.of("chat","guide","research","web","mcp","health").contains(mode))throw new IllegalArgumentException("mode");
        if(mode.equals("web")&&(ask.publicQuery()==null||ask.publicQuery().isBlank()||ask.publicQuery().length()>120))
            throw new IllegalArgumentException("explicit public query required");
        return mode;
    }
    @PostMapping("/sessions")
    Map<String,String> session(){return Map.of("id",state.create("local"));}
    @PostMapping("/sessions/{sid}/chat")
    StageRuntime.Reply chat(@PathVariable String sid,@RequestBody Ask ask){
        String owner="local";String mode=validate(ask);var s=state.own(owner,sid);
        synchronized(s){
            var reply=runtime.run(owner,ask.question(),mode,ask.publicQuery(),state.view(s,ask.question()));
            s.turns.add(new ContextState.Turn(ask.question(),reply.answer()));
            if(s.turns.size()>100)s.turns.removeFirst();
            return reply;
        }
    }
    @GetMapping("/sessions/{sid}/context")
    ContextState.View context(@PathVariable String sid,@RequestParam String q){
        var s=state.own("local",sid);synchronized(s){return state.view(s,q);}
    }
    @PostMapping("/memories")
    Map<String,String> remember(@RequestBody MemoryInput input){return Map.of("id",state.remember("local",input.text()));}
    @GetMapping("/memories")
    Map<String,String> memories(){return state.memories("local");}
    @DeleteMapping("/memories/{id}")
    void forget(@PathVariable String id){state.forget("local",id);}
    @PostMapping("/knowledge/docs")
    Map<String,String> ingest(@RequestBody DocInput doc){return Map.of("id",knowledge.ingest("local",doc.title(),doc.source(),doc.text()));}
    @GetMapping("/knowledge")
    Object search(@RequestParam String q){return knowledge.search("local",q);}
    @DeleteMapping("/knowledge/docs/{id}")
    void delete(@PathVariable String id){knowledge.delete("local",id);}
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String,String>> bad(){return ResponseEntity.badRequest().body(Map.of("error","invalid input"));}
    @ExceptionHandler(SecurityException.class)
    ResponseEntity<Map<String,String>> forbidden(){return ResponseEntity.status(403).body(Map.of("error","forbidden"));}
    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<Map<String,String>> failed(){return ResponseEntity.status(503).body(Map.of("error","operation failed or budget exhausted"));}
}
