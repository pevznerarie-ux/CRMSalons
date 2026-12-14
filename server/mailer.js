// ─── Emails (nodemailer) ──────────────────────────────────────────────────────
const nodemailer = require('nodemailer');
const { fmtEur, fmtDate, getSetting, getSettings } = require('./lib');

function transporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST || 'smtp.gmail.com',
    port:   parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function sendMail(opts) {
  // Mode test : aucun envoi, l'email est écrit en fichier HTML pour relecture
  if (process.env.MAIL_OUTBOX) {
    const fs = require('fs'), path = require('path');
    fs.mkdirSync(process.env.MAIL_OUTBOX, { recursive: true });
    const slug = String(opts.subject || 'mail').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 50);
    const file = path.join(process.env.MAIL_OUTBOX, `${Date.now()}-${slug}.html`);
    const pj = (opts.attachments || []).map(a => a.filename).join(', ');
    fs.writeFileSync(file, `<!-- À : ${opts.to} | Objet : ${opts.subject}${pj ? ` | PJ : ${pj}` : ''} -->\n${opts.html || ''}`, 'utf8');
    console.log(`✉️  [TEST] email non envoyé → ${path.basename(file)}  (à ${opts.to})`);
    return { test: true, file };
  }
  const t = transporter();
  if (!t) { console.warn('✉️  SMTP non configuré — email ignoré:', opts.subject); return { skipped: true }; }
  const org = getSetting('org_nom', "Salons d'Honneur Beth Menahem");
  return t.sendMail({ from: `"${org}" <${process.env.SMTP_USER}>`, ...opts });
}

// ─── Gabarit ──────────────────────────────────────────────────────────────────
// Carte ivoire sur fond crème, logo centré, filets or. Polices avec repli sûr
// (Georgia / Arial) car Gmail et Outlook ignorent les polices web.
const C = { ink: '#221C14', text: '#3A3026', soft: '#7A6A58', mute: '#A39584', gold: '#B58B45', goldLt: '#C9A84C',
            line: '#E9E0D1', cream: '#F7F2E8', page: '#EFE9DD', card: '#FFFDF9', green: '#2F6B4A' };
const F = { serif: "Georgia,'Times New Roman',serif", sans: "'Helvetica Neue',Helvetica,Arial,sans-serif" };
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const baseUrl = () => (process.env.SERVER_URL || '').replace(/\/$/, '');

function layout(inner, opts = {}) {
  const s = getSettings();
  const org = esc(s.org_nom || "Salons d'Honneur Beth Menahem");
  const contact = [s.org_adresse, s.org_telephone, s.org_email].filter(Boolean).map(esc).join(' &nbsp;·&nbsp; ');
  const subtitle = opts.subtitle || 'Salle de réception &amp; événements';
  // Logotype (hébergé sur le site) ; repli en texte si l'adresse publique n'est pas connue
  const hasLogo = (baseUrl() && !/localhost|127\.0\.0\.1/.test(baseUrl())) || process.env.MAIL_OUTBOX;
  const brand = hasLogo
    ? `<img src="${baseUrl()}/logo-mark.png" width="210" alt="${org}" style="display:block;margin:0 auto;border:0;width:210px;max-width:60%;height:auto">`
    : `<div style="font-family:${F.serif};font-size:19px;letter-spacing:3px;text-transform:uppercase;color:${C.ink}">${org}</div>`;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${org}</title>
<style>
body{margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%}
a{color:${C.gold}}
@media (max-width:620px){.bm-pad{padding:28px 22px!important}.bm-outer{padding:0!important}.bm-h1{font-size:21px!important}}
</style>
</head>
<body style="margin:0;padding:0;background:${C.page}">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page};font-size:1px;line-height:1px">${esc(opts.preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page}">
<tr><td class="bm-outer" align="center" style="padding:32px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">

    <tr><td align="center" style="padding:6px 20px 22px">
      ${brand}
      <div style="font-family:${F.serif};font-style:italic;font-size:13px;color:${C.gold};margin-top:${hasLogo ? 10 : 5}px">${subtitle}</div>
    </td></tr>

    <tr><td style="background:${C.card};border:1px solid ${C.line};border-top:3px solid ${C.gold};border-radius:6px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td class="bm-pad" style="padding:38px 42px;font-family:${F.sans};font-size:15px;line-height:1.65;color:${C.text}">
          ${inner}
          ${opts.internal ? '' : `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:30px"><tr>
            <td style="border-top:1px solid ${C.line};padding-top:18px;font-family:${F.serif};font-size:15px;color:${C.text}">
              Bien cordialement,<br><span style="font-style:italic;color:${C.soft}">L'équipe ${org}</span>
            </td></tr></table>`}
        </td></tr></table>
    </td></tr>

    <tr><td align="center" style="padding:22px 20px 8px;font-family:${F.sans};font-size:12px;line-height:1.7;color:${C.mute}">
      <span style="font-family:${F.serif};letter-spacing:2px;text-transform:uppercase;color:${C.soft}">${org}</span>
      ${contact ? `<br>${contact}` : ''}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

