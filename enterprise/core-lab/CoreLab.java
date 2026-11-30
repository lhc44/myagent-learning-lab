import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;

// Offline teaching lab. No network, model, persistent storage or actual business writes.
public class CoreLab {
    record Principal(String tenant, String user, Set<String> scopes) {}
    record Turn(String id, List<String> messages, int estimatedTokens) {
        Turn { messages = List.copyOf(messages); if (estimatedTokens < 0) throw new IllegalArgumentException(); }
    }
    record Document(String tenant, String id, String text) {}
    record Approval(String owner, String tenant, String action, String digest, Instant expires) {}
    static final class Budget {
        private int remaining;
        Budget(int remaining) { if (remaining < 0) throw new IllegalArgumentException(); this.remaining = remaining; }
        synchronized void consume() { if (remaining == 0) throw new IllegalStateException("budget exhausted"); remaining--; }
    }
    // Reserve system, current request, tool schema and output budget before calling.
    // This toy estimator is not a model tokenizer. Never split a complete turn.
    static List<Turn> context(List<Turn> history, int budget) {
        if (budget < 0) throw new IllegalArgumentException();
        List<Turn> kept = new ArrayList<>();
        for (int i = history.size()-1; i >= 0; i--) {
            Turn t = history.get(i);
            if (t.estimatedTokens() > budget) break;
            kept.add(t); budget -= t.estimatedTokens();
        }
        Collections.reverse(kept);
        return List.copyOf(kept);
    }
    static void require(Principal p, String scope) {
        if (!p.scopes().contains(scope)) throw new SecurityException("forbidden");
    }
    static List<Document> retrieve(Principal p, List<Document> docs, String query) {
        require(p, "read");
        return docs.stream().filter(d -> d.tenant().equals(p.tenant()))
            .filter(d -> d.text().contains(query)).toList();
    }
    static String hash(String canonicalParams) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
            .digest(canonicalParams.getBytes(StandardCharsets.UTF_8)));
    }
    static final class ApprovalGate {
        private final Map<String, Approval> pending = new HashMap<>();
        private final Set<String> used = new HashSet<>();
        synchronized void approve(String id, Principal requester, Principal approver,
                                  String action, String canonicalParams, Instant expiry) throws Exception {
            require(requester, "write"); require(approver, "approve");
            if (!requester.tenant().equals(approver.tenant()) || requester.user().equals(approver.user())
                || pending.containsKey(id) || used.contains(id)) throw new SecurityException("invalid approval");
            pending.put(id, new Approval(requester.user(), requester.tenant(), action, hash(canonicalParams), expiry));
        }
        synchronized void authorizeOnce(String id, Principal p, String action, String canonicalParams, Instant now) throws Exception {
            require(p, "write"); Approval a = pending.get(id);
            if (a == null || used.contains(id) || !a.owner().equals(p.user()) || !a.tenant().equals(p.tenant())
                || !a.action().equals(action) || !a.digest().equals(hash(canonicalParams)) || !now.isBefore(a.expires()))
                throw new SecurityException("approval invalid");
            // Teaching only: production must atomically claim and persist the execution intent,
            // check approver's current authority and reconcile unknown downstream outcomes.
            used.add(id);
        }
    }
    interface Checked { void run() throws Exception; }
    static int checks;
    static void check(boolean ok) { if (!ok) throw new AssertionError(); checks++; }
    static void rejects(Class<? extends Exception> type, Checked c) throws Exception {
        try { c.run(); } catch (Exception e) { if (!type.isInstance(e)) throw e; checks++; return; }
        throw new AssertionError("expected " + type.getSimpleName());
    }
    public static void main(String[] args) throws Exception {
        var p = new Principal("A", "alice", Set.of("read", "write"));
        var other = new Principal("B", "bob", Set.of("read", "write"));
        var manager = new Principal("A", "manager", Set.of("approve"));
        var revoked = new Principal("A", "alice", Set.of("read"));
        var turns = List.of(new Turn("1", List.of("user", "assistant"), 10),
            new Turn("2", List.of("user", "assistant:tool_call", "tool:result", "assistant"), 15));
        check(context(turns, 16).equals(List.of(turns.get(1))));
        check(context(turns, 14).isEmpty());
        check(context(turns, 25).equals(turns));
        var budget = new Budget(1); budget.consume();
        rejects(IllegalStateException.class, budget::consume);
        var docs = List.of(new Document("A", "a", "public guide"), new Document("B", "b", "private guide"));
        check(retrieve(p, docs, "guide").stream().map(Document::id).toList().equals(List.of("a")));
        rejects(SecurityException.class, () -> retrieve(manager, docs, "guide"));
        var now = Instant.parse("2026-01-01T00:00:00Z");
        var gate = new ApprovalGate();
        gate.approve("1", p, manager, "send", "target=demo", now.plusSeconds(60));
        rejects(SecurityException.class, () -> gate.authorizeOnce("1", other, "send", "target=demo", now));
        rejects(SecurityException.class, () -> gate.authorizeOnce("1", p, "send", "target=changed", now));
        rejects(SecurityException.class, () -> gate.authorizeOnce("1", revoked, "send", "target=demo", now));
        rejects(SecurityException.class, () -> gate.authorizeOnce("1", p, "send", "target=demo", now.plusSeconds(60)));
        gate.authorizeOnce("1", p, "send", "target=demo", now); check(true);
        rejects(SecurityException.class, () -> gate.authorizeOnce("1", p, "send", "target=demo", now));
        System.out.println("PASS: " + checks + " offline checks");
    }
}
