const { db, nextId } = require('./database');
const defaultContent  = require('./defaultContent');
const { getFirestore, isFirebaseConfigured } = require('./firebase');

// Default initial reviews for seeding
const DEFAULT_REVIEWS = [
  { id: 1, name: 'Ramesh Kumar',     relation: 'Patient',          rating: 5, text: "Dr. Singh saved my father's life when he was on ventilator support. His expertise in critical care is exceptional. He explained everything clearly.", color: '#2e75b6', verified: 1, created_at: new Date().toISOString() },
  { id: 2, name: 'Priya Sharma',     relation: "Patient's Family", rating: 5, text: "My mother was in the ICU for 2 weeks. Dr. Shiva Singh was extremely professional and caring. The regular updates made a very difficult time manageable.", color: '#1e5f9e', verified: 1, created_at: new Date().toISOString() },
  { id: 3, name: 'Anil Mishra',      relation: 'Patient',          rating: 5, text: "Excellent doctor with great knowledge of critical care. Very thorough in his approach. Highly recommended for any ICU-related cases.", color: '#5b9bd5', verified: 1, created_at: new Date().toISOString() },
  { id: 4, name: 'Dr. Sunita Verma', relation: 'Colleague',        rating: 5, text: "I have had the privilege of working alongside Dr. Singh. His clinical judgment is outstanding, especially in managing complex ventilated patients.", color: '#128C7E', verified: 1, created_at: new Date().toISOString() },
  { id: 5, name: 'Kavita Singh',     relation: "Patient's Family", rating: 4, text: "Very knowledgeable and experienced doctor. The treatment was excellent. The quality of care more than makes up for any wait.", color: '#c8a84b', verified: 1, created_at: new Date().toISOString() }
];

// Default initial messages for seeding
const DEFAULT_MESSAGES = [
  {
    id: 1,
    name: 'Rajesh Malhotra',
    email: 'rajesh.malhotra@gmail.com',
    subject: 'Second Opinion on ICU Ventilation Plan',
    message: 'Respected Dr. Shiva, my brother is currently admitted in hospital on ventilator support. We would like to request a second opinion consultation with you regarding his weaning plan.',
    read: 0,
    created_at: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: 2,
    name: 'Meenakshi Sundaram',
    email: 'meenakshi.s@outlook.com',
    subject: 'Post-ICU Recovery & Follow-up',
    message: 'Hello Doctor, I was discharged from the ICU last month and wanted to schedule a follow-up consultation regarding breathing exercises and medication review.',
    read: 1,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString()
  }
];

// Default initial appointments for seeding
const DEFAULT_APPOINTMENTS = [
  {
    id: 1,
    apt_id: 'APT-000001',
    name: 'Vikram Sethi',
    phone: '+91-9876543210',
    age: '48',
    gender: 'Male',
    type: 'In-Person',
    date: new Date().toISOString().split('T')[0],
    alt_date: '',
    time_slot: '11:00 AM',
    reason: 'Critical care follow-up consultation and pulmonary evaluation',
    status: 'pending',
    source: 'website',
    meet_link: '',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];

// ─────────────────────────────────────────────────────────────
// HIGH-PERFORMANCE IN-MEMORY CACHE (<2ms read latency)
// ─────────────────────────────────────────────────────────────
const memoryCache = {
  appointments: { data: null, exp: 0 },
  reviews:      { data: null, exp: 0 },
  messages:     { data: null, exp: 0 },
  chatLogs:     { data: null, exp: 0 },
  content:      { data: null, exp: 0 },
  activity:     { data: null, exp: 0 },
  stats:        { data: null, exp: 0 }
};

const RETENTION_WINDOWS = {
  '1d':  24 * 60 * 60 * 1000,
  '7d':  7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000
};
const MAX_ACTIVITY_AGE_MS = RETENTION_WINDOWS['30d'];

function getRetentionWindowMs(retention = '30d') {
  const win = RETENTION_WINDOWS[retention] || MAX_ACTIVITY_AGE_MS;
  return Math.min(win, MAX_ACTIVITY_AGE_MS);
}

function getFromCache(key) {
  const item = memoryCache[key];
  if (item && item.data && Date.now() < item.exp) {
    return item.data;
  }
  return null;
}

function setToCache(key, data, ttlMs = 60000) {
  memoryCache[key] = { data, exp: Date.now() + ttlMs };
}

function invalidateCache(key) {
  if (key && memoryCache[key]) {
    memoryCache[key].exp = 0;
  }
  memoryCache.stats.exp = 0; // any write invalidates stats
}

// Helper to determine next numeric ID in Firestore
async function getNextFirestoreId(collectionName) {
  const fs = getFirestore();
  const snap = await fs.collection(collectionName).get();
  if (snap.empty) return 1;
  const ids = snap.docs.map(d => Number(d.data().id)).filter(n => !isNaN(n));
  return ids.length === 0 ? 1 : Math.max(...ids) + 1;
}

function withTimeout(promise, ms, label) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function syncLocalStore(key, value) {
  try {
    db.set(key, value).write();
  } catch (_) {}
}

// Resilient wrapper: tries Firestore first (bounded to 5.5s), gracefully falls back to Local LowDB on timeout/error
async function runWithFallback(fsFn, localFn, opName) {
  if (isFirebaseConfigured()) {
    try {
      return await withTimeout(fsFn(), 5500, opName || 'Firestore');
    } catch (err) {
      console.warn(`⚠️ [Firestore Fallback] ${opName} failed (${err.message}). Seamlessly serving from Local LowDB.`);
    }
  }
  return await localFn();
}

// ─────────────────────────────────────────────────────────────
// APPOINTMENTS
// ─────────────────────────────────────────────────────────────
async function getAppointments() {
  const cached = getFromCache('appointments');
  if (cached) return cached;

  const result = await runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('appointments').get();
      if (snap.empty) {
        // Seed default appointment if empty
        const batch = fs.batch();
        for (const apt of DEFAULT_APPOINTMENTS) {
          batch.set(fs.collection('appointments').doc(apt.apt_id), apt);
        }
        await batch.commit();
        syncLocalStore('appointments', DEFAULT_APPOINTMENTS);
        return [...DEFAULT_APPOINTMENTS];
      }
      const list = snap.docs.map(doc => ({ ...doc.data(), _docId: doc.id }));
      const sorted = list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      syncLocalStore('appointments', sorted);
      return sorted;
    },
    async () => {
      let list = db.get('appointments').value();
      if (!Array.isArray(list) || list.length === 0) {
        db.set('appointments', DEFAULT_APPOINTMENTS).write();
        list = DEFAULT_APPOINTMENTS;
      }
      return [...list].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    },
    'getAppointments'
  );

  setToCache('appointments', result, 10000);
  return result;
}

