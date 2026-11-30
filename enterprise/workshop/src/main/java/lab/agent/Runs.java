package lab.agent;
import java.util.*;
import java.util.concurrent.*;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@Service
public class Runs implements AutoCloseable {
    final Store store;final AgentRuntime runtime;final MeterRegistry metrics;
    final ThreadPoolExecutor executor=new ThreadPoolExecutor(2,2,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(16));
    Runs(Store store,AgentRuntime runtime,MeterRegistry metrics){this.store=store;this.runtime=runtime;this.metrics=metrics;}
    @Bean ApplicationRunner recover(){return args->store.interruptOld();}
    String submit(Identity p,String sid,String question,String mode,String publicQuery){
        p.require("read");if(question==null||question.isBlank()||question.length()>2000||mode==null||!Set.of("chat","research","health","draft","web","mcp").contains(mode))throw new IllegalArgumentException("invalid request");
        if(mode.equals("draft"))p.require("draft");
        if(mode.equals("web")&&(publicQuery==null||publicQuery.isBlank()||publicQuery.length()>120))throw new IllegalArgumentException("explicit public query required");
        String rid=store.createRun(p,sid,question,mode);store.event(rid,"run.queued","queued");
        try{executor.execute(()->{
            if(!store.start(rid))return;
            store.event(rid,"run.started","running");
            var timer=io.micrometer.core.instrument.Timer.start(metrics);
            try{String a=runtime.run(p,sid,rid,question,mode,publicQuery);store.finish(rid,sid,question,a);}
            catch(Exception e){store.fail(rid,e.getClass().getSimpleName());}
            finally{metrics.counter("agent.runs","state",store.state(rid)).increment();timer.stop(metrics.timer("agent.run.duration"));}
        });}catch(RejectedExecutionException e){store.fail(rid,"queue full");}
        return rid;
    }
    public void close(){executor.shutdownNow();}
}
