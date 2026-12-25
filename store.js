/* سکانەکان لەناو براوزەری خۆتدا هەڵدەگیرێن. لە هەنگاوی ٢ داتابەیس جێی ئەمە دەگرێتەوە. */
window.STORE360 = (() => {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open("model-shop-360", 1); r.onupgradeneeded = () => r.result.createObjectStore("items", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
  const run = async (m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction("items", m), q = f(t.objectStore("items")); t.oncomplete = () => { d.close(); ok(q.result) }; t.onerror = t.onabort = () => { d.close(); no(t.error) } }) };
  return { all: async () => (await run("readonly", s => s.getAll())).sort((a, b) => a.id < b.id ? 1 : -1), put: p => run("readwrite", s => s.put(p)), del: id => run("readwrite", s => s.delete(id)) };
})();
