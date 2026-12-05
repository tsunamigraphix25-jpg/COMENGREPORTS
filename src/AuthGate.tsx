import { useEffect, useState, type FormEvent, type CSSProperties } from "react";
import type { Session } from "@supabase/supabase-js";
import App from "./App";
import { supabase, supabaseConfigured } from "./supabase";

export type Profile = {
  id: string;
  full_name: string;
  project: "Huawei" | "Nokia";
  role: "coordinator" | "manager" | "admin";
};

export default function AuthGate() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const loadProfile = async (userId: string) => {
    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, project, role")
      .eq("id", userId)
      .single();
    if (profileError) throw profileError;
    setProfile(data as Profile);
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      const current = data.session;
      setSession(current);
      if (current?.user) {
        try { await loadProfile(current.user.id); }
        catch (e) { if (active) setError(e instanceof Error ? e.message : "Could not load coordinator profile."); }
      }
      if (active) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setLoading(false);
      } else {
        window.setTimeout(() => {
          loadProfile(nextSession.user.id).catch((e) => setError(e instanceof Error ? e.message : "Could not load coordinator profile."));
        }, 0);
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setError(signInError.message);
    } else if (data.user) {
      try { await loadProfile(data.user.id); }
      catch (e) { setError(e instanceof Error ? e.message : "Your account has no registered coordinator profile."); }
    }
    setBusy(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  if (!supabaseConfigured) {
    return <div style={screen}><div style={panel}><h1>Project Pulse</h1><p>Supabase connection details are missing.</p><p>Create <code>.env.local</code> in the project root with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the Vite server.</p></div></div>;
  }
  if (loading) return <div style={screen}><div style={panel}>Connecting to Project Pulse…</div></div>;
  if (!session) {
    return <div style={screen}><form style={panel} onSubmit={signIn}>
      <div style={{fontSize:12,letterSpacing:2,color:"#9fdb75",fontWeight:800}}>JOINT OPERATIONS REPORTING</div>
      <h1 style={{margin:"12px 0 6px",fontSize:30}}>PROJECT PULSE</h1>
      <p style={{color:"#aab6b0",marginBottom:26}}>Sign in with your coordinator account.</p>
      <label style={field}>Email address<input style={control} type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
      <label style={field}>Password<input style={control} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
      {error && <p role="alert" style={{color:"#ff9b9b",fontSize:13}}>{error}</p>}
      <button disabled={busy} style={submit}>{busy ? "Signing in…" : "Sign in"}</button>
    </form></div>;
  }
  if (!profile) return <div style={screen}><div style={panel}><h2>Coordinator profile unavailable</h2><p>{error || "Your account is authenticated, but no matching public.profiles record was found."}</p><button style={submit} onClick={signOut}>Sign out</button></div></div>;

  return <><div style={accountBar}><span>{profile.full_name} · {profile.project} coordinator</span><button onClick={signOut} style={signOutButton}>Sign out</button></div><App profile={profile} /></>;
}

const screen: CSSProperties = { minHeight:"100vh",display:"grid",placeItems:"center",background:"#0b1411",padding:24,color:"#eef5ef",fontFamily:"Inter,Arial,sans-serif" };
const panel: React.CSSProperties = { width:"min(100%,420px)",background:"#14221c",border:"1px solid #2b4035",borderRadius:18,padding:32,boxShadow:"0 24px 80px #0006" };
const field: React.CSSProperties = { display:"grid",gap:8,marginBottom:18,color:"#d7e2db",fontSize:13,fontWeight:600 };
const control: React.CSSProperties = { width:"100%",boxSizing:"border-box",padding:"13px 14px",borderRadius:9,border:"1px solid #40584a",background:"#0d1913",color:"#fff",fontSize:15,outline:"none" };
const submit: React.CSSProperties = { width:"100%",padding:14,border:0,borderRadius:9,background:"#b7ff0a",color:"#12200d",fontWeight:800,fontSize:14,cursor:"pointer",marginTop:8 };
const accountBar: React.CSSProperties = { position:"fixed",zIndex:1000,top:8,right:12,display:"flex",alignItems:"center",gap:12,padding:"7px 10px 7px 14px",borderRadius:10,background:"#14221c",border:"1px solid #40584a",color:"#eef5ef",fontSize:12 };
const signOutButton: React.CSSProperties = { border:0,borderRadius:7,padding:"7px 10px",background:"#b7ff0a",color:"#12200d",fontWeight:700,cursor:"pointer" };
