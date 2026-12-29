const path = require('path');
const fs = require('fs');
const vm = require('vm');
const express = require('express');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

function loadSeedContent() {
  const code = fs.readFileSync(path.join(__dirname, 'js', 'data.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.BLOG_SEED;
}

const SEED = loadSeedContent();
let seedPromise = null;

async function ensureSeeded() {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const existing = await adminDb.collection('posts').limit(1).get();
    if (!existing.empty) return;

    const batch = adminDb.batch();
    const nowTs = FieldValue.serverTimestamp();

    for (const p of SEED.posts) {
      const r = p.reactions || {};
      batch.set(adminDb.collection('posts').doc(p.id), {
        ownerId: 'system_editorial_seed',
        authorName: SEED.site.author,
        isPublic: true,
        title: p.title,
        subtitle: p.subtitle || '',
        date: p.date,
        updated: p.updated || p.date,
        category: p.category,
        series: p.series || '',
        maturity: p.maturity || 'budding',
        pinned: Boolean(p.pinned),
        featured: Boolean(p.featured),
        coverKey: p.coverKey || 'craftDesk',
        coverCaption: p.coverCaption || '',
        tags: Array.isArray(p.tags) ? p.tags.slice(0, 12) : [],
        tldr: p.tldr || '',
        content: p.content,
        sidenotesJson: JSON.stringify(p.sidenotes || {}),
        views: Number(p.views) || 1,
        fireCount: Number(r.fire) || 0,
        bulbCount: Number(r.bulb) || 0,
        heartCount: Number(r.heart) || 0,
        coffeeCount: Number(r.coffee) || 0,
        mindCount: Number(r.mind) || 0,
        createdAt: nowTs,
      });
    }

    for (const m of SEED.memos) {
      batch.set(adminDb.collection('memos').doc(m.id), {
        ownerId: 'system_editorial_seed',
        authorName: SEED.site.author,
        isPublic: true,
        date: m.date,
        mood: m.mood,
        tags: Array.isArray(m.tags) ? m.tags.slice(0, 8) : [],
        text: m.text,
        likesCount: Number(m.likes) || 0,
        createdAt: nowTs,
      });
    }

    for (const g of SEED.guestbook) {
      batch.set(adminDb.collection('guestbook').doc(g.id), {
        ownerId: 'system_editorial_seed',
        author: g.author,
        stamp: (g.stamp || g.author.slice(0, 2)).slice(0, 4),
        isPublic: true,
        date: g.date,
        message: g.message,
        createdAt: nowTs,
      });
    }

    for (const [postId, commentList] of Object.entries(SEED.comments || {})) {
      for (const c of commentList) {
        batch.set(adminDb.collection('comments').doc(c.id), {
          postId,
          parentId: '',
          ownerId: 'system_editorial_seed',
          author: c.author,
          site: '',
          isOwner: Boolean(c.isOwner),
          isPublic: true,
          date: c.date,
          text: c.text,
          likesCount: Number(c.likes) || 0,
          createdAt: nowTs,
        });
        for (const rep of c.replies || []) {
          batch.set(adminDb.collection('comments').doc(rep.id), {
            postId,
            parentId: c.id,
            ownerId: 'system_editorial_seed',
            author: rep.author,
            site: '',
            isOwner: Boolean(rep.isOwner),
            isPublic: true,
            date: rep.date,
            text: rep.text,
            likesCount: 0,
            createdAt: nowTs,
          });
        }
      }
    }

    await batch.commit();
  })().catch((err) => {
    seedPromise = null;
    console.error('Seed check error:', err.message);
  });
  return seedPromise;
}

function serializePostDoc(docSnap) {
  const d = docSnap.data();
  let sidenotes = {};
  try {
    sidenotes = d.sidenotesJson ? JSON.parse(d.sidenotesJson) : {};
  } catch (_) {}
  return {
    id: docSnap.id,
    ownerId: d.ownerId,
    authorName: d.authorName,
    isPublic: Boolean(d.isPublic),
    title: d.title,
    subtitle: d.subtitle || '',
    date: d.date,
    updated: d.updated || d.date,
    category: d.category,
    series: d.series || '',
    maturity: d.maturity || 'budding',
    pinned: Boolean(d.pinned),
    featured: Boolean(d.featured),
    coverKey: d.coverKey || 'craftDesk',
    coverCaption: d.coverCaption || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    tldr: d.tldr || '',
    content: d.content || '',
    sidenotes,
    views: Number(d.views) || 0,
    reactions: {
      fire: Number(d.fireCount) || 0,
      bulb: Number(d.bulbCount) || 0,
      heart: Number(d.heartCount) || 0,
      coffee: Number(d.coffeeCount) || 0,
      mind: Number(d.mindCount) || 0,
    },
  };
}

async function requireVerifiedUser(req, res, next) {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return res.status(401).json({ error: 'Missing ID token' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired ID token' });
  }
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const app = express();
app.use(express.json({ limit: '512kb' }));

// Public read-only bootstrap from Firestore so initial visit renders live cloud content without a login wall
app.get('/api/public/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [postsSnap, memosSnap, gbSnap, commentsSnap] = await Promise.all([
      adminDb.collection('posts').where('isPublic', '==', true).limit(100).get(),
      adminDb.collection('memos').where('isPublic', '==', true).limit(100).get(),
      adminDb.collection('guestbook').where('isPublic', '==', true).limit(100).get(),
      adminDb.collection('comments').where('isPublic', '==', true).limit(300).get(),
    ]);

    const posts = postsSnap.docs.map(serializePostDoc);
    const memos = memosSnap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          ownerId: d.ownerId,
          date: d.date,
          mood: d.mood,
          tags: Array.isArray(d.tags) ? d.tags : [],
          likes: Number(d.likesCount) || 0,
          text: d.text,
        };
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    const guestbook = gbSnap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          ownerId: d.ownerId,
          author: d.author,
          stamp: d.stamp,
          date: d.date,
          message: d.message,
        };
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    const flatComments = commentsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    res.json({ posts, memos, guestbook, comments: flatComments });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Failed to load journal content' });
  }
});