// ─── Composants réutilisables ─────────────────────────────────────────────────
const row = (k, v) => v ? `
  <tr>
    <td style="padding:11px 0;border-bottom:1px solid ${C.line};font-family:${F.sans};font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.mute};width:38%;vertical-align:top">${k}</td>
    <td style="padding:11px 0;border-bottom:1px solid ${C.line};font-family:${F.sans};font-size:15px;color:${C.ink};vertical-align:top;text-align:right">${v}</td>
  </tr>` : '';

const infoTable = (rows) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};margin:22px 0">
    ${rows}
  </table>`;

const title = (t) => `<h1 class="bm-h1" style="margin:0 0 18px;font-family:${F.serif};font-weight:normal;font-size:24px;line-height:1.3;color:${C.ink}">${t}</h1>`;
const para  = (t) => `<p style="margin:0 0 16px;font-family:${F.sans};font-size:15px;line-height:1.65;color:${C.text}">${t}</p>`;

const refBadge = (ref) => `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 6px"><tr>
    <td style="background:${C.cream};border:1px solid ${C.line};border-radius:4px;padding:7px 14px;font-family:${F.sans};font-size:12px;color:${C.soft}">
      Référence &nbsp;<strong style="color:${C.ink};letter-spacing:1.5px">${ref}</strong>
    </td></tr></table>`;

const ornament = () =>
  `<div style="text-align:center;margin:26px 0 20px;color:${C.gold};font-size:11px;letter-spacing:10px">◆◆◆</div>`;

// Grand chiffre mis en avant (montant reçu, à régler…)
const amountBox = (label, amount, sub = '') => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr>
    <td align="center" style="background:${C.cream};border:1px solid ${C.line};border-radius:6px;padding:24px 16px">
      <div style="font-family:${F.sans};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${C.mute}">${label}</div>
      <div style="font-family:${F.serif};font-size:34px;color:${C.ink};margin-top:6px">${amount}</div>
      ${sub ? `<div style="font-family:${F.sans};font-size:13px;color:${C.soft};margin-top:6px">${sub}</div>` : ''}
    </td></tr></table>`;

// Bouton principal (table = rendu fiable sous Outlook)
const cta = (url, label) => `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:28px auto"><tr>
    <td align="center" style="background:${C.ink};border-radius:4px">
      <a href="${url}" style="display:inline-block;padding:15px 34px;font-family:${F.sans};font-size:13px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#F3E3B5;text-decoration:none">${label}</a>
    </td></tr></table>`;

const note = (html) =>
  `<div style="background:${C.cream};border-left:3px solid ${C.gold};padding:13px 16px;margin:20px 0;font-family:${F.sans};font-size:13.5px;color:${C.soft};line-height:1.6">${html}</div>`;

const hello = (r) =>
  `<p style="margin:0 0 16px;font-family:${F.serif};font-size:18px;color:${C.ink}">Bonjour ${esc(r.prenom)} ${esc(r.nom)},</p>`;

const eventRows = (r) =>
  row('Événement', esc(r.type_label)) + row('Date', fmtDate(r.date_evenement)) + row('Horaire', esc(r.slot_label)) + row('Salle', esc(r.space_label));

// ─── Templates ───────────────────────────────────────────────────────────────
const tel = () => getSetting('org_telephone') ? `, vous pouvez nous joindre au <strong>${esc(getSetting('org_telephone'))}</strong>` : ', nous restons à votre entière disposition';

