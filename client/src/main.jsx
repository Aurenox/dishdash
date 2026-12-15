import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, Check, Clock, Minus, Plus, ShoppingBag, UserRound, X, Search, Utensils, Pizza, Sandwich, Salad, Coffee, IceCreamCone, Soup, Bike, LayoutGrid, ChefHat, ReceiptText, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import './styles.css';
import MenuManager from './MenuManager.jsx';

const base = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const price = (paise) => money.format(paise / 100);
const statuses = ['received', 'preparing', 'out for delivery', 'delivered'];
const lunch = 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1400&q=84';

function read(store, key, fallback) {
  try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; }
}
function write(store, key, value) {
  try { store.setItem(key, JSON.stringify(value)); } catch { /* Storage may be disabled. */ }
}
async function api(path, { token, body, method = 'GET', signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + '/api' + path, { headers, method, body: body ? JSON.stringify(body) : undefined, signal })
    .catch((error) => { if (error.name === 'AbortError') throw error; throw new Error('Unable to reach DishDash. Try again shortly.'); });
  const content = await response.json().catch(() => null);
  if (!response.ok || !content) throw new Error(content?.error || 'The order service is temporarily unavailable.');
  return content;
}

function Brand() {
  return <a className="brand" href="/" aria-label="DishDash home">
    <span className="brand-mark" aria-hidden="true"><Utensils size={22} strokeWidth={2.6} /></span>
    <span className="brand-name">Dish<span>Dash</span></span>
  </a>;
}

function Drawer({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    document.body.classList.add('drawer-open');
    return () => { element.close(); document.body.classList.remove('drawer-open'); };
  }, []);
  return <dialog className="drawer" ref={dialog} aria-labelledby="drawer-title"
    onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.currentTarget === event.target) close(); }}>
    <section><header><h2 id="drawer-title">{title}</h2><button className="icon" onClick={close} aria-label="Close panel"><X size={20} /></button></header>{children}</section>
  </dialog>;
}

function Account({ session, saveSession, next }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const value = await api('/auth/' + (register ? 'register' : 'login'), { method: 'POST', body });
      saveSession(value);
      next();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  if (session) return <div className="panel-body flow">
    <strong>{session.user.name}</strong>
    <a className="action" href="/orders">My orders <ArrowRight size={16} /></a>
    {session.user.role === 'kitchen' && <><a className="quiet" href="/kitchen">Kitchen orders</a><a className="quiet" href="/kitchen/menu">Manage menu</a></>}
    <button className="quiet" onClick={() => { saveSession(null); next(); }}>Sign out</button>
  </div>;
  return <form className="panel-body flow" onSubmit={submit}>
    {register && <label>Full name<input name="name" autoComplete="name" maxLength={80} required /></label>}
    <label>Email<input type="email" name="email" autoComplete="email" required /></label>
    <label>Password<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={8} maxLength={72} required /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="action" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
    <button className="quiet" type="button" onClick={() => { setError(''); setRegister(!register); }}>{register ? 'Already have an account? Sign in' : 'New to DishDash? Create an account'}</button>
  </form>;
}

function totals(cart, delivery) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { subtotal, delivery: cart.length ? delivery : 0 };
}
function Receipt({ cart, delivery }) {
  const amount = totals(cart, delivery);
  return <div className="receipt">
    <p><span>Subtotal</span><strong>{price(amount.subtotal)}</strong></p>
    <p><span>Delivery</span><strong>{price(amount.delivery)}</strong></p>
    <p><span>Total</span><strong>{price(amount.subtotal + amount.delivery)}</strong></p>
  </div>;
}

