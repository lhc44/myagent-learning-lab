package lab.build;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.Authentication;
@SpringBootTest
class StageTest {
    @Autowired StageApi api;
    static Authentication alice(){return UsernamePasswordAuthenticationToken.authenticated("alice","",AuthorityUtils.createAuthorityList("SCOPE_read","SCOPE_draft","TENANT_A"));}
    static Authentication bob(){return UsernamePasswordAuthenticationToken.authenticated("bob","",AuthorityUtils.createAuthorityList("SCOPE_read","SCOPE_draft","TENANT_B"));}
    @Test void offlineChat(){
        String id=api.session(alice()).get("id");
        var r=api.chat(alice(), id, new StageApi.Ask("Hello","chat",null));
        assertEquals("OFFLINE",r.provider());assertTrue(r.answer().contains("Hello"));
    }
    @Test void toolResult(){
        String id=api.session(alice()).get("id");
        var r=api.chat(alice(), id, new StageApi.Ask("Guide","guide",null));
        assertTrue(r.answer().contains("Guide G1"));assertTrue(r.events().contains("tool:read_guide"));
    }
    @Test void historyAndMemory(){
        String id=api.session(alice()).get("id");
        api.chat(alice(), id,new StageApi.Ask("青松","chat",null));
        assertEquals(1,api.context(alice(), id,"青松").recent().size());
        String m=api.remember(alice(), new StageApi.MemoryInput("short answers")).get("id");
        assertTrue(api.context(alice(), id,"青松").memories().contains("short answers"));
        api.forget(alice(), m);
        assertFalse(api.memories(alice()).containsKey(m));
        var old=new ContextState.Turn("old","long answer");var recent=new ContextState.Turn("new","answer");
        assertEquals(java.util.List.of(recent),ContextState.recent(java.util.List.of(old,recent),17));
    }
    @Test void knowledge(){
        String d=api.ingest(alice(), new StageApi.DocInput("test","lab://demo","雪松石 requires review")).get("id");
        assertTrue(api.search(alice(), "雪松石").toString().contains(d));
        api.delete(alice(), d);assertFalse(api.search(alice(), "雪松石").toString().contains(d));
        assertEquals(2,Knowledge.split("a".repeat(401)).size());
    }
    @Test void webRequiresExplicitQuery(){
        String id=api.session(alice()).get("id");
        assertThrows(IllegalArgumentException.class,()->api.chat(alice(), id,new StageApi.Ask("private","web",null)));
    }
    @Autowired SkillRegistry skills;
    @Test void reviewedSkill(){assertFalse(skills.instructions("research").isBlank());assertEquals("",skills.instructions("../research"));}
    @Test void tenantIsolation(){
        String id=api.session(alice()).get("id");
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->api.context(bob(),id,"x"));
        String doc=api.ingest(alice(),new StageApi.DocInput("test","lab://demo","private unique")).get("id");
        assertFalse(api.search(bob(),"private unique").toString().contains(doc));
    }
}