const tplConfirmDemande = (r) => layout(`
  ${title('Votre demande est bien enregistrée')}
  ${hello(r)}
  ${para('Nous vous remercions de l\'intérêt que vous portez à nos salons. Notre équipe étudie votre demande et vous recontactera très prochainement pour en préciser les détails.')}
  ${refBadge(r.reference)}
  ${infoTable(eventRows(r))}
  ${para(`Pour toute question${tel()}.`)}
`, { preheader: `Demande reçue — réf. ${r.reference}` });

const tplAlerteEquipe = (r) => layout(`
  ${title('Nouvelle demande reçue')}
  ${refBadge(r.reference)}
  ${infoTable(
    row('Client', `${esc(r.prenom)} ${esc(r.nom)}`) + row('Téléphone', esc(r.telephone)) + row('Email', esc(r.email)) +
    eventRows(r) + row('Message', esc(r.message_client))
  )}
  ${baseUrl() ? cta(`${baseUrl()}/crm`, 'Ouvrir le CRM') : note('Connectez-vous au CRM pour traiter cette demande.')}
`, { subtitle: 'Notification interne', internal: true });

// Tableau financier (lignes fournies par l'appelant via row())
const moneyTable = (r, lignesHtml) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};margin:22px 0 8px">
    ${lignesHtml}
    ${r.remise_calculee > 0 ? row(`Remise${r.remise_label ? ` — ${esc(r.remise_label)}` : ''}`, `– ${fmtEur(r.remise_calculee)}`) : ''}
    <tr>
      <td style="padding:16px 0 6px;font-family:${F.sans};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${C.ink};font-weight:bold">Total</td>
      <td style="padding:16px 0 6px;font-family:${F.serif};font-size:26px;color:${C.ink};text-align:right">${fmtEur(r.total)}</td>
    </tr>
    ${r.acompte_montant > 0 ? `<tr>
      <td style="padding:2px 0 0;font-family:${F.sans};font-size:13px;color:${C.soft}">Acompte à la réservation</td>
      <td style="padding:2px 0 0;font-family:${F.sans};font-size:14px;color:${C.gold};font-weight:bold;text-align:right">${fmtEur(r.acompte_montant)}</td>
    </tr>` : ''}
  </table>`;

const tplDevis = (r, lignesHtml, sigUrl = null) => layout(`
  ${title('Votre devis')}
  ${hello(r)}
  ${para('Nous avons le plaisir de vous adresser notre proposition pour votre événement. Le devis complet est joint à ce message au format PDF.')}
  ${refBadge(r.reference)}
  ${infoTable(eventRows(r) + (r.nombre_personnes ? row('Invités', `${r.nombre_personnes} personnes`) : ''))}
  ${moneyTable(r, lignesHtml)}
  ${sigUrl ? `${cta(sigUrl, 'Lire, accepter et signer')}
  <p style="margin:-14px 0 22px;text-align:center;font-family:${F.sans};font-size:12px;color:${C.mute}">Signature électronique sécurisée · lien valable 7 jours</p>` : ''}
  ${note('Ce devis est valable <strong>15 jours</strong>. La réservation devient ferme à réception de l\'acompte et du contrat signé.')}
  ${para(`Pour toute question${tel()}.`)}
`, { preheader: `Devis ${fmtEur(r.total)} — réf. ${r.reference}` });

const tplConfirmation = (r) => layout(`
  ${title('Votre réservation est confirmée')}
  ${hello(r)}
  ${para('C\'est avec grand plaisir que nous vous confirmons la réservation de votre événement. La date vous est désormais réservée.')}
  ${refBadge(r.reference)}
  ${infoTable(eventRows(r))}
  ${para('Notre équipe reviendra vers vous pour préparer ensemble le déroulé de la réception. Nous avons hâte de vous accueillir.')}
`, { preheader: `Réservation confirmée — ${fmtDate(r.date_evenement)}` });

const tplLienPaiement = (r, montant, lien, description) => layout(`
  ${title('Votre lien de paiement')}
  ${hello(r)}
  ${para('Vous pouvez effectuer votre règlement en ligne, en toute sécurité, grâce au lien ci-dessous.')}
  ${amountBox('Montant à régler', fmtEur(montant), esc(description || ''))}
  ${cta(lien, 'Régler en ligne')}
  <p style="margin:0;text-align:center;font-family:${F.sans};font-size:12px;color:${C.mute}">Paiement sécurisé via HelloAsso · réf. ${r.reference}</p>
