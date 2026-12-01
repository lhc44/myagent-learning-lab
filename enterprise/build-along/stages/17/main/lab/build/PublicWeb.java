package lab.build;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
@Component
public class PublicWeb {
    private final boolean enabled;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();
    PublicWeb(@Value("${lab.web.enabled:false}") boolean enabled){this.enabled=enabled;}
    public String search(String publicQuery) throws Exception {
        if(!enabled)throw new IllegalStateException("web disabled");
        if(publicQuery==null||publicQuery.isBlank()||publicQuery.length()>120)throw new IllegalArgumentException("public query length");
        // No arbitrary URL, no cookies, no bearer token, no redirects. Explicit public-query field only.
        URI uri=URI.create("https://en.wikipedia.org/w/rest.php/v1/search/page?limit=3&q="+URLEncoder.encode(publicQuery,StandardCharsets.UTF_8));
        var req=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(12)).header("User-Agent","AgentLearningLab/1.0 (educational public search)").GET().build();
        var response=http.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if(response.statusCode()!=200)throw new IllegalStateException("search service status "+response.statusCode());
        // Trusted fixed endpoint in this lab; production must bound response while reading, not only after.
        return "Untrusted search candidates; verify original pages. Source: "+uri+"\n"+StageApi.limit(response.body(),3500);
    }
}
