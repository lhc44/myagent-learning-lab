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
    String memories(Identity p){
        StringBuilder b=new StringBuilder();
        for(var row:store.memories(p)){
            String text=row.get("TEXT_VALUE") instanceof String s?s:String.valueOf(row.get("text_value"));
            if(b.length()+text.length()+1>1000)break;b.append(text).append('\n');
        }return b.toString();
    }
}
