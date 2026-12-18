#!/usr/bin/env tsx
/**
 * Rappel unique par e-mail : renvoyer la campagne Open Kart 2027 (Brevo) aux
 * personnes qui ne l'ont pas ouverte.
 *
 * Demandé par Rémy le 2026-12-18. Lancé par .github/workflows/rappel-brevo.yml
 * le 19 décembre 2026 au matin. Réutilise l'envoi SMTP Gmail de la veille
 * (mêmes secrets) ; le destinataire est ALERT_EMAIL_TO, c'est-à-dire Rémy seul.
 *
 * Usage :
 *   DRY_RUN=1 npx tsx scripts/rappel-brevo.ts   # affiche le message, n'envoie rien
 *   npx tsx scripts/rappel-brevo.ts             # envoie
 */

import nodemailer from "nodemailer";
import { mailerConfig } from "../src/lib/mailer";

const SUBJECT = "Rappel : renvoyer la campagne Open Kart aux non-ouvreurs (Brevo)";

const HTML = `<!doctype html>
<html lang="fr"><body style="margin:0;padding:24px;background:#F3F4F7;font:16px/25px Arial,Helvetica,sans-serif;color:#1B2440;">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:6px;padding:28px 30px;">
  <p style="margin:0 0 6px;font:700 13px/18px Arial,sans-serif;letter-spacing:2px;color:#B58B00;">RAPPEL · BREVO</p>
  <h1 style="margin:0 0 16px;font:700 24px/30px Arial,sans-serif;color:#0B1F4D;">Renvoyer l'e-mail de l'Open Kart 2027</h1>
  <p style="margin:0 0 14px;">Le premier envoi d'hier est parti depuis <strong>jpeditions@wanadoo.fr</strong>, une adresse que les messageries mettent en spam (environ 45&nbsp;% délivrés). Le domaine kartmag.fr est maintenant authentifié : on renvoie.</p>
  <ol style="margin:0 0 18px;padding-left:22px;">
    <li style="margin:0 0 8px;"><strong>Test d'abord</strong> : envoie-toi un test depuis <em>Kart Mag &lt;newsletter@kartmag.fr&gt;</em>. Dans Gmail, « Afficher l'original » doit montrer <strong>DKIM: PASS</strong> et <strong>DMARC: PASS</strong>. Vérifie le logo, la photo des Mini, les accents et chaque lien.</li>
    <li style="margin:0 0 8px;"><strong>Campagne</strong> : expéditeur <em>Kart Mag &lt;newsletter@kartmag.fr&gt;</em>, adresse de réponse <em>jpeditions@wanadoo.fr</em>, objet « OPEN KART 2027 : les inscriptions sont ouvertes ».</li>
    <li style="margin:0 0 8px;"><strong>Destinataires</strong> : uniquement ceux qui n'ont <u>pas ouvert</u> le premier envoi (« renvoyer aux non-ouvreurs » dans le rapport de la campagne, ou dupliquer la campagne et filtrer).</li>
    <li style="margin:0 0 8px;"><strong>Liste propre</strong> : vérifie que les 78 hard bounces (3,9&nbsp;%) du premier envoi sont bien exclus.</li>
  </ol>
  <p style="margin:0 0 18px;font-size:14px;color:#6B7590;">Encore à trancher si tu veux les ajouter avant : le prix de l'abonnement (48&nbsp;€ ou 61,40&nbsp;€), les dates sur le site (19-20-21 février), le crédit photo.</p>
  <p style="margin:0;"><a href="https://app.brevo.com/" style="display:inline-block;background:#FFD400;color:#0B1F4D;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:4px;">Ouvrir Brevo</a></p>
</div>
</body></html>`;

async function main() {
  if (process.env.DRY_RUN) {
    console.log(`[dry-run] objet : ${SUBJECT}`);
    console.log(`[dry-run] ${HTML.length} caractères de HTML, rien n'est envoyé.`);
    return;
  }
  const cfg = mailerConfig();
  if (!cfg) throw new Error("GMAIL_USER, GMAIL_APP_PASSWORD ou ALERT_EMAIL_TO absent de l'environnement");

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: cfg.user, pass: cfg.appPassword },
  });
  const info = await transport.sendMail({
    from: `"Rappel Kart Mag" <${cfg.user}>`,
    to: cfg.to,
    subject: SUBJECT,
    html: HTML,
  });
  console.log(`Rappel envoyé : ${info.messageId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
