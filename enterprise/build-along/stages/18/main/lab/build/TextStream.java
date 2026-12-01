package lab.build;
import java.time.Duration;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactor.core.Disposables;
import reactor.core.publisher.Flux;
import reactor.core.scheduler.Schedulers;
import org.springframework.security.core.Authentication;

// Independent text-only stream. Never execute tools from partial chunks.
@RestController
class TextStream {
    final ObjectProvider<ChatModel> models;
    TextStream(ObjectProvider<ChatModel> models){this.models=models;}
    @PostMapping(value="/api/text-stream",produces="text/event-stream")
    SseEmitter stream(Authentication a, @RequestBody StageApi.Ask ask){
        StageApi.owner(a);
        if(ask==null||ask.question()==null||ask.question().isBlank()||ask.question().length()>2000)
            throw new IllegalArgumentException("question length");
        if(ask.mode()!=null&&!ask.mode().equals("chat"))throw new IllegalArgumentException("text stream only");
        SseEmitter emitter=new SseEmitter(30000L);
        var subscription=Disposables.swap();
        emitter.onCompletion(subscription::dispose);
        emitter.onTimeout(()->{subscription.dispose();emitter.complete();});
        emitter.onError(e->subscription.dispose());
        ChatModel model=models.getIfAvailable();
        Flux<String> chunks=model==null
            ? Flux.just("[OFFLINE] ",ask.question())
            : model.stream(new Prompt(ask.question()))
                .filter(r->r.getResult()!=null&&r.getResult().getOutput()!=null&&r.getResult().getOutput().getText()!=null)
                .map(r->r.getResult().getOutput().getText()).filter(s->!s.isEmpty());
        subscription.update(chunks.timeout(Duration.ofSeconds(25))
            .publishOn(Schedulers.boundedElastic())
            .subscribe(chunk->{
                try{emitter.send(SseEmitter.event().name("text.delta").data(chunk));}
                catch(Exception e){subscription.dispose();emitter.completeWithError(e);}
            },e->emitter.completeWithError(new IllegalStateException("stream failed")),
            ()->{try{emitter.send(SseEmitter.event().name("stream.completed").data("done"));emitter.complete();}
                catch(Exception e){emitter.completeWithError(e);}}));
        return emitter;
    }
}