async function createAppointment(data) {
  invalidateCache('appointments');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const id = await getNextFirestoreId('appointments');
      const apt_id = `APT-${String(id).padStart(6, '0')}`;
      const record = {
        id,
        apt_id,
        name: data.name,
        phone: data.phone,
        age: data.age || '',
        gender: data.gender || '',
        reason: data.reason || '',
        type: data.type || 'In-Person',
        date: data.date,
        alt_date: data.alt_date || '',
        time_slot: data.time_slot,
        status: 'pending',
        source: data.source || 'website',
        meet_link: data.meet_link || '',
        created_at: new Date().toISOString()
      };
      await fs.collection('appointments').doc(apt_id).set(record);
      try { db.get('appointments').push(record).write(); } catch (_) {}
      return record;
    },
    async () => {
      const id = nextId('appointments');
      const apt_id = `APT-${String(id).padStart(6, '0')}`;
      const record = {
        id,
        apt_id,
        name: data.name,
        phone: data.phone,
        age: data.age || '',
        gender: data.gender || '',
        reason: data.reason || '',
        type: data.type || 'In-Person',
        date: data.date,
        alt_date: data.alt_date || '',
        time_slot: data.time_slot,
        status: 'pending',
        source: data.source || 'website',
        meet_link: data.meet_link || '',
        created_at: new Date().toISOString()
      };
      db.get('appointments').push(record).write();
      return record;
    },
    'createAppointment'
  );
}

async function updateAppointment(id, updates) {
  invalidateCache('appointments');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      let docRef = null;
      if (typeof id === 'string' && id.startsWith('APT-')) {
        docRef = fs.collection('appointments').doc(id);
      } else {
        const snap = await fs.collection('appointments').where('id', '==', Number(id)).limit(1).get();
        if (!snap.empty) docRef = snap.docs[0].ref;
      }
      if (!docRef) return null;
      const existingSnap = await docRef.get();
      if (!existingSnap.exists) return null;
      await docRef.set(updates, { merge: true });
      const updatedSnap = await docRef.get();
      try {
        const numId = Number(id);
        db.get('appointments').find(a => a.id === numId || a.apt_id === id).assign(updates).write();
      } catch (_) {}
      return updatedSnap.data();
    },
    async () => {
      const numId = Number(id);
      const existing = db.get('appointments').find(a => a.id === numId || a.apt_id === id).value();
      if (!existing) return null;
      db.get('appointments').find(a => a.id === numId || a.apt_id === id).assign(updates).write();
      return db.get('appointments').find(a => a.id === numId || a.apt_id === id).value();
    },
    'updateAppointment'
  );
}

