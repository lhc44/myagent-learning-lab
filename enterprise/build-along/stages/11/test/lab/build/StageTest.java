package lab.build;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class StageTest {
    @Autowired StageApi api;

    @Test void offlineChat(){
        
        var r=api.chat(new StageApi.Ask("Hello","chat",null));
        assertEquals("OFFLINE",r.provider());assertTrue(r.answer().contains("Hello"));
    }






}
