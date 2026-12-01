package lab.build;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api")
class StageApi {
    final StageRuntime runtime;
    final ContextState state;

    StageApi(StageRuntime runtime,ContextState state){
        this.runtime=runtime;this.state=state;
    }
    record Ask(String question,String mode,String publicQuery){}
    record MemoryInput(String text){}

    static String limit(String s,int n){return s.length()<=n?s:s.substring(0,n);}

    String validate(Ask ask){
        if(ask==null||ask.question()==null||ask.question().isBlank()||ask.question().length()>2000)
            throw new IllegalArgumentException("question length");
        String mode=ask.mode()==null?"chat":ask.mode();
        if(!Set.of("chat","guide").contains(mode))throw new IllegalArgumentException("mode");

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

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String,String>> bad(){return ResponseEntity.badRequest().body(Map.of("error","invalid input"));}
    @ExceptionHandler(SecurityException.class)
    ResponseEntity<Map<String,String>> forbidden(){return ResponseEntity.status(403).body(Map.of("error","forbidden"));}
    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<Map<String,String>> failed(){return ResponseEntity.status(503).body(Map.of("error","operation failed or budget exhausted"));}
}
