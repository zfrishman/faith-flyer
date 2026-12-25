#!/usr/bin/env node
// The only way this project is published. It refuses to run unless every sign points at
// Faith Flyer's own Firebase project, names that project and site on the command line, and
// afterwards checks that the live page really is Faith Flyer.
//
// Why so careful: the Firebase CLI remembers an "active project" per folder and a parent
// folder's choice applies to everything inside it. A bare `firebase deploy` from here once
// published this game over a different site. Never run `firebase deploy` by hand.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const PROJECT = 'faith-flyer-game';
const SITE = 'faith-flyer-game';
const URL = `https://${SITE}.web.app/`;

function stop(msg) {
  console.error('\nDEPLOY REFUSED: ' + msg + '\nNothing was published.\n');
  process.exit(1);
}

const rc = JSON.parse(readFileSync('.firebaserc', 'utf8'));
if (rc.projects?.default !== PROJECT)
  stop(`.firebaserc default project is "${rc.projects?.default}", not "${PROJECT}".`);
if (Object.keys(rc.projects).length !== 1) stop('.firebaserc lists more than one project.');

const cfg = JSON.parse(readFileSync('firebase.json', 'utf8'));
if (Object.keys(cfg).join() !== 'hosting') stop('firebase.json must contain hosting only.');
if (cfg.hosting.site !== SITE) stop(`firebase.json hosting.site is "${cfg.hosting.site}", not "${SITE}".`);
if (cfg.hosting.public !== 'public') stop('firebase.json hosting.public must be "public".');
if (!/<title>Faith Flyer/.test(readFileSync('public/index.html', 'utf8')))
  stop('public/index.html is not Faith Flyer.');

if (process.argv.includes('--dry-run')) {
  console.log(`Checks passed. Would publish ./public to project ${PROJECT}, site ${SITE}.`);
  process.exit(0);
}

// The project and the site are both named here, so no remembered setting can redirect it.
const args = ['deploy', '--only', `hosting:${SITE}`, '--project', PROJECT];
console.log('firebase ' + args.join(' '));
const run = spawnSync('firebase', args, { stdio: 'inherit', shell: true });
if (run.status !== 0) process.exit(run.status || 1);

const html = await (await fetch(URL + '?t=' + Date.now())).text();
if (!/<title>Faith Flyer/.test(html))
  stop(`published, but ${URL} does not show Faith Flyer. Check the Firebase console now.`);
console.log(`Live and verified: ${URL}`);
