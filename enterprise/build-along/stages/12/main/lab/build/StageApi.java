package lab.build;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api")
class StageApi {
    final StageRuntime runtime;


    StageApi(StageRuntime runtime){
        this.runtime=runtime;
    }
    record Ask(String question,String mode,String publicQuery){}


    static String limit(String s,int n){return s.length()<=n?s:s.substring(0,n);}

    String validate(Ask ask){
        if(ask==null||ask.question()==null||ask.question().isBlank()||ask.question().length()>2000)
            throw new IllegalArgumentException("question length");
        String mode=ask.mode()==null?"chat":ask.mode();
        if(!Set.of("chat","guide").contains(mode))throw new IllegalArgumentException("mode");

        return mode;
    }
    @PostMapping("/chat")
    StageRuntime.Reply chat(@RequestBody Ask ask){
        return runtime.run("local",ask.question(),validate(ask),ask.publicQuery());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String,String>> bad(){return ResponseEntity.badRequest().body(Map.of("error","invalid input"));}
    @ExceptionHandler(SecurityException.class)
    ResponseEntity<Map<String,String>> forbidden(){return ResponseEntity.status(403).body(Map.of("error","forbidden"));}
    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<Map<String,String>> failed(){return ResponseEntity.status(503).body(Map.of("error","operation failed or budget exhausted"));}
}
