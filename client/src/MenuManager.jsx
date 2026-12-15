import React, { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, EyeOff, Utensils, ArrowLeft, X } from 'lucide-react';

const emptyDish = { name: '', category: '', description: '', price: '', image: '', active: true };
const standardCategories = ['Burgers', 'Pizza', 'Bowls', 'Pasta', 'Sides', 'Desserts', 'Drinks'];

export default function MenuManager({ session, signIn, api, price, Drawer, FoodPhoto }) {
  const [dishes, setDishes] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  const token = session?.token;
  const authorized = session?.user.role === 'kitchen';
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    setError('');
    api('/kitchen/menu', { token, signal: controller.signal }).then(setDishes).catch(e => {
      if (!controller.signal.aborted) setError(e.message);
    });
    return () => controller.abort();
  }, [token, authorized, retry]);

  function openEditor(dish) {
    setFormError('');
    setEditor(dish ? { ...dish, price: (dish.price / 100).toFixed(2), image: dish.image || '', active: dish.active !== false } : { ...emptyDish });
  }
  function change(key, value) { setEditor(current => ({ ...current, [key]: value })); }
  function applyDish(dish) {
    setDishes(current => [...(current || []).filter(item => item._id !== dish._id), dish].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)));
  }
  async function save(event) {
    event.preventDefault();
    setFormError(''); setBusy(true); setMessage('');
    const { _id, name, category, description, image, active } = editor;
    const numericPrice = Number(editor.price);
    const body = { name, category, description, image, active, price: Math.round(numericPrice * 100) };
    try {
      if (!Number.isFinite(numericPrice) || numericPrice < 0.01 || numericPrice > 100000) throw new Error('Enter a valid price from ₹0.01 to ₹100,000.');
      const dish = await api('/kitchen/menu' + (_id ? '/' + _id : ''), { token, method: _id ? 'PATCH' : 'POST', body });
      applyDish(dish); setEditor(null); setMessage(_id ? 'Dish updated.' : 'New dish added.');
    } catch (e) { setFormError(e.message); }
    finally { setBusy(false); }
  }
  async function toggle(dish) {
    setBusy(true); setError(''); setMessage('');
    try {
      applyDish(await api('/kitchen/menu/' + dish._id, { token, method: 'PATCH', body: { active: !dish.active } }));
      setMessage(dish.active ? 'Dish hidden from customers.' : 'Dish is now available.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setFormError(''); setMessage('');
    try {
      await api('/kitchen/menu/' + deleting._id, { token, method: 'DELETE' });
      setDishes(current => current.filter(item => item._id !== deleting._id));
      setDeleting(null); setMessage('Dish deleted from the menu.');
    } catch (e) { setFormError(e.message); }
    finally { setBusy(false); }
  }
  const available = (dishes || []).filter(dish => dish.active).length;
  const categories = [...new Set([...standardCategories, ...(dishes || []).map(dish => dish.category)])];
  const visible = (dishes || []).filter(dish => (filter === 'all' || (filter === 'available' ? dish.active : !dish.active)) && `${dish.name} ${dish.category} ${dish.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <main className="wrap order-page manage-page">
    <a className="manage-back" href="/kitchen"><ArrowLeft size={16} /> Kitchen orders</a>
    <div className="manage-heading"><div className="order-intro"><span className="eyebrow">Kitchen / Menu</span><h1>Manage menu</h1><p>Add, edit or remove dishes and control what customers can order.</p></div>{authorized && <button className="action manage-add" disabled={busy || !dishes} onClick={() => openEditor()}><Plus size={20} /> Add dish</button>}</div>
    {!authorized ? <div className="notice"><p>Only kitchen accounts can manage the menu.</p><button className="action" onClick={signIn}>Open account</button></div> : <>
      <div className="menu-stats"><div><span>Total dishes</span><strong>{dishes?.length ?? '—'}</strong></div><div><span>Available</span><strong>{dishes ? available : '—'}</strong></div><div><span>Hidden</span><strong>{dishes ? dishes.length - available : '—'}</strong></div></div>
      <div className="manage-toolbar"><div className="filter-tabs" aria-label="Filter by availability">{[['all','All dishes'],['available','Available'],['hidden','Hidden']].map(([value, label]) => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div><label className="search-box"><Search size={18}/><input aria-label="Search dishes" placeholder="Search dishes…" value={search} onChange={e => setSearch(e.target.value)}/>{search && <button className="icon" aria-label="Clear search" onClick={() => setSearch('')}><X size={16}/></button>}</label></div>
      {message && <p className="manage-success" role="status">{message}</p>}
      {error && <div className="error" role="alert">{error} <button className="quiet" onClick={() => setRetry(n => n+1)}>Retry</button></div>}
      {!dishes ? (!error && <p className="notice">Loading dishes…</p>) : !visible.length ? <div className="notice"><Utensils size={26}/><h3>No matching dishes</h3><p>Change your search or add a dish.</p></div> : <div className="manage-table-wrap"><table className="manage-table"><thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{visible.map(dish => <tr key={dish._id}><td><div className="manage-dish"><div className="manage-thumb"><FoodPhoto dish={dish} loading="lazy"/></div><div><strong>{dish.name}</strong><p>{dish.description}</p></div></div></td><td>{dish.category}</td><td className="manage-price">{price(dish.price)}</td><td><span className={'availability ' + (dish.active ? 'available' : 'hidden')}>{dish.active ? 'Available' : 'Hidden'}</span></td><td><div className="manage-actions"><button className="row-action" disabled={busy} onClick={() => openEditor(dish)}><Pencil size={15}/> Edit</button><button className="row-action" disabled={busy} onClick={() => toggle(dish)}>{dish.active ? <EyeOff size={15}/> : <Eye size={15}/>} {dish.active ? 'Hide' : 'Show'}</button><button className="row-action danger" disabled={busy} onClick={() => { setFormError(''); setDeleting(dish); }}><Trash2 size={15}/> Delete</button></div></td></tr>)}</tbody></table></div>}
    </>}
    {editor && <Drawer title={editor._id ? 'Edit dish' : 'Add a dish'} close={() => { if (!busy) setEditor(null); }}><form className="panel-body flow dish-editor" onSubmit={save}>
      <label>Dish name<input required maxLength={100} value={editor.name} onChange={e => change('name', e.target.value)}/></label>
      <div className="editor-pair"><label>Category<input required maxLength={50} list="dish-categories" value={editor.category} onChange={e => change('category', e.target.value)}/><datalist id="dish-categories">{categories.map(category => <option key={category} value={category}/>)}</datalist></label><label>Price (₹)<input type="number" required min="0.01" max="100000" step="0.01" value={editor.price} onChange={e => change('price', e.target.value)}/></label></div>
      <label>Description<textarea required rows={3} maxLength={500} value={editor.description} onChange={e => change('description', e.target.value)}/></label>
      <label>Image URL (optional)<input type="url" maxLength={2048} placeholder="https://…" value={editor.image} onChange={e => change('image', e.target.value)}/></label>
      {editor.image && <div className="editor-preview"><FoodPhoto dish={editor}/></div>}
      <label className="availability-check"><input type="checkbox" checked={editor.active} onChange={e => change('active', e.target.checked)}/> Available to customers</label>
      {formError && <p className="error" role="alert">{formError}</p>}
      <button className="action" disabled={busy}>{busy ? 'Saving…' : 'Save dish'}</button>
    </form></Drawer>}
    {deleting && <Drawer title="Delete dish?" close={() => { if (!busy) setDeleting(null); }}><div className="panel-body flow"><p>Remove <strong>{deleting.name}</strong> from the menu? Existing order records will not change.</p><p className="muted">To temporarily stop selling a dish, use Hide instead.</p>{formError && <p className="error" role="alert">{formError}</p>}<button className="action delete-confirm" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete dish'}</button><button className="quiet" disabled={busy} onClick={() => setDeleting(null)}>Cancel</button></div></Drawer>}
  </main>;
}
