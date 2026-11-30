package lab.mcp;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpResource;
import org.springframework.ai.mcp.annotation.McpPrompt;
import io.modelcontextprotocol.spec.McpSchema.*;
import java.util.List;
@SpringBootApplication
public class KnowledgeMcp {
    public static void main(String[] args){SpringApplication.run(KnowledgeMcp.class,args);}
    @McpTool(name="public_guide",description="Read the fixed public research guide")
    public String guide(){return "Cite original evidence, dates and uncertainty.";}
    @McpResource(uri="guide://research",name="research-guide",description="Public guide")
    public String resource(){return guide();}
    @McpPrompt(name="research_report",description="Template for a research report")
    public GetPromptResult prompt(){return GetPromptResult.builder(List.of(new PromptMessage(Role.USER, TextContent.builder("Summarize the evidence, sources and unresolved questions.").build()))).description("Research report template").build();}
}