`, { preheader: `${fmtEur(montant)} à régler — réf. ${r.reference}` });

const tplRelance = (r, p) => layout(`
  ${title('Rappel de règlement')}
  ${hello(r)}
  ${para(`Nous nous permettons de vous rappeler l'échéance ci-dessous concernant votre événement du <strong>${fmtDate(r.date_evenement)}</strong>.`)}
  ${refBadge(r.reference)}
  ${amountBox(esc(p.libelle || (p.type === 'acompte' ? 'Acompte' : 'Solde')), fmtEur(p.montant), p.date_echeance ? `Échéance : ${fmtDate(p.date_echeance)}` : '')}
  ${p.lien_paiement ? cta(p.lien_paiement, 'Régler maintenant') : para(`Vous pouvez procéder au règlement par virement, chèque ou espèces. Pour toute question${tel()}.`)}
  <p style="margin:18px 0 0;text-align:center;font-family:${F.sans};font-size:12.5px;color:${C.mute}">Si votre règlement a déjà été effectué, merci de ne pas tenir compte de ce message.</p>
`, { preheader: `${fmtEur(p.montant)} — réf. ${r.reference}` });

const tplBienvenue = (email, tempPassword, roleLabel) => layout(`
  ${title('Votre accès au CRM')}
  ${para(`Un accès vous a été créé avec le rôle <strong>${esc(roleLabel)}</strong>.`)}
  ${infoTable(row('Identifiant', `<strong>${esc(email)}</strong>`) + row('Rôle', esc(roleLabel)))}
  ${amountBox('Mot de passe temporaire', `<span style="font-family:Consolas,Menlo,monospace;font-size:24px;letter-spacing:3px">${esc(tempPassword)}</span>`)}
  ${baseUrl() ? cta(`${baseUrl()}/crm`, 'Se connecter') : ''}
  ${note('Ce mot de passe est temporaire : vous devrez en choisir un nouveau à la première connexion.')}
`, { subtitle: 'Espace de gestion', internal: true });

const tplResetPassword = (user, resetUrl) => layout(`
  ${title('Réinitialisation du mot de passe')}
  ${para(`Bonjour ${esc(user.prenom || user.nom || user.email)},`)}
  ${para('Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le bouton ci-dessous pour en choisir un nouveau.')}
  ${cta(resetUrl, 'Choisir un nouveau mot de passe')}
  ${note('Ce lien est valable <strong>1 heure</strong>. Si vous n\'êtes pas à l\'origine de cette demande, ignorez simplement ce message.')}
  <p style="font-family:${F.sans};font-size:11px;color:${C.mute};word-break:break-all;margin:16px 0 0">Lien direct : <a href="${resetUrl}" style="color:${C.mute}">${resetUrl}</a></p>
`, { subtitle: 'Espace de gestion', internal: true });

const tplDemandeSignature = (r, sigUrl) => layout(`
  ${title('Votre devis est prêt à être signé')}
  ${hello(r)}
  ${para('Prenez le temps de le lire, puis acceptez-le en apposant votre signature électronique directement en ligne.')}
  ${refBadge(r.reference)}
  ${infoTable(row('Événement', esc(r.type_label)) + row('Date', fmtDate(r.date_evenement)) + row('Salle', esc(r.space_label)) + row('Total', `<strong>${fmtEur(r.total)}</strong>`))}
  ${cta(sigUrl, 'Lire, accepter et signer')}
  <p style="margin:-14px 0 0;text-align:center;font-family:${F.sans};font-size:12px;color:${C.mute}">Lien valable 7 jours · le devis complet est joint en PDF</p>
`, { preheader: `À signer — réf. ${r.reference}` });

const tplSignatureConfirmee = (r, who = 'client') => layout(`
  ${title(who === 'client' ? 'Le client a signé son devis' : 'Devis contresigné')}
  ${refBadge(r.reference)}
  ${infoTable(row('Client', `${esc(r.prenom)} ${esc(r.nom)}`) + row('Événement', esc(r.type_label)) + row('Date', fmtDate(r.date_evenement)) + row('Salle', esc(r.space_label)) + row('Total', fmtEur(r.total)))}
  ${baseUrl() ? cta(`${baseUrl()}/crm`, 'Ouvrir le CRM') : note('Connectez-vous au CRM pour traiter la suite.')}
