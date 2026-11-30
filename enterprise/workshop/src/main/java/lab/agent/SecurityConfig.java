package lab.agent;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
@Configuration
public class SecurityConfig {
    @Bean @Profile("!oidc")
    UserDetailsService demoUsers(@Value("${lab.demo.password}") String pwd) {
        return new InMemoryUserDetailsManager(
            User.withUsername("alice").password("{noop}"+pwd).authorities("SCOPE_read","SCOPE_draft","TENANT_A").build(),
            User.withUsername("reviewer").password("{noop}"+pwd).authorities("SCOPE_read","SCOPE_approve","TENANT_A").build(),
            User.withUsername("bob").password("{noop}"+pwd).authorities("SCOPE_read","SCOPE_draft","TENANT_B").build());
    }
    private HttpSecurity base(HttpSecurity h) throws Exception {
        return h.csrf(csrf->csrf.disable()) // machine API only; no browser cookies or form login
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a->a.requestMatchers("/actuator/health").permitAll().anyRequest().authenticated());
    }
    @Bean @Profile("!oidc")
    SecurityFilterChain demo(HttpSecurity h) throws Exception { return base(h).httpBasic(Customizer.withDefaults()).build(); }
    @Bean @Profile("oidc")
    SecurityFilterChain jwt(HttpSecurity h) throws Exception { return base(h).oauth2ResourceServer(o->o.jwt(Customizer.withDefaults())).build(); }
}