function Checkout({ cart, session, delivery, complete, back }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const attempt = useRef(null);
  async function submit(event) {
    event.preventDefault();
    const address = Object.fromEntries(new FormData(event.currentTarget));
    const items = cart.map(({ slug, quantity }) => ({ slug, quantity }));
    const signature = JSON.stringify({ address, items });
    if (attempt.current?.signature !== signature) attempt.current = { signature, id: crypto.randomUUID() };
    setBusy(true);
    setError('');
    try {
      await api('/orders', { method: 'POST', token: session.token, body: { address, items, requestId: attempt.current.id } });
      complete();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <form className="panel-body flow" onSubmit={submit}>
    <button className="quiet left" type="button" onClick={back}>Back to your tray</button>
    <label>Recipient name<input name="name" defaultValue={session.user.name} autoComplete="name" maxLength={80} required /></label>
    <label>Delivery address<input name="line" autoComplete="street-address" maxLength={200} required /></label>
    <label>City<input name="city" autoComplete="address-level2" maxLength={80} required /></label>
    <label>PIN code<input name="pin" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label>
    <Receipt cart={cart} delivery={delivery} />
    <p className="muted">Demo payment. Your order will be saved without a charge.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="action" disabled={busy}>{busy ? 'Placing order…' : 'Place demo order'} <ArrowRight size={16} /></button>
  </form>;
}

function Orders({ session, kitchen, signIn }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const token = session?.token;
  const authorized = Boolean(session && (!kitchen || session.user.role === 'kitchen'));
  const route = kitchen ? '/kitchen/orders' : '/orders';

  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    let timer;
    async function load() {
      try {
        setOrders(await api(route, { token, signal: controller.signal }));
        setError('');
      } catch (error) { if (!controller.signal.aborted) setError(error.message); }
      if (!controller.signal.aborted) timer = setTimeout(load, 8000);
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [authorized, token, route]);

  async function update(order, status) {
    setBusy(order._id);
    setError('');
    try {
      const result = await api(route + '/' + order._id, { method: 'PATCH', token, body: { status } });
      setOrders((current) => current.map((item) => item._id === result._id ? result : item));
    } catch (error) { setError(error.message); }
    finally { setBusy(''); }
  }
  return <main className="wrap order-page">
    <div className="order-intro"><span className="eyebrow"><ReceiptText size={15} /> {kitchen ? 'Kitchen station' : 'Order tracking'}</span><h1>{kitchen ? 'Kitchen queue' : 'Your orders.'}</h1><p>{kitchen ? 'Manage tickets as dishes move from the kitchen to the customer.' : 'Follow your food from the kitchen to your doorstep.'}</p>{kitchen && authorized && <a className="quiet kitchen-menu-link" href="/kitchen/menu"><Utensils size={17}/> Manage menu <ArrowRight size={16}/></a>}</div>
    {!authorized ? <div className="notice"><p>{kitchen ? 'Sign in with a kitchen account.' : 'Sign in to track your orders.'}</p><button className="action" onClick={signIn}>Open account</button></div> :
      <>
        {error && <p className="error" role="alert">{error}</p>}
        {!orders ? <p role="status">Loading orders…</p> : !orders.length ? <div className="notice"><p>No orders yet.</p>{!kitchen && <a className="action" href="/#menu">Browse the menu</a>}</div> :
          <div className={kitchen ? 'kitchen-board' : 'order-list'}>{(kitchen ? statuses : ['all']).map((column) => {
            const tickets = kitchen ? orders.filter((order) => order.status === column) : orders;
            return <section className={kitchen ? 'kitchen-column' : 'customer-orders'} key={column}>
              {kitchen && <h2 className="column-title"><span>{column}</span><b>{tickets.length}</b></h2>}
              {!tickets.length && <p className="empty-column">No tickets here</p>}
              {tickets.map((order) => {
                const stage = statuses.indexOf(order.status);
                const next = statuses[stage + 1];
                return <article className="order" key={order._id}>
                  <div className="order-head"><div><span className="muted">{new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span><h2>#{order._id.slice(-6).toUpperCase()}</h2></div><span className="status">{order.status}</span></div>
                  {kitchen && <p className="address">{order.address.name} · {order.address.line}, {order.address.city} {order.address.pin}</p>}
                  <ul className="order-items">{order.items.map((item, index) => <li key={index}><span>{item.quantity} × {item.name}</span><strong>{price(item.unitPrice * item.quantity)}</strong></li>)}</ul>
                  <p className="order-total"><span>Demo order total</span><strong>{price(order.total)}</strong></p>
                  {kitchen && next ? <button className="action" disabled={Boolean(busy)} onClick={() => update(order, next)}>Mark {next} <ArrowRight size={16} /></button> :
                    !kitchen && <ol className="tracking">{statuses.map((status, index) => <li key={status} className={index <= stage ? 'reached' : ''}><span className="step-dot">{index <= stage ? <Check size={15} /> : <Clock size={15} />}</span><span>{status}</span></li>)}</ol>}
                </article>;
              })}
            </section>;
          })}</div>}
      </>}
  </main>;
}

const categoryIcons = { 'All dishes': LayoutGrid, Burgers: Sandwich, Pizza, Bowls: Salad, Pasta: Soup, Sides: Utensils, Desserts: IceCreamCone, Drinks: Coffee };

function FoodPhoto({ dish, ...props }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [dish.image]);
  return failed || !dish.image ? <div className="photo-fallback" role="img" aria-label={dish.name}><Utensils size={32} /><span>{dish.category}</span></div> : <img src={dish.image} alt={dish.name} onError={() => setFailed(true)} {...props} />;
}

function Tray({ cart, menu, quantity, checkout, close }) {
  return <div className="tray-body">
    {!cart.length ? <div className="tray-empty"><div className="tray-empty-icon"><ShoppingBag size={30} strokeWidth={1.5} /></div><h3>Something cooking?</h3><p>Pick a dish from the menu to start your order.</p>{close && <button className="quiet" onClick={close}>Explore the menu</button>}</div> : <>
      <div className="tray-items">{cart.map((item) => <div className="bag-item" key={item.slug}>
        <div className="tray-thumb"><FoodPhoto dish={item} loading="lazy" /></div><div className="tray-item-info"><strong>{item.name}</strong><span>{price(item.price * item.quantity)}</span><div className="quantity"><button aria-label={'Decrease ' + item.name} onClick={() => quantity(item, -1)}><Minus size={13} /></button><span>{item.quantity}</span><button disabled={item.quantity >= 10} aria-label={'Increase ' + item.name} onClick={() => quantity(item, 1)}><Plus size={13} /></button></div></div>
      </div>)}</div>
      <Receipt cart={cart} delivery={menu?.delivery ?? 0} />
      <button className="action checkout-btn" disabled={!menu} onClick={checkout}>Continue to checkout <ArrowRight size={17} /></button><p className="demo-note">Demo checkout · No payment collected</p>
    </>}
  </div>;
}

function App() {
  const [session, setSession] = useState(() => read(sessionStorage, 'dishdash.session', null));
  const [cart, setCart] = useState(() => read(localStorage, 'dishdash.bag', []));
  const [drawer, setDrawer] = useState('');
  const [continueOrder, setContinueOrder] = useState(false);
  const [menu, setMenu] = useState(null);
  const [category, setCategory] = useState('All dishes');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('default');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const path = location.pathname.replace(/\/$/, '') || '/';
  const isManage = path === '/kitchen/menu';
  const isOrders = path === '/orders' || path === '/kitchen' || isManage;
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const amount = totals(cart, menu?.delivery ?? 0);

  useEffect(() => write(localStorage, 'dishdash.bag', cart), [cart]);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api('/menu', { signal: controller.signal }).then(value => {
      setMenu(value);
      const currentDishes = new Map(value.dishes.map(dish => [dish.slug, dish]));
      // Refresh cached dish details and prices without changing quantities.
      setCart(current => current.map(item => currentDishes.has(item.slug) ? { ...currentDishes.get(item.slug), quantity: item.quantity } : item));
    })
      .catch((error) => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [retry]);

  function saveSession(value) {
    setSession(value);
    write(sessionStorage, 'dishdash.session', value);
  }
  function quantity(dish, change) {
    setCart((current) => {
      const existing = current.find((item) => item.slug === dish.slug);
      const count = Math.min(10, (existing?.quantity || 0) + change);
      if (count <= 0) return current.filter((item) => item.slug !== dish.slug);
      return existing ? current.map((item) => item.slug === dish.slug ? { ...dish, quantity: count } : item) : [...current, { ...dish, quantity: count }];
    });
  }
  function complete() {
    write(localStorage, 'dishdash.bag', []);
    location.assign('/orders');
  }
  const account = () => { setContinueOrder(false); setDrawer('account'); };
  const checkout = () => { setContinueOrder(!session); setDrawer(session ? 'checkout' : 'account'); };
  const categories = ['All dishes', ...new Set(menu?.dishes.map((dish) => dish.category) || [])];
  const visible = (menu?.dishes || []).filter(dish => (category === 'All dishes' || dish.category === category) && [dish.name, dish.description, dish.category].some(value => (value || '').toLowerCase().includes(search.trim().toLowerCase())));
  if (sort === 'low') visible.sort((a,b) => a.price - b.price);
  if (sort === 'high') visible.sort((a,b) => b.price - a.price);
  if (sort === 'name') visible.sort((a,b) => a.name.localeCompare(b.name));
  return <>
    <header className="site-head"><div className="wrap nav">
      <Brand />
      <nav aria-label="Main navigation"><a className={!isOrders ? 'active' : ''} href="/#menu">Explore menu</a><a className={path === '/orders' ? 'active' : ''} href="/orders">My orders</a>{session?.user.role === 'kitchen' && <><a className={path === '/kitchen' ? 'active' : ''} href="/kitchen">Kitchen</a><a className={isManage ? 'active' : ''} href="/kitchen/menu">Manage menu</a></>}</nav>
      <div className="nav-actions"><button className="account-btn" aria-label="Account" onClick={account}><UserRound size={19} /><span>{session ? session.user.name.split(' ')[0] : 'Sign in'}</span></button><button className="bag" aria-label={'Tray, ' + count + ' items'} onClick={() => setDrawer('bag')}><ShoppingBag size={19} /><span className="bag-count">{count}</span></button></div>
    </div></header>
    {isManage ? <MenuManager session={session} signIn={account} api={api} price={price} Drawer={Drawer} FoodPhoto={FoodPhoto} /> : isOrders ? <Orders key={session?.user.id ?? 'guest'} session={session} kitchen={path === '/kitchen'} signIn={account} /> :
      <main className="wrap storefront">
        <section className="hero">
          <div className="hero-copy"><span className="hero-kicker"><span /> Fresh from the kitchen</span><h1>Good food.<br /><em>Great mood.</em></h1><p>Crave it. Pick it. Make it yours. Your next delicious bite is right here.</p><a href="#menu" className="action hero-action">Find your next bite <ArrowUpRight size={19} /></a></div>
          <div className="hero-photo"><img src={lunch} alt="Pizza with basil and melted mozzarella" fetchPriority="high" /><div className="hero-sticker"><Pizza size={28} /><span>SLICE<br />OF JOY</span></div></div>
          <div className="hero-index">01 / THE MENU</div>
        </section>
        <div className="service-strip"><span><ChefHat size={19} /> Made for your cravings</span><span><Bike size={19} /> {menu ? price(menu.delivery) + ' delivery' : 'Doorstep delivery'}</span><span><ReceiptText size={19} /> Track every order</span></div>
        <section className="menu" id="menu" aria-labelledby="menu-title">
          <div className="section-head"><div><span className="eyebrow">Explore our menu</span><h2 id="menu-title">Find your favourites</h2><p>Pick a favourite, or try something different.</p></div><label className="search-box"><Search size={20} /><input aria-label="Search menu" placeholder="Find a dish…" value={search} onChange={event => setSearch(event.target.value)} />{search && <button className="icon" onClick={() => setSearch('')} aria-label="Clear search"><X size={17} /></button>}</label></div>
          <nav className="categories" aria-label="Menu categories">{categories.map((name) => { const Icon = categoryIcons[name] || Utensils; return <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}><Icon size={21} strokeWidth={1.8} /><span>{name}</span></button>; })}</nav>
          <div className="menu-layout">
            <div className="menu-content"><div className="results-bar"><span>{menu ? `${visible.length} ${visible.length === 1 ? 'dish' : 'dishes'}` : 'Menu'}{category !== 'All dishes' ? ' · ' + category : ''}</span><label className="sort"><SlidersHorizontal size={15} /><select aria-label="Sort dishes" value={sort} onChange={event => setSort(event.target.value)}><option value="default">Default order</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name: A to Z</option></select></label></div>
            {error ? <div className="notice" role="alert"><p>{error}</p><button className="quiet" onClick={() => setRetry(retry + 1)}>Retry</button></div> : !menu ? <p className="notice" role="status">Loading the menu…</p> : !visible.length ? <div className="notice"><Search size={28} /><h3>No dishes found</h3><p>Try a different search or category.</p><button className="quiet" onClick={() => { setCategory('All dishes'); setSearch(''); }}>Show all dishes</button></div> :
              <div className="menu-grid">{visible.map((dish) => {
                const inBag = cart.find((item) => item.slug === dish.slug)?.quantity || 0;
                return <article className="dish" key={dish.slug}>
                  <div className="dish-photo"><FoodPhoto dish={dish} loading="lazy" width="960" height="640" /><span className="dish-category">{dish.category}</span></div>
                  <div className="dish-info"><h3>{dish.name}</h3><p>{dish.description}</p><div className="dish-bottom"><strong>{price(dish.price)}</strong>{inBag ? <div className="quantity card-quantity"><button onClick={() => quantity(dish, -1)} aria-label={'Decrease ' + dish.name}><Minus size={15} /></button><span>{inBag}</span><button disabled={inBag >= 10} onClick={() => quantity(dish, 1)} aria-label={'Increase ' + dish.name}><Plus size={15} /></button></div> : <button className="add" onClick={() => quantity(dish, 1)} aria-label={'Add ' + dish.name}><Plus size={17} /> Add</button>}</div></div>
                </article>;
              })}</div>}
            </div>
            <aside className="tray"><div className="tray-heading"><div><span className="eyebrow">Your order</span><h2>Your tray</h2></div><span className="tray-count">{count}</span></div><Tray cart={cart} menu={menu} quantity={quantity} checkout={checkout} /></aside>
          </div>
        </section>
      </main>}
    <footer className="wrap site-footer"><Brand /><span>Good food. Great mood.</span><a href="/#menu">Back to menu <ArrowUpRight size={15} /></a></footer>
    {!isOrders && count > 0 && <button className="mobile-tray" onClick={() => setDrawer('bag')}><span><ShoppingBag size={20} /> {count} {count === 1 ? 'item' : 'items'}</span><strong>View tray · {price(amount.subtotal + amount.delivery)} <ArrowRight size={18} /></strong></button>}
    {drawer && <Drawer key={drawer} title={{ account: 'Your account', bag: 'Your tray', checkout: 'Delivery details' }[drawer]} close={() => setDrawer('')}>
      {drawer === 'account' && <Account session={session} saveSession={saveSession} next={() => setDrawer(continueOrder ? 'checkout' : '')} />}
      {drawer === 'bag' && <div className="panel-body"><Tray cart={cart} menu={menu} quantity={quantity} checkout={checkout} close={() => setDrawer('')} /></div>}
      {drawer === 'checkout' && session && <Checkout cart={cart} session={session} delivery={menu?.delivery ?? 0} complete={complete} back={() => setDrawer('bag')} />}
    </Drawer>}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
