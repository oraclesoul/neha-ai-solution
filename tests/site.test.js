import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { projects, filterProjects, createEmailDraft } from '../projects.js';
import { getScrollProgress, getCurrentStop } from '../journey.js';

test('Five real projects with live website or direct APK links, never repository destinations', () => {
  assert.equal(projects.length, 5);
  assert.equal(new Set(projects.map(project => project.id)).size, 5);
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
  assert.equal(filterProjects('all').length, 5);
  assert.deepEqual(filterProjects('web').map(project => project.id), ['doodledeck', 'formfit']);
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
  assert.ok(html.includes('Nothing is submitted or stored'));
  assert.ok(html.includes('type="email"'));
});

test('Vine progress follows actual document scrolling in both directions and stays in bounds', () => {
  assert.equal(getScrollProgress(0, 4000), 0);
  assert.equal(getScrollProgress(1000, 4000), .25);
  assert.equal(getScrollProgress(3000, 4000), .75);
  assert.equal(getScrollProgress(1000, 4000), .25);
  assert.equal(getScrollProgress(4000, 4000), 1);
  assert.equal(getScrollProgress(-50, 4000), 0);
  assert.equal(getScrollProgress(4500, 4000), 1);
  assert.equal(getScrollProgress(0, 0), 0);
});

test('Journey selects exact section/project stops and handles filtered or resized layouts', () => {
  const stops = [{ id: 'home', top: 0 }, { id: 'work', top: 600 }, { id: 'doodledeck', top: 900 }, { id: 'formfit', top: 1300 }];
  assert.equal(getCurrentStop(stops, 200).id, 'home');
  assert.equal(getCurrentStop(stops, 899).id, 'work');
  assert.equal(getCurrentStop(stops, 900).id, 'doodledeck');
  assert.equal(getCurrentStop(stops, 1400).id, 'formfit');
  assert.equal(getCurrentStop(stops.filter(stop => stop.id !== 'doodledeck'), 1100).id, 'work');
  assert.equal(getCurrentStop([{ id: 'home', top: 0 }, { id: 'work', top: 1800 }], 1000).id, 'home');
});
