package lab.agent;
import java.util.*;
import org.springframework.stereotype.Component;
@Component
public class ContextBuilder {
    final Store store;
    ContextBuilder(Store store){this.store=store;}
    // Deliberately a character budget, not a model tokenizer.
    static int cost(Store.Turn t){return t.question().length()+t.answer().length()+16;}
    static List<Store.Turn> recent(List<Store.Turn> newestFirst,int chars){
        List<Store.Turn> out=new ArrayList<>();
        for(var t:newestFirst){if(cost(t)>chars)break;out.add(t);chars-=cost(t);}
        Collections.reverse(out);return List.copyOf(out);
    }
    List<Store.Turn> history(Identity p,String sid){return recent(store.history(p,sid),3000);}
    record View(List<Store.Turn> recent,String recalled,String explicitMemory){}
    View build(Identity p,String sid,String question){
        var all=store.history(p,sid);
        var kept=recent(all,3000);
        Set<Long> keptIds=new HashSet<>();kept.forEach(t->keptIds.add(t.id()));
        StringBuilder recall=new StringBuilder();
        // Old raw turns remain in storage. The prompt receives relevant, clearly marked excerpts.
        all.stream().filter(t->!keptIds.contains(t.id()))
            .filter(t->Knowledge.lexical(question,t.question()+" "+t.answer())>0)
            .sorted(Comparator.comparingDouble((Store.Turn t)->Knowledge.lexical(question,t.question()+" "+t.answer())).reversed())
            .limit(3).forEach(t->recall.append("turn#").append(t.id()).append(" (excerpt) Q: ")
                .append(Store.limit(t.question(),100)).append(" A: ").append(Store.limit(t.answer(),180)).append('\n'));
        return new View(kept,recall.toString(),memories(p));
    }
    String memories(Identity p){
        StringBuilder b=new StringBuilder();
        for(var row:store.memories(p)){
            String text=row.get("TEXT_VALUE") instanceof String s?s:String.valueOf(row.get("text_value"));
            if(b.length()+text.length()+1>1000)break;b.append(text).append('\n');
        }return b.toString();
    }
}
