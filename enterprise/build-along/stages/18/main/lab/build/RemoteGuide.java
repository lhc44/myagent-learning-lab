package lab.build;
import java.util.*;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
@Component
public class RemoteGuide {
    final ObjectProvider<ToolCallbackProvider> providers;
    RemoteGuide(ObjectProvider<ToolCallbackProvider> providers){this.providers=providers;}
    String read(){
        List<ToolCallback> matching=providers.orderedStream()
            .flatMap(p->Arrays.stream(p.getToolCallbacks()))
            .filter(t->{String n=t.getToolDefinition().name();return n.equals("public_guide")||n.endsWith("_public_guide");}).toList();
        if(matching.size()!=1)throw new IllegalStateException("Enable mcp profile with the single trusted local server");
        // Fixed public-only operation: no identity, history or secrets are passed to the server.
        return StageApi.limit(matching.getFirst().call("{}"),1800);
    }
}
