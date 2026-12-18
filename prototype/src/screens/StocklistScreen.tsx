import { useMemo, useState } from 'react';
import { useApp } from '../app/store';
import { api, connectSwiggyFlow } from '../app/api';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import ScanSheet from '../components/ScanSheet';
import TopBar from '../components/TopBar';

/** Stocklist — what is actually in the kitchen, grouped, editable, honest. */
export default function StocklistScreen() {
  const { state, back, toggleStock, addToShopping, go, notify } = useApp();
  const [scanning, setScanning] = useState(false);
  const [importing, setImporting] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, typeof state.stock>();
    state.stock.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return Array.from(map.entries());
  }, [state.stock]);

  const available = state.stock.filter((item) => item.available);
  const missing = state.stock.filter((item) => !item.available);

  const findRecipes = () => {
    notify(`Matching recipes with ${available.length} ingredients`);
    go('discover');
  };

  const importSwiggyPantry = async () => {
    setImporting(true);
    try {
      const session = await api.swiggySession();
      if (!session.connected) {
        notify('Approve Swiggy access to import your order history', 'info');
        const ok = await connectSwiggyFlow();
        if (!ok) {
          notify('Swiggy approval is still pending');
          return;
        }
      }
      const res = await api.importPantry();
      notify(`Imported ${res.added} items from ${res.ordersScanned} Instamart orders`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not reach Swiggy order history');
    } finally {
      setImporting(false);
    }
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
        title="Your stock"
        onBack={back}
        right={
          <button type="button" className="icon-btn" onClick={() => setScanning(true)} aria-label="Scan again">
            <Icon name="scan" size={17} />
          </button>
        }
      />

      <div className="body">
        <div className="pad stock__summary">
          <div className="stock__stat">
            <span className="stock__num">{available.length}</span>
            <span className="micro">in the kitchen</span>
          </div>
          <div className="stock__stat">
            <span className="stock__num stock__num--muted">{missing.length}</span>
            <span className="micro">to buy</span>
          </div>
          <div className="stock__stat stock__stat--wide">
            <span className="micro">
              {state.scanned ? 'Updated from vision scan' : 'Tap any item to toggle availability'}
            </span>
          </div>
        </div>

        {state.stock.length === 0 ? (
          <div className="stock-empty">
            <div className="stock-empty__icon" aria-hidden="true">
              <Icon name="scan" size={24} />
            </div>
            <h2 className="h2">Your kitchen is empty</h2>
            <p className="small">
              Connect Swiggy to auto-fill your pantry from Instamart order history, or scan your shelf in 3
              seconds.
            </p>
            <Btn size="sm" onClick={() => void importSwiggyPantry()} disabled={importing}>
              {importing ? 'Connecting Swiggy…' : 'Import from Swiggy orders'}
            </Btn>
            <Btn size="sm" variant="secondary" onClick={() => setScanning(true)}>
              Scan fridge photo
            </Btn>
          </div>
        ) : (
          <>
            <div className="pad">
              {groups.map(([category, items]) => (
                <section key={category} className="stock__group">
                  <h2 className="stock__group-title">{category}</h2>
                  <div className="stock__card">
                    {items.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={`stock__row ${item.available ? '' : 'is-out'}`.trim()}
                        onClick={() => toggleStock(item.id)}
                        role="checkbox"
                        aria-checked={item.available}
                      >
                        <span className={`stock__check ${item.available ? 'is-on' : ''}`.trim()}>
                          {item.available ? <Icon name="check" size={11} strokeWidth={3.2} /> : null}
                        </span>
                        <span className="stock__name">{item.name}</span>
                        <span className="micro stock__qty">{item.quantity}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="pad stock__note">
              <p className="small">
                Scanned items are never trusted blindly — anything below 55% confidence is not saved and stays
                unchecked for you to confirm.
              </p>
            </div>
          </>
        )}
      </div>

      <div className="dock">
        <Btn
          variant="secondary"
          icon="list"
          onClick={() => {
            addToShopping(missing.map((item) => item.name));
            go('shoplist');
          }}
          disabled={missing.length === 0}
        >
          Add {missing.length} to list
        </Btn>
        <Btn onClick={findRecipes} icon="bowl">
          Find recipes
        </Btn>
      </div>
      <div className="homebar" />

      {scanning ? <ScanSheet onClose={() => setScanning(false)} /> : null}
    </div>
  );
}
