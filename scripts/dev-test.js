// ─────────────────────────────────────────────────────────────────────────────
//  Mode test local : base de données séparée (.devdata/), AUCUN email envoyé.
//  Les emails sont écrits en fichiers HTML dans .devdata/outbox/ pour relecture.
//  Lancer :  node scripts/dev-test.js     →  http://localhost:3100/crm
// ─────────────────────────────────────────────────────────────────────────────
const path = require('path');
const root = path.join(__dirname, '..', '.devdata');
process.env.DATA_DIR    = path.join(root, 'data');
process.env.UPLOAD_DIR  = path.join(root, 'uploads');
process.env.MAIL_OUTBOX = path.join(root, 'outbox');
process.env.PORT        = process.env.DEV_PORT || '3100';
process.env.SERVER_URL  = `http://localhost:${process.env.PORT}`;
// Jamais de vrai paiement en ligne en mode test
process.env.HELLOASSO_CLIENT_ID = '';
process.env.HELLOASSO_ORG_SLUG  = '';
require('../server/index.js');
