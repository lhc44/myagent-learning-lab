package lab.build;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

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
    static String owner(Authentication a){
        Identity p=Identity.from(a);p.require("read");return p.tenant()+"\n"+p.user();
    }
    static void requireDraft(Authentication a){Identity.from(a).require("draft");}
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
    Map<String,String> session(Authentication a){return Map.of("id",state.create(owner(a)));}
    @PostMapping("/sessions/{sid}/chat")
    StageRuntime.Reply chat(Authentication a, @PathVariable String sid,@RequestBody Ask ask){
        String owner=owner(a);String mode=validate(ask);var s=state.own(owner,sid);
        synchronized(s){
            var reply=runtime.run(owner,ask.question(),mode,ask.publicQuery(),state.view(s,ask.question()));
            s.turns.add(new ContextState.Turn(ask.question(),reply.answer()));
            if(s.turns.size()>100)s.turns.removeFirst();
            return reply;
        }
    }
    @GetMapping("/sessions/{sid}/context")
    ContextState.View context(Authentication a, @PathVariable String sid,@RequestParam String q){
        var s=state.own(owner(a),sid);synchronized(s){return state.view(s,q);}
    }
    @PostMapping("/memories")
    Map<String,String> remember(Authentication a, @RequestBody MemoryInput input){return Map.of("id",state.remember(owner(a),input.text()));}
    @GetMapping("/memories")
    Map<String,String> memories(Authentication a){return state.memories(owner(a));}
    @DeleteMapping("/memories/{id}")
    void forget(Authentication a, @PathVariable String id){state.forget(owner(a),id);}
    @PostMapping("/knowledge/docs")
    Map<String,String> ingest(Authentication a, @RequestBody DocInput doc){requireDraft(a);return Map.of("id",knowledge.ingest(owner(a),doc.title(),doc.source(),doc.text()));}
    @GetMapping("/knowledge")
    Object search(Authentication a, @RequestParam String q){return knowledge.search(owner(a),q);}
    @DeleteMapping("/knowledge/docs/{id}")
    void delete(Authentication a, @PathVariable String id){requireDraft(a);knowledge.delete(owner(a),id);}
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String,String>> bad(){return ResponseEntity.badRequest().body(Map.of("error","invalid input"));}
    @ExceptionHandler(SecurityException.class)
    ResponseEntity<Map<String,String>> forbidden(){return ResponseEntity.status(403).body(Map.of("error","forbidden"));}
    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<Map<String,String>> failed(){return ResponseEntity.status(503).body(Map.of("error","operation failed or budget exhausted"));}
}