`, { subtitle: 'Notification interne', internal: true });

// Reçu de paiement : ce qui vient d'être reçu + où en est le règlement
const tplRecu = (r, pay, sum) => layout(`
  ${title('Nous avons bien reçu votre règlement')}
  ${hello(r)}
  ${para(`Nous vous remercions pour votre versement concernant votre événement du <strong>${fmtDate(r.date_evenement)}</strong>.`)}
  ${refBadge(r.reference)}
  ${amountBox('Montant reçu', fmtEur(pay.montant), `${esc(pay.libelle || 'Versement')} · ${esc(pay.moyen || '')} · ${fmtDate(pay.date)}`)}
  ${infoTable(
    row('Total de la prestation', fmtEur(sum.total)) +
    row('Déjà réglé', `<strong style="color:${C.green}">${fmtEur(sum.encaisse)}</strong>`) +
    row('Reste à régler', sum.reste > 0 ? `<strong>${fmtEur(sum.reste)}</strong>` : `<strong style="color:${C.green}">Soldé — merci !</strong>`)
  )}
  ${sum.reste > 0 ? note('Le solde restant vous sera rappelé avant votre événement. Ce message tient lieu de reçu.') : note('Votre prestation est intégralement réglée. Ce message tient lieu de reçu.')}
`, { preheader: `Reçu de ${fmtEur(pay.montant)} — réf. ${r.reference}` });

// Envoi de pièces (devis, contrat, facture…) en pièces jointes
const DOC_LABELS = { devis: 'Devis', contrat: 'Contrat', assurance: "Attestation d'assurance", facture: 'Facture', cerfa: 'Reçu fiscal', autre: 'Document' };
const tplDocuments = (r, docs, message = '') => layout(`
  ${title(docs.length > 1 ? 'Vos documents' : 'Votre document')}
  ${hello(r)}
  ${message.trim()
    ? message.trim().split(/\n{2,}/).map(p => para(esc(p).replace(/\n/g, '<br>'))).join('')
    : para(`Veuillez trouver en pièce${docs.length > 1 ? 's' : ''} jointe${docs.length > 1 ? 's' : ''} ${docs.length > 1 ? 'les documents relatifs' : 'le document relatif'} à votre événement du <strong>${fmtDate(r.date_evenement)}</strong>.`)}
  ${refBadge(r.reference)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;border-top:1px solid ${C.line}">
    ${docs.map(d => `<tr>
      <td style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${F.sans};font-size:15px;color:${C.ink}">${DOC_LABELS[d.type] || 'Document'}</td>
      <td style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${F.sans};font-size:12.5px;color:${C.mute};text-align:right">${esc(d.original_name || '')}</td>
    </tr>`).join('')}
  </table>
  ${para(`Pour toute question${getSetting('org_telephone') ? `, vous pouvez nous joindre au <strong>${esc(getSetting('org_telephone'))}</strong>` : ', nous restons à votre disposition'}.`)}
`, { preheader: `${docs.length} pièce${docs.length > 1 ? 's' : ''} jointe${docs.length > 1 ? 's' : ''} — réf. ${r.reference}` });

// Remerciement après l'événement (texte personnalisable dans Configuration › Paramètres)
const tplRemerciement = (r) => {
  const txt = (getSetting('mail_remerciement', '') || '').trim() ||
    "Toute notre équipe vous remercie de nous avoir fait confiance pour votre événement.\n\nNous espérons que cette journée a été à la hauteur de vos attentes et qu'elle restera un très beau souvenir pour vous et vos invités.\n\nCe fut un réel plaisir de vous accueillir. Nous serons heureux de vous recevoir à nouveau pour vos prochaines célébrations.";
  return layout(`
  ${title('Merci de votre confiance')}
  ${hello(r)}
  ${txt.split(/\n{2,}/).map(p => para(esc(p).replace(/\n/g, '<br>'))).join('')}
  ${ornament()}
  <p style="margin:0;text-align:center;font-family:${F.serif};font-style:italic;font-size:15px;color:${C.soft}">
    ${esc(r.type_label || 'Votre événement')} · ${fmtDate(r.date_evenement)}
  </p>
`, { preheader: 'Toute notre équipe vous remercie.' });
};

module.exports = {
  sendMail, tplConfirmDemande, tplAlerteEquipe, tplDevis, tplConfirmation,
  tplLienPaiement, tplRelance, tplBienvenue, tplResetPassword,
  tplDemandeSignature, tplSignatureConfirmee, tplRecu, tplDocuments, tplRemerciement, row,
};
