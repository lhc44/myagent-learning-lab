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
    @Autowired Workflow workflow;
    @Autowired SkillRegistry skills;
    @Autowired Delegation delegation;
    static Identity a(){return new Identity("alice","a",Set.of("SCOPE_read","SCOPE_draft"));}
    static Identity b(){return new Identity("bob","b",Set.of("SCOPE_read","SCOPE_draft"));}
    static Identity reviewer(){return new Identity("reviewer","a",Set.of("SCOPE_read","SCOPE_approve"));}
    @Test void crossTenantSession(){String sid=store.session(a());assertThrows(ResponseStatusException.class,()->store.own(b(),sid));}
    @Test void retrievalBeforeModel(){assertTrue(knowledge.search(a(),"B_ONLY_SYNTHETIC_SECRET").stream().noneMatch(h->h.id().equals("private-b")));assertTrue(knowledge.search(b(),"B_ONLY_SYNTHETIC_SECRET").stream().anyMatch(h->h.id().equals("private-b")));}
    @Test void contextPair(){var old=new Store.Turn("old","long answer");var next=new Store.Turn("new","answer");assertEquals(List.of(next),ContextBuilder.recent(List.of(next,old),ContextBuilder.cost(next)));}
    @Test void memoryOwnership(){String id=store.memory(a(),"synthetic preference");assertThrows(ResponseStatusException.class,()->store.forget(b(),id));store.forget(a(),id);assertTrue(store.memories(a()).stream().noneMatch(m->m.containsValue(id)));}
    @Test void approvalAtomicAndReplay(){String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");assertTrue(store.start(rid));String id=store.propose(a(),rid,"test note");assertEquals(id,store.propose(a(),rid,"test note"));String hash=Store.digest("save_note:v1\na\nalice\ntest note");
        assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,hash)); // cannot approve before model finishes
        store.finish(rid,sid,"draft","awaiting approval");
        assertEquals("WAITING_APPROVAL",store.state(rid));
        assertThrows(ResponseStatusException.class,()->store.approve(a(),id,hash));
        assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,"wrong"));
        store.approve(reviewer(),id,hash);assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,hash));
        assertEquals("SUCCEEDED",store.state(rid));
        assertEquals(1,store.notes(a()).stream().filter(m->m.containsValue(id)).count());
        assertTrue(store.notes(b()).stream().noneMatch(m->m.containsValue(id)));
    }
    @Test void cancelledRunCannotPropose(){String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");store.start(rid);store.cancel(a(),rid);assertThrows(IllegalArgumentException.class,()->store.propose(a(),rid,"no"));}
    @Test void cancelledApprovalCannotWrite(){
        String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");store.start(rid);
        String id=store.propose(a(),rid,"cancel me");store.finish(rid,sid,"draft","pending");
        store.cancel(a(),rid);assertEquals("CANCELLED",store.state(rid));
        assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,Store.digest("save_note:v1\na\nalice\ncancel me")));
        assertTrue(store.notes(a()).stream().noneMatch(m->m.containsValue(id)));
    }
    @Test void approvalSurvivesRecoveryWithoutReplay(){
        String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");store.start(rid);
        String id=store.propose(a(),rid,"resume note");store.finish(rid,sid,"draft","pending");
        // Startup recovery intentionally only interrupts uncheckpointed queued/running runs.
        store.interruptOld();assertEquals("WAITING_APPROVAL",store.state(rid));
        store.approve(reviewer(),id,Store.digest("save_note:v1\na\nalice\nresume note"));
        assertEquals("SUCCEEDED",store.state(rid));
    }
    @Test void ingestAndDelete(){
        String id=knowledge.ingest(a(),"合成资料","lab://source","唯一检索词雪松石");
        assertTrue(knowledge.search(a(),"雪松石").stream().anyMatch(h->h.id().startsWith(id+"#")));
        assertFalse(knowledge.search(b(),"雪松石").stream().anyMatch(h->h.id().startsWith(id+"#")));
        knowledge.delete(a(),id);
        assertFalse(knowledge.search(a(),"雪松石").stream().anyMatch(h->h.id().startsWith(id+"#")));
    }
    @Test void workflowKeepsEvidenceOrder(){var result=workflow.compare(a(),List.of("研究规范","运维变更"));assertEquals(2,result.size());assertEquals("研究规范",result.getFirst().query());assertTrue(result.stream().allMatch(b->b.status().equals("OK")));}
    @Test void delegatedAgentsHaveSeparateSessions() throws Exception {
        var children=delegation.submit(a(),List.of("研究规范","运维变更"));
        assertNotEquals(children.getFirst().sessionId(),children.getLast().sessionId());
        for(var child:children){
            assertThrows(ResponseStatusException.class,()->store.run(b(),child.runId()));
            for(int i=0;i<100&&!Set.of("SUCCEEDED","FAILED").contains(store.state(child.runId()));i++)Thread.sleep(50);
            assertEquals("SUCCEEDED",store.state(child.runId()));
            assertEquals(1,store.history(a(),child.sessionId()).size());
            assertTrue(store.events(a(),child.runId(),0).stream().anyMatch(e->e.containsValue("model.offline")));
        }
    }
    @Test void reviewedSkillOnly(){assertTrue(skills.instructions("research").contains("Research"));assertEquals("",skills.instructions("../research"));}
    @Test void offlineEndToEnd() throws Exception {String sid=store.session(a());String rid=runs.submit(a(),sid,"研究规范","research",null);for(int i=0;i<100&&!Set.of("SUCCEEDED","FAILED").contains(store.state(rid));i++)Thread.sleep(50);assertEquals("SUCCEEDED",store.state(rid));assertFalse(store.history(a(),sid).isEmpty());assertTrue(store.events(a(),rid,0).stream().anyMatch(e->e.containsValue("model.offline")));}
}