async function deleteAppointment(id) {
  invalidateCache('appointments');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      let docRef = null;
      if (typeof id === 'string' && id.startsWith('APT-')) {
        docRef = fs.collection('appointments').doc(id);
      } else {
        const snap = await fs.collection('appointments').where('id', '==', Number(id)).limit(1).get();
        if (!snap.empty) docRef = snap.docs[0].ref;
      }
      if (docRef) await docRef.delete();
      try {
        const numId = Number(id);
        db.get('appointments').remove(a => a.id === numId || a.apt_id === id).write();
      } catch (_) {}
      return true;
    },
    async () => {
      const numId = Number(id);
      db.get('appointments').remove(a => a.id === numId || a.apt_id === id).write();
      return true;
    },
    'deleteAppointment'
  );
}

// ─────────────────────────────────────────────────────────────
// REVIEWS
// ─────────────────────────────────────────────────────────────
async function getReviews() {
  const cached = getFromCache('reviews');
  if (cached) return cached;

  const result = await runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('reviews').get();
      if (snap.empty) {
        const batch = fs.batch();
        for (const rev of DEFAULT_REVIEWS) {
          const ref = fs.collection('reviews').doc(`rev_${rev.id}`);
          batch.set(ref, rev);
        }
        await batch.commit();
        const sorted = [...DEFAULT_REVIEWS].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        syncLocalStore('reviews', sorted);
        return sorted;
      }
      const list = snap.docs.map(doc => doc.data());
      const sorted = list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      syncLocalStore('reviews', sorted);
      return sorted;
    },
    async () => {
      let reviews = db.get('reviews').value();
      if (!Array.isArray(reviews) || reviews.length === 0) {
        db.set('reviews', DEFAULT_REVIEWS).write();
        reviews = DEFAULT_REVIEWS;
      }
      return [...reviews].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    },
    'getReviews'
  );

  setToCache('reviews', result, 15000);
  return result;
}

async function createReview(data) {
  invalidateCache('reviews');
  const colors = ['#2e75b6', '#1e5f9e', '#5b9bd5', '#128C7E', '#c8a84b', '#e87040'];
  const color = data.color || colors[Math.floor(Math.random() * colors.length)];

  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const id = await getNextFirestoreId('reviews');
      const record = {
        id,
        name: data.name,
        relation: data.relation || 'Patient',
        rating: parseInt(data.rating),
        text: data.text,
        color,
        verified: 1,
        created_at: new Date().toISOString()
      };
      await fs.collection('reviews').doc(`rev_${id}`).set(record);
      try { db.get('reviews').push(record).write(); } catch (_) {}
      return record;
    },
    async () => {
      const id = nextId('reviews');
      const record = {
        id,
        name: data.name,
        relation: data.relation || 'Patient',
        rating: parseInt(data.rating),
        text: data.text,
        color,
        verified: 1,
        created_at: new Date().toISOString()
      };
      db.get('reviews').push(record).write();
      return record;
    },
    'createReview'
  );
}

async function updateReview(id, updates) {
  invalidateCache('reviews');
  const numId = Number(id);
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const docRef = fs.collection('reviews').doc(`rev_${numId}`);
      const snap = await docRef.get();
      if (!snap.exists) return null;
      await docRef.set(updates, { merge: true });
      const updated = await docRef.get();
      try { db.get('reviews').find({ id: numId }).assign(updates).write(); } catch (_) {}
      return updated.data();
    },
    async () => {
      const existing = db.get('reviews').find({ id: numId }).value();
      if (!existing) return null;
      db.get('reviews').find({ id: numId }).assign(updates).write();
      return db.get('reviews').find({ id: numId }).value();
    },
    'updateReview'
  );
}

async function deleteReview(id) {
  invalidateCache('reviews');
  const numId = Number(id);
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('reviews').doc(`rev_${numId}`).delete();
      try { db.get('reviews').remove({ id: numId }).write(); } catch (_) {}
      return true;
    },
    async () => {
      db.get('reviews').remove({ id: numId }).write();
      return true;
    },
    'deleteReview'
  );
}

async function resetReviews() {
  invalidateCache('reviews');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('reviews').get();
      const batch = fs.batch();
      snap.docs.forEach(d => batch.delete(d.ref));
      DEFAULT_REVIEWS.forEach(rev => {
        const ref = fs.collection('reviews').doc(`rev_${rev.id}`);
        batch.set(ref, rev);
      });
      await batch.commit();
      try { db.set('reviews', DEFAULT_REVIEWS).write(); } catch (_) {}
      return DEFAULT_REVIEWS;
    },
    async () => {
      db.set('reviews', DEFAULT_REVIEWS).write();
      return DEFAULT_REVIEWS;
    },
    'resetReviews'
  );
}

