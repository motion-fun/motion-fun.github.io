// 경기 기록 저장. 이 기기(localStorage)에 바로 저장하고, 계정 저장소(db)를 쓸 수 있으면 거기에도 저장해 다른 기기와 합칩니다.
const KEY = 'steprace.recs', DEL = 'steprace.recs.del';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const ok = r => r && typeof r.id === 'string' && Number.isFinite(r.time) && Number.isFinite(r.steps) && Number.isFinite(r.at);

export const records = {
  list: read(KEY).filter(ok), col: null, local: true, onchange: null,
  sort() { this.list.sort((a, b) => b.at - a.at); this.local = write(KEY, this.list.slice(0, 500)); this.onchange?.(); },
  // 계정에 저장됐으면 'account', 이 기기에만 저장됐으면 'device', 둘 다 안 되면 'none'
  async add(r) {
    r.id = 'r' + r.at.toString(36) + Math.random().toString(36).slice(2, 6); this.list.push(r); this.sort();
    if (this.col) try { await this.col.doc(r.id).set({ ...r }); return 'account'; } catch (e) { console.warn(e); }
    return this.local ? 'device' : 'none';
  },
  async remove(id) {
    this.list = this.list.filter(r => r.id !== id); write(DEL, [...read(DEL), id].slice(-200)); this.sort();
    if (this.col) try { await this.col.doc(id).delete(); } catch (e) { console.warn(e); }
  },
  async connect() {
    try {
      const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
      const id = await user.id(); if (!id) return; const col = db.collection('data/users/' + id), snap = await col.get(), gone = new Set(read(DEL)), far = new Set();
      this.col = col;
      for (const d of snap.docs) { const r = { ...d.data() }; far.add(r.id); if (ok(r) && !gone.has(r.id) && !this.list.some(x => x.id === r.id)) this.list.push(r); }
      this.sort();
      if (snap.metadata?.fromCache) return;
      for (const i of gone) if (far.has(i)) await col.doc(i).delete();
      for (const r of [...this.list]) if (!far.has(r.id)) await col.doc(r.id).set({ ...r });
    } catch (e) { console.warn(e); }
  },
};
