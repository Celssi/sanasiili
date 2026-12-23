#!/usr/bin/env node

/**
 * Sanasiili rules are account-based: any verified Google account may register.
 * There is no email allow-list to copy into firestore.rules.
 */
const fs = require('fs');
const path = require('path');

const rulesPath = path.join(__dirname, '..', 'firestore.rules');
const rules = fs.readFileSync(rulesPath, 'utf8');

if (!rules.includes('function isAuthenticated()')) {
  console.error('firestore.rules is missing isAuthenticated()');
  process.exit(1);
}

if (rules.includes('function isAllowedUser()')) {
  console.error(
    'firestore.rules still has isAllowedUser(); Sanasiili no longer uses an email allow-list'
  );
  process.exit(1);
}

console.log('firestore.rules uses account-based access; no email list to sync');
