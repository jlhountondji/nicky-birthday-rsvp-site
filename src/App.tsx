import { useEffect, useState } from "react";
import { CalendarDays, MapPin, CheckCircle2, PartyPopper, Heart, LockKeyhole, Users, Download, X, ChevronDown, Volume2, VolumeX } from "lucide-react";
import { hasSupabase, supabase } from "./supabase";

type RSVP = {
  id: string; full_name: string; attending: boolean;
  guest_count: number; message: string | null; created_at: string;
};

const MAP_URL = "https://maps.app.goo.gl/3Nj3FUHAEYVWYBGx8";
const DIRECTIONS = "Zopah, fin des pavés Kérékou. Après la maison Kérékou, continuer en regardant sur la gauche. Troisième rue à gauche après l'hôtel Babylone, deux rues avant le rond-point du nouveau marché de gros Tokpa. Deuxième immeuble sur la gauche, juste à côté du bar-restaurant The Place.";

function App() {
  const [invitationOpened, setInvitationOpened] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [sent, setSent] = useState(false);
  const [closeHint, setCloseHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fullName, setFullName] = useState("");
  const [attending, setAttending] = useState("yes");
  const [guestCount, setGuestCount] = useState("1");
  const [message, setMessage] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [admin, setAdmin] = useState(false);
  const [rows, setRows] = useState<RSVP[]>([]);
  const [adminError, setAdminError] = useState("");
  const [musicOn, setMusicOn] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(true);

  useEffect(() => {
    document.title = "Nicky's Birthday — RSVP";
    const audio = document.getElementById("birthday-music") as HTMLAudioElement | null;
    if (audio) audio.volume = 0.24;

    const clearMediaNotification = () => {
      // Évite de laisser une session audio affichée dans les contrôles multimédias du téléphone.
      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.metadata = null;
          navigator.mediaSession.playbackState = "none";
          (["play", "pause", "stop", "seekbackward", "seekforward", "seekto", "previoustrack", "nexttrack"] as MediaSessionAction[])
            .forEach(action => {
              try { navigator.mediaSession.setActionHandler(action, null); } catch { /* action non prise en charge */ }
            });
        } catch { /* Media Session indisponible ou limitée par le navigateur */ }
      }
    };
    const stopMusic = () => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      }
      clearMediaNotification();
      setMusicOn(false);
    };
    const pauseMusicWhenHidden = () => {
      if (document.visibilityState === "hidden" || document.hidden) stopMusic();
    };
    document.addEventListener("visibilitychange", pauseMusicWhenHidden);
    window.addEventListener("pagehide", stopMusic);
    window.addEventListener("blur", pauseMusicWhenHidden);

    // Les transitions de contenu ne commencent qu'après l'ouverture de l'enveloppe.
    if (!invitationOpened) {
      return () => {
        document.removeEventListener("visibilitychange", pauseMusicWhenHidden);
        window.removeEventListener("pagehide", stopMusic);
        window.removeEventListener("blur", pauseMusicWhenHidden);
      };
    }
    const revealItems = document.querySelectorAll<HTMLElement>(".reveal, .reveal-item");
    if (!("IntersectionObserver" in window)) {
      revealItems.forEach(item => item.classList.add("is-visible"));
      return () => {
        document.removeEventListener("visibilitychange", pauseMusicWhenHidden);
        window.removeEventListener("pagehide", stopMusic);
        window.removeEventListener("blur", pauseMusicWhenHidden);
      };
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));

    const closingSection = document.querySelector<HTMLElement>(".closing");
    const footer = document.querySelector<HTMLElement>(".site-footer");
    const lastPageObserver = new IntersectionObserver(entries => {
      const onLastPage = entries.some(entry => entry.isIntersecting);
      setShowScrollHint(!onLastPage);
    }, { threshold: 0.18 });
    if (closingSection) lastPageObserver.observe(closingSection);
    if (footer) lastPageObserver.observe(footer);

    return () => {
      observer.disconnect();
      lastPageObserver.disconnect();
      document.removeEventListener("visibilitychange", pauseMusicWhenHidden);
      window.removeEventListener("pagehide", stopMusic);
        window.removeEventListener("blur", pauseMusicWhenHidden);
    };
  }, [invitationOpened]);

  async function openInvitation() {
    if (isOpening || invitationOpened) return;
    setIsOpening(true);
    const audio = document.getElementById("birthday-music") as HTMLAudioElement | null;
    if (audio) {
      try { await audio.play(); setMusicOn(true); }
      catch { setMusicOn(false); }
    }
    window.setTimeout(() => setInvitationOpened(true), 900);
  }

  async function toggleMusic() {
    const audio = document.getElementById("birthday-music") as HTMLAudioElement | null;
    if (!audio) return;
    if (musicOn) {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.metadata = null;
          navigator.mediaSession.playbackState = "none";
        } catch { /* Media Session indisponible */ }
      }
      setMusicOn(false);
    } else {
      try {
        audio.muted = false;
        await audio.play();
        setMusicOn(true);
      } catch {
        setError("La musique n'a pas pu démarrer. Réessaie.");
      }
    }
  }

  function finishRSVP() {
    window.close();
    setCloseHint(true);
  }

  async function submitRSVP(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName.trim()) {
      setError("Renseigne ton nom et prénom.");
      return;
    }
    if (!supabase) {
      setError("Le formulaire sera activé après la connexion de la base de données Supabase.");
      return;
    }
    setBusy(true);
    try {
      const { error: insertError } = await supabase.from("rsvps").insert({
        full_name: fullName.trim(),
        attending: attending === "yes",
        guest_count: attending === "yes" ? Number(guestCount) : 0,
        message: message.trim() || null
      });
      if (insertError) {
        console.error("Supabase RSVP insert error:", insertError);
        setError(`La réponse n'a pas été enregistrée : ${insertError.message}`);
        return;
      }
      setSent(true);
      setFullName("");
      setMessage("");
      setGuestCount("1");
      setAttending("yes");
    } catch (err) {
      console.error("RSVP submission failed:", err);
      setError("Connexion impossible à Supabase. Vérifie ta connexion Internet et réessaie.");
    } finally {
      setBusy(false);
    }
  }

  async function loginAdmin(e: React.FormEvent) {
    e.preventDefault();
    setAdminError("");
    if (!supabase) {
      setAdminError("Connecte d'abord Supabase et active l'authentification.");
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setAdminError(error.message); return; }
    setAdminError("");
    setAdmin(true);
    await loadRows();
  }

  async function loadRows() {
    if (!supabase) return;
    const { data, error } = await supabase.from("rsvps").select("*").order("created_at", { ascending: false });
    if (error) { setAdminError(`Impossible de charger les réponses : ${error.message}`); return; }
    setRows((data || []) as RSVP[]);
  }

  function exportCSV() {
    const header = ["Nom", "Présence", "Nombre de personnes", "Message", "Date de réponse"];
    const lines = rows.map(r => [r.full_name, r.attending ? "Présent" : "Absent", r.guest_count, r.message || "", new Date(r.created_at).toLocaleString("fr-FR")]);
    const csv = [header, ...lines].map(line => line.map(v => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "rsvp-nicky.csv"; a.click(); URL.revokeObjectURL(a.href);
  }

  const attendingCount = rows.filter(r => r.attending).length;
  const peopleCount = rows.filter(r => r.attending).reduce((n, r) => n + r.guest_count, 0);

  return <main className={invitationOpened ? "invitation-opened" : ""}>
    <audio id="birthday-music" src="/musique-douce.wav" loop preload="none" />
    {!invitationOpened && <div className={`envelope-screen${isOpening ? " is-opening" : ""}`}><div className="envelope-copy"><p className="eyebrow">UNE ATTENTION TOUTE PARTICULIÈRE</p><h1>Vous avez reçu<br/><em>une invitation</em></h1><p>Une jolie journée se prépare…</p></div><button className="envelope" onClick={openInvitation} aria-label="Ouvrir l'invitation"><span className="envelope-back"></span><span className="envelope-letter"><b>NICKY'S BIRTHDAY</b><small>ONE YEAR OF LOVE</small></span><span className="envelope-flap"></span><span className="wax-seal">N</span><span className="envelope-ribbon"></span></button><button className="open-invitation" onClick={openInvitation}>APPUYER POUR OUVRIR <span>✦</span></button><p className="envelope-foot">AVEC AMOUR • 02 JANVIER 2027</p></div>}
    <button className="music-toggle" onClick={toggleMusic} aria-label={musicOn ? "Désactiver le son" : "Activer le son"} title={musicOn ? "Désactiver le son" : "Activer le son"}>
      {musicOn ? <Volume2 size={19} strokeWidth={1.7}/> : <VolumeX size={19} strokeWidth={1.7}/>}
    </button>
    {showScrollHint && invitationOpened && <div className="global-scroll-hint" aria-hidden="true">
      <span>DÉFILER VERS LE BAS</span><ChevronDown size={15}/>
    </div>}
    <nav className="topbar"><a href="#programme">LE PROGRAMME</a><a href="#lieu">LE LIEU</a><button className="nav-rsvp" onClick={() => { setShowForm(true); setSent(false); }}>CONFIRMER MA PRÉSENCE OU MON ABSENCE</button></nav>
    <section className="hero">
      <div className="hero-glow"></div>
      <div className="balloon-layer" aria-hidden="true">
        <span className="balloon balloon-one"></span><span className="balloon balloon-two"></span>
        <span className="balloon balloon-three"></span><span className="balloon balloon-four"></span>
        <span className="balloon balloon-five"></span><span className="balloon balloon-six"></span>
        <span className="balloon-confetti confetti-one">✦</span><span className="balloon-confetti confetti-two">✧</span>
        <span className="balloon-confetti confetti-three">✦</span><span className="balloon-confetti confetti-four">✧</span>
      </div>
      <p className="eyebrow hero-eyebrow">UNE JOURNÉE • UN SOUVENIR • BEAUCOUP D'AMOUR</p>
      <p className="script">You are invited to celebrate</p>
      <h1>Nicky's <em>Birthday</em></h1>
      <div className="photo-frame">
        <span className="photo-corner photo-corner-tl"></span><span className="photo-corner photo-corner-br"></span>
        <img className="portrait" src="/nicky.jpg" alt="Nicky, célébrant son premier anniversaire" />
        <span className="photo-caption">NOTRE PETIT TRÉSOR</span>
      </div>
      <div className="gold-rule"><span>✦</span></div>
      <p className="age">ONE YEAR OF LOVE</p>
      <p className="intro">Un an de bonheur, de sourires et de merveilleux souvenirs.<br/>Nous serions heureux de partager cette journée avec vous.</p>
      <div className="date-line"><CalendarDays size={17}/><span>SAMEDI 02 JANVIER 2027</span></div>
    </section>

    <section id="programme" className="section schedule reveal programme-dress-section">
      <p className="eyebrow reveal-item">NOUS VOUS ATTENDONS</p>
      <h2 className="reveal-item">Le programme <i>de la journée</i></h2>
      <div className="programme-date reveal-item"><CalendarDays size={17}/><span>SAMEDI 02 JANVIER 2027</span></div>
      <div className="event-card reveal"><div className="event-time">15<span>H</span></div><div><p className="event-kind">ACTION DE GRÂCE</p><h3>Messe d'action de grâce</h3><p>Église catholique Sainte-Trinité</p><small>Zopah • Abomey-Calavi</small></div><span className="event-icon">✧</span></div>
      <div className="event-card reveal"><div className="event-time">16<span>H</span></div><div><p className="event-kind">CÉLÉBRATION</p><h3>Réception festive</h3><p>Espace des fêtes Heaven</p><small>Zopah • Abomey-Calavi</small></div><span className="event-icon">✦</span></div>
      <div className="programme-dress-divider reveal-item"></div>
      <div className="programme-dress-code" aria-labelledby="dress-code-title">
        <p className="eyebrow reveal-item">POUR L'OCCASION</p>
        <div className="dress-code-card reveal-item">
          <span className="dress-code-ornament reveal-item" aria-hidden="true">✦</span>
          <p className="dress-code-label reveal-item">DRESS CODE</p>
          <h2 id="dress-code-title" className="reveal-item">Chic <i>&amp; élégant</i></h2>
          <p className="reveal-item">Nous vous invitons à célébrer cette journée dans une tenue chic et élégante.</p>
          <span className="dress-code-ornament reveal-item" aria-hidden="true">✧</span>
        </div>
      </div>
    </section>

    <section id="lieu" className="section location reveal">
      <p className="eyebrow reveal-item">RETROUVONS-NOUS</p><h2 className="reveal-item">Le lieu <i>de réception</i></h2>
      <div className="map-card reveal-item"><MapPin size={25}/><h3>Espace des fêtes Heaven</h3><p>Zopah, Abomey-Calavi — Bénin</p><a className="map-button" href={MAP_URL} target="_blank" rel="noreferrer">OUVRIR L'ITINÉRAIRE <span>↗</span></a></div>
      <p className="directions-title reveal-item">INDICATIONS POUR VOUS GUIDER</p><p className="directions reveal-item">{DIRECTIONS}</p>
    </section>

    <section className="closing reveal"><Heart className="reveal-item" size={20}/><p className="reveal-item">Votre présence sera notre plus beau cadeau.</p><h2 className="reveal-item">À très bientôt !</h2><button className="primary" onClick={() => { setShowForm(true); setSent(false); }}>CONFIRMER MA PRÉSENCE OU MON ABSENCE</button></section>
    <footer className="site-footer">
      <div className="footer-event"><span>NICKY'S BIRTHDAY</span><small>02.01.2027 • Avec amour</small></div>
      <div className="footer-credit"><small>Réalisé par</small><a href="tel:+2290167416909">00229 01 67 41 69 09</a></div>
      <button className="admin-link" onClick={() => setAdminOpen(true)} aria-label="Administration"><LockKeyhole size={14}/></button>
    </footer>

    {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><div className="modal" onClick={e => e.stopPropagation()}>
      <button className="close" onClick={() => setShowForm(false)}><X size={20}/></button>
      {sent ? <div className="success"><CheckCircle2 size={48}/><h2>Merci d'avoir pris le temps de répondre.</h2><button className="primary" onClick={finishRSVP}>TERMINÉ</button>{closeHint && <p className="close-hint">Si cet onglet reste ouvert, ferme-le manuellement.</p>}</div> :
      <><p className="eyebrow">NICKY'S BIRTHDAY</p><h2>Confirmez votre <i>présence</i></h2><p className="form-intro">Une seule réponse pour l'ensemble de la journée.</p>
      <form onSubmit={submitRSVP}>
        <label>Nom et prénom<input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Votre nom complet"/></label>
        <label>Votre réponse<select value={attending} onChange={e => setAttending(e.target.value)}><option value="yes">Je serai présent(e)</option><option value="no">Je ne pourrai pas venir</option></select></label>
        {attending === "yes" && <label>Nombre total de personnes (vous compris)<select value={guestCount} onChange={e => setGuestCount(e.target.value)}>{[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n} personne{n > 1 ? "s" : ""}</option>)}</select></label>}
        <label>Un petit mot (facultatif)<textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Votre message pour Nicky…"/></label>
        {error && <p className="error">{error}</p>}
        <button className="primary full" disabled={busy}>{busy ? "ENVOI EN COURS…" : "ENVOYER MA RÉPONSE"}</button>
      </form></>}
    </div></div>}

    {adminOpen && <div className="modal-backdrop" onClick={() => setAdminOpen(false)}><div className="modal admin-modal" onClick={e => e.stopPropagation()}>
      <button className="close" onClick={() => setAdminOpen(false)}><X size={20}/></button>
      <p className="eyebrow">ESPACE ORGANISATEUR</p><h2>Administration</h2>
      {!admin ? <form onSubmit={loginAdmin}><label>Adresse e-mail<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="Votre adresse e-mail" /></label><label>Mot de passe<input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>{adminError && <p className="error">{adminError}</p>}<button className="primary full">SE CONNECTER</button></form> :
      <><div className="stats"><div><Users/><b>{rows.length}</b><small>Réponses</small></div><div><CheckCircle2/><b>{attendingCount}</b><small>Invités présents</small></div><div><PartyPopper/><b>{peopleCount}</b><small>Personnes attendues</small></div></div><p className="absence-count">{rows.length - attendingCount} réponse(s) négative(s)</p>
      <div className="admin-actions"><button className="secondary" onClick={loadRows}>Actualiser</button><button className="secondary" onClick={exportCSV}><Download size={15}/> Exporter CSV</button></div>
      <div className="guest-list">{rows.map(r => <div className="guest" key={r.id}><b>{r.full_name}</b><span>{r.attending ? `${r.guest_count} personne(s)` : "Absent(e)"}</span><small>{new Date(r.created_at).toLocaleString("fr-FR")}</small>{r.message && <p className="guest-message">« {r.message} »</p>}</div>)}</div>
      </>}
    </div></div>}
  </main>;
}
export default App;
