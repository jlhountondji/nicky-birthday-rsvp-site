# Nicky's Birthday — invitation RSVP

Site d'invitation React + TypeScript + Vite, connecté à Supabase.

## Démarrage local

1. Installer Node.js LTS.
2. Dans ce dossier, ouvrir un terminal.
3. Exécuter `npm install`.
4. Exécuter `npm run dev`.
5. Ouvrir l'adresse locale affichée par Vite.

## Configuration Supabase

Le fichier `.env.local` doit contenir :

```env
VITE_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_VOTRE_CLE
```

Le projet accepte également l'ancien nom `VITE_SUPABASE_ANON_KEY` pour la clé publique publishable.

Ne jamais placer une clé `service_role` ou `sb_secret_` dans un fichier `VITE_*` ni dans le navigateur.

## Base de données

La table `public.rsvps` doit exister. Le script `supabase/schema.sql` active RLS, autorise les visiteurs à insérer une confirmation et réserve la lecture aux utilisateurs authentifiés.

Le script peut être réexécuté : il remplace les politiques RSVP correspondantes sans supprimer les confirmations existantes.

## Vérification du RSVP

- Ouvrir le formulaire depuis le site.
- Envoyer une réponse de test.
- Le site affiche désormais le message d'erreur Supabase précis si l'insertion est refusée.
- Dans Supabase > Table Editor > rsvps, vérifier que la nouvelle ligne est présente.

## Construction de production

Exécuter `npm run build`. Le dossier généré est `dist/`.

Pour Vercel : Framework Vite, Build Command `npm run build`, Output Directory `dist`. Ajouter dans les variables d'environnement Vercel `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`.

Ne pas publier le fichier `.env.local` dans GitHub. Il est ignoré par `.gitignore`.