// ─────────────────────────────────────────────────────────────
// MESSAGES
// ─────────────────────────────────────────────────────────────
async function getMessages() {
  const cached = getFromCache('messages');
  if (cached) return cached;

  const result = await runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('messages').get();
      if (snap.empty) {
        // Seed default messages if collection is empty
        const batch = fs.batch();
        for (const msg of DEFAULT_MESSAGES) {
          batch.set(fs.collection('messages').doc(`msg_${msg.id}`), msg);
        }
        await batch.commit();
        syncLocalStore('messages', DEFAULT_MESSAGES);
        return [...DEFAULT_MESSAGES];
      }
      const list = snap.docs.map(doc => doc.data());
      const sorted = list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      syncLocalStore('messages', sorted);
      return sorted;
    },
    async () => {
      let list = db.get('messages').value();
      if (!Array.isArray(list) || list.length === 0) {
        db.set('messages', DEFAULT_MESSAGES).write();
        list = DEFAULT_MESSAGES;
      }
      return [...list].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    },
    'getMessages'
  );

  setToCache('messages', result, 10000);
  return result;
}

async function createMessage(data) {
  invalidateCache('messages');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const id = await getNextFirestoreId('messages');
      const record = {
        id,
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        read: 0,
        created_at: new Date().toISOString()
      };
      await fs.collection('messages').doc(`msg_${id}`).set(record);
      try { db.get('messages').push(record).write(); } catch (_) {}
      return record;
    },
    async () => {
      const id = nextId('messages');
      const record = {
        id,
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        read: 0,
        created_at: new Date().toISOString()
      };
      db.get('messages').push(record).write();
      return record;
    },
    'createMessage'
  );
}

async function updateMessage(id, updates) {
  invalidateCache('messages');
  const numId = Number(id);
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const docRef = fs.collection('messages').doc(`msg_${numId}`);
      const snap = await docRef.get();
      if (!snap.exists) return null;
      await docRef.set(updates, { merge: true });
      const updated = await docRef.get();
      try { db.get('messages').find({ id: numId }).assign(updates).write(); } catch (_) {}
      return updated.data();
    },
    async () => {
      const existing = db.get('messages').find({ id: numId }).value();
      if (!existing) return null;
      db.get('messages').find({ id: numId }).assign(updates).write();
      return db.get('messages').find({ id: numId }).value();
    },
    'updateMessage'
  );
}

async function deleteMessage(id) {
  invalidateCache('messages');
  const numId = Number(id);
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('messages').doc(`msg_${numId}`).delete();
      try { db.get('messages').remove({ id: numId }).write(); } catch (_) {}
      return true;
    },
    async () => {
      db.get('messages').remove({ id: numId }).write();
      return true;
    },
    'deleteMessage'
  );
}

// ─────────────────────────────────────────────────────────────
// CHAT LOGS
// ─────────────────────────────────────────────────────────────
async function getChatLogs() {
  const cached = getFromCache('chatLogs');
  if (cached) return cached;

  const result = await runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('chat_logs').get();
      const list = snap.docs.map(doc => doc.data());
      const sorted = list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      syncLocalStore('chat_logs', sorted);
      return sorted;
    },
    async () => {
      return db.get('chat_logs').sortBy('created_at').reverse().value() || [];
    },
    'getChatLogs'
  );

  setToCache('chatLogs', result, 10000);
  return result;
}

async function createChatLog(data) {
  invalidateCache('chatLogs');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const id = await getNextFirestoreId('chat_logs');
      const record = {
        id,
        message: data.message || '',
        state: data.state || '',
        created_at: new Date().toISOString()
      };
      await fs.collection('chat_logs').doc(`chat_${id}`).set(record);
      try { db.get('chat_logs').push(record).write(); } catch (_) {}
      return record;
    },
    async () => {
      const id = nextId('chat_logs');
      const record = {
        id,
        message: data.message || '',
        state: data.state || '',
        created_at: new Date().toISOString()
      };
      db.get('chat_logs').push(record).write();
      return record;
    },
    'createChatLog'
  );
}

async function deleteChatLog(id) {
  invalidateCache('chatLogs');
  const numId = Number(id);
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('chat_logs').doc(`chat_${numId}`).delete();
      try { db.get('chat_logs').remove({ id: numId }).write(); } catch (_) {}
      return true;
    },
    async () => {
      db.get('chat_logs').remove({ id: numId }).write();
      return true;
    },
    'deleteChatLog'
  );
}

async function clearChatLogs() {
  invalidateCache('chatLogs');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('chat_logs').get();
      const batch = fs.batch();
      snap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
      try { db.set('chat_logs', []).write(); } catch (_) {}
      return true;
    },
    async () => {
      db.set('chat_logs', []).write();
      return true;
    },
    'clearChatLogs'
  );
}

// ─────────────────────────────────────────────────────────────
// SITE CONTENT & CMS
// ─────────────────────────────────────────────────────────────
async function getContent() {
  const cached = getFromCache('content');
  if (cached) return cached;

  const result = await runWithFallback(
    async () => {
      const fs = getFirestore();
      const docRef = fs.collection('settings').doc('content');
      const snap = await docRef.get();
      if (!snap.exists) {
        await docRef.set(defaultContent);
        syncLocalStore('content', defaultContent);
        return defaultContent;
      }
      const data = snap.data();
      syncLocalStore('content', data);
      return data;
    },
    async () => {
      let content = db.get('content').value();
      if (!content) {
        db.set('content', defaultContent).write();
        content = defaultContent;
      }
      return content;
    },
    'getContent'
  );

  setToCache('content', result, 30000);
  return result;
}

