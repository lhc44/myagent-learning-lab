package lab.build;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.messages.*;
import org.springframework.ai.session.*;
import org.springframework.ai.session.compaction.*;
import static org.junit.jupiter.api.Assertions.*;

// Actual Spring AI 2.1 session service, not a hand-written simulation.
class SessionApiTest {
    @Test void logAndActiveViewAreDifferent(){
        SessionService service=DefaultSessionService.builder()
            .sessionRepository(InMemorySessionRepository.builder().build()).build();
        var session=service.create(CreateSessionRequest.builder().build());
        String id=session.id();
        for(int i=1;i<=3;i++){
            service.appendMessage(id,new UserMessage("Question "+i));
            service.appendMessage(id,new AssistantMessage("Answer "+i));
        }
        assertEquals(6,service.getMessages(id).size());
        var result=service.compact(id,request->true,
            WindowCompactionStrategy.builder().lastTurns(1).build());
        assertFalse(result.isUnchanged());
        assertEquals(6,service.getMessages(id).size());
        var active=service.getActiveMessages(id);
        assertEquals(2,active.size());
        assertTrue(active.getFirst().getText().contains("3"));
        assertTrue(active.getLast().getText().contains("3"));
    }
}
