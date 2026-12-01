package lab.agent;

import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.stereotype.Service;

/** Fixed, bounded delegation: independent child sessions, same trusted principal, read-only tools. */
@Service
class Delegation {
    final Store store;
    final Runs runs;
    Delegation(Store store,Runs runs){this.store=store;this.runs=runs;}
    record Child(String question,String sessionId,String runId){}
    List<Child> submit(Identity p,List<String> questions){
        p.require("read");
        if(questions==null||questions.size()!=2||questions.stream().anyMatch(q->q==null||q.isBlank()||q.length()>120))
            throw new IllegalArgumentException("exactly two short questions");
        List<Child> children=new ArrayList<>();
        for(String q:questions){
            String sid=store.session(p);
            // Server fixes mode; model and caller cannot switch children to a write mode.
            String rid=runs.submit(p,sid,q,"research",null);
            children.add(new Child(q,sid,rid));
        }
        return List.copyOf(children);
    }
}
@RestController
@RequestMapping("/api/workflow")
class DelegationApi {
    final Delegation delegation;
    DelegationApi(Delegation delegation){this.delegation=delegation;}
    record Request(List<String> questions){}
    @PostMapping("/delegate") List<Delegation.Child> delegate(Authentication a,@RequestBody Request req){
        return delegation.submit(Identity.from(a),req.questions());
    }
}
