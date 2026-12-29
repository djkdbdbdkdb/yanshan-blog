import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Normalize 127.0.0.1 to localhost so Firebase Auth popup domain check succeeds
if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  const normalized = new URL(window.location.href);
  normalized.hostname = 'localhost';
  window.location.replace(normalized.toString());
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const ADMIN_EMAIL = 'zihaoxing92@gmail.com';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo:
        u && Array.isArray(u.providerData)
          ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
          : [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function showStandaloneSignInBanner(reasonText) {
  const banner = document.getElementById('auth-fallback-banner');
  const link = document.getElementById('auth-fallback-link');
  const msg = document.getElementById('auth-fallback-msg');
  if (!banner || !link) return;
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
  }
  link.href = standaloneUrl.toString();
  if (msg && reasonText) msg.textContent = reasonText;
  banner.style.display = 'flex';
}

async function ensureSignedIn() {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }
  if (auth.currentUser) return auth.currentUser;

  if (window.self !== window.top) {
    showStandaloneSignInBanner('当前处于内嵌预览窗口，Google 登录弹窗可能受限：');
  }

  try {
    const cred = await signInWithPopup(auth, new GoogleAuthProvider());
    const banner = document.getElementById('auth-fallback-banner');
    if (banner) banner.style.display = 'none';
    return cred.user;
  } catch (err) {
    const code = (err && err.code) || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      showStandaloneSignInBanner('登录弹窗未能完成，请在新浏览器标签页中打开本站登录：');
    }
    throw err;
  }
}

async function signOutUser() {
  await signOut(auth);
}

let activeUnsubs = [];
const listeners = new Set();

function cleanupSnapshots() {
  activeUnsubs.forEach((fn) => {
    try {
      fn();
    } catch (_) {}
  });
  activeUnsubs = [];
}

function serializeClientPost(id, d) {
  let sidenotes = {};
  try {
    sidenotes = d.sidenotesJson ? JSON.parse(d.sidenotesJson) : {};
  } catch (_) {}
  return {
    id,
    ownerId: d.ownerId,
    authorName: d.authorName || '林砚山',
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

function notify(eventType, payload) {
  listeners.forEach((cb) => cb(eventType, payload));
}

onAuthStateChanged(auth, (user) => {
  cleanupSnapshots();
  notify('auth', user);

  if (!user) return;

  // Attach scoped realtime Firestore listeners strictly after sign-in
  activeUnsubs.push(
    onSnapshot(
      query(collection(db, 'posts'), where('isPublic', '==', true)),
      (snap) => {
        const posts = snap.docs.map((docSnap) => serializeClientPost(docSnap.id, docSnap.data()));
        notify('posts', posts);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts')
    )
  );

  activeUnsubs.push(
    onSnapshot(
      query(collection(db, 'memos'), where('isPublic', '==', true)),
      (snap) => {
        const memos = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              ownerId: d.ownerId,
              authorName: d.authorName || '',
              date: d.date,
              mood: d.mood,
              tags: Array.isArray(d.tags) ? d.tags : [],
              likes: Number(d.likesCount) || 0,
              text: d.text,
            };
          })
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
        notify('memos', memos);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memos')
    )
  );

  activeUnsubs.push(
    onSnapshot(
      query(collection(db, 'comments'), where('isPublic', '==', true)),
      (snap) => {
        const flat = snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        notify('comments', flat);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'comments')
    )
  );

  activeUnsubs.push(
    onSnapshot(
      query(collection(db, 'guestbook'), where('isPublic', '==', true)),
      (snap) => {
        const entries = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              ownerId: d.ownerId,
              author: d.author,
              stamp: d.stamp,
              date: d.date,
              message: d.message,
            };
          })
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
        notify('guestbook', entries);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'guestbook')
    )
  );

  activeUnsubs.push(
    onSnapshot(
      query(collection(db, 'highlights'), where('ownerId', '==', user.uid)),
      (snap) => {
        const items = snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        notify('highlights', items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'highlights')
    )
  );

  activeUnsubs.push(
    onSnapshot(
      query(collection(db, 'post_reactions'), where('ownerId', '==', user.uid)),
      (snap) => {
        const items = snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        notify('reactions', items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'post_reactions')
    )
  );
});

async function fetchPublicBootstrap() {
  const res = await fetch('/api/public/bootstrap');
  if (!res.ok) throw new Error('Failed to load bootstrap content');
  return res.json();
}

async function authedPost(url, bodyObj) {
  const user = await ensureSignedIn();
  if (!user) return null;
  const token = await user.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(bodyObj || {}),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
  return res.json();
}

