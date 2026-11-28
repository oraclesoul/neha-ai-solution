import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { projects, filterProjects, createEmailDraft } from '../projects.js';

test('Six real projects with live website or direct APK links, never repository destinations', () => {
  assert.equal(projects.length, 6);
  assert.equal(new Set(projects.map(project => project.id)).size, 6);
  for (const project of projects) {
    assert.equal(new URL(project.url).protocol, 'https:');
    if (project.category === 'android') {
      assert.match(project.url, /^https:\/\/github\.com\/oraclesoul\/[^/]+\/releases\/download\/.+\.apk$/);
      assert.equal(project.action, 'Download APK');
      assert.ok(project.note.includes('APK'));
    } else {
      assert.match(project.url, /^https:\/\/.+\.pages\.dev$/);
      assert.equal(project.action, 'Open app');
    }
  }
});

test('Project filters return the correct identities and counts', () => {
  assert.equal(filterProjects('all').length, 6);
  assert.deepEqual(filterProjects('web').map(project => project.id), ['papertrail', 'doodledeck', 'formfit']);
  assert.deepEqual(filterProjects('android').map(project => project.id), ['simpleview', 'scanly', 'airwise']);
  assert.equal(filterProjects('invalid').length, 0);
});

test('Email brief encodes special characters, preserves details, and uses the correct recipient', () => {
  const draft = createEmailDraft({ name: ' Alex & Co ', email: 'alex+work@example.com', service: 'AI automation', message: ' Connect CRM & invoices?\nBudget: 100% ' });
  assert.equal(draft.url.split('?')[0], 'mailto:neha@nehaaisolution.in');
  const query = new URLSearchParams(draft.url.split('?')[1]);
  assert.equal(query.get('subject'), 'Project enquiry: AI automation');
  assert.equal(query.get('body'), draft.body);
  assert.ok(draft.body.includes('Name: Alex & Co'));
  assert.ok(draft.body.includes('Reply to: alex+work@example.com'));
  assert.ok(draft.body.includes('Connect CRM & invoices?\nBudget: 100%'));
});

test('Section navigation and local assets resolve; no JavaScript still exposes all project links', async () => {
  const html = await readFile('index.html', 'utf8');
  for (const match of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(html.includes(`id="${match[1]}"`), `Missing section ${match[1]}`);
  }
  for (const match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
    await access(match[1]);
  }
  const fallback = html.match(/<noscript>([\s\S]+?)<\/noscript>/)[1];
  for (const project of projects) assert.ok(fallback.includes(project.url));
  assert.ok(html.includes('action="https://formsubmit.co/neha@nehaaisolution.in" method="POST"'));
  assert.ok(html.includes('FormSubmit retains submissions for 30 days'));
  assert.ok(html.includes('type="email"'));
});

test('Removed scroll guide has no markup or runtime dependency', async () => {
  const html = await readFile('index.html', 'utf8');
  const app = await readFile('app.js', 'utf8');
  assert.doesNotMatch(html, /\bmonkey\b|\brope\b|vine-journey|data-journey-label|little guide/);
  assert.doesNotMatch(app, /journey\.js|refreshJourney|initialiseJourney/);
});

test('Railway replaces the forest and supplies a scroll-driven train route', async () => {
  const html = await readFile('index.html', 'utf8');
  const css = await readFile('styles.css', 'utf8');
  assert.doesNotMatch(html, /forest|canopy|grove|fireflies/i);
  assert.doesNotMatch(css, /forest|canopy|fireflies/i);
  assert.ok(html.includes('id="railway-route"'));
  assert.ok(html.includes('id="journey-train"'));
  assert.ok(html.includes('id="station-status"'));
  await access('assets/train.svg');
  await access('assets/railway-world.svg');
});