async function updateContent(newContent) {
  invalidateCache('content');
  const current = await getContent();
  const updated = {
    profile:      newContent.profile      || current.profile,
    experience:   newContent.experience   || current.experience,
    education:    newContent.education    || current.education,
    skills:       newContent.skills       || current.skills,
    achievements: newContent.achievements || current.achievements
  };

  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('settings').doc('content').set(updated);
      try { db.set('content', updated).write(); } catch (_) {}
      return updated;
    },
    async () => {
      db.set('content', updated).write();
      return updated;
    },
    'updateContent'
  );
}

async function resetContent() {
  invalidateCache('content');
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('settings').doc('content').set(defaultContent);
      try { db.set('content', defaultContent).write(); } catch (_) {}
      return defaultContent;
    },
    async () => {
      db.set('content', defaultContent).write();
      return defaultContent;
    },
    'resetContent'
  );
}

// ─────────────────────────────────────────────────────────────
// ADMIN SETTINGS & AUTH
// ─────────────────────────────────────────────────────────────
async function getAdminPassword() {
  const defaultPass = process.env.ADMIN_PASSWORD || 'admin123';
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const docRef = fs.collection('settings').doc('admin');
      const snap = await docRef.get();
      if (!snap.exists) {
        await docRef.set({ password: defaultPass });
        return defaultPass;
      }
      return snap.data().password || defaultPass;
    },
    async () => {
      const settings = db.get('admin_settings').value();
      return settings?.password || defaultPass;
    },
    'getAdminPassword'
  );
}

async function updateAdminPassword(newPassword) {
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('settings').doc('admin').set({ password: newPassword }, { merge: true });
      try { db.set('admin_settings', { password: newPassword }).write(); } catch (_) {}
      return true;
    },
    async () => {
      db.set('admin_settings', { password: newPassword }).write();
      return true;
    },
    'updateAdminPassword'
  );
}

// ─────────────────────────────────────────────────────────────
// ACTIVITY LOGS & RETENTION (Capped at 1 Month Max)
// ─────────────────────────────────────────────────────────────
async function getActivitySettings() {
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('settings').doc('activity').get();
      if (!snap.exists) {
        const local = db.get('activity_settings').value() || { retention: '30d', cleared_at: null, seeded: false };
        await fs.collection('settings').doc('activity').set(local);
        return local;
      }
      const data = snap.data() || {};
      return {
        retention: RETENTION_WINDOWS[data.retention] ? data.retention : '30d',
        cleared_at: data.cleared_at || null,
        seeded: !!data.seeded
      };
    },
    async () => {
      const s = db.get('activity_settings').value() || {};
      return {
        retention: RETENTION_WINDOWS[s.retention] ? s.retention : '30d',
        cleared_at: s.cleared_at || null,
        seeded: !!s.seeded
      };
    },
    'getActivitySettings'
  );
}

async function saveActivitySettings(nextSettings) {
  const clean = {
    retention: RETENTION_WINDOWS[nextSettings.retention] ? nextSettings.retention : '30d',
    cleared_at: nextSettings.cleared_at || null,
    seeded: !!nextSettings.seeded
  };
  return runWithFallback(
    async () => {
      const fs = getFirestore();
      await fs.collection('settings').doc('activity').set(clean, { merge: true });
      try { db.set('activity_settings', clean).write(); } catch (_) {}
      return clean;
    },
    async () => {
      db.set('activity_settings', clean).write();
      return clean;
    },
    'saveActivitySettings'
  );
}

async function pruneAndSortActivities(retentionKey) {
  const windowMs = getRetentionWindowMs(retentionKey);
  const cutoffMs = Date.now() - windowMs;
  const isFresh = (entry) => {
    const ts = new Date(entry?.created_at || 0).getTime();
    return !isNaN(ts) && ts >= cutoffMs;
  };

  return runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('activity_logs').get();
      const kept = [];
      const expiredRefs = [];
      snap.docs.forEach(d => {
        const row = d.data();
        if (isFresh(row)) kept.push(row);
        else expiredRefs.push(d.ref);
      });
      if (expiredRefs.length > 0) {
        const batch = fs.batch();
        expiredRefs.forEach(ref => batch.delete(ref));
        await batch.commit();
      }
      try {
        const localRows = db.get('activity_logs').value() || [];
        db.set('activity_logs', localRows.filter(isFresh)).write();
      } catch (_) {}
      return kept.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    },
    async () => {
      const localRows = db.get('activity_logs').value() || [];
      const kept = localRows.filter(isFresh);
      if (kept.length !== localRows.length) {
        db.set('activity_logs', kept).write();
      }
      return kept.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    },
    'pruneAndSortActivities'
  );
}