window.BlogCloud = {
  getCurrentUser: () => auth.currentUser,
  isAdminUser: () => Boolean(auth.currentUser && auth.currentUser.email === ADMIN_EMAIL && auth.currentUser.emailVerified),
  onChange: (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  fetchPublicBootstrap,
  ensureSignedIn,
  signOutUser,

  async savePost(draft, existingPost) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const today = new Date().toISOString().slice(0, 10);
    const cleanTags = (Array.isArray(draft.tags) ? draft.tags : [])
      .map((t) => String(t).trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 12);

    if (existingPost && existingPost.id) {
      const path = `posts/${existingPost.id}`;
      try {
        await updateDoc(doc(db, 'posts', existingPost.id), {
          authorName: String(user.displayName || existingPost.authorName || '书斋作者').slice(0, 80),
          isPublic: true,
          title: String(draft.title).trim().slice(0, 180),
          subtitle: String(draft.subtitle || '').trim().slice(0, 360),
          date: String(existingPost.date || today).slice(0, 20),
          updated: today,
          category: String(draft.category || '技术手记').slice(0, 40),
          series: String(draft.series || '手搓万物指南').slice(0, 80),
          maturity: ['seedling', 'budding', 'evergreen'].includes(draft.maturity) ? draft.maturity : 'budding',
          coverKey: String(draft.coverKey || 'craftDesk').slice(0, 60),
          coverCaption: String(existingPost.coverCaption || '').slice(0, 240),
          tags: cleanTags.length ? cleanTags : ['随笔'],
          tldr: String(draft.subtitle || existingPost.tldr || '').trim().slice(0, 600),
          content: String(draft.content).slice(0, 60000),
          sidenotesJson: JSON.stringify(existingPost.sidenotes || {}).slice(0, 8000),
        });
        return existingPost.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }

    const newId = `post-${Date.now()}`;
    const path = `posts/${newId}`;
    try {
      await setDoc(doc(db, 'posts', newId), {
        ownerId: user.uid,
        authorName: String(user.displayName || '书斋作者').slice(0, 80),
        isPublic: true,
        title: String(draft.title).trim().slice(0, 180),
        subtitle: String(draft.subtitle || '').trim().slice(0, 360),
        date: today,
        updated: today,
        category: String(draft.category || '技术手记').slice(0, 40),
        series: String(draft.series || '手搓万物指南').slice(0, 80),
        maturity: ['seedling', 'budding', 'evergreen'].includes(draft.maturity) ? draft.maturity : 'budding',
        pinned: false,
        featured: false,
        coverKey: String(draft.coverKey || 'craftDesk').slice(0, 60),
        coverCaption: '',
        tags: cleanTags.length ? cleanTags : ['随笔'],
        tldr: String(draft.subtitle || '').trim().slice(0, 600),
        content: String(draft.content).slice(0, 60000),
        sidenotesJson: '{}',
        views: 1,
        fireCount: 0,
        bulbCount: 0,
        heartCount: 0,
        coffeeCount: 0,
        mindCount: 0,
        createdAt: serverTimestamp(),
      });
      return newId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async createMemo({ text, mood, tags }) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const cleanTags = (Array.isArray(tags) ? tags : [])
      .map((t) => String(t).trim().slice(0, 24))
      .filter(Boolean)
      .slice(0, 8);
    try {
      await addDoc(collection(db, 'memos'), {
        ownerId: user.uid,
        authorName: String(user.displayName || '书友').slice(0, 80),
        isPublic: true,
        date: nowStr,
        mood: String(mood || '🍵 煮茶').slice(0, 30),
        tags: cleanTags,
        text: String(text).trim().slice(0, 2000),
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'memos');
    }
  },

  async createComment({ postId, parentId, author, site, text }) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const isAdmin = Boolean(user.email === ADMIN_EMAIL && user.emailVerified);
    try {
      await addDoc(collection(db, 'comments'), {
        postId: String(postId).slice(0, 128),
        parentId: String(parentId || '').slice(0, 128),
        ownerId: user.uid,
        author: String(author || user.displayName || '书友').trim().slice(0, 80),
        site: String(site || '').trim().slice(0, 200),
        isOwner: isAdmin,
        isPublic: true,
        date: nowStr,
        text: String(text).trim().slice(0, 3000),
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'comments');
    }
  },

  async createGuestbookEntry({ author, stamp, message }) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const cleanAuthor = String(author || user.displayName || '访客').trim().slice(0, 80);
    const cleanStamp = String(stamp || cleanAuthor.slice(0, 2)).trim().slice(0, 4);
    try {
      await addDoc(collection(db, 'guestbook'), {
        ownerId: user.uid,
        author: cleanAuthor,
        stamp: cleanStamp || '书友',
        isPublic: true,
        date: new Date().toISOString().slice(0, 10),
        message: String(message).trim().slice(0, 1500),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'guestbook');
    }
  },

  async addHighlight({ postId, quote, note }) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    try {
      await addDoc(collection(db, 'highlights'), {
        ownerId: user.uid,
        postId: String(postId).slice(0, 128),
        kind: 'highlight',
        quote: String(quote).slice(0, 1000),
        note: String(note || '').slice(0, 2000),
        date: nowStr,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'highlights');
    }
  },

  async deleteHighlight(hlId) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const path = `highlights/${hlId}`;
    try {
      await deleteDoc(doc(db, 'highlights', hlId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async toggleBookmark(postId, currentlyBookmarked) {
    const user = await ensureSignedIn();
    if (!user) return null;
    const docId = `bm_${user.uid}_${postId}`;
    const path = `highlights/${docId}`;
    try {
      if (currentlyBookmarked) {
        await deleteDoc(doc(db, 'highlights', docId));
        return false;
      }
      await setDoc(doc(db, 'highlights', docId), {
        ownerId: user.uid,
        postId: String(postId).slice(0, 128),
        kind: 'bookmark',
        quote: '',
        note: '',
        date: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async toggleReaction(postId, key) {
    return authedPost(`/api/posts/${encodeURIComponent(postId)}/react`, { key });
  },

  async recordView(postId) {
    if (!auth.currentUser) return;
    try {
      await authedPost(`/api/posts/${encodeURIComponent(postId)}/view`, {});
    } catch (_) {}
  },

  async toggleLike(targetCol, targetId) {
    return authedPost(`/api/${encodeURIComponent(targetCol)}/${encodeURIComponent(targetId)}/like`, {});
  },
};
