package lab.agent;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:workshop;DB_CLOSE_DELAY=-1"})
class WorkshopTest {
    @Autowired Store store;
    @Autowired Knowledge knowledge;
    @Autowired Runs runs;
    static Identity a(){return new Identity("alice","a",Set.of("SCOPE_read","SCOPE_draft"));}
    static Identity b(){return new Identity("bob","b",Set.of("SCOPE_read","SCOPE_draft"));}
    static Identity reviewer(){return new Identity("reviewer","a",Set.of("SCOPE_read","SCOPE_approve"));}
    @Test void crossTenantSession(){String sid=store.session(a());assertThrows(ResponseStatusException.class,()->store.own(b(),sid));}
    @Test void retrievalBeforeModel(){assertTrue(knowledge.search(a(),"B_ONLY_SYNTHETIC_SECRET").stream().noneMatch(h->h.id().equals("private-b")));assertTrue(knowledge.search(b(),"B_ONLY_SYNTHETIC_SECRET").stream().anyMatch(h->h.id().equals("private-b")));}
    @Test void contextPair(){var old=new Store.Turn("old","long answer");var next=new Store.Turn("new","answer");assertEquals(List.of(next),ContextBuilder.recent(List.of(next,old),ContextBuilder.cost(next)));}
    @Test void memoryOwnership(){String id=store.memory(a(),"synthetic preference");assertThrows(ResponseStatusException.class,()->store.forget(b(),id));store.forget(a(),id);assertTrue(store.memories(a()).stream().noneMatch(m->m.containsValue(id)));}
    @Test void approvalAtomicAndReplay(){String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");assertTrue(store.start(rid));String id=store.propose(a(),rid,"test note");assertEquals(id,store.propose(a(),rid,"test note"));String hash=Store.digest("save_note:v1\na\nalice\ntest note");
        assertThrows(ResponseStatusException.class,()->store.approve(a(),id,hash));
        assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,"wrong"));
        store.approve(reviewer(),id,hash);assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,hash));
        assertEquals(1,store.notes(a()).stream().filter(m->m.containsValue(id)).count());
        assertTrue(store.notes(b()).stream().noneMatch(m->m.containsValue(id)));
    }
    @Test void cancelledRunCannotPropose(){String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");store.start(rid);store.cancel(a(),rid);assertThrows(IllegalArgumentException.class,()->store.propose(a(),rid,"no"));}
    @Test void offlineEndToEnd() throws Exception {String sid=store.session(a());String rid=runs.submit(a(),sid,"研究规范","research",null);for(int i=0;i<100&&!Set.of("SUCCEEDED","FAILED").contains(store.state(rid));i++)Thread.sleep(50);assertEquals("SUCCEEDED",store.state(rid));assertFalse(store.history(a(),sid).isEmpty());assertTrue(store.events(a(),rid,0).stream().anyMatch(e->e.containsValue("model.offline")));}
}
