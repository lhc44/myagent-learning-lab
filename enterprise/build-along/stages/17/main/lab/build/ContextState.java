package lab.build;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Component
class ContextState {
    // Before chapter 18, owner is "local"; afterwards it comes from authenticated identity.
    record Turn(String question, String answer) {}
    record Saved(String owner, String text) {}
    record View(List<Turn> recent, List<Turn> recalled, List<String> memories) {}
    static final class Session {
        final String owner;
        final List<Turn> turns = new ArrayList<>();
        Session(String owner) { this.owner = owner; }
    }
    private final Map<String,Session> sessions = new ConcurrentHashMap<>();
    private final Map<String,Saved> memories = new ConcurrentHashMap<>();
    String create(String owner) {
        String id=UUID.randomUUID().toString();
        sessions.put(id,new Session(owner));
        return id;
    }
    Session own(String owner,String id) {
        Session s=sessions.get(id);
        if(s==null || !s.owner.equals(owner)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return s;
    }
    String remember(String owner,String text) {
        if(text==null || text.isBlank() || text.length()>500) throw new IllegalArgumentException("memory length");
        String id=UUID.randomUUID().toString();
        memories.put(id,new Saved(owner,text));
        return id;
    }
    Map<String,String> memories(String owner) {
        Map<String,String> result=new TreeMap<>();
        memories.forEach((id,m)->{if(m.owner().equals(owner))result.put(id,m.text());});
        return result;
    }
    void forget(String owner,String id) {
        Saved s=memories.get(id);
        if(s==null || !s.owner().equals(owner) || !memories.remove(id,s))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
    // Char budget intentionally not a tokenizer. Keep complete question/answer pairs.
    static List<Turn> recent(List<Turn> history,int budget) {
        List<Turn> result=new ArrayList<>();
        for(int i=history.size()-1;i>=0;i--){
            Turn t=history.get(i);
            int cost=t.question().length()+t.answer().length()+8;
            if(cost>budget)break;
            result.add(t);budget-=cost;
        }
        Collections.reverse(result);
        return List.copyOf(result);
    }
    View view(Session s,String q) {
        var kept=recent(s.turns,1200);
        // Deliberately simple keyword recall of older turns; not semantic or model summarization.
        var older=s.turns.subList(0,s.turns.size()-kept.size());
        var recalled=older.stream().filter(t->t.question().contains(q)||t.answer().contains(q))
            .limit(2).map(t->new Turn(StageApi.limit(t.question(),100),StageApi.limit(t.answer(),180))).toList();
        return new View(kept,recalled,memories(s.owner).values().stream().limit(2).toList());
    }
}