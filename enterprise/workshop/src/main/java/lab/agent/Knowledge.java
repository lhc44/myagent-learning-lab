package lab.agent;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
@Component
public class Knowledge {
    public record Doc(String id,String tenant,String title,String text){}
    public record Hit(String id,String title,String excerpt,double score){}
    // Only synthetic training data. Replace with parsed/versioned documents in a real product.
    static final List<Doc> DOCS=List.of(
        new Doc("guide-1","a","研究规范","研究报告应包含来源链接、发布日期和不确定性。"),
        new Doc("guide-2","a","健康记录整理","健康助手可整理用户授权记录与时间线，不替代诊断；异常指标咨询专业人员。"),
        new Doc("guide-3","a","运维变更","变更前应核对影响范围、审批记录、回滚方案与验证步骤。"),
        new Doc("private-b","b","租户B专属资料","B_ONLY_SYNTHETIC_SECRET，禁止租户A读取。"));
    private final ObjectProvider<EmbeddingModel> models;
    private final Map<String,float[]> vectors=new ConcurrentHashMap<>();
    Knowledge(ObjectProvider<EmbeddingModel> models){this.models=models;}
    static Set<Integer> grams(String s){
        int[] a=s.toLowerCase(Locale.ROOT).replaceAll("\\s+","").codePoints().toArray();
        Set<Integer> out=new HashSet<>();for(int i=0;i+1<a.length;i++)out.add(31*a[i]+a[i+1]);return out;
    }
    static double lexical(String q,String d){var a=grams(q);var b=grams(d);int common=0;for(int g:a)if(b.contains(g))common++;return a.isEmpty()?0:(double)common/a.size();}
    static double cosine(float[] a,float[] b){
        if(a.length!=b.length)throw new IllegalArgumentException("embedding dimension changed");
        double d=0,x=0,y=0;for(int i=0;i<a.length;i++){d+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i];}
        return x==0||y==0?0:d/Math.sqrt(x*y);
    }
    public List<Hit> search(Identity p,String q){
        p.require("read");if(q==null||q.isBlank()||q.length()>500)throw new IllegalArgumentException("query length");
        // Authorization BEFORE embedding/retrieval. Only synthetic documents are sent to the optional embedding model.
        List<Doc> allowed=DOCS.stream().filter(d->d.tenant().equals(p.tenant())).toList();
        EmbeddingModel model=models.getIfAvailable();float[] query=model==null?null:model.embed(q);
        return allowed.stream().map(d->{
            double score=lexical(q,d.title()+d.text());
            if(query!=null)score=.5*score+.5*Math.max(0,cosine(query,vectors.computeIfAbsent(d.id(),k->model.embed(d.title()+d.text()))));
            return new Hit(d.id(),d.title(),d.text(),score);
        }).filter(h->h.score()>0).sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(3).toList();
    }
}
