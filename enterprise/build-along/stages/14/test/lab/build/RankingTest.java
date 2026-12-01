package lab.build;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

// BM25 and reciprocal rank fusion: real algorithms on a tiny synthetic corpus.
class RankingTest {
    static List<String> terms(String s){return Arrays.asList(s.toLowerCase(Locale.ROOT).split("\\s+"));}
    static double bm25(String q,String doc,List<String> corpus){
        var tokens=terms(doc);int N=corpus.size();
        double avg=corpus.stream().mapToInt(x->terms(x).size()).average().orElse(1);
        double k1=1.2,b=.75,score=0;
        for(String term:new HashSet<>(terms(q))){
            long df=corpus.stream().filter(x->terms(x).contains(term)).count();
            long tf=tokens.stream().filter(term::equals).count();
            double idf=Math.log(1+(N-df+.5)/(df+.5));
            score+=idf*(tf*(k1+1))/(tf+k1*(1-b+b*tokens.size()/avg));
        }
        return score;
    }
    static Map<String,Double> fuse(List<List<String>> rankings,int k){
        Map<String,Double> scores=new HashMap<>();
        for(var list:rankings){Set<String> seen=new HashSet<>();
            for(int i=0;i<list.size();i++)if(seen.add(list.get(i)))scores.merge(list.get(i),1.0/(k+i+1),Double::sum);}
        return scores;
    }
    @Test void exactTermsAndFusion(){
        var docs=List.of("database backup policy","database migration","healthy sleep guide");
        assertTrue(bm25("backup policy",docs.get(0),docs)>bm25("backup policy",docs.get(1),docs));
        var rank=fuse(List.of(List.of("A","B"),List.of("B","C")),60);
        assertTrue(rank.get("B")>rank.get("A"));
    }
}
