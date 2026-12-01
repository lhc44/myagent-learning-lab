package lab.build;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Component
class Knowledge {
    record Doc(String owner,String title,String source,List<String> chunks) {}
    record Hit(String id,String title,String source,String text,double score) {}
    private final Map<String,Doc> docs=new ConcurrentHashMap<>();
    private final ObjectProvider<EmbeddingModel> embeddings;
    Knowledge(ObjectProvider<EmbeddingModel> embeddings){this.embeddings=embeddings;}
    String ingest(String owner,String title,String source,String text){
        if(title==null||title.isBlank()||title.length()>160||source==null||source.length()>500||
           text==null||text.isBlank()||text.length()>10000)throw new IllegalArgumentException("document length");
        String id=UUID.randomUUID().toString();
        docs.put(id,new Doc(owner,title,source,split(text)));return id;
    }
    static List<String> split(String text){
        int[] cp=text.codePoints().toArray();List<String> out=new ArrayList<>();
        for(int i=0;i<cp.length;i+=350){
            int len=Math.min(400,cp.length-i);out.add(new String(cp,i,len));
            if(i+len==cp.length)break;
        }
        return List.copyOf(out);
    }
    void delete(String owner,String id){
        Doc d=docs.get(id);
        if(d==null||!d.owner().equals(owner)||!docs.remove(id,d))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
    static Set<String> grams(String text){
        int[] cp=text.toLowerCase(Locale.ROOT).replaceAll("\\s+","").codePoints().toArray();
        Set<String> g=new HashSet<>();
        for(int i=0;i+1<cp.length;i++)g.add(new String(cp,i,2));
        return g;
    }
    static double lexical(String query,String text){
        Set<String> a=grams(query),b=grams(text);if(a.isEmpty())return 0;
        long hit=a.stream().filter(b::contains).count();return (double)hit/a.size();
    }
    static double cosine(float[] a,float[] b){
        if(a.length!=b.length)throw new IllegalArgumentException("dimension mismatch");
        double dot=0,x=0,y=0;for(int i=0;i<a.length;i++){dot+=(double)a[i]*b[i];x+=(double)a[i]*a[i];y+=(double)b[i]*b[i];}
        return x==0||y==0?0:dot/Math.sqrt(x*y);
    }
    List<Hit> search(String owner,String q){
        if(q==null||q.isBlank()||q.length()>500)throw new IllegalArgumentException("query length");
        // Filter ownership BEFORE any external embedding request. Only use synthetic data in this lab.
        var allowed=docs.entrySet().stream().filter(e->e.getValue().owner().equals(owner))
            .sorted(Map.Entry.comparingByKey()).limit(20).toList();
        EmbeddingModel model=embeddings.getIfAvailable();
        float[] v=model==null?null:model.embed(q);
        List<Hit> hits=new ArrayList<>();
        for(var e:allowed){Doc d=e.getValue();for(int i=0;i<d.chunks().size();i++){
            String chunk=d.chunks().get(i),text=d.title()+" "+chunk;
            double score=lexical(q,text);
            if(v!=null)score=.5*score+.5*Math.max(0,cosine(v,model.embed(text)));
            if(score>0)hits.add(new Hit(e.getKey()+"#"+i,d.title(),d.source(),chunk,score));
        }}
        return hits.stream().sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(3).toList();
    }
}