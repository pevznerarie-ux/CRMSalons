// ════════════════════════════════════════════════════════════════════════════
//  app3.js — tableau de bord, paiements (encaissement libre), envoi de pièces,
//  modèles d'emails. Chargé après app.js / app2.js : complète et remplace
//  certaines de leurs fonctions.
// ════════════════════════════════════════════════════════════════════════════

// ─── Icônes (SVG au trait, héritent de la couleur du texte) ───────────────────
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  calendar:  '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  list:      '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  coins:     '<circle cx="9" cy="9" r="6"/><path d="M15.5 10.2A6 6 0 1 1 10.2 15.5"/><path d="M7.5 9h3M9 7.5v3"/>',
  settings:  '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
  users:     '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.9c1.7.8 2.8 2.5 3 5.1"/>',
  key:       '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20 3M16.5 6.5l3 3M14 9l2 2"/>',
  globe:     '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
  edit:      '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/>',
  plus:      '<path d="M12 5v14M5 12h14"/>',
  check:     '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  mail:      '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/>',
  link:      '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  bell:      '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  trash:     '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  file:      '<path d="M6.5 3h7.5l4 4v14h-11.5z"/><path d="M14 3v4h4M9.5 12.5h5M9.5 16h5"/>',
  eye:       '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12"/><circle cx="12" cy="12" r="3"/>',
  upload:    '<path d="M12 16V4M7 8.5 12 4l5 4.5M4 20h16"/>',
  arrow:     '<path d="M5 12h14M13 6l6 6-6 6"/>',
  heart:     '<path d="M12 20S3.5 14.5 3.5 8.6A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.5 2.2C20.500 14.5 12 20 12 20"/>',
};
function ic(name, size = 16) {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}
document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ic(el.dataset.ic, +el.dataset.size || 18); });

const MOYENS = { cheque: 'Chèque', virement: 'Virement', especes: 'Espèces', cb: 'Carte bancaire', helloasso: 'HelloAsso', autre: 'Autre' };
const todayISO = () => new Date().toISOString().slice(0, 10);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// Message clair selon ce qu'a fait le serveur avec l'email
function mailToast(out, okMsg) {
  if (out.mail === 'sent')         toast(okMsg);
  else if (out.mail === 'test')    toast(okMsg + ' (mode test : email non envoyé, copie dans .devdata/outbox)', 'info');
  else if (out.mail === 'skipped') toast('Email non configuré sur ce serveur : rien n\'a été envoyé.', 'error');
  else if (out.mail === 'error')   toast('Email non envoyé : ' + (out.mail_error || 'erreur'), 'error');
}

