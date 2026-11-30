import { useState, type FormEvent } from 'react';
import { useApp } from '../app/store';
import { ApiError, api } from '../app/api';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import TopBar from '../components/TopBar';

/** Shopping list generated from missing ingredients — editable, checkable, and 1-tap Swiggy Instamart ready. */
export default function ShopListScreen() {
  const {
    state,
    back,
    openCart,
    addShopItem,
    togglePurchased,
    markAllPurchased,
    clearPurchased,
    removeShopItem,
    notify,
  } = useApp();
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('250 g');
  const [sending, setSending] = useState(false);

  const pending = state.shopping.filter((item) => !item.purchased);
  const bought = state.shopping.filter((item) => item.purchased);

  const onAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) return;
    addShopItem(newName, newQty);
    setNewName('');
  };

  const sendToInstamart = async () => {
    const target = pending.length > 0 ? pending : state.shopping;
    if (target.length === 0) return;
    setSending(true);
    try {
      const res = await api.bulkAddToCart(target.map((i) => ({ name: i.name, quantity: i.quantity })));
      notify(`Matched ${res.added} SKUs in your live Instamart cart`, 'success');
    } catch (err) {
      // Not connected is a normal state, not a failure: explain the redirect.
      if (err instanceof ApiError && err.status === 428) {
        notify('Not connected — showing your basket as a preview', 'info');
      } else {
        notify(err instanceof Error ? err.message : 'Opening Instamart basket preview');
      }
    } finally {
      setSending(false);
    }

    openCart({
      mode: 'instamart',
      dishTitle: 'Shop list',
      missingItems: target.map((item) => ({
        name: item.name,
        quantity: item.quantity || '1 pack',
        estPrice: 45,
      })),
      liveBasket: [],
    });
  };

  return (
    <div className="scene scene--push">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <TopBar
        title="Shop list"
        onBack={back}
        right={
          pending.length > 0 ? (
            <button type="button" className="link" style={{ padding: 0, fontSize: 11.5 }} onClick={markAllPurchased}>
              Mark all
            </button>
          ) : bought.length > 0 ? (
            <button type="button" className="link" style={{ padding: 0, fontSize: 11.5 }} onClick={clearPurchased}>
              Clear bought
            </button>
          ) : null
        }
      />

      <div className="body">
        <div className="pad">
          <p className="small">
            {pending.length} to buy · {bought.length} bought. This is your market run: tick items off as you buy
            them, or send the list to Instamart when you would rather not go out.
          </p>
        </div>

        <form className="pad section" onSubmit={onAdd} style={{ display: 'flex', gap: 6 }}>
          <input
            className="input"
            style={{ flex: 1, height: 38, fontSize: 12.5 }}
            placeholder="Add item (e.g. Paneer)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            aria-label="New shopping item"
          />
          <input
            className="input"
            style={{ width: 72, height: 38, fontSize: 12 }}
            placeholder="250 g"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            aria-label="Quantity or grams"
          />
          <Btn size="sm" type="submit" disabled={!newName.trim()}>
            Add
          </Btn>
        </form>

        <div className="pad section">
          {state.shopping.length === 0 ? (
            <div className="empty">
              <Icon name="list" size={26} />
              <p className="h3">Nothing to buy</p>
              <p className="small">Add an ingredient above or send gaps straight from any recipe.</p>
            </div>
          ) : (
            <>
              {pending.length > 0 ? (
                <div className="shop">
                  {pending.map((item) => (
                    <div key={item.id} className="shop__row" style={{ gap: 8 }}>
                      <button
                        type="button"
                        style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, textAlign: 'left' }}
                        onClick={() => togglePurchased(item.id)}
                        role="checkbox"
                        aria-checked={false}
                      >
                        <span className="stock__check" />
                        <span className="shop__name">{item.name}</span>
                        <span className="micro stock__qty">{item.quantity}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        style={{ color: 'var(--muted)', padding: 4 }}
                        onClick={() => removeShopItem(item.id)}
                      >
                        <Icon name="x" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {bought.length > 0 ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                    <h2 className="stock__group-title shop__heading" style={{ margin: 0 }}>
                      Marked bought ({bought.length})
                    </h2>
                    <button
                      type="button"
                      className="link"
                      style={{ padding: 0, fontSize: 11 }}
                      onClick={clearPurchased}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="shop" style={{ marginTop: 6 }}>
                    {bought.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className="shop__row is-bought"
                        onClick={() => togglePurchased(item.id)}
                        role="checkbox"
                        aria-checked
                      >
                        <span className="stock__check is-on">
                          <Icon name="check" size={11} strokeWidth={3.2} />
                        </span>
                        <span className="shop__name">{item.name}</span>
                        <span className="micro stock__qty">{item.quantity}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </>
          )}
        </div>
      </div>

      {state.shopping.length > 0 ? (
        <div className="dock">
          <Btn block icon="clipboard" onClick={() => void sendToInstamart()} disabled={sending}>
            {sending
              ? 'Resolving Instamart SKUs…'
              : pending.length > 0
                ? `Order ${pending.length} items on Instamart`
                : 'Reorder list on Instamart'}
          </Btn>
        </div>
      ) : null}
      <div className="homebar" />
    </div>
  );
}
