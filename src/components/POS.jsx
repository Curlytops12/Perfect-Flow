import React, { useState, useEffect, useCallback } from 'react';
import {
  Coffee, Plus, Minus, Trash2, ShoppingCart, Banknote, Smartphone,
  CreditCard, UserPlus, Users, X, Settings,
} from 'lucide-react';
import { supabase } from '../utils/supabaseClient';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'Cash', icon: Banknote },
  { id: 'gcash', label: 'GCash', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
];

export default function POS({ profile, isPosAdmin }) {
  const [tab, setTab] = useState('order'); // 'order' | 'menu' | 'access'
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [order, setOrder] = useState([]); // [{ id, name, price, qty }]
  const [charging, setCharging] = useState(false);
  const [message, setMessage] = useState('');

  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  const [accessList, setAccessList] = useState([]);
  const [loadingAccess, setLoadingAccess] = useState(false);
  const [newAccessEmail, setNewAccessEmail] = useState('');
  const [grantingAccess, setGrantingAccess] = useState(false);

  const flash = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 2500);
  };

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    const { data } = await supabase
      .from('pos_items')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    setItems(data || []);
    setLoadingItems(false);
  }, []);

  useEffect(() => { loadItems(); }, [loadItems]);

  const loadAccess = useCallback(async () => {
    setLoadingAccess(true);
    const { data } = await supabase
      .from('pos_access')
      .select('*')
      .order('created_at', { ascending: false });
    setAccessList(data || []);
    setLoadingAccess(false);
  }, []);

  useEffect(() => {
    if (tab === 'access' && isPosAdmin) loadAccess();
  }, [tab, isPosAdmin, loadAccess]);

  const addToOrder = (item) => {
    setOrder((prev) => {
      const existing = prev.find((l) => l.id === item.id);
      if (existing) {
        return prev.map((l) => l.id === item.id ? { ...l, qty: l.qty + 1 } : l);
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, qty: 1 }];
    });
  };

  const changeQty = (id, delta) => {
    setOrder((prev) => prev
      .map((l) => l.id === id ? { ...l, qty: l.qty + delta } : l)
      .filter((l) => l.qty > 0));
  };

  const removeLine = (id) => setOrder((prev) => prev.filter((l) => l.id !== id));

  const total = order.reduce((sum, l) => sum + l.price * l.qty, 0);

  const handleCharge = async (method) => {
    if (order.length === 0) return;
    setCharging(true);
    const { data: newOrder, error } = await supabase
      .from('pos_orders')
      .insert({ created_by: profile.id, payment_method: method, total })
      .select()
      .single();

    if (error) {
      setCharging(false);
      flash('Could not save order: ' + error.message);
      return;
    }

    const lineItems = order.map((l) => ({
      order_id: newOrder.id,
      item_name: l.name,
      item_price: l.price,
      quantity: l.qty,
    }));
    const { error: itemsError } = await supabase.from('pos_order_items').insert(lineItems);

    setCharging(false);
    if (itemsError) { flash('Order saved, but items failed: ' + itemsError.message); return; }

    setOrder([]);
    flash(`Order complete — ₱${total.toFixed(2)} (${method}).`);
  };

  const handleAddItem = async () => {
    const price = parseFloat(newItemPrice);
    if (!newItemName.trim() || !Number.isFinite(price) || price < 0) return;
    setSavingItem(true);
    const { error } = await supabase.from('pos_items').insert({
      name: newItemName.trim(),
      price,
      sort_order: items.length,
    });
    setSavingItem(false);
    if (error) { flash('Could not add item: ' + error.message); return; }
    setNewItemName('');
    setNewItemPrice('');
    loadItems();
  };

  const toggleItemActive = async (item) => {
    await supabase.from('pos_items').update({ active: !item.active }).eq('id', item.id);
    loadItems();
  };

  const deleteItem = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    await supabase.from('pos_items').delete().eq('id', item.id);
    loadItems();
  };

  const handleGrantAccess = async () => {
    const email = newAccessEmail.trim().toLowerCase();
    if (!email) return;
    setGrantingAccess(true);
    const { error } = await supabase.rpc('grant_pos_access', { target_email: email });
    setGrantingAccess(false);
    if (error) { flash(error.message); return; }
    setNewAccessEmail('');
    flash(`Access granted to ${email}.`);
    loadAccess();
  };

  const revokeAccess = async (row) => {
    await supabase.from('pos_access').delete().eq('id', row.id);
    loadAccess();
  };

  const activeItems = items.filter((i) => i.active);

  return (
    <div className="view pos-view">
      <div className="view-header">
        <h1><Coffee size={22} /> POS</h1>
        <div className="header-actions">
          <button className={`btn-secondary ${tab === 'order' ? 'active' : ''}`} onClick={() => setTab('order')}>
            <ShoppingCart size={16} /> Order
          </button>
          <button className={`btn-secondary ${tab === 'menu' ? 'active' : ''}`} onClick={() => setTab('menu')}>
            <Settings size={16} /> Menu
          </button>
          {isPosAdmin && (
            <button className={`btn-secondary ${tab === 'access' ? 'active' : ''}`} onClick={() => setTab('access')}>
              <Users size={16} /> Access
            </button>
          )}
        </div>
      </div>

      {message && <p className="section-hint pos-message">{message}</p>}

      {tab === 'order' && (
        <div className="pos-order-layout">
          <div className="pos-menu-grid">
            {loadingItems ? (
              <p className="section-hint">Loading menu…</p>
            ) : activeItems.length === 0 ? (
              <p className="section-hint">No menu items yet. Add some in the Menu tab.</p>
            ) : (
              activeItems.map((item) => (
                <button key={item.id} className="pos-item-btn" onClick={() => addToOrder(item)}>
                  <span className="pos-item-name">{item.name}</span>
                  <span className="pos-item-price">₱{item.price.toFixed(2)}</span>
                </button>
              ))
            )}
          </div>

          <div className="pos-ticket">
            <h3>Current Order</h3>
            {order.length === 0 ? (
              <p className="section-hint">Tap items to add them here.</p>
            ) : (
              <div className="pos-ticket-lines">
                {order.map((l) => (
                  <div key={l.id} className="pos-ticket-line">
                    <div className="pos-ticket-line-info">
                      <span className="pos-ticket-name">{l.name}</span>
                      <span className="pos-ticket-unit">₱{l.price.toFixed(2)} each</span>
                    </div>
                    <div className="pos-ticket-qty">
                      <button className="btn-icon" onClick={() => changeQty(l.id, -1)}><Minus size={13} /></button>
                      <span>{l.qty}</span>
                      <button className="btn-icon" onClick={() => changeQty(l.id, 1)}><Plus size={13} /></button>
                    </div>
                    <span className="pos-ticket-line-total">₱{(l.price * l.qty).toFixed(2)}</span>
                    <button className="btn-icon btn-danger" onClick={() => removeLine(l.id)}><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            )}

            <div className="pos-ticket-total">
              <span>Total</span>
              <span>₱{total.toFixed(2)}</span>
            </div>

            <div className="pos-payment-row">
              {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id} className="btn-primary pos-pay-btn"
                  disabled={order.length === 0 || charging}
                  onClick={() => handleCharge(id)}
                >
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'menu' && (
        <div className="section-group">
          <h3>Menu Items</h3>
          <div className="pos-add-item-row">
            <input
              type="text" placeholder="Item name" value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
            />
            <input
              type="number" min="0" step="0.01" placeholder="Price" value={newItemPrice}
              onChange={(e) => setNewItemPrice(e.target.value)}
            />
            <button className="btn-primary" onClick={handleAddItem} disabled={savingItem}>
              <Plus size={16} /> Add
            </button>
          </div>

          {loadingItems ? (
            <p className="section-hint">Loading…</p>
          ) : items.length === 0 ? (
            <p className="section-hint">No items yet — add your first one above.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="pos-menu-item-row">
                <span className="pos-menu-item-name">{item.name}</span>
                <span className="pos-menu-item-price">₱{item.price.toFixed(2)}</span>
                <button
                  className={`btn-secondary ${item.active ? '' : 'inactive'}`}
                  onClick={() => toggleItemActive(item)}
                >
                  {item.active ? 'Active' : 'Hidden'}
                </button>
                <button className="btn-icon btn-danger" onClick={() => deleteItem(item)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'access' && isPosAdmin && (
        <div className="section-group">
          <h3>Who Can Access POS</h3>
          <p className="section-hint">
            They must already have a Perfect Flow account under that email. You (the admin) always have access.
          </p>
          <div className="pos-add-item-row">
            <input
              type="email" placeholder="email@example.com" value={newAccessEmail}
              onChange={(e) => setNewAccessEmail(e.target.value)}
            />
            <button className="btn-primary" onClick={handleGrantAccess} disabled={grantingAccess}>
              <UserPlus size={16} /> Grant
            </button>
          </div>

          {loadingAccess ? (
            <p className="section-hint">Loading…</p>
          ) : accessList.length === 0 ? (
            <p className="section-hint">No one else has been granted access yet.</p>
          ) : (
            accessList.map((row) => (
              <div key={row.id} className="pos-menu-item-row">
                <span className="pos-menu-item-name">{row.email}</span>
                <button className="btn-icon btn-danger" onClick={() => revokeAccess(row)} title="Revoke access">
                  <X size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