async function logActivity({ category = 'system', action = 'event', title = '', detail = '', actor = 'admin', created_at = null }) {
  invalidateCache('activity');
  try {
    const settings = await getActivitySettings();
    const recordDate = created_at || new Date().toISOString();
    const windowMs = getRetentionWindowMs(settings.retention);
    if (Date.now() - new Date(recordDate).getTime() > windowMs) {
      return null;
    }

    return await runWithFallback(
      async () => {
        const fs = getFirestore();
        const id = await getNextFirestoreId('activity_logs');
        const record = { id, category, action, title, detail, actor, created_at: recordDate };
        await fs.collection('activity_logs').doc(`act_${id}`).set(record);
        try {
          const rows = db.get('activity_logs').value() || [];
          const cutoffMs = Date.now() - windowMs;
          const pruned = rows.filter(r => new Date(r.created_at || 0).getTime() >= cutoffMs);
          db.set('activity_logs', [record, ...pruned]).write();
        } catch (_) {}
        return record;
      },
      async () => {
        const id = nextId('activity_logs');
        const record = { id, category, action, title, detail, actor, created_at: recordDate };
        const rows = db.get('activity_logs').value() || [];
        const cutoffMs = Date.now() - windowMs;
        const pruned = rows.filter(r => new Date(r.created_at || 0).getTime() >= cutoffMs);
        db.set('activity_logs', [record, ...pruned]).write();
        return record;
      },
      'logActivity'
    );
  } catch (err) {
    console.warn('⚠️ [Activity] Failed to record activity:', err.message);
    return null;
  }
}

async function seedInitialActivitiesOnce(settings) {
  if (settings.seeded || settings.cleared_at) return;
  const maxCutoff = Date.now() - MAX_ACTIVITY_AGE_MS;
  const seeds = [];

  try {
    const [apts, msgs, revs, logs] = await Promise.all([
      getAppointments().catch(() => []),
      getMessages().catch(() => []),
      getReviews().catch(() => []),
      getChatLogs().catch(() => [])
    ]);

    (apts || []).forEach(a => {
      const ts = a.created_at || new Date().toISOString();
      if (new Date(ts).getTime() >= maxCutoff) {
        seeds.push({
          category: 'visit',
          action: 'created',
          title: `Visit Booked · ${a.name || 'Patient'}`,
          detail: `${a.date || ''} ${a.time_slot || ''} · ${a.type || 'In-Person'}`,
          actor: a.source || 'website',
          created_at: ts
        });
      }
    });

    (msgs || []).forEach(m => {
      const ts = m.created_at || new Date().toISOString();
      if (new Date(ts).getTime() >= maxCutoff) {
        seeds.push({
          category: 'inbox',
          action: 'received',
          title: `Inbox Inquiry · ${m.name || 'Sender'}`,
          detail: m.subject || (m.message || '').slice(0, 70),
          actor: 'website',
          created_at: ts
        });
      }
    });

    (revs || []).forEach(r => {
      const ts = r.created_at || new Date().toISOString();
      if (new Date(ts).getTime() >= maxCutoff) {
        seeds.push({
          category: 'review',
          action: 'submitted',
          title: `Patient Review · ${r.name || 'Patient'}`,
          detail: `${r.rating || 5}★ · ${(r.text || '').slice(0, 70)}`,
          actor: 'patient',
          created_at: ts
        });
      }
    });

    (logs || []).forEach(l => {
      const ts = l.created_at || new Date().toISOString();
      if (new Date(ts).getTime() >= maxCutoff) {
        seeds.push({
          category: 'bot',
          action: 'chat',
          title: '24/7 Bot Interaction',
          detail: `${l.state ? `[${l.state}] ` : ''}${(l.message || '').slice(0, 70)}`,
          actor: 'chatbot',
          created_at: ts
        });
      }
    });
  } catch (_) {}

  await saveActivitySettings({ ...settings, seeded: true });

  const sortedSeeds = seeds
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 100);

  if (sortedSeeds.length > 0) {
    await runWithFallback(
      async () => {
        const fs = getFirestore();
        let next = await getNextFirestoreId('activity_logs');
        const batch = fs.batch();
        const inserted = [];
        sortedSeeds.forEach(s => {
          const id = next++;
          const row = { id, ...s };
          inserted.push(row);
          batch.set(fs.collection('activity_logs').doc(`act_${id}`), row);
        });
        await batch.commit();
        try { db.set('activity_logs', inserted).write(); } catch (_) {}
      },
      async () => {
        const inserted = sortedSeeds.map(s => ({ id: nextId('activity_logs'), ...s }));
        db.set('activity_logs', inserted).write();
      },
      'seedInitialActivitiesOnce'
    );
  }
}

