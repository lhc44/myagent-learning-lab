package lab.agent;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@Repository
public class Store {
    final JdbcTemplate db;
    public Store(JdbcTemplate db){this.db=db;}
    static String id(){return UUID.randomUUID().toString();}
    static ResponseStatusException missing(){return new ResponseStatusException(HttpStatus.NOT_FOUND);}
    static String limit(String s,int n){return s.length()<=n?s:s.substring(0,n);}
    String session(Identity p){p.require("read");String id=id();db.update("INSERT INTO sessions VALUES (?,?,?)",id,p.user(),p.tenant());return id;}
    void own(Identity p,String sid){
        p.require("read");
        if(db.queryForObject("SELECT COUNT(*) FROM sessions WHERE id=? AND owner_id=? AND tenant=?",Integer.class,sid,p.user(),p.tenant())==0) throw missing();
    }
    record Turn(long id,String question,String answer){ Turn(String q,String a){this(0,q,a);} }
    List<Turn> history(Identity p,String sid){
        own(p,sid);
        return db.query("SELECT id,question,answer FROM turns WHERE session_id=? ORDER BY id DESC LIMIT 100",(r,i)->new Turn(r.getLong(1),r.getString(2),r.getString(3)),sid);
    }
    String memory(Identity p,String value){
        p.require("read");if(value==null||value.isBlank()||value.length()>500)throw new IllegalArgumentException("memory length");
        String id=id();db.update("INSERT INTO memories VALUES (?,?,?,?)",id,p.user(),p.tenant(),value);return id;
    }
    List<Map<String,Object>> memories(Identity p){p.require("read");return db.queryForList("SELECT id,text_value FROM memories WHERE owner_id=? AND tenant=? ORDER BY id LIMIT 100",p.user(),p.tenant());}
    void forget(Identity p,String id){p.require("read");if(db.update("DELETE FROM memories WHERE id=? AND owner_id=? AND tenant=?",id,p.user(),p.tenant())==0)throw missing();}
    String createRun(Identity p,String sid,String question,String mode){
        own(p,sid);String id=id();
        db.update("INSERT INTO runs(id,session_id,state,question,mode) VALUES (?,?,'QUEUED',?,?)",id,sid,question,mode);
        return id;
    }
    Map<String,Object> run(Identity p,String rid){
        var list=db.queryForList("SELECT r.* FROM runs r JOIN sessions s ON r.session_id=s.id WHERE r.id=? AND s.owner_id=? AND s.tenant=?",rid,p.user(),p.tenant());
        p.require("read");if(list.isEmpty())throw missing();return list.getFirst();
    }
    String state(String rid){return db.queryForObject("SELECT state FROM runs WHERE id=?",String.class,rid);}
    boolean start(String rid){return db.update("UPDATE runs SET state='RUNNING' WHERE id=? AND state='QUEUED'",rid)==1;}
    void event(String rid,String kind,String detail){db.update("INSERT INTO events(run_id,kind,detail) VALUES (?,?,?)",rid,kind,limit(detail,500));}
    List<Map<String,Object>> events(Identity p,String rid,long after){
        run(p,rid);return db.queryForList("SELECT seq,kind,detail FROM events WHERE run_id=? AND seq>? ORDER BY seq LIMIT 100",rid,after);
    }
    @Transactional
    public void finish(String rid,String sid,String q,String answer){
        String current=db.queryForObject("SELECT state FROM runs WHERE id=? FOR UPDATE",String.class,rid);
        if(!"RUNNING".equals(current))return;
        boolean pending=db.queryForObject("SELECT COUNT(*) FROM approvals WHERE run_id=? AND state='PENDING'",Integer.class,rid)>0;
        String next=pending?"WAITING_APPROVAL":"SUCCEEDED";
        if(db.update("UPDATE runs SET state=?,answer=? WHERE id=? AND state='RUNNING'",next,limit(answer,8000),rid)==1){
            db.update("INSERT INTO turns(session_id,question,answer) VALUES (?,?,?)",sid,q,limit(answer,8000));
            event(rid,pending?"run.waiting_approval":"run.completed","answer stored");
        }
    }
    @Transactional public void fail(String rid,String kind){
        if(db.update("UPDATE runs SET state='FAILED' WHERE id=? AND state IN ('QUEUED','RUNNING')",rid)==1){
            invalidate(rid);event(rid,"run.failed",kind);
        }
    }
    @Transactional public void cancel(Identity p,String rid){
        run(p,rid);
        if(db.update("UPDATE runs SET state='CANCELLED' WHERE id=? AND state IN ('QUEUED','RUNNING','WAITING_APPROVAL')",rid)==1){
            invalidate(rid);event(rid,"run.cancelled","pending approval revoked");
        }
    }
    private void invalidate(String rid){db.update("UPDATE approvals SET state='REVOKED' WHERE run_id=? AND state='PENDING'",rid);}
    // Local single-instance startup recovery; never silently replay an unknown external write.
    @Transactional public void interruptOld(){
        db.update("UPDATE runs SET state='INTERRUPTED' WHERE state IN ('RUNNING','QUEUED')");
        db.update("UPDATE approvals SET state='REVOKED' WHERE state='PENDING' AND run_id IN (SELECT id FROM runs WHERE state='INTERRUPTED')");
    }
    static String digest(String value){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));}
        catch(Exception e){throw new IllegalStateException(e);}
    }
    @Transactional
    public String propose(Identity p,String rid,String draft){
        p.require("draft");run(p,rid);
        // Lock the run row so cancellation and proposal creation are ordered.
        String current=db.queryForObject("SELECT state FROM runs WHERE id=? FOR UPDATE",String.class,rid);
        if(!"RUNNING".equals(current)||draft==null||draft.isBlank()||draft.length()>500)throw new IllegalArgumentException("invalid proposal");
        String hash=digest("save_note:v1\n"+p.tenant()+"\n"+p.user()+"\n"+draft);
        var existing=db.queryForList("SELECT id FROM approvals WHERE run_id=? AND digest=?",String.class,rid,hash);
        if(!existing.isEmpty())return existing.getFirst();
        if(db.queryForObject("SELECT COUNT(*) FROM approvals WHERE run_id=?",Integer.class,rid)>0)
            throw new IllegalArgumentException("one proposal per run");
        String id=id();db.update("INSERT INTO approvals(id,run_id,owner_id,tenant,draft,digest,expires_at,state) VALUES (?,?,?,?,?,?,?,'PENDING')",id,rid,p.user(),p.tenant(),draft,hash,Instant.now().plusSeconds(600).toEpochMilli());
        return id;
    }
    List<Map<String,Object>> approvals(Identity p){
        p.require("approve");
        return db.queryForList("SELECT a.id,a.owner_id,a.draft,a.digest,a.expires_at,a.state FROM approvals a JOIN runs r ON r.id=a.run_id WHERE a.tenant=? AND a.state='PENDING' AND r.state='WAITING_APPROVAL' AND a.expires_at>? AND a.owner_id<>?",p.tenant(),Instant.now().toEpochMilli(),p.user());
    }
    @Transactional
    public void approve(Identity p,String id,String hash){
        p.require("approve");
        var ids=db.queryForList("SELECT run_id FROM approvals WHERE id=? AND tenant=?",String.class,id,p.tenant());
        if(ids.isEmpty())throw missing();
        String rid=ids.getFirst();
        // Global lock order: run first, approval second (also used by cancellation).
        String current=db.queryForObject("SELECT state FROM runs WHERE id=? FOR UPDATE",String.class,rid);
        if(!"WAITING_APPROVAL".equals(current))throw new ResponseStatusException(HttpStatus.CONFLICT,"run not waiting");
        var rows=db.query("SELECT owner_id,tenant,draft,digest,expires_at,state FROM approvals WHERE id=? AND tenant=? FOR UPDATE",
            (r,i)->new String[]{r.getString(1),r.getString(2),r.getString(3),r.getString(4),r.getString(5),r.getString(6)},id,p.tenant());
        if(rows.isEmpty())throw missing();String[] a=rows.getFirst();
        if(a[0].equals(p.user())||!"PENDING".equals(a[5])||!a[3].equals(hash)||Long.parseLong(a[4])<=Instant.now().toEpochMilli())
            throw new ResponseStatusException(HttpStatus.CONFLICT,"invalid or consumed approval");
        // Local database action: approval consumption + effect in one transaction.
        db.update("INSERT INTO notes VALUES (?,?,?,?)",id,a[0],a[1],a[2]);
        db.update("UPDATE approvals SET state='APPLIED',reviewer=? WHERE id=?",p.user(),id);
        db.update("UPDATE runs SET state='SUCCEEDED' WHERE id=?",rid);
        event(rid,"run.approved","local note committed");
    }
    List<Map<String,Object>> notes(Identity p){p.require("read");return db.queryForList("SELECT id,body FROM notes WHERE owner_id=? AND tenant=?",p.user(),p.tenant());}
}
