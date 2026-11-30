package lab.agent;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.stereotype.Component;
@Component
public class Workflow implements AutoCloseable {
    final Knowledge knowledge;
    final ExecutorService pool=new ThreadPoolExecutor(2,2,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(8));
    Workflow(Knowledge knowledge){this.knowledge=knowledge;}
    record EvidenceBatch(String query,String status,List<Knowledge.Hit> evidence){}
    List<EvidenceBatch> compare(Identity p,List<String> queries){
        p.require("read");
        if(queries==null||queries.size()!=2||queries.stream().anyMatch(q->q==null||q.isBlank()||q.length()>120))throw new IllegalArgumentException("exactly two short queries");
        try{
            List<Callable<EvidenceBatch>> tasks=queries.stream().<Callable<EvidenceBatch>>map(q->()->new EvidenceBatch(q,"OK",knowledge.search(p,q))).toList();
            var jobs=pool.invokeAll(tasks,15,TimeUnit.SECONDS);List<EvidenceBatch> result=new ArrayList<>();
            for(int i=0;i<jobs.size();i++){
                try{result.add(jobs.get(i).get());}
                catch(ExecutionException|CancellationException e){result.add(new EvidenceBatch(queries.get(i),"FAILED_OR_TIMEOUT",List.of()));}
            }
            return List.copyOf(result);
        }catch(InterruptedException e){Thread.currentThread().interrupt();throw new IllegalStateException("interrupted");}
    }
    public void close(){pool.shutdownNow();}
}
