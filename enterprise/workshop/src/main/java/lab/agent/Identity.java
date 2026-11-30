package lab.agent;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
public record Identity(String user, String tenant, Set<String> scopes) {
    static Identity from(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Set<String> s=auth.getAuthorities().stream().map(a->a.getAuthority()).collect(Collectors.toUnmodifiableSet());
        if (auth instanceof JwtAuthenticationToken jwt) {
            String t=jwt.getToken().getClaimAsString("tenant_id");
            String sub=jwt.getToken().getSubject();
            if(t==null || !t.matches("[A-Za-z0-9_-]{1,80}") || sub==null || sub.length()>180)
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Missing trusted tenant or subject");
            return new Identity(sub,t,s);
        }
        String tenant=s.contains("TENANT_B")?"b":"a";
        return new Identity(auth.getName(),tenant,s);
    }
    void require(String scope) { if(!scopes.contains("SCOPE_"+scope)) throw new ResponseStatusException(HttpStatus.FORBIDDEN); }
}
