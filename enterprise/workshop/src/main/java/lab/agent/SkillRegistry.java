package lab.agent;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.springframework.stereotype.Component;
@Component
public class SkillRegistry {
    private static final Map<String,String> APPROVED=Map.of("research","skills/research/SKILL.md","health","skills/health/SKILL.md");
    public String instructions(String mode){
        String path=APPROVED.get(mode);
        if(path==null)return "";
        try(InputStream in=getClass().getClassLoader().getResourceAsStream(path)){
            if(in==null)throw new IllegalStateException("missing reviewed skill "+mode);
            byte[] bytes=in.readNBytes(8193);
            if(bytes.length>8192)throw new IllegalStateException("skill too large");
            return new String(bytes,StandardCharsets.UTF_8);
        }catch(IOException e){throw new IllegalStateException("cannot read skill",e);}
    }
}