async function getActivities() {
  const cached = getFromCache('activity');
  if (cached) return cached;

  const settings = await getActivitySettings();
  await seedInitialActivitiesOnce(settings);
  const activities = await pruneAndSortActivities(settings.retention);

  const result = {
    activities,
    retention: settings.retention,
    maxDays: 30,
    count: activities.length,
    clearedAt: settings.cleared_at || null
  };
  setToCache('activity', result, 8000);
  return result;
}

async function updateActivityRetention(retention) {
  const validRetention = RETENTION_WINDOWS[retention] ? retention : '30d';
  invalidateCache('activity');
  invalidateCache('stats');
  const current = await getActivitySettings();
  await saveActivitySettings({ ...current, retention: validRetention });
  const activities = await pruneAndSortActivities(validRetention);
  return {
    retention: validRetention,
    maxDays: 30,
    activities,
    count: activities.length
  };
}

async function clearActivities() {
  invalidateCache('activity');
  invalidateCache('stats');
  const current = await getActivitySettings();
  const clearedAt = new Date().toISOString();

  await runWithFallback(
    async () => {
      const fs = getFirestore();
      const snap = await fs.collection('activity_logs').get();
      if (!snap.empty) {
        const batch = fs.batch();
        snap.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
      try { db.set('activity_logs', []).write(); } catch (_) {}
    },
    async () => {
      db.set('activity_logs', []).write();
    },
    'clearActivities'
  );

  await saveActivitySettings({
    retention: current.retention || '30d',
    cleared_at: clearedAt,
    seeded: true
  });

  return {
    cleared: true,
    retention: current.retention || '30d',
    maxDays: 30,
    activities: [],
    count: 0,
    clearedAt
  };
}

// ─────────────────────────────────────────────────────────────
// DASHBOARD STATS (Optimized with request coalescing & memory caching)
// ─────────────────────────────────────────────────────────────
let inFlightStatsPromise = null;

async function getStats() {
  const cached = getFromCache('stats');
  if (cached) return cached;

  if (inFlightStatsPromise) {
    return inFlightStatsPromise;
  }

  inFlightStatsPromise = (async () => {
    try {
      let appointments = [];
      let reviews = [];
      let messages = [];
      let chatLogs = [];
      let activityData = { activities: [], retention: '30d' };

      try {
        [appointments, reviews, messages, chatLogs, activityData] = await Promise.all([
          getAppointments(),
          getReviews(),
          getMessages(),
          getChatLogs(),
          getActivities().catch(() => ({ activities: [], retention: '30d' }))
        ]);
      } catch (err) {
        console.warn('⚠️ [Stats] Fallback to local store for stats calculation:', err.message);
        appointments = db.get('appointments').value() || [];
        reviews      = db.get('reviews').value() || [];
        messages     = db.get('messages').value() || [];
        chatLogs     = db.get('chat_logs').value() || [];
        activityData = { activities: db.get('activity_logs').value() || [], retention: '30d' };
      }

      const safeApts = Array.isArray(appointments) ? appointments : [];
      const safeRevs = Array.isArray(reviews) ? reviews : [];
      const safeMsgs = Array.isArray(messages) ? messages : [];
      const safeLogs = Array.isArray(chatLogs) ? chatLogs : [];

      const pendingApts   = safeApts.filter(a => a.status === 'pending').length;
      const confirmedApts = safeApts.filter(a => a.status === 'confirmed').length;
      const completedApts = safeApts.filter(a => a.status === 'completed').length;
      const cancelledApts = safeApts.filter(a => a.status === 'cancelled').length;

      const unreadMessages = safeMsgs.filter(m => !m.read).length;
      const avgRating = safeRevs.length
        ? (safeRevs.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / safeRevs.length).toFixed(1)
        : '5.0';

      const statsResult = {
        engine: isFirebaseConfigured() ? 'firebase-firestore' : 'local-lowdb',
        counts: {
          totalAppointments: safeApts.length,
          pendingAppointments: pendingApts,
          confirmedAppointments: confirmedApts,
          completedAppointments: completedApts,
          cancelledAppointments: cancelledApts,
          totalReviews: safeRevs.length,
          avgRating,
          totalMessages: safeMsgs.length,
          unreadMessages,
          totalChatLogs: safeLogs.length
        },
        recent: {
          appointments: safeApts.slice(0, 5),
          messages: safeMsgs.slice(0, 5),
          reviews: safeRevs.slice(0, 5),
          activities: (activityData.activities || []).slice(0, 6)
        },
        activityRetention: activityData.retention || '30d'
      };

      setToCache('stats', statsResult, 60000);
      return statsResult;
    } finally {
      inFlightStatsPromise = null;
    }
  })();

  return inFlightStatsPromise;
}

function withActivity(fn, buildEvent) {
  return async (...args) => {
    const res = await fn(...args);
    try {
      if (res !== null && res !== false) {
        const evt = buildEvent(res, args);
        if (evt) await logActivity(evt);
      }
    } catch (_) {}
    return res;
  };
}

module.exports = {
  isFirebaseConfigured,
  // Appointments
  getAppointments,
  createAppointment: withActivity(createAppointment, (rec) => ({
    category: 'visit',
    action: 'created',
    title: `Visit Booked · ${rec.name || 'Patient'}`,
    detail: `${rec.date || ''} ${rec.time_slot || ''} · ${rec.type || 'In-Person'}`,
    actor: rec.source || 'website'
  })),
  updateAppointment: withActivity(updateAppointment, (rec, [id, updates]) => ({
    category: 'visit',
    action: updates?.status ? `status_${updates.status}` : 'updated',
    title: `Visit Updated · ${rec.name || `#${id}`}`,
    detail: updates?.status
      ? `Status marked as ${updates.status}`
      : (updates?.meet_link !== undefined ? 'Updated Google Meet link' : 'Appointment updated'),
    actor: 'admin'
  })),
  deleteAppointment: withActivity(deleteAppointment, (_, [id]) => ({
    category: 'visit',
    action: 'deleted',
    title: 'Visit Deleted',
    detail: `Removed appointment #${id}`,
    actor: 'admin'
  })),
  // Reviews
  getReviews,
  createReview: withActivity(createReview, (rec) => ({
    category: 'review',
    action: 'submitted',
    title: `Review Added · ${rec.name || 'Patient'}`,
    detail: `${rec.rating || 5}★ · ${(rec.text || '').slice(0, 70)}`,
    actor: 'patient'
  })),
  updateReview: withActivity(updateReview, (rec, [id, updates]) => ({
    category: 'review',
    action: 'updated',
    title: `Review Updated · ${rec.name || `#${id}`}`,
    detail: updates?.verified !== undefined
      ? (updates.verified ? 'Marked Verified' : 'Hidden from Website')
      : 'Edited testimonial',
    actor: 'admin'
  })),
  deleteReview: withActivity(deleteReview, (_, [id]) => ({
    category: 'review',
    action: 'deleted',
    title: 'Review Deleted',
    detail: `Removed review #${id}`,
    actor: 'admin'
  })),
  resetReviews: withActivity(resetReviews, () => ({
    category: 'review',
    action: 'reset',
    title: 'Reviews Restored',
    detail: 'Patient testimonials reset to defaults',
    actor: 'admin'
  })),
  // Messages
  getMessages,
  createMessage: withActivity(createMessage, (rec) => ({
    category: 'inbox',
    action: 'received',
    title: `Inbox Inquiry · ${rec.name || 'Sender'}`,
    detail: rec.subject || (rec.message || '').slice(0, 70),
    actor: 'website'
  })),
  updateMessage: withActivity(updateMessage, (rec, [id, updates]) => ({
    category: 'inbox',
    action: 'updated',
    title: `Inbox Updated · ${rec.name || `#${id}`}`,
    detail: updates?.read !== undefined ? (updates.read ? 'Marked as Read' : 'Marked as Unread') : 'Updated inquiry',
    actor: 'admin'
  })),
  deleteMessage: withActivity(deleteMessage, (_, [id]) => ({
    category: 'inbox',
    action: 'deleted',
    title: 'Inbox Message Deleted',
    detail: `Removed inquiry #${id}`,
    actor: 'admin'
  })),
  // Chat Logs
  getChatLogs,
  createChatLog: withActivity(createChatLog, (rec) => ({
    category: 'bot',
    action: 'chat',
    title: '24/7 Bot Interaction',
    detail: `${rec.state ? `[${rec.state}] ` : ''}${(rec.message || '').slice(0, 70)}`,
    actor: 'chatbot'
  })),
  deleteChatLog: withActivity(deleteChatLog, (_, [id]) => ({
    category: 'bot',
    action: 'deleted',
    title: 'Bot Log Deleted',
    detail: `Removed bot transcript #${id}`,
    actor: 'admin'
  })),
  clearChatLogs: withActivity(clearChatLogs, () => ({
    category: 'bot',
    action: 'cleared',
    title: 'Bot Logs Cleared',
    detail: 'All 24/7 assistant logs cleared',
    actor: 'admin'
  })),
  // Content
  getContent,
  updateContent: withActivity(updateContent, () => ({
    category: 'cms',
    action: 'updated',
    title: 'Website CMS Updated',
    detail: 'Doctor profile, clinic, or portfolio content saved',
    actor: 'admin'
  })),
  resetContent: withActivity(resetContent, () => ({
    category: 'cms',
    action: 'reset',
    title: 'Website CMS Restored',
    detail: 'Site content reset to clinic defaults',
    actor: 'admin'
  })),
  // Auth
  getAdminPassword,
  updateAdminPassword: withActivity(updateAdminPassword, () => ({
    category: 'security',
    action: 'password_changed',
    title: 'Admin Password Changed',
    detail: 'Master portal security password updated',
    actor: 'admin'
  })),
  // Activity
  getActivities,
  logActivity,
  updateActivityRetention,
  clearActivities,
  // Stats
  getStats
};