// ─── TABLEAU DE BORD ──────────────────────────────────────────────────────────
Dash.load = async function () {
  const s = await api('GET', '/stats');
  const root = document.getElementById('page-dashboard');
  const hour = new Date().getHours();
  const kpi = (label, value, sub, tone = '') => `<div class="kpi ${tone}"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
  const stages = [['demande', 'Demandes', s.demandes], ['devis_envoye', 'Devis envoyés', s.devis], ['option', 'Options', s.options], ['confirme', 'Confirmés', s.confirmes], ['realise', 'Réalisés', s.realises || 0]];
  const maxStage = Math.max(1, ...stages.map(x => x[2]));
  const evRow = (r) => {
    const d = r.date_evenement ? new Date(r.date_evenement + 'T12:00:00') : null;
    return `<button class="ev" onclick="Res.open(${r.id})">
      <span class="ev-day">${d ? `<b>${d.getDate()}</b>${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}` : '—'}</span>
      <span class="ev-main"><span class="ev-name">${UI.esc(r.prenom)} ${UI.esc(r.nom)}</span><span class="ev-meta">${UI.esc(r.type_label || 'Événement')}${r.space_label ? ' · ' + UI.esc(r.space_label) : ''}${r.slot_label ? ' · ' + UI.esc(r.slot_label) : ''}</span></span>
      ${statutBadge(r.statut)}</button>`;
  };
  root.innerHTML = `
    <div class="dash-hello">
      <div><h1>${hour < 18 ? 'Bonjour' : 'Bonsoir'}${ME.nom ? ', ' + UI.esc(ME.nom.split(' ')[0]) : ''}</h1>
      <p>${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
    </div>
    <div class="kpi-grid">
      ${kpi('Demandes à traiter', s.demandes, s.devis + ' devis en attente de réponse', s.demandes ? 'kpi-accent' : '')}
      ${kpi('Réservations confirmées', s.confirmes, s.taux_conversion + ' % de conversion')}
      ${kpi('Chiffre d\'affaires confirmé', fmtEur(s.ca_confirme), fmtEur(s.encaisse) + ' déjà encaissés')}
      ${kpi('Reste à encaisser', fmtEur(s.reste_du ?? s.a_encaisser), s.retards ? `${s.retards} échéance(s) en retard · ${fmtEur(s.retards_montant)}` : 'Aucun retard', s.retards ? 'kpi-warn' : '')}
    </div>
    <div class="card pipeline-card">
      <div class="card-head"><span class="card-title">Parcours des dossiers</span><span class="card-hint">${s.total} dossier(s) au total · ${s.annules} annulé(s) ou perdu(s)</span></div>
      <div class="pipeline">${stages.map(([k, l, n]) => `<button class="pipe-step" onclick="Dash.goStatut('${k}')">
        <span class="pipe-n">${n}</span><span class="pipe-l">${l}</span>
        <span class="pipe-bar"><i class="pipe-${k}" style="width:${Math.max(4, n / maxStage * 100)}%"></i></span></button>`).join('')}</div>
    </div>
    <div class="grid-2">
      <div class="card"><div class="card-head"><span class="card-title">Prochains événements</span>
          <button class="btn-link" onclick="document.querySelector('[data-page=calendar]').click()">Calendrier ${ic('arrow', 14)}</button></div>
        <div class="card-body">${s.next_events.length ? s.next_events.map(evRow).join('') : '<div class="empty-state">Aucun événement à venir</div>'}</div></div>
      <div class="dash-col">
        <div class="card"><div class="card-head"><span class="card-title">Paiements en retard</span>
            ${can('administratif') ? `<button class="btn-link" onclick="document.querySelector('[data-page=payments]').click()">Tout voir ${ic('arrow', 14)}</button>` : ''}</div>
          <div class="card-body">${(s.retards_list || []).length ? s.retards_list.map(p => `<button class="ev" onclick="Res.open(${p.reservation_id},'paiements')">
            <span class="ev-main"><span class="ev-name">${UI.esc(p.client)} — ${UI.esc(p.libelle)}</span><span class="ev-meta">${p.reference} · échéance ${fmtDate(p.date_echeance)}</span></span>
            <b class="amount late">${fmtEur(p.montant)}</b></button>`).join('') : '<div class="empty-state">Aucun paiement en retard</div>'}</div></div>
        <div class="card"><div class="card-head"><span class="card-title">Demandes à traiter</span></div>
          <div class="card-body">${(s.a_traiter || []).length ? s.a_traiter.map(evRow).join('') : '<div class="empty-state">Tout est traité</div>'}</div></div>
      </div>
    </div>`;
  const badge = document.getElementById('pendingBadge');
  badge.textContent = s.demandes ? `${s.demandes} demande${s.demandes > 1 ? 's' : ''} à traiter` : '';
  badge.style.display = s.demandes ? '' : 'none';
};
Dash.goStatut = function (statut) {
  document.querySelector('[data-page=reservations]').click();
  document.getElementById('filterStatut').value = statut; Res.load();
};

// Ouvrir un dossier directement sur un onglet
const _resOpen = Res.open;
Res.open = async function (id, tab) {
  await _resOpen.call(this, id);
  if (tab) document.querySelector(`.res-tab[data-tab=${tab}]`)?.click();
};

// Statut suggéré : uniquement des statuts qui existent réellement
Res._computeAutoStatut = function (r) {
  if (!r.id) return null;
  const paye = (r.payments || []).some(p => p.statut === 'paye');
  const signe = r.signed_client_at && r.signed_staff_at;
  const avant = ['demande', 'devis_envoye', 'option'].includes(r.statut);
  if (avant && (paye || signe)) return 'confirme';
  if (r.statut === 'confirme' && r.date_evenement && r.date_evenement < todayISO()) return 'realise';
  if (r.statut === 'demande' && (r.documents || []).some(d => d.type === 'devis')) return 'devis_envoye';
  return null;
};

Res.sendDevis = async function () {
  try { const out = await api('POST', `/reservations/${val('resId')}/send-devis`); mailToast({ mail: out.mail || 'sent' }, 'Devis envoyé au client'); await this.refresh(val('resId')); }
  catch (e) { toast(e.message, 'error'); }
};

// ─── ONGLET PAIEMENTS ─────────────────────────────────────────────────────────
Res.renderPayments = function (r) {
  const el = document.getElementById('payPane'); if (!el) return;
  if (!r.id) { el.innerHTML = '<div class="alert alert-info">Enregistrez la réservation pour gérer les paiements.</div>'; return; }
  const pays = r.payments || [], S = r.pay_summary || { total: r.total || 0, encaisse: 0, reste: r.total || 0, trop_percu: 0, non_planifie: 0 };
  const recus = pays.filter(p => p.statut === 'paye').sort((a, b) => String(a.date_paiement).localeCompare(String(b.date_paiement)));
  const dus = pays.filter(p => p.statut === 'attendu');
  const edit = can('administratif', 'commercial');
  const pct = S.total > 0 ? Math.min(100, Math.round(S.encaisse / S.total * 100)) : 0;
  const today = todayISO();

  el.innerHTML = `
    <div class="pay-head">
      <div class="pay-figs">
        <div><span>Total du devis</span><b>${fmtEur(S.total)}</b></div>
        <div><span>Encaissé</span><b class="ok">${fmtEur(S.encaisse)}</b></div>
        <div><span>Reste dû</span><b class="${S.reste > 0 ? 'due' : 'ok'}">${S.reste > 0 ? fmtEur(S.reste) : 'Soldé'}</b></div>
      </div>
      <div class="pay-bar"><i style="width:${pct}%"></i></div>
      <div class="pay-bar-legend"><span>${pct} % réglé</span>${edit ? `<button class="btn btn-navy" onclick="Res.encaisser()">${ic('plus')} Enregistrer un encaissement</button>` : ''}</div>
    </div>
    ${S.trop_percu > 0 ? `<div class="alert alert-warn">Le client a versé <b>${fmtEur(S.trop_percu)}</b> de plus que le total du devis (trop-perçu à rembourser ou à reporter).</div>` : ''}
    ${S.total <= 0 ? '<div class="alert alert-info">Le total du devis est à 0 € : renseignez la tarification pour suivre le reste dû.</div>' : ''}

    <div class="form-section-title">Versements reçus</div>
    ${recus.length ? recus.map(p => `<div class="pay-line">
        <span class="pay-dot ok">${ic('check', 14)}</span>
        <div class="pay-main"><b>${UI.esc(p.libelle || p.type)}</b>
          <span>${p.date_paiement ? 'Reçu le ' + fmtDate(p.date_paiement) : ''}${p.moyen ? ' · ' + (MOYENS[p.moyen] || UI.esc(p.moyen)) : ''}${p.note ? ' · ' + UI.esc(p.note) : ''}</span></div>
        <b class="amount ok">${fmtEur(p.montant)}</b>
        ${can('administratif') ? `<button class="icon-btn danger" title="Supprimer ce versement" onclick="Res.delPayment(${p.id},true)">${ic('trash')}</button>` : ''}
      </div>`).join('') : '<div class="empty-line">Aucun versement reçu pour le moment.</div>'}

    <div class="form-section-title" style="margin-top:22px">Reste à encaisser</div>
    ${dus.length ? dus.map(p => { const late = p.date_echeance && p.date_echeance < today; return `<div class="pay-line">
        <span class="pay-dot ${late ? 'late' : ''}"></span>
        <div class="pay-main"><b>${UI.esc(p.libelle || p.type)}</b>
          <span>${p.date_echeance ? 'Échéance le ' + fmtDate(p.date_echeance) : 'Sans échéance'}${late ? ' · <em class="late">en retard</em>' : ''}${p.relance_count ? ` · ${p.relance_count} relance(s)` : ''}${p.lien_paiement ? ' · lien de paiement envoyé' : ''}</span></div>
        <b class="amount ${late ? 'late' : ''}">${fmtEur(p.montant)}</b>
        ${edit ? `<button class="btn btn-ghost btn-sm" onclick="Res.encaisser(${p.id})">Encaisser</button>
          <button class="icon-btn" title="Envoyer un lien de paiement en ligne (HelloAsso)" onclick="Res.helloasso(${p.id})">${ic('link')}</button>
          <button class="icon-btn" title="Envoyer un rappel par email" onclick="Res.relance(${p.id})">${ic('bell')}</button>` : ''}
        ${can('administratif') ? `<button class="icon-btn danger" title="Supprimer cette échéance" onclick="Res.delPayment(${p.id})">${ic('trash')}</button>` : ''}
      </div>`; }).join('') : `<div class="empty-line">${S.reste > 0 ? 'Aucune échéance planifiée.' : 'Plus rien à encaisser.'}</div>`}
    ${edit && S.non_planifie > 0.005 ? `<div class="alert alert-info pay-hint"><span><b>${fmtEur(S.non_planifie)}</b> du reste dû ne figurent dans aucune échéance.</span>
        <button class="btn btn-ghost btn-sm" onclick="Res.addSolde(${r.id},${S.non_planifie})">Créer l'échéance du solde</button></div>` : ''}
    ${edit ? `<details class="pay-add"><summary>${ic('plus', 14)} Ajouter une échéance manuellement</summary>
      <div class="pay-add-row">
        <select id="np-type" class="filter-select"><option value="acompte">Acompte</option><option value="autre">Échéance intermédiaire</option><option value="solde">Solde</option></select>
        <input type="number" id="np-montant" class="filter-select" placeholder="Montant €" step="0.01" min="0">
        <input type="date" id="np-ech" class="filter-select" title="Date d'échéance">
        <button class="btn btn-ghost btn-sm" onclick="Res.addPayment(${r.id})">Ajouter</button></div></details>` : ''}`;
};

Res.addPayment = async function (id) {
  const montant = numv('np-montant'); if (!montant) return toast('Indiquez un montant', 'error');
  const type = val('np-type'), lib = { acompte: 'Acompte', solde: 'Solde', autre: 'Échéance' }[type];
  try { await api('POST', `/reservations/${id}/payments`, { type, libelle: lib, montant, date_echeance: val('np-ech') || null }); await this.refresh(id); }
  catch (e) { toast(e.message, 'error'); }
};
Res.addSolde = async function (id, montant) {
  try { await api('POST', `/reservations/${id}/payments`, { type: 'solde', libelle: 'Solde', montant, date_echeance: null }); await this.refresh(id); }
  catch (e) { toast(e.message, 'error'); }
};
Res.delPayment = function (pid, recu) {
  confirmDialog(recu ? 'Supprimer ce versement' : 'Supprimer cette échéance',
    recu ? 'Ce versement sera retiré des encaissements et le reste dû augmentera d\'autant.' : 'Cette échéance sera retirée de l\'échéancier.',
    'Supprimer', async () => { await api('DELETE', '/payments/' + pid); await Res.refresh(val('resId')); Dash.load(); });
};
Res.markPaid = function (pid) { return Res.encaisser(pid); };

// Simule côté écran la répartition que fera le serveur (pour l'expliquer avant de valider)
Res._repartition = function (montant, cible) {
  const r = this.current, S = r.pay_summary;
  const dus = (r.payments || []).filter(p => p.statut === 'attendu')
    .sort((a, b) => (b.id === cible) - (a.id === cible) || (a.type === 'solde') - (b.type === 'solde') || String(a.date_echeance || '9999').localeCompare(String(b.date_echeance || '9999')) || a.id - b.id);
  let left = r2(montant); const lignes = [];
  for (const p of dus) {
    if (left <= 0.005) { lignes.push(`<li><span>${UI.esc(p.libelle || p.type)}</span><span>reste <b>${fmtEur(p.montant)}</b> à encaisser</span></li>`); continue; }
    if (left >= p.montant - 0.005) { lignes.push(`<li class="ok"><span>${ic('check', 13)} ${UI.esc(p.libelle || p.type)}</span><span>${fmtEur(p.montant)} — soldé</span></li>`); left = r2(left - p.montant); }
    else { lignes.push(`<li><span>${UI.esc(p.libelle || p.type)}</span><span>${fmtEur(left)} versés — reste <b>${fmtEur(r2(p.montant - left))}</b></span></li>`); left = 0; }
  }
  const reste = r2(Math.max(0, S.total - S.encaisse - montant)), trop = r2(Math.max(0, S.encaisse + montant - S.total));
  return `<ul class="repart">${lignes.join('')}</ul>
    <div class="repart-total ${trop > 0 ? 'warn' : ''}">${trop > 0 ? `Attention : ce montant dépasse le reste dû de <b>${fmtEur(trop)}</b> (trop-perçu).`
      : reste > 0 ? `Après ce versement, il restera <b>${fmtEur(reste)}</b> à régler.` : 'Après ce versement, le dossier sera <b>intégralement réglé</b>.'}</div>`;
};

Res.encaisser = function (paymentId) {
  const r = this.current; if (!r) return;
  const S = r.pay_summary, cible = (r.payments || []).find(p => p.id === paymentId);
  const next = cible || (r.payments || []).filter(p => p.statut === 'attendu').sort((a, b) => (a.type === 'solde') - (b.type === 'solde'))[0];
  const propose = r2(cible ? cible.montant : (next ? next.montant : S.reste));
  document.getElementById('genTitle').textContent = 'Enregistrer un encaissement';
  document.getElementById('genBody').innerHTML = `
    <p class="modal-lead">Saisissez le montant <b>réellement reçu</b>, quel qu'il soit. L'échéancier se met à jour tout seul : ce qui dépasse l'acompte est déduit du solde.</p>
    <div class="form-grid">
      <div class="form-field"><label>Montant reçu (€) *</label><input type="number" id="enc-montant" step="0.01" min="0" value="${propose || ''}" oninput="Res._encPreview(${paymentId || 0})"></div>
      <div class="form-field"><label>Date de réception</label><input type="date" id="enc-date" value="${todayISO()}" max="${todayISO()}"></div>
      <div class="form-field"><label>Moyen de paiement</label><select id="enc-moyen">${Object.entries(MOYENS).filter(([k]) => k !== 'helloasso').map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
      <div class="form-field"><label>Libellé <span class="opt">facultatif</span></label><input id="enc-libelle" placeholder="Rempli automatiquement"></div>
      <div class="form-field span2"><label>Note interne <span class="opt">facultatif — n° de chèque, banque…</span></label><input id="enc-note"></div>
    </div>
    <div class="quick-amounts">${[['Reste dû', S.reste], ...(r.payments || []).filter(p => p.statut === 'attendu').map(p => [p.libelle || p.type, p.montant])].filter(x => x[1] > 0)
      .map(([l, m]) => `<button type="button" onclick="document.getElementById('enc-montant').value=${m};Res._encPreview(${paymentId || 0})">${UI.esc(l)} · ${fmtEur(m)}</button>`).join('')}</div>
    <div id="enc-preview" class="enc-preview"></div>
    <label class="check-line"><input type="checkbox" id="enc-recu" ${r.email ? '' : 'disabled'}> <span>Envoyer un reçu par email au client${r.email ? ` (${UI.esc(r.email)})` : ' — aucune adresse email'}</span></label>`;
  document.getElementById('genFoot').innerHTML = `<button class="btn btn-ghost" onclick="UI.closeModal('modalGeneric')">Annuler</button><button class="btn btn-navy" id="encSave">Enregistrer l'encaissement</button>`;
  document.getElementById('encSave').onclick = async () => {
    const montant = numv('enc-montant'); if (!(montant > 0)) return toast('Indiquez le montant reçu', 'error');
    const btn = document.getElementById('encSave'); btn.disabled = true;
    try {
      const out = await api('POST', `/reservations/${r.id}/encaissements`, { montant, date_paiement: val('enc-date'), moyen: val('enc-moyen'), libelle: val('enc-libelle'), note: val('enc-note'), payment_id: paymentId || null, send_recu: document.getElementById('enc-recu').checked });
      UI.closeModal('modalGeneric');
      toast(`${fmtEur(montant)} encaissés — ${out.summary.reste > 0 ? 'reste dû ' + fmtEur(out.summary.reste) : 'dossier soldé'}`);
      if (out.mail) mailToast(out, 'Reçu envoyé au client');
      await Res.refresh(r.id); Dash.load(); Res.load();
    } catch (e) { toast(e.message, 'error'); btn.disabled = false; }
  };
  UI.openModal('modalGeneric'); this._encPreview(paymentId || 0);
  setTimeout(() => document.getElementById('enc-montant')?.select(), 50);
};
Res._encPreview = function (cible) {
  const m = numv('enc-montant'), el = document.getElementById('enc-preview'); if (!el) return;
  el.innerHTML = m > 0 ? this._repartition(m, cible) : '';
};

const _resRefresh = Res.refresh;
Res.refresh = async function (id) { await _resRefresh.call(this, id); const f = document.getElementById('resModalFoot'); if (f && this.current) Res._footHint?.(this.current); };

// ─── ONGLET DOCUMENTS : génération, dépôt et ENVOI des pièces ─────────────────
const DOC_TYPES = { devis: 'Devis', contrat: 'Contrat', assurance: 'Assurance', facture: 'Facture', cerfa: 'Reçu fiscal', autre: 'Autre' };
Res.renderDocs = function (r) {
  const el = document.getElementById('docPane'); if (!el) return;
  if (!r.id) { el.innerHTML = '<div class="alert alert-info">Enregistrez la réservation pour gérer les documents.</div>'; return; }
  const docs = r.documents || [], edit = can('commercial', 'administratif');
  el.innerHTML = `
    ${edit ? `<div class="doc-actions">
      <div class="doc-actions-grp"><span class="grp-label">Créer</span>
        <button class="btn btn-ghost btn-sm" onclick="Res.generateDoc('devis')">${ic('file', 14)} Devis</button>
        <button class="btn btn-ghost btn-sm" onclick="Res.generateDoc('contrat')">${ic('file', 14)} Contrat</button>
        ${can('administratif') && Res.generateCerfa ? `<button class="btn btn-ghost btn-sm" onclick="Res.generateCerfa()">${ic('file', 14)} Reçu fiscal</button>` : ''}
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('docFile').click()">${ic('upload', 14)} Déposer un fichier</button>
        <select id="docType" class="filter-select sm" title="Type du fichier déposé"><option value="contrat">Contrat signé</option><option value="assurance">Assurance</option><option value="facture">Facture</option><option value="autre">Autre</option></select>
        <input type="file" id="docFile" style="display:none" onchange="Res.uploadDoc(${r.id})">
      </div>
    </div>` : ''}
    <div class="form-section-title">Pièces du dossier</div>
    ${docs.length ? docs.map(d => `<label class="doc-line">
        ${edit ? `<input type="checkbox" class="doc-check" value="${d.id}" onchange="Res._docSel()">` : ''}
        <span class="doc-ico">${ic('file', 18)}</span>
        <div class="pay-main"><b>${DOC_TYPES[d.type] || UI.esc(d.type)} <span class="doc-name">${UI.esc(d.original_name || d.filename)}</span></b>
          <span>${d.genere ? 'Généré' : 'Déposé'} le ${UI.esc(d.created_at)}${d.sent_at ? ` · <em class="sent">envoyé le ${UI.esc(d.sent_at)}${d.sent_to ? ' à ' + UI.esc(d.sent_to) : ''}</em>` : ' · pas encore envoyé'}</span></div>
        <a href="/uploads/${encodeURIComponent(d.filename)}" target="_blank" class="icon-btn" title="Ouvrir" onclick="event.stopPropagation()">${ic('eye')}</a>
        ${edit ? `<button class="icon-btn danger" title="Supprimer" onclick="event.preventDefault();Res.delDoc(${d.id})">${ic('trash')}</button>` : ''}
      </label>`).join('') : '<div class="empty-line">Aucune pièce pour le moment. Générez un devis ou déposez un fichier.</div>'}
    ${edit ? `<div class="send-bar">
        <span id="docSelInfo">Cochez les pièces à envoyer au client.</span>
        <button class="btn btn-navy" id="docSendBtn" disabled onclick="Res.sendDocs()">${ic('mail')} Envoyer par email</button>
      </div>
      <div class="form-section-title" style="margin-top:24px">Messages au client</div>
      <div class="msg-grid">
        <button class="msg-card" onclick="Res.sendDevis()"><b>Devis à signer</b><span>Nouveau devis en PDF + lien de signature en ligne</span></button>
        <button class="msg-card" onclick="Res.sendThanks()"><b>Remerciement</b><span>À envoyer après l'événement</span></button>
        <button class="msg-card" onclick="Res.previewMail('recu')"><b>Aperçu des emails</b><span>Voir ce que reçoit le client</span></button>
      </div>` : ''}`;
};
Res._docSel = function () {
  const n = document.querySelectorAll('.doc-check:checked').length;
  document.getElementById('docSendBtn').disabled = !n;
  document.getElementById('docSelInfo').textContent = n ? `${n} pièce${n > 1 ? 's' : ''} sélectionnée${n > 1 ? 's' : ''}` : 'Cochez les pièces à envoyer au client.';
};
Res.delDoc = function (did) {
  confirmDialog('Supprimer cette pièce', 'Le fichier sera définitivement supprimé du dossier.', 'Supprimer', async () => { await api('DELETE', '/documents/' + did); await Res.refresh(val('resId')); });
};
Res.sendDocs = function () {
  const r = this.current, ids = [...document.querySelectorAll('.doc-check:checked')].map(c => +c.value);
  const docs = r.documents.filter(d => ids.includes(d.id));
  document.getElementById('genTitle').textContent = 'Envoyer des pièces au client';
  document.getElementById('genBody').innerHTML = `
    <div class="form-grid">
      <div class="form-field span2"><label>Destinataire</label><input id="sd-to" type="email" value="${UI.esc(r.email || '')}"></div>
      <div class="form-field span2"><label>Objet</label><input id="sd-subject" value="Vos documents — réf. ${UI.esc(r.reference)}"></div>
      <div class="form-field span2"><label>Message <span class="opt">facultatif — un texte standard est utilisé si vide</span></label><textarea id="sd-msg" rows="4" placeholder="Veuillez trouver en pièces jointes…"></textarea></div>
    </div>
    <div class="form-section-title" style="margin-top:16px">Pièces jointes (${docs.length})</div>
    ${docs.map(d => `<div class="attach">${ic('file', 15)} <b>${DOC_TYPES[d.type] || UI.esc(d.type)}</b> ${UI.esc(d.original_name || d.filename)}</div>`).join('')}`;
  document.getElementById('genFoot').innerHTML = `<button class="btn btn-ghost" onclick="UI.closeModal('modalGeneric')">Annuler</button><button class="btn btn-navy" id="sdSend">${ic('mail')} Envoyer</button>`;
  document.getElementById('sdSend').onclick = async () => {
    const btn = document.getElementById('sdSend'); btn.disabled = true;
    try {
      const out = await api('POST', `/reservations/${r.id}/send-documents`, { document_ids: ids, to: val('sd-to'), subject: val('sd-subject'), message: val('sd-msg') });
      UI.closeModal('modalGeneric'); mailToast(out, `${out.count} pièce${out.count > 1 ? 's' : ''} envoyée${out.count > 1 ? 's' : ''} à ${val('sd-to')}`); await Res.refresh(r.id);
    } catch (e) { toast(e.message, 'error'); btn.disabled = false; }
  };
  UI.openModal('modalGeneric');
};
Res.sendThanks = function () {
  const r = this.current;
  confirmDialog('Envoyer le mail de remerciement', `Un message de remerciement sera envoyé à <b>${UI.esc(r.email || '—')}</b>.`, 'Envoyer', async () => {
    const out = await api('POST', `/reservations/${r.id}/send-remerciement`); mailToast(out, 'Remerciement envoyé'); await Res.refresh(r.id);
  });
  const b = document.getElementById('confirmOkBtn'); b.classList.remove('btn-red'); b.classList.add('btn-navy');
};
const _confirmDialog = confirmDialog;
confirmDialog = function (title, text, okLabel, cb) { _confirmDialog(title, text, okLabel, cb); const b = document.getElementById('confirmOkBtn'); b.classList.add('btn-red'); b.classList.remove('btn-navy'); };

// Aperçu d'un email dans une fenêtre
const MAIL_TPLS = [['demande', 'Accusé de réception de la demande'], ['devis', 'Envoi du devis'], ['signature', 'Demande de signature'], ['confirmation', 'Confirmation de réservation'],
  ['recu', 'Reçu de paiement'], ['paiement', 'Lien de paiement en ligne'], ['relance', 'Rappel de règlement'], ['documents', 'Envoi de pièces'], ['remerciement', 'Remerciement après l\'événement'], ['equipe', 'Alerte interne : nouvelle demande']];
Res.previewMail = async function (tpl) {
  const id = this.current?.id || '';
  document.getElementById('genTitle').textContent = 'Aperçu des emails';
  document.getElementById('genBody').innerHTML = `<select id="pv-tpl" class="filter-select" style="width:100%;margin-bottom:12px" onchange="Res._pvLoad('${id}')">${MAIL_TPLS.map(([k, l]) => `<option value="${k}" ${k === tpl ? 'selected' : ''}>${l}</option>`).join('')}</select><iframe id="pv-frame" class="mail-frame"></iframe>`;
  document.getElementById('genFoot').innerHTML = `<button class="btn btn-ghost" onclick="UI.closeModal('modalGeneric')">Fermer</button>`;
  UI.openModal('modalGeneric'); this._pvLoad(id);
};
Res._pvLoad = async function (id) {
  try { const { html } = await api('GET', `/mail-preview/${val('pv-tpl')}${id ? '?id=' + id : ''}`); document.getElementById('pv-frame').srcdoc = html; } catch (e) { toast(e.message, 'error'); }
};

// ─── PAGE PAIEMENTS ───────────────────────────────────────────────────────────
Object.assign(Pay, {
  rows: [], filter: '',
  async load() {
    this.rows = await api('GET', '/payments'); this.render();
  },
  setFilter(f) { this.filter = f; this.render(); },
  render() {
    const today = todayISO(), q = (document.getElementById('paySearch')?.value || '').toLowerCase();
    const actif = (p) => !['annule', 'perdu'].includes(p.res_statut);
    const st = (p) => p.statut === 'paye' ? 'paye' : (p.date_echeance && p.date_echeance < today ? 'retard' : 'attendu');
    const all = this.rows.filter(p => p.statut === 'paye' || actif(p));
    const sum = (f) => all.filter(f).reduce((a, p) => a + p.montant, 0);
    const counts = { '': all.length, attendu: all.filter(p => st(p) !== 'paye').length, retard: all.filter(p => st(p) === 'retard').length, paye: all.filter(p => st(p) === 'paye').length };
    const list = all.filter(p => (!this.filter || (this.filter === 'attendu' ? st(p) !== 'paye' : st(p) === this.filter))
      && (!q || [p.reference, p.nom, p.prenom, p.libelle].some(x => (x || '').toLowerCase().includes(q))));
    const root = document.getElementById('page-payments');
    root.innerHTML = `
      <div class="kpi-grid three">
        <div class="kpi"><div class="kpi-label">Encaissé</div><div class="kpi-value">${fmtEur(sum(p => st(p) === 'paye'))}</div><div class="kpi-sub">${counts.paye} versement(s) reçu(s)</div></div>
        <div class="kpi"><div class="kpi-label">À encaisser</div><div class="kpi-value">${fmtEur(sum(p => st(p) !== 'paye'))}</div><div class="kpi-sub">${counts.attendu} échéance(s) à venir</div></div>
        <div class="kpi ${counts.retard ? 'kpi-warn' : ''}"><div class="kpi-label">En retard</div><div class="kpi-value">${fmtEur(sum(p => st(p) === 'retard'))}</div><div class="kpi-sub">${counts.retard ? counts.retard + ' échéance(s) dépassée(s)' : 'Aucun retard'}</div></div>
      </div>
      <div class="card">
        <div class="card-head">
          <div class="seg">${[['', 'Tout'], ['attendu', 'À encaisser'], ['retard', 'En retard'], ['paye', 'Reçus']].map(([k, l]) => `<button class="${this.filter === k ? 'active' : ''}" onclick="Pay.setFilter('${k}')">${l} <i>${counts[k]}</i></button>`).join('')}</div>
          <div class="card-actions"><input type="text" class="search-input" id="paySearch" placeholder="Rechercher un client, une référence…" value="${UI.esc(q)}" oninput="Pay._search()">
            ${counts.retard ? `<button class="btn btn-ghost btn-sm" onclick="Pay.relanceAll()">${ic('bell', 14)} Relancer les retards</button>` : ''}</div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Dossier</th><th>Client</th><th>Libellé</th><th>Moyen</th><th class="num">Montant</th><th>État</th><th></th></tr></thead>
          <tbody>${list.length ? list.map(p => { const s = st(p); return `<tr class="row-click" onclick="Res.open(${p.reservation_id},'paiements')">
            <td class="nowrap">${fmtDate(s === 'paye' ? p.date_paiement : p.date_echeance)}</td>
            <td class="td-ref">${p.reference}</td><td class="td-name">${UI.esc(p.prenom)} ${UI.esc(p.nom)}</td>
            <td>${UI.esc(p.libelle || p.type)}${p.note ? `<span class="td-sub">${UI.esc(p.note)}</span>` : ''}</td>
            <td>${p.moyen ? (MOYENS[p.moyen] || UI.esc(p.moyen)) : '—'}</td>
            <td class="num"><b>${fmtEur(p.montant)}</b></td>
            <td><span class="badge b-${s}">${s === 'paye' ? 'Reçu' : s === 'retard' ? 'En retard' : 'À venir'}</span></td>
            <td class="num">${s !== 'paye' ? `<button class="icon-btn" title="Envoyer un rappel par email" onclick="event.stopPropagation();Pay.relance(${p.id})">${ic('bell')}</button>` : ''}</td></tr>`; }).join('')
            : '<tr><td colspan="8"><div class="empty-state">Aucun paiement à afficher</div></td></tr>'}</tbody></table></div>
      </div>`;
  },
  _search() { clearTimeout(this._t); this._t = setTimeout(() => { const pos = document.getElementById('paySearch').selectionStart; this.render(); const i = document.getElementById('paySearch'); i.focus(); i.setSelectionRange(pos, pos); }, 200); },
  async relance(id) { try { await api('POST', '/payments/' + id + '/relance'); toast('Rappel envoyé'); this.load(); } catch (e) { toast(e.message, 'error'); } },
  relanceAll() {
    const today = todayISO(), late = this.rows.filter(p => p.statut === 'attendu' && p.date_echeance && p.date_echeance < today && !['annule', 'perdu'].includes(p.res_statut));
    confirmDialog('Relancer les retards', `Un rappel par email sera envoyé pour <b>${late.length}</b> échéance(s) en retard.`, 'Envoyer les rappels', async () => {
      let n = 0; for (const p of late) { try { await api('POST', '/payments/' + p.id + '/relance'); n++; } catch { } }
      toast(`${n} rappel(s) envoyé(s)`); Pay.load();
    });
  },
});

// ─── CONFIGURATION : onglet « Emails » ────────────────────────────────────────
const _cfgRender = Config.render;
Config.render = function () {
  const emails = this.active === 'emails';
  if (emails) this.active = 'settings';
  _cfgRender.call(this);
  if (emails) this.active = 'emails';
  const tabs = document.querySelector('#configRoot .config-tabs');
  if (tabs) {
    if (emails) tabs.querySelectorAll('.config-tab').forEach(t => t.classList.remove('active'));
    tabs.insertAdjacentHTML('beforeend', `<button class="config-tab ${emails ? 'active' : ''}" onclick="Config.active='emails';Config.render()">Emails</button>`);
  }
  if (!emails) return;
  const box = document.querySelector('#configRoot .card > div');
  box.innerHTML = `<div class="mail-cfg">
    <div class="mail-cfg-side">
      <b class="side-title">Modèles envoyés</b>
      ${MAIL_TPLS.map(([k, l], i) => `<button class="mail-tpl ${i === 0 ? 'active' : ''}" data-tpl="${k}" onclick="Config.showMail('${k}',this)">${l}</button>`).join('')}
      <div class="form-field" style="margin-top:18px"><label>Texte du mail de remerciement</label>
        <textarea id="set-mail_remerciement" rows="8" placeholder="Laissez vide pour utiliser le texte standard.">${UI.esc(this.settings.mail_remerciement || '')}</textarea></div>
      <button class="btn btn-navy btn-sm" style="margin-top:10px" onclick="Config.saveThanks()">Enregistrer le texte</button>
    </div>
    <iframe id="cfg-mail-frame" class="mail-frame tall"></iframe></div>`;
  this.showMail(MAIL_TPLS[0][0]);
};
Config.showMail = async function (tpl, btn) {
  if (btn) { document.querySelectorAll('.mail-tpl').forEach(b => b.classList.remove('active')); btn.classList.add('active'); }
  try { const { html } = await api('GET', '/mail-preview/' + tpl); document.getElementById('cfg-mail-frame').srcdoc = html; } catch (e) { toast(e.message, 'error'); }
};
Config.saveThanks = async function () {
  await api('PUT', '/settings', { mail_remerciement: val('set-mail_remerciement') }); this.settings.mail_remerciement = val('set-mail_remerciement');
  toast('Texte enregistré'); this.showMail('remerciement', document.querySelector('.mail-tpl[data-tpl=remerciement]'));
};
