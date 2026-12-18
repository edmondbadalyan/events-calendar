// Синхронизация через Firebase (Firestore + вход через Google).
//  reminders — напоминания пользователей;
//  overrides — изменения встроенных мероприятий (по одному документу на изменённый день).
const V = '13.5.1';
const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
const { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } =
  await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
const {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp, writeBatch
} = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);

const toMillis = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : (v || 0);
const nameOf = user => (user && user.displayName || 'Пользователь').slice(0, 100);

function fields(r) {
  return {
    title: String(r.title || '').slice(0, 200),
    date: r.date,
    endDate: r.endDate || '',
    time: r.time || '',
    notes: String(r.notes || '').slice(0, 2000),
    color: r.color,
    done: !!r.done,
    notify: false,
    deleted: !!r.deleted
  };
}

function overrideFields(o) {
  return {
    src: String(o.src),
    orig: o.orig,
    title: String(o.title || '').slice(0, 200),
    date: o.date,
    endDate: o.endDate || '',
    time: o.time || '',
    notes: String(o.notes || '').slice(0, 2000),
    done: !!o.done,
    deleted: !!o.deleted
  };
}

export function connectCloud(config, { onReminders, onOverrides, onUser, onStatus }) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
  const col = collection(db, 'reminders');
  const ovCol = collection(db, 'overrides');

  onSnapshot(col, { includeMetadataChanges: true }, snap => {
    onReminders(snap.docs.map(d => {
      const x = d.data();
      return { id: d.id, ...x, createdAt: toMillis(x.createdAt), updatedAt: toMillis(x.updatedAt) };
    }));
    onStatus(snap.metadata.hasPendingWrites ? 'saving' : snap.metadata.fromCache ? 'offline' : 'synced');
  }, err => onStatus('error', err));

  onSnapshot(ovCol, snap => {
    onOverrides(snap.docs.map(d => ({ id: d.id, ...d.data(), updatedAt: toMillis(d.data().updatedAt) })));
  }, err => onStatus('error', err));

  onAuthStateChanged(auth, onUser);

  const newDoc = (r, user) => ({
    ...fields(r),
    ownerUid: user.uid,
    ownerName: nameOf(user),
    updatedBy: nameOf(user),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return {
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => signOut(auth),
    create: (r, user) => setDoc(doc(col, r.id), newDoc(r, user)),
    update: (r, user) => updateDoc(doc(col, r.id), { ...fields(r), updatedBy: nameOf(user), updatedAt: serverTimestamp() }),
    remove: id => deleteDoc(doc(col, id)),
    async createMany(list, user) {
      for (let i = 0; i < list.length; i += 400) {
        const batch = writeBatch(db);
        list.slice(i, i + 400).forEach(r => batch.set(doc(col, r.id), newDoc(r, user)));
        await batch.commit();
      }
    },
    setOverride: (o, user) => setDoc(doc(ovCol, o.id), { ...overrideFields(o), updatedBy: nameOf(user), updatedAt: serverTimestamp() }),
    removeOverride: id => deleteDoc(doc(ovCol, id))
  };
}
