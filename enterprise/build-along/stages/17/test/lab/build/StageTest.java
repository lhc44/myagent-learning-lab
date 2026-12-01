package lab.build;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class StageTest {
    @Autowired StageApi api;

    @Test void offlineChat(){
        String id=api.session().get("id");
        var r=api.chat(id, new StageApi.Ask("Hello","chat",null));
        assertEquals("OFFLINE",r.provider());assertTrue(r.answer().contains("Hello"));
    }
    @Test void toolResult(){
        String id=api.session().get("id");
        var r=api.chat(id, new StageApi.Ask("Guide","guide",null));
        assertTrue(r.answer().contains("Guide G1"));assertTrue(r.events().contains("tool:read_guide"));
    }
    @Test void historyAndMemory(){
        String id=api.session().get("id");
        api.chat(id,new StageApi.Ask("青松","chat",null));
        assertEquals(1,api.context(id,"青松").recent().size());
        String m=api.remember(new StageApi.MemoryInput("short answers")).get("id");
        assertTrue(api.context(id,"青松").memories().contains("short answers"));
        api.forget(m);
        assertFalse(api.memories().containsKey(m));
        var old=new ContextState.Turn("old","long answer");var recent=new ContextState.Turn("new","answer");
        assertEquals(java.util.List.of(recent),ContextState.recent(java.util.List.of(old,recent),17));
    }
    @Test void knowledge(){
        String d=api.ingest(new StageApi.DocInput("test","lab://demo","雪松石 requires review")).get("id");
        assertTrue(api.search("雪松石").toString().contains(d));
        api.delete(d);assertFalse(api.search("雪松石").toString().contains(d));
        assertEquals(2,Knowledge.split("a".repeat(401)).size());
    }
    @Test void webRequiresExplicitQuery(){
        String id=api.session().get("id");
        assertThrows(IllegalArgumentException.class,()->api.chat(id,new StageApi.Ask("private","web",null)));
    }
    @Autowired SkillRegistry skills;
    @Test void reviewedSkill(){assertFalse(skills.instructions("research").isBlank());assertEquals("",skills.instructions("../research"));}

}