// Verified peer reaction toggle on a post
app.post('/api/posts/:id/react', requireVerifiedUser, async (req, res) => {
  const postId = String(req.params.id || '').trim();
  const key = String((req.body && req.body.key) || '').trim();
  const allowed = ['fire', 'bulb', 'heart', 'coffee', 'mind'];
  if (!postId || !allowed.includes(key)) {
    return res.status(400).json({ error: 'Invalid reaction key' });
  }

  const uid = req.user.uid;
  const fieldName = `${key}Count`;
  const postRef = adminDb.collection('posts').doc(postId);
  const receiptId = `post_${postId}_${uid}_${key}`;
  const receiptRef = adminDb.collection('post_reactions').doc(receiptId);

  try {
    const result = await adminDb.runTransaction(async (tx) => {
      const [postSnap, receiptSnap] = await Promise.all([tx.get(postRef), tx.get(receiptRef)]);
      if (!postSnap.exists) throw new Error('NOT_FOUND');
      const cur = Number(postSnap.data()[fieldName]) || 0;
      if (receiptSnap.exists) {
        tx.delete(receiptRef);
        const nextVal = Math.max(0, cur - 1);
        tx.update(postRef, { [fieldName]: nextVal });
        return { reacted: false, count: nextVal };
      }
      tx.set(receiptRef, {
        ownerId: uid,
        postId,
        targetType: 'post',
        reactionKey: key,
        createdAt: FieldValue.serverTimestamp(),
      });
      const nextVal = cur + 1;
      tx.update(postRef, { [fieldName]: nextVal });
      return { reacted: true, count: nextVal };
    });
    res.json(result);
  } catch (err) {
    if (err.message === 'NOT_FOUND') return res.status(404).json({ error: 'Post not found' });
    res.status(500).json({ error: 'Failed to update reaction' });
  }
});

// Verified view increment for authenticated reader sessions
app.post('/api/posts/:id/view', requireVerifiedUser, async (req, res) => {
  const postId = String(req.params.id || '').trim();
  if (!postId) return res.status(400).json({ error: 'Missing post ID' });
  try {
    const postRef = adminDb.collection('posts').doc(postId);
    const snap = await postRef.get();
    if (!snap.exists) return res.status(404).json({ error: 'Not found' });
    await postRef.update({ views: FieldValue.increment(1) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record view' });
  }
});

// Verified peer like toggle on memos & comments
app.post('/api/:collection/:id/like', requireVerifiedUser, async (req, res) => {
  const colName = req.params.collection;
  if (colName !== 'memos' && colName !== 'comments') {
    return res.status(400).json({ error: 'Unsupported target' });
  }
  const targetId = String(req.params.id || '').trim();
  const uid = req.user.uid;
  const targetRef = adminDb.collection(colName).doc(targetId);
  const receiptId = `${colName}_${targetId}_${uid}_like`;
  const receiptRef = adminDb.collection('post_reactions').doc(receiptId);

  try {
    const result = await adminDb.runTransaction(async (tx) => {
      const [targetSnap, receiptSnap] = await Promise.all([tx.get(targetRef), tx.get(receiptRef)]);
      if (!targetSnap.exists) throw new Error('NOT_FOUND');
      const cur = Number(targetSnap.data().likesCount) || 0;
      if (receiptSnap.exists) {
        tx.delete(receiptRef);
        const nextVal = Math.max(0, cur - 1);
        tx.update(targetRef, { likesCount: nextVal });
        return { liked: false, likesCount: nextVal };
      }
      tx.set(receiptRef, {
        ownerId: uid,
        postId: targetId,
        targetType: colName === 'memos' ? 'memo' : 'comment',
        reactionKey: 'like',
        createdAt: FieldValue.serverTimestamp(),
      });
      const nextVal = cur + 1;
      tx.update(targetRef, { likesCount: nextVal });
      return { liked: true, likesCount: nextVal };
    });
    res.json(result);
  } catch (err) {
    if (err.message === 'NOT_FOUND') return res.status(404).json({ error: 'Not found' });
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

// Live RSS 2.0 feed served directly from Firestore
app.get('/feed.xml', async (_req, res) => {
  try {
    await ensureSeeded();
    const snap = await adminDb.collection('posts').where('isPublic', '==', true).limit(30).get();
    const posts = snap.docs
      .map(serializePostDoc)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    const itemsXml = posts
      .map(
        (p) => `    <item>
      <title>${escapeXml(p.title)}</title>
      <pubDate>${escapeXml(p.date)}</pubDate>
      <category>${escapeXml(p.category)}</category>
      <description>${escapeXml(p.tldr || p.subtitle)}</description>
    </item>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(SEED.site.title)}</title>
    <description>${escapeXml(SEED.site.subtitle)}</description>
    <language>zh-cn</language>
${itemsXml}
  </channel>
</rss>`;
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.send(xml);
  } catch (err) {
    res.status(500).send('Failed to build RSS feed');
  }
});

// Static assets whitelist
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.get('/firebase-applet-config.json', (_req, res) => {
  res.sendFile(path.join(__dirname, 'firebase-applet-config.json'));
});
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`Server listening at http://localhost:${PORT}`);
  ensureSeeded();
});
